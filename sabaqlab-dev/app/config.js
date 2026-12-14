// Sabaq Lab баптаулары. Supabase жобасы ашылғанда осы екі жолды толтырыңыз:
//   api — жобаның мекенжайы (Project Settings → API → Project URL)
//   key — publishable (anon) кілті (Project Settings → API Keys)
// Жергілікті сынақта (localhost) сайт өз серверіне қосылады.
window.SL_CONFIG = {
  api: "",
  key: "",
};
if (!window.SL_CONFIG.api || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.SL_CONFIG.api = location.origin;
  window.SL_CONFIG.key = window.SL_CONFIG.key || "dev";
}
