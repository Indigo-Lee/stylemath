// Accounts (Supabase). Without config, the site keeps working with browser-only storage.
const cfg = window.SM_CONFIG || {};
const SYNC_KEYS = ['profile', 'ratings', 'model'];
let client = null;
if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  client = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
}
export const enabled = !!client;

const localBundle = () => Object.fromEntries(SYNC_KEYS.map(k => [k, JSON.parse(localStorage.getItem('fm.' + k) || 'null')]));
async function pull(user) {
  const { data } = await client.from('profiles').select('data, updated_at').eq('id', user.id).maybeSingle();
  if (!data) return false;
  for (const k of SYNC_KEYS) if (data.data[k] != null) localStorage.setItem('fm.' + k, JSON.stringify(data.data[k]));
  localStorage.setItem('fm.syncedAt', data.updated_at);
  return true;
}
async function push(user) {
  const now = new Date().toISOString();
  await client.from('profiles').upsert({ id: user.id, data: localBundle(), updated_at: now });
  localStorage.setItem('fm.syncedAt', now);
}

export async function signIn(email, password) { if (!client) throw new Error('off'); const { data, error } = await client.auth.signInWithPassword({ email, password }); if (error) throw error; if (!(await pull(data.user))) await push(data.user); return data.user; }
export async function signUp(email, password) { if (!client) throw new Error('off'); const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: location.href.replace(/login\.html.*$/, '') } }); if (error) throw error; if (data.session) await push(data.user); return data; }
export async function resetPassword(email) { if (!client) throw new Error('off'); const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.href.replace(/login\.html.*$/, '') }); if (error) throw error; }

// main page: show the account in the header and keep data synced while signed in
export async function initHeader(el) {
  if (!client || !el) return;
  const { data: { session } } = await client.auth.getSession();
  if (!session) return;
  const user = session.user;
  el.innerHTML = `<span class="who">${user.email}</span><button type="button" class="ghost sm" id="logout">Log out</button>`;
  el.querySelector('#logout').onclick = async () => { await push(user); await client.auth.signOut(); location.reload(); };
  // newer copy on the server (e.g. edited on another device)? load it once
  const { data } = await client.from('profiles').select('updated_at').eq('id', user.id).maybeSingle();
  if (data && data.updated_at > (localStorage.getItem('fm.syncedAt') || '') && !sessionStorage.getItem('fm.pulled')) {
    sessionStorage.setItem('fm.pulled', '1'); await pull(user); location.reload(); return;
  }
  let t = null;
  const orig = localStorage.setItem.bind(localStorage);
  localStorage.setItem = (k, v) => { orig(k, v); if (SYNC_KEYS.some(s => k === 'fm.' + s)) { clearTimeout(t); t = setTimeout(() => push(user), 1500); } };
}
