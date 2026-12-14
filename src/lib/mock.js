// BẢN DEMO: giả lập Supabase ngay trong trình duyệt (bật bằng VITE_DEMO=1).
// Dữ liệu mẫu lưu ở localStorage của trình duyệt. Không dùng cho vận hành thật.
import { ymd, pad, addD, uid, today, nowHM } from './util.js';

const KEY = 'vet-hr-demo-db', SKEY = 'vet-hr-demo-session';
const ALLP = { att: true, sched: true, task: true, leave: true, req: true, staff: true, report: true, settings: true };
const PK = { schedules: ['staff_id', 'day'], attendance: ['staff_id', 'day'], staff_private: ['staff_id'], routine_logs: ['day', 'routine_id'] };
const pk = t => PK[t] || ['id'];
const iso = () => new Date().toISOString();

function seed() {
  const db = { users: [], positions: [], staff: [], staff_private: [], settings: [], settings_private: [], schedules: [], attendance: [], tasks: [], leaves: [], requests: [], routines: [], routine_logs: [] };
  const P = [['Quản lý cửa hàng', ALLP], ['Bác sĩ trưởng', { task: true, sched: true }], ['Bác sĩ thú y', {}], ['Bác sĩ phẫu thuật', {}], ['Kỹ thuật viên thú y', {}], ['Kỹ thuật viên phẫu thuật', {}], ['Thu ngân', {}], ['Nhân viên bán hàng & kho', {}], ['Groomer (spa)', {}], ['Chăm sóc lưu chuồng', {}]];
  const pid = P.map(() => uid());
  P.forEach(([name, perms], i) => db.positions.push({ id: pid[i], name, perms, ord: i + 1 }));
  const ST = [['Nguyễn Minh Khoa', 0, 'Quản lý', '0903 214 568', 15e6, 'HC', [0]], ['Trần Thu Hà', 1, 'Phòng khám', '0912 553 801', 18e6, 'R0', [0]], ['Lê Quang Vinh', 3, 'Phẫu thuật', '0987 140 226', 20e6, 'SURG', []], ['Phạm Ngọc Anh', 2, 'Phòng khám', '0938 667 120', 14e6, 'R1', [3]], ['Đỗ Thị Mai', 4, 'Phòng khám', '0909 882 457', 9e6, 'R1', [4]], ['Hoàng Văn Tùng', 5, 'Phẫu thuật', '0976 310 994', 9.5e6, 'HC', [0]], ['Vũ Thanh Hương', 6, 'Cửa hàng', '0932 405 117', 8e6, 'S', [2]], ['Bùi Đức Long', 7, 'Cửa hàng', '0868 271 330', 7.5e6, 'C', [5]], ['Ngô Kim Ngân', 8, 'Spa & lưu chuồng', '0905 718 062', 9e6, 'HC', [3]], ['Đặng Bảo Trâm', 9, 'Spa & lưu chuồng', '0889 503 641', 7e6, 'R0', [2]]];
  const PW = { NV001: 'Quanly@123', NV002: 'Bacsi@123', NV005: 'Phongkham@1234' };
  const ids = [];
  ST.forEach(([name, p, dept, phone, salary], i) => {
    const code = 'NV' + String(i + 1).padStart(3, '0'), u = uid(), id = uid(); ids.push(id);
    db.users.push({ id: u, email: code.toLowerCase() + '@demo.local', password: PW[code] || 'Nhanvien@123' });
    db.staff.push({ id, code, name, pos_id: pid[p], dept, phone, email: '', start_date: '2024-01-01', active: true, user_id: u, login_email: code.toLowerCase() + '@demo.local', must_change: code === 'NV005', created_at: iso() });
    db.staff_private.push({ staff_id: id, salary });
  });
  db.settings.push({ id: 1, shop: 'Phòng khám & Pet shop (demo)', grace: 5, penalty: 50000, std: 26, annual: 12, shifts: { HC: { n: 'Hành chính', s: '08:00', e: '17:00' }, S: { n: 'Ca sáng', s: '08:00', e: '14:00' }, C: { n: 'Ca chiều', s: '14:00', e: '20:00' }, D: { n: 'Trực đêm', s: '20:00', e: '08:00' } }, pw_prefix: 'Phongkham', pw_mode: 'rand', tz: 'Asia/Ho_Chi_Minh' });
  db.settings_private.push({ id: 1, punch_code: '2468' });
  const SH = { HC: [480, 1020], S: [480, 840], C: [840, 1200], D: [1200, 1920] };
  const hm = m => { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const t = today(), now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1), end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
    const d = ymd(dt), dow = dt.getDay(), wk = Math.floor((dt - start) / 6048e5);
    ST.forEach((s, i) => {
      const [, , , , , pat, off] = s; let code;
      if (pat === 'SURG') code = dow === 1 || dow === 0 ? 'OFF' : dow === 6 ? 'D' : 'HC';
      else if (off.includes(dow)) code = 'OFF'; else if (pat === 'R0') code = wk & 1 ? 'C' : 'S'; else if (pat === 'R1') code = wk & 1 ? 'S' : 'C'; else code = pat;
      db.schedules.push({ staff_id: ids[i], day: d, code });
      if (d > t || code === 'OFF') return;
      const [s0, e0] = SH[code]; if (d === t && s0 > nowM) return;
      if (d === t && i === 6) return;
      const late = rnd() < ([7, 9].includes(i) ? 0.3 : 0.06);
      const rec = { staff_id: ids[i], day: d, time_in: hm(late ? s0 + 7 + Math.floor(rnd() * 25) : s0 - 1 - Math.floor(rnd() * 13)), time_out: null, in_note: late && rnd() < .6 ? 'Kẹt xe' : '', out_note: '', adj: false, adj_by: null, adj_at: null, adj_note: '' };
      if (d !== t) rec.time_out = hm(e0 + Math.floor(rnd() * 20));
      db.attendance.push(rec);
    });
  }
  const T = (title, i, dept, pri, dd, status, check = []) => db.tasks.push({ id: uid(), title, descr: '', sid: ids[i], dept, pri, due: addD(t, dd), status, checklist: check.map(([x, o]) => ({ t: x, ok: !!o })), notes: [], created_by: ids[0], created_at: iso(), review_at: status === 'review' ? iso() : null, done_at: status === 'done' ? iso() : null });
  T('Kiểm kê kho thức ăn hạt & pate', 7, 'Cửa hàng', 2, 1, 'doing', [['Hạt cho chó', 1], ['Hạt cho mèo', 0], ['Cập nhật sổ kho', 0]]);
  T('Phẫu thuật triệt sản mèo – bé Mướp', 2, 'Phẫu thuật', 1, 0, 'todo', [['Xét nghiệm máu tiền mê', 1], ['Chuẩn bị phòng mổ', 0]]);
  T('Kiểm tra & bổ sung vắc-xin 7 bệnh cho chó', 4, 'Phòng khám', 2, -2, 'todo', [['Kiểm tra số lô', 0], ['Lập phiếu đặt hàng', 0]]);
  T('Tắm & cắt tỉa các bé đặt lịch hôm nay', 8, 'Spa & lưu chuồng', 2, 0, 'doing', [['Bông 9:00', 1], ['Mochi 10:00', 0], ['Lucky 14:00', 0]]);
  T('Tổng hợp hồ sơ bệnh án tháng trước', 1, 'Phòng khám', 3, -4, 'review');
  T('Bảo trì máy siêu âm & máy gây mê', 5, 'Phẫu thuật', 2, -6, 'done');
  T('Đặt hàng thuốc tẩy giun & nhỏ gáy trị ve', 0, 'Quản lý', 2, 2, 'todo');
  db.leaves.push({ id: uid(), sid: ids[9], type: 'Việc riêng (không lương)', d_from: addD(t, 4), d_to: addD(t, 4), reason: 'Đi làm giấy tờ nhà', status: 'pending', created_at: iso(), decided_by: null, decided_at: null });
  db.requests.push({ id: uid(), sid: ids[6], type: 'att', day: t, task_id: null, title: '', before: { in: '', out: '' }, after: { in: '07:55', out: '' }, reason: 'Đến lúc 07:55 nhưng quên bấm vào ca', status: 'pending', created_at: iso(), decided_by: null, decided_at: null, decide_note: '' });
  ['Tiệt trùng dụng cụ phẫu thuật|Phẫu thuật', 'Ghi nhiệt độ tủ vắc-xin (2–8°C)|Phòng khám', 'Cho ăn, dọn chuồng & ghi sổ thú lưu trú|Spa & lưu chuồng', 'Chốt két & doanh thu cuối ngày|Cửa hàng'].forEach((x, i) => { const [tt, dept] = x.split('|'); db.routines.push({ id: uid(), t: tt, dept, ord: i + 1 }); });
  return db;
}

