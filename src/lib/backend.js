// Kết nối Supabase (hoặc bản demo chạy trong trình duyệt khi VITE_DEMO=1)
import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const DEMO = import.meta.env.VITE_DEMO === '1';
export const EMAIL_DOMAIN = import.meta.env.VITE_LOGIN_EMAIL_DOMAIN || 'nhanvien.local';
export const configured = DEMO || !!(URL && KEY);

// "Ghi nhớ đăng nhập": lưu phiên ở localStorage (lâu dài) hoặc sessionStorage (đóng trình duyệt là thoát)
const REM = 'vet.rem';
export const setRemember = v => { try { localStorage.setItem(REM, v ? '1' : '0'); } catch { /* bỏ qua */ } };
const storage = {
  getItem: k => { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { const rem = localStorage.getItem(REM) === '1'; (rem ? localStorage : sessionStorage).setItem(k, v); (rem ? sessionStorage : localStorage).removeItem(k); } catch { /* bỏ qua */ } },
  removeItem: k => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* bỏ qua */ } }
};

let client = null;
export async function getClient() {
  if (client) return client;
  if (DEMO) { const m = await import('./mock.js'); client = m.createMockClient(); return client; }
  if (!URL || !KEY) return null;
  client = createClient(URL, KEY, { auth: { storage, storageKey: 'vet-hr-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  return client;
}
// Client tạm, không lưu phiên — dùng để tạo tài khoản đăng nhập cho nhân viên mà không đăng xuất quản lý
export async function tempClient() {
  if (DEMO) return getClient();
  return createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'vet-hr-tmp-' + Math.random().toString(36).slice(2) } });
}
