// Nút "Cài app lên điện thoại": Android/Chrome dùng lời nhắc cài đặt; iPhone hướng dẫn thêm vào màn hình chính
let deferred = null; const subs = new Set();
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; subs.forEach(f => f()); });
window.addEventListener('appinstalled', () => { deferred = null; subs.forEach(f => f()); });
export const installState = () => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return { standalone, canPrompt: !!deferred, ios };
};
export const onInstallChange = f => { subs.add(f); return () => subs.delete(f); };
export async function promptInstall() { if (!deferred) return false; deferred.prompt(); const r = await deferred.userChoice; deferred = null; subs.forEach(f => f()); return r.outcome === 'accepted'; }