export function createMockClient() {
  let db; try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { db = null; }
  if (!db) db = seed();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* bỏ qua */ } };
  save();
  const listeners = [];
  let sesUser = null; try { sesUser = sessionStorage.getItem(SKEY) || localStorage.getItem(SKEY); } catch { /* bỏ qua */ }
  const setSes = u => { sesUser = u; try { if (u) { sessionStorage.setItem(SKEY, u); } else { sessionStorage.removeItem(SKEY); localStorage.removeItem(SKEY); } } catch { /* bỏ qua */ } listeners.forEach(f => f(u ? 'SIGNED_IN' : 'SIGNED_OUT', u ? { user: { id: u } } : null)); };
  const meStaff = () => db.staff.find(s => s.user_id === sesUser);
  const myId = () => { const s = meStaff(); return s && s.active && !s.must_change ? s.id : null; };
  const perm = p => { const s = meStaff(); if (!s || !s.active || s.must_change) return false; return !!db.positions.find(x => x.id === s.pos_id)?.perms?.[p]; };
  const isMgr = () => { const s = meStaff(); const pp = db.positions.find(x => x.id === s?.pos_id)?.perms || {}; return !!myId() && Object.values(pp).some(Boolean); };
  const E = m => ({ data: null, error: { message: m } });
  const OK = d => ({ data: d, error: null });
  const canSee = (t, r) => {
    const me = myId();
    if (t === 'settings') return true;
    if (!me) return t === 'staff' && r.user_id === sesUser;
    if (t === 'settings_private') return perm('settings') || perm('att');
    if (t === 'staff_private') return perm('staff') || perm('report') || r.staff_id === me;
    if (t === 'attendance') return r.staff_id === me || isMgr();
    if (t === 'leaves') return r.sid === me || perm('leave');
    if (t === 'requests') return r.sid === me || (r.type === 'pw' ? perm('staff') : perm('req'));
    return true;
  };
  const writeOK = t => ({ positions: 'settings', staff: 'staff', staff_private: 'staff', settings: 'settings', settings_private: 'settings', schedules: 'sched', attendance: 'att', tasks: 'task', routines: 'settings' }[t]);

  function from(table) {
    let op = 'select', vals = null, single = false; const F = [];
    const run = () => {
      const rows = db[table];
      const match = r => F.every(f => f(r));
      if (op === 'select') { const out = rows.filter(r => canSee(table, r) && match(r)).map(r => ({ ...r })); return OK(single ? (out[0] || null) : out); }
      const need = writeOK(table);
      if (op === 'delete') {
        if (table === 'requests') { for (const r of rows.filter(match)) if (r.sid !== myId() || r.status !== 'pending') return E('new row violates row-level security policy'); }
        else if (table === 'leaves') { for (const r of rows.filter(match)) if (!(perm('leave') || (r.sid === myId() && r.status === 'pending'))) return E('permission denied'); }
        else if (table === 'routine_logs') { for (const r of rows.filter(match)) if (!(r.by_id === myId() || isMgr())) return E('permission denied'); }
        else if (need && !perm(need)) return E('new row violates row-level security policy');
        db[table] = rows.filter(r => !match(r)); save(); return OK(null);
      }
      if (op === 'update') {
        if (table === 'leaves' ? !perm('leave') : (need && !perm(need))) return E('new row violates row-level security policy');
        rows.filter(match).forEach(r => { Object.assign(r, vals); if (table === 'leaves' && 'status' in vals) { r.decided_by = myId(); r.decided_at = iso(); } });
        save(); return OK(null);
      }
      for (const v of vals) {
        if (table === 'leaves' && !(perm('leave') || (v.sid === myId() && (v.status || 'pending') === 'pending'))) return E('new row violates row-level security policy');
        if (table === 'requests' && (v.sid !== myId() || v.type === 'pw')) return E('new row violates row-level security policy');
        if (table === 'routine_logs' && v.by_id !== myId()) return E('new row violates row-level security policy');
        if (!['leaves', 'requests', 'routine_logs'].includes(table) && need && !perm(need)) return E('new row violates row-level security policy');
        const keys = pk(table), ex = op === 'upsert' ? rows.find(r => keys.every(k => String(r[k]) === String(v[k]))) : null;
        if (op === 'insert' && keys.length > 1 && rows.find(r => keys.every(k => String(r[k]) === String(v[k])))) return E('duplicate key value');
        const row = ex || { id: uid() };
        const prevStatus = ex?.status;
        Object.assign(row, v);
        if (table === 'attendance') Object.assign(row, { adj: true, adj_by: myId(), adj_at: iso() });
        if (table === 'tasks') { if (!ex) { row.created_by = myId(); row.created_at = iso(); row.notes ??= []; } if (row.status === 'review' && prevStatus !== 'review') row.review_at = iso(); if (row.status === 'done' && prevStatus !== 'done') row.done_at = iso(); if (row.status !== 'done') row.done_at = null; }
        if (table === 'leaves' && !ex) { row.created_at = iso(); row.status ??= 'pending'; if (row.status !== 'pending') { row.decided_by = myId(); row.decided_at = iso(); } }
        if (table === 'requests' && !ex) Object.assign(row, { created_at: iso(), status: 'pending', decided_by: null, decided_at: null, decide_note: '' });
        if (table === 'positions' && row.name && rows.some(r => r !== row && r.name === row.name)) return E('duplicate key value violates unique constraint "positions_name_key"');
        if (table === 'staff' && rows.some(r => r !== row && r.code === row.code)) return E('duplicate key value violates unique constraint "staff_code_key"');
        if (!ex) rows.push(row);
      }
      save(); return OK(null);
    };
    const q = {
      select() { return q; }, eq(c, v) { F.push(r => String(r[c]) === String(v)); return q; }, gte(c, v) { F.push(r => r[c] >= v); return q; }, lte(c, v) { F.push(r => r[c] <= v); return q; },
      insert(v) { op = 'insert'; vals = [].concat(v); return q; }, upsert(v) { op = 'upsert'; vals = [].concat(v); return q; }, update(v) { op = 'update'; vals = v; return q; }, delete() { op = 'delete'; return q; },
      maybeSingle() { single = true; return q; }, then(a, b) { return new Promise(r => setTimeout(() => r(run()), 40)).then(a, b); }
    };
    return q;
  }

  const rpcs = {
    is_setup: () => OK(db.staff.length > 0),
    login_email: ({ p_code }) => OK(db.staff.find(s => s.code === String(p_code).trim().toUpperCase() && s.active && s.user_id)?.login_email || null),
    my_account: () => { const s = meStaff(); return OK(s ? { id: s.id, code: s.code, name: s.name, must_change: s.must_change, active: s.active } : null); },
    password_changed: () => { const s = meStaff(); if (s) s.must_change = false; save(); return OK(null); },
    punch: ({ p_code, p_note }) => {
      const me = myId(); if (!me) return E('Bạn chưa đăng nhập hoặc chưa đổi mật khẩu lần đầu');
      const code = db.settings_private[0].punch_code; if (code && String(p_code).trim() !== code) return E('Mã chấm công không đúng');
      const d = today(), h = nowHM(), y = addD(d, -1);
      const a = db.attendance.find(r => r.staff_id === me && r.day === d);
      if (a && a.time_in && !a.time_out) { a.time_out = h; a.out_note = p_note || ''; save(); return OK({ action: 'out', day: d, time: h }); }
      const b = db.attendance.find(r => r.staff_id === me && r.day === y);
      if (b && b.time_in && !b.time_out && db.schedules.find(s => s.staff_id === me && s.day === y)?.code === 'D') { b.time_out = h; save(); return OK({ action: 'out', day: y, time: h }); }
      if (a && a.time_out) return E('Hôm nay bạn đã kết thúc ca');
      db.attendance.push({ staff_id: me, day: d, time_in: h, time_out: null, in_note: p_note || '', out_note: '', adj: false, adj_by: null, adj_at: null, adj_note: '' }); save();
      return OK({ action: 'in', day: d, time: h });
    },
    task_progress: ({ p_id, p_status, p_check, p_note }) => {
      const me = myId(), t = db.tasks.find(x => x.id === p_id); if (!t) return E('Không tìm thấy công việc');
      const mgr = perm('task'); if (!mgr && t.sid !== me) return E('Chỉ người phụ trách hoặc quản lý mới cập nhật được');
      if (p_status && p_status !== t.status) { if (!mgr && !((t.status === 'todo' && p_status === 'doing') || (t.status === 'doing' && p_status === 'review'))) return E('Bạn không đổi được sang trạng thái này'); if (p_status === 'review') t.review_at = iso(); t.status = p_status; }
      if (p_check) { if (!mgr && (p_check.length !== t.checklist.length || p_check.some((x, i) => x.t !== t.checklist[i].t))) return E('Chỉ được đánh dấu các mục có sẵn'); t.checklist = p_check.map(x => ({ t: x.t, ok: !!x.ok })); }
      if (p_note && p_note.trim()) t.notes.push({ by: me, at: iso(), t: p_note.trim() });
      save(); return OK(null);
    },
    decide_request: ({ p_id, p_ok, p_note }) => {
      const r = db.requests.find(x => x.id === p_id); if (!r) return E('Không tìm thấy yêu cầu'); if (r.status !== 'pending') return E('Yêu cầu đã được xử lý');
      if (r.type === 'pw') { if (!perm('staff')) return E('Bạn không có quyền'); if (p_ok) return E('Hãy dùng nút "Duyệt & cấp mật khẩu tạm"'); }
      else if (!perm('req')) return E('Bạn không có quyền duyệt yêu cầu');
      const me = myId();
      if (p_ok) {
        if (r.type === 'att') { let a = db.attendance.find(x => x.staff_id === r.sid && x.day === r.day); if (!a) { a = { staff_id: r.sid, day: r.day, in_note: '', out_note: '' }; db.attendance.push(a); } Object.assign(a, { time_in: r.after.in || null, time_out: r.after.out || null, adj: true, adj_by: me, adj_at: iso(), adj_note: 'Duyệt yêu cầu: ' + r.reason }); }
        if (r.type === 'shift') { let s = db.schedules.find(x => x.staff_id === r.sid && x.day === r.day); if (!s) { s = { staff_id: r.sid, day: r.day }; db.schedules.push(s); } s.code = r.after.code || ''; }
        if (r.type === 'task') { const t = db.tasks.find(x => x.id === r.task_id); if (t) { t.due = r.after.due; t.notes.push({ by: me, at: iso(), t: 'Đã duyệt gia hạn' }); } }
        if (r.type === 'info') { const s = db.staff.find(x => x.id === r.sid); Object.assign(s, { phone: r.after.phone ?? s.phone, email: r.after.email ?? s.email }); }
      }
      Object.assign(r, { status: p_ok ? 'ok' : 'no', decided_by: me, decided_at: iso(), decide_note: p_note || '' }); save(); return OK(null);
    },
    request_password_reset: ({ p_code, p_phone, p_note }) => {
      const s = db.staff.find(x => x.code === String(p_code).trim().toUpperCase() && x.active);
      const dg = v => String(v || '').replace(/\D/g, '');
      if (!s || !dg(s.phone) || dg(s.phone) !== dg(p_phone)) return OK(null);
      if (!db.requests.some(r => r.sid === s.id && r.type === 'pw' && r.status === 'pending')) db.requests.push({ id: uid(), sid: s.id, type: 'pw', day: null, task_id: null, title: '', before: {}, after: {}, reason: p_note || '', status: 'pending', created_at: iso(), decided_by: null, decided_at: null, decide_note: '' });
      save(); return OK(null);
    },
    add_staff: ({ p, p_user, p_email }) => {
      if (!perm('staff')) return E('Bạn không có quyền thêm nhân viên');
      const pp = db.positions.find(x => x.id === p.pos_id)?.perms || {};
      if (Object.values(pp).some(Boolean) && !perm('settings')) return E('Cần quyền "Cài đặt & phân quyền" để gán vị trí có quyền quản lý');
      const code = String(p.code).trim().toUpperCase(); if (db.staff.some(s => s.code === code)) return E('duplicate key value violates unique constraint "staff_code_key"');
      const id = uid();
      db.staff.push({ id, code, name: p.name, pos_id: p.pos_id || null, dept: p.dept || '', phone: p.phone || '', email: p.email || '', start_date: p.start_date || null, active: true, user_id: p_user, login_email: p_email, must_change: true, created_at: iso() });
      db.staff_private.push({ staff_id: id, salary: Number(p.salary) || 0 }); save(); return OK(id);
    },
    relink_account: ({ p_staff, p_user, p_email }) => {
      if (!perm('staff')) return E('Bạn không có quyền cấp mật khẩu'); if (p_staff === myId()) return E('Hãy tự đổi mật khẩu trong mục Tài khoản');
      const s = db.staff.find(x => x.id === p_staff); const old = s.user_id;
      Object.assign(s, { user_id: p_user, login_email: p_email, must_change: true });
      db.requests.filter(r => r.sid === p_staff && r.type === 'pw' && r.status === 'pending').forEach(r => Object.assign(r, { status: 'ok', decided_by: myId(), decided_at: iso(), decide_note: 'Đã cấp mật khẩu tạm' }));
      db.users = db.users.filter(u => u.id !== old); save(); return OK(null);
    },
    bootstrap_admin: ({ p_code, p_name, p_shop }) => {
      if (db.staff.length) return E('Hệ thống đã được thiết lập');
      let p = db.positions.find(x => x.perms?.settings); if (!p) { p = { id: uid(), name: 'Quản lý cửa hàng', perms: ALLP, ord: 1 }; db.positions.push(p); }
      const u = db.users.find(x => x.id === sesUser), id = uid();
      db.staff.push({ id, code: String(p_code).toUpperCase(), name: p_name, pos_id: p.id, dept: 'Quản lý', phone: '', email: '', start_date: today(), active: true, user_id: sesUser, login_email: u?.email, must_change: false, created_at: iso() });
      db.staff_private.push({ staff_id: id, salary: 0 }); if (p_shop) db.settings[0].shop = p_shop; save(); return OK(id);
    }
  };
  const strong = p => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);
  const delay = v => new Promise(r => setTimeout(() => r(v), 60));
  return {
    from,
    rpc: (n, a) => delay(rpcs[n] ? rpcs[n](a || {}) : E('unknown function')),
    channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
    auth: {
      getSession: async () => ({ data: { session: sesUser ? { user: { id: sesUser } } : null } }),
      getUser: async () => ({ data: { user: sesUser ? { id: sesUser, email: db.users.find(u => u.id === sesUser)?.email } : null } }),
      onAuthStateChange: cb => { listeners.push(cb); return { data: { subscription: { unsubscribe: () => listeners.splice(listeners.indexOf(cb), 1) } } }; },
      signInWithPassword: async ({ email, password }) => { const u = db.users.find(x => x.email === email && x.password === password); if (!u) return delay(E('Invalid login credentials')); setSes(u.id); return delay(OK({ session: { user: { id: u.id } } })); },
      signUp: async ({ email, password }) => { if (!strong(password)) return delay({ data: null, error: { message: 'weak_password', code: 'weak_password' } }); if (db.users.some(u => u.email === email)) return delay(E('User already registered')); const u = { id: uid(), email, password }; db.users.push(u); save(); if (!sesUser) setSes(u.id); return delay(OK({ user: { id: u.id }, session: { user: { id: u.id } } })); },
      updateUser: async ({ password }) => { const u = db.users.find(x => x.id === sesUser); if (!u) return delay(E('Not logged in')); if (u.password === password) return delay({ data: null, error: { message: 'same_password', code: 'same_password' } }); if (!strong(password)) return delay({ data: null, error: { message: 'weak_password', code: 'weak_password' } }); u.password = password; save(); return delay(OK({ user: { id: u.id } })); },
      signOut: async ({ scope } = {}) => { if (scope !== 'others') setSes(null); return { error: null }; }
    }
  };
}
export const DEMO_ACCOUNTS = [['NV001', 'Quanly@123', 'Quản lý (toàn quyền)'], ['NV002', 'Bacsi@123', 'Bác sĩ trưởng (xếp ca, giao việc)'], ['NV004', 'Nhanvien@123', 'Bác sĩ thú y (chỉ xem)'], ['NV005', 'Phongkham@1234', 'Kỹ thuật viên (mật khẩu tạm, phải đổi)']];
