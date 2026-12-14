import { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import * as api from './lib/api.js';
import { makeLogic, emptyData } from './lib/logic.js';
import { today, mAdd } from './lib/util.js';
import { configured } from './lib/backend.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  // phase: loading | noconfig | setup | out | change | in | offline
  const [phase, setPhase] = useState('loading');
  const [acc, setAcc] = useState(null);
  const [S, setS] = useState(emptyData);
  const [pub, setPub] = useState({});
  const [toastMsg, setToastMsg] = useState(null);
  const [modal, setModal] = useState(null);
  const [tick, setTick] = useState(0);
  const monthsRef = useRef(new Set([today().slice(0, 7), mAdd(today().slice(0, 7), -1)]));
  const phaseRef = useRef(phase); phaseRef.current = phase;

  const toast = useCallback(m => setToastMsg({ m, k: Date.now() }), []);
  const openModal = useCallback(el => setModal(el), []);
  const closeModal = useCallback(() => setModal(null), []);

  const reloadCore = useCallback(async () => { const D = await api.loadCore(today()); setS(s => ({ ...s, ...D })); }, []);
  const reloadMonths = useCallback(async () => { const [f, t] = api.monthRange([...monthsRef.current]); const r = await api.loadMonths(f, t); setS(s => ({ ...s, ...r })); }, []);
  const reloadAll = useCallback(async () => { await Promise.all([reloadCore(), reloadMonths()]); }, [reloadCore, reloadMonths]);
  const needMonths = useCallback(ms => {
    let add = false; ms.forEach(m => { if (!monthsRef.current.has(m)) { monthsRef.current.add(m); add = true; } });
    if (add && phaseRef.current === 'in') reloadMonths().catch(e => toast(e.message));
  }, [reloadMonths, toast]);

  const refreshAccount = useCallback(async () => {
    try {
      const ses = await api.currentSession();
      if (!ses) { const setup = await api.isSetup(); setAcc(null); setPhase(setup ? 'out' : 'setup'); return; }
      const a = await api.myAccount();
      if (!a || !a.active) { await api.logout(); setAcc(null); setS(emptyData()); setPhase('out'); toast(a ? 'Tài khoản đã ngừng hoạt động.' : 'Phiên đăng nhập không còn hiệu lực (mật khẩu đã được cấp lại). Hãy đăng nhập lại.'); return; }
      setAcc(a);
      if (a.must_change) { setPhase('change'); return; }
      await reloadAll(); setPhase('in');
    } catch (e) { setPhase(p => p === 'in' ? p : 'offline'); if (phaseRef.current === 'in') toast(e.message); }
  }, [reloadAll, toast]);

  // khởi động
  useEffect(() => {
    let off;
    (async () => {
      if (!configured) { setPhase('noconfig'); return; }
      try { setPub(await api.publicSettings()); } catch { /* chưa chạy SQL hoặc mất mạng */ }
      off = await api.onAuth(ev => { if (ev === 'SIGNED_OUT') { if (location.hash) history.replaceState(null, '', location.pathname); setAcc(null); setS(emptyData()); setModal(null); setPhase(p => (p === 'setup' ? p : 'out')); } });
      await refreshAccount();
    })();
    return () => off?.();
  }, [refreshAccount]);

  // cập nhật trực tiếp + làm mới định kỳ khi đã đăng nhập
  useEffect(() => {
    if (phase !== 'in') return;
    let unsub, timer; const pending = new Set();
    const flush = () => { const t = [...pending]; pending.clear(); if (t.some(x => x === 'attendance' || x === 'schedules')) reloadMonths().catch(() => {}); if (t.some(x => !['attendance', 'schedules'].includes(x))) reloadCore().catch(() => {}); if (t.includes('staff') || t.includes('positions')) refreshAccount(); };
    api.subscribe(tb => { pending.add(tb); clearTimeout(timer); timer = setTimeout(flush, 400); }).then(u => { unsub = u; });
    const poll = setInterval(() => { refreshAccount(); }, 90000);
    const vis = () => { if (document.visibilityState === 'visible') refreshAccount(); };
    document.addEventListener('visibilitychange', vis);
    return () => { unsub?.(); clearInterval(poll); clearTimeout(timer); document.removeEventListener('visibilitychange', vis); };
  }, [phase, reloadMonths, reloadCore, refreshAccount]);

  useEffect(() => { const i = setInterval(() => setTick(t => t + 1), 30000); return () => clearInterval(i); }, []);

  const L = useMemo(() => makeLogic(S, acc?.id || null), [S, acc, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // chạy một thao tác ghi: báo lỗi bằng tiếng Việt, tải lại dữ liệu khi xong
  const run = useCallback(async (fn, okMsg, { reload = 'all' } = {}) => {
    try {
      const r = await fn();
      if (reload === 'all') await reloadAll(); else if (reload === 'core') await reloadCore(); else if (reload === 'months') await reloadMonths();
      if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg);
      return r ?? true;
    } catch (e) { toast(e.message || 'Đã có lỗi xảy ra.'); return false; }
  }, [reloadAll, reloadCore, reloadMonths, toast]);

  const value = { phase, setPhase, acc, S, L, pub, setPub, toast, toastMsg, modal, openModal, closeModal, run, reloadAll, refreshAccount, needMonths, tick };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
