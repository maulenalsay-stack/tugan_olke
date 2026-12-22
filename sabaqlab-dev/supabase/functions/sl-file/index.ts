// Ертең (бұрынғы Sabaq Lab): жабық қоймадағы файлдарға қол жеткізу.
// Мұғалімнің токенін дерекқордағы sl_file_check арқылы тексереді де,
// уақытша (10 минуттық) сілтеме береді. Әкімшіге жүктеу сілтемесін береді.
// Орнату: supabase functions deploy sl-file --no-verify-jwt
import { createClient } from "jsr:@supabase/supabase-js@2";

const BUCKET = "content";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out(405, { message: "METHOD" });
  let body: { token?: string; path?: string; op?: string; name?: string; paths?: string[] };
  try { body = await req.json(); } catch { return out(400, { message: "BAD_INPUT" }); }
  const { token = "", path = "", op = "get", name = "" } = body;
  if (!["get", "download", "put", "delete", "thumb"].includes(op)) return out(400, { message: "BAD_INPUT" });

  // Бірнеше суретке бірден сілтеме (көрнекіліктер беті): әр сынып/пәнге бір рет тексеріледі
  if (op === "thumb") {
    const paths = (body.paths || []).slice(0, 200);
    const seen = new Map<string, boolean>();
    const allowed: string[] = [];
    for (const p of paths) {
      const pre = (p.match(/^g(?:[5-9]|1[01])\/(kt|ad)\/(?:ata(?:-[a-z]+)?\/)?/) || [""])[0];
      if (!pre) continue;
      if (!seen.has(pre)) {
        const { error } = await sb.rpc("sl_file_check", { p_token: token, p_path: p, p_op: "thumb" });
        if (error?.message === "AUTH") return out(401, { message: "AUTH" });
        seen.set(pre, !error);
      }
      if (seen.get(pre)) allowed.push(p);
    }
    if (!allowed.length) return out(200, { urls: {} });
    const { data, error: e } = await sb.storage.from(BUCKET).createSignedUrls(allowed, 3600);
    if (e || !data) return out(500, { message: e?.message || "STORAGE" });
    const urls: Record<string, string> = {};
    for (const d of data) if (d.signedUrl && d.path) urls[d.path] = d.signedUrl;
    return out(200, { urls });
  }

  const { error } = await sb.rpc("sl_file_check", { p_token: token, p_path: path, p_op: op });
  if (error) return out(error.message === "AUTH" ? 401 : 403, { message: error.message });

  if (op === "put") {
    const { data, error: e } = await sb.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: true });
    if (e || !data) return out(500, { message: e?.message || "STORAGE" });
    return out(200, { url: data.signedUrl });
  }
  if (op === "delete") {
    const { error: e } = await sb.storage.from(BUCKET).remove([path]);
    if (e) return out(500, { message: e.message });
    return out(200, { ok: true });
  }
  const opts = op === "download" ? { download: name || path.split("/").pop() || true } : undefined;
  const { data, error: e } = await sb.storage.from(BUCKET).createSignedUrl(path, 600, opts);
  if (e || !data) return out(404, { message: "NOT_FOUND" });
  return out(200, { url: data.signedUrl });
});
