// Logic nghiệp vụ phía giao diện: trạng thái công, thống kê tháng, quyền hạn
import { DEF, SHK, DEPTS, PERMS, ALL, today, nowHM, toMin, addD, daysIn, pad, nDays } from './util.js';

export const emptyData = () => ({ staff: {}, pos: {}, cfg: {}, att: {}, sched: {}, tasks: {}, leaves: {}, reqs: {}, routines: {}, rlog: {} });

export function makeLogic(S, ME) {
  const cfg = () => { const c = S.cfg || {}, sh = {}; SHK.forEach(k => sh[k] = { ...DEF.shifts[k], ...((c.shifts || {})[k] || {}) }); return { ...DEF, ...c, shifts: sh }; };
  const staffList = all => Object.entries(S.staff).map(([id, v]) => ({ id, ...v })).filter(s => all || s.active !== false)
    .sort((a, b) => DEPTS.indexOf(a.dept) - DEPTS.indexOf(b.dept) || String(a.name).localeCompare(String(b.name), 'vi') || String(a.code || '').localeCompare(String(b.code || '')));
  const me = () => S.staff[ME] ? { id: ME, ...S.staff[ME] } : null;
  const posArr = () => Object.entries(S.pos).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.o || 0) - (b.o || 0) || String(a.name).localeCompare(String(b.name), 'vi'));
  const permsOf = s => { if (!s) return {}; const p = S.pos[s.pos]; return p ? (p.perms || {}) : {}; };
  const can = k => { const m = me(); return !!(m && permsOf(m)[k]); };
  const isMgr = () => { const m = me(); if (!m) return false; const p = permsOf(m); return PERMS.some(([k]) => p[k]); };
  const canAp = r => r?.type === 'pw' ? can('staff') : can('req');
  const roleOf = s => S.pos[s?.pos]?.name || '';
  const nm = id => S.staff[id]?.name || '—';
  const cd = id => S.staff[id]?.code || '';
  const nmc = id => { const c = cd(id); return nm(id) + (c ? ' · ' + c : ''); };
  const tasksArr = () => Object.entries(S.tasks).map(([id, v]) => ({ id, ...v }));
  const leavesArr = () => Object.entries(S.leaves).map(([id, v]) => ({ id, ...v }));
  const reqsArr = () => Object.entries(S.reqs).map(([id, v]) => ({ id, ...v })).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const isOver = x => (x.status === 'todo' || x.status === 'doing') && x.due && x.due < today();
  const leaveOn = (sid, d) => leavesArr().find(l => l.sid === sid && l.status === 'ok' && l.from <= d && l.to >= d);
  const shiftOf = (sid, d) => S.sched[d.slice(0, 7) + '_' + sid]?.days?.[d.slice(8)] || '';
  const attOf = (sid, d) => S.att[d.slice(0, 7) + '_' + sid]?.days?.[d.slice(8)] || null;
  const shName = c => c === 'OFF' ? 'Nghỉ' : c ? (cfg().shifts[c]?.n || c) : 'Chưa xếp';
  const pendFor = (type, key) => reqsArr().some(r => r.status === 'pending' && r.sid === ME && r.type === type && (r.date === key || r.task === key));

  function info(sid, d) {
    const c = cfg(), code = shiftOf(sid, d), sh = c.shifts[code], a = attOf(sid, d), lv = leaveOn(sid, d), t = today(), n = toMin(nowHM());
    const r = { code, sh, a, lv, late: 0, early: 0, hrs: 0, st: '' }; let s0 = null, e0 = null;
    if (sh) { s0 = toMin(sh.s); e0 = toMin(sh.e); if (e0 <= s0) e0 += 1440; }
    if (a && a.in) {
      const i = toMin(a.in);
      if (s0 != null && i - s0 > c.grace) r.late = i - s0;
      if (a.out) { let o = toMin(a.out); if (o < i) o += 1440; r.hrs = (o - i) / 60; if (e0 != null && e0 - o > c.grace) r.early = e0 - o; }
      else if (d === t) r.hrs = Math.max(0, n - i) / 60;
      r.st = !a.out ? (d === t || (code === 'D' && d === addD(t, -1)) ? 'WORK' : 'NOOUT') : r.late ? 'LATE' : sh ? 'OK' : 'EXTRA';
    } else if (lv) r.st = 'P';
    else if (!sh) r.st = code === 'OFF' ? 'OFF' : '';
    else if (d < t) r.st = 'ABS';
    else if (d === t) r.st = n > s0 + c.grace ? 'MISS' : 'WAIT';
    return r;
  }
  function openRec(sid) { const t = today(), a = attOf(sid, t); if (a?.in && !a.out) return t; const y = addD(t, -1), b = attOf(sid, y); if (b?.in && !b.out && shiftOf(sid, y) === 'D') return y; return null; }
  function monthStats(sid, m) {
    const N = daysIn(m), t = today(), c = cfg(), r = { cong: 0, hrs: 0, late: 0, lateMin: 0, early: 0, abs: 0, leave: 0, paid: 0, noout: 0 };
    for (let d = 1; d <= N; d++) {
      const ds = m + '-' + pad(d); if (ds > t) break; const i = info(sid, ds);
      if (i.a && i.a.in) { r.cong++; r.hrs += i.hrs; if (i.late) { r.late++; r.lateMin += i.late; } if (i.early) r.early++; if (i.st === 'NOOUT') r.noout++; }
      else if (i.st === 'P') { r.leave++; if (i.lv.type === 'Phép năm') r.paid++; } else if (i.st === 'ABS') r.abs++;
    }
    const tk = tasksArr().filter(x => x.sid === sid && x.due && x.due.slice(0, 7) === m);
    r.tAll = tk.length; r.tDone = tk.filter(x => x.status === 'done').length; r.tOn = tk.filter(x => x.status === 'done' && (x.doneAt || '').slice(0, 10) <= x.due).length;
    r.pay = Math.max(0, (Number(S.staff[sid]?.salary) || 0) / (c.std || 26) * (r.cong + r.paid) - c.penalty * r.late);
    r.punct = r.cong ? Math.round((r.cong - r.late) / r.cong * 100) : null; return r;
  }
  const usedAnnual = sid => { const y = today().slice(0, 4); return leavesArr().filter(l => l.sid === sid && l.status === 'ok' && l.type === 'Phép năm' && l.from.slice(0, 4) === y).reduce((a, l) => a + nDays(l), 0); };
  const permSum = pp => { const n = PERMS.filter(([k]) => pp?.[k]).length; return n === PERMS.length ? 'Toàn quyền quản lý' : n ? n + ' quyền quản lý' : 'Chỉ xem & gửi yêu cầu'; };
  const keepAdmin = (pid, perms) => staffList().some(s => (s.pos === pid ? perms : permsOf(s)).settings);
  const badges = () => {
    const R = reqsArr().filter(r => r.status === 'pending');
    return { 'yeu-cau': can('req') || can('staff') ? R.filter(canAp).length : R.filter(r => r.sid === ME).length, 'nghi-phep': can('leave') ? leavesArr().filter(l => l.status === 'pending').length : 0 };
  };
  return { S, ME, cfg, staffList, me, posArr, permsOf, can, isMgr, canAp, roleOf, nm, cd, nmc, tasksArr, leavesArr, reqsArr, isOver, leaveOn, shiftOf, attOf, shName, pendFor, info, openRec, monthStats, usedAnnual, permSum, keepAdmin, badges, ALL };
}
