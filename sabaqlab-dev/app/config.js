// Sabaq Lab баптаулары. Supabase жобасы ашылғанда осы екі жолды толтырыңыз:
//   api — жобаның мекенжайы (Project Settings → API → Project URL)
//   key — publishable (anon) кілті (Project Settings → API Keys)
// Жергілікті сынақта (localhost) сайт өз серверіне қосылады; ?live деп ашса — нақты Supabase-ке.
window.SL_CONFIG = {
  api: "https://pphvrzvaljspkvktbbch.supabase.co",
  key: "sb_publishable_rzgz9fQPPan0UG_1LlHcjQ_eJ1uD6b8",
};
if (!window.SL_CONFIG.api || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]live\b/.test(location.search))) {
  window.SL_CONFIG.api = location.origin;
  window.SL_CONFIG.key = window.SL_CONFIG.key || "dev";
}
