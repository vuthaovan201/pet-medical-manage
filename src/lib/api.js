// Mọi thao tác với máy chủ: đọc dữ liệu, ghi dữ liệu, đăng nhập
import { getClient, tempClient, setRemember, EMAIL_DOMAIN } from './backend.js';
import { loc, pad } from './util.js';

export class AppError extends Error {}

function msg(e) {
  const m = String(e?.message || e || '');
  const code = e?.code || '';
  if (/row-level security|permission denied|42501/i.test(m) || code === '42501') return 'Bạn không có quyền thực hiện thao tác này.';
  if (/invalid login credentials/i.test(m)) return 'Mã nhân viên hoặc mật khẩu không đúng.';
  if (/rate limit|too many/i.test(m) || code === 'over_request_rate_limit') return 'Thao tác quá nhiều lần, vui lòng đợi vài phút rồi thử lại.';
  if (/same_password|should be different/i.test(m) || code === 'same_password') return 'Mật khẩu mới phải khác mật khẩu cũ.';
  if (/weak_password|password should/i.test(m) || code === 'weak_password') return 'Mật khẩu chưa đủ mạnh theo cài đặt của máy chủ.';
  if (/failed to fetch|network|load failed/i.test(m)) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  if (/duplicate key.*code|staff_code_key/i.test(m)) return 'Mã nhân viên đã tồn tại.';
  if (/duplicate key.*positions_name/i.test(m)) return 'Tên vị trí đã tồn tại.';
  if (/email address.*invalid|email_address_invalid/i.test(m)) return 'Máy chủ từ chối địa chỉ đăng nhập nội bộ. Xem mục "Xử lý sự cố" trong HƯỚNG DẪN (biến VITE_LOGIN_EMAIL_DOMAIN).';
  if (/signups not allowed|signup_disabled/i.test(m)) return 'Supabase đang tắt đăng ký tài khoản. Bật lại "Allow new users to sign up" (xem HƯỚNG DẪN).';
  return m.replace(/^.*?ERROR:\s*/, '') || 'Đã có lỗi xảy ra.';
}
const ok = r => { if (r.error) throw new AppError(msg(r.error)); return r.data; };
const sb = async () => { const c = await getClient(); if (!c) throw new AppError('Chưa cấu hình máy chủ Supabase.'); return c; };

// ---------- Đăng nhập ----------
export async function publicSettings() { const c = await sb(); const d = ok(await c.from('settings').select('shop,pw_prefix,pw_mode').eq('id', 1).maybeSingle()); return d || {}; }
export async function isSetup() { const c = await sb(); return !!ok(await c.rpc('is_setup')); }
export async function currentSession() { const c = await sb(); const { data } = await c.auth.getSession(); return data.session; }
export async function myAccount() { const c = await sb(); return ok(await c.rpc('my_account')); }
export async function onAuth(cb) { const c = await sb(); const { data } = c.auth.onAuthStateChange((ev, s) => cb(ev, s)); return () => data.subscription.unsubscribe(); }

export async function login(code, password, remember) {
  const c = await sb(); setRemember(remember);
  const email = ok(await c.rpc('login_email', { p_code: code }));
  if (!email) throw new AppError('Mã nhân viên hoặc mật khẩu không đúng.');
  ok(await c.auth.signInWithPassword({ email, password }));
}
export async function logout() { const c = await sb(); await c.auth.signOut({ scope: 'local' }); }

export async function changePassword(newPw, currentPw) {
  const c = await sb();
  if (currentPw != null) {
    const { data } = await c.auth.getUser();
    const email = data?.user?.email; if (!email) throw new AppError('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.');
    const r = await c.auth.signInWithPassword({ email, password: currentPw });
    if (r.error) throw new AppError(/invalid login/i.test(r.error.message) ? 'Mật khẩu hiện tại không đúng.' : msg(r.error));
  }
  ok(await c.auth.updateUser({ password: newPw }));
  ok(await c.rpc('password_changed'));
  // đăng xuất các thiết bị khác
  try { await c.auth.signOut({ scope: 'others' }); } catch { /* không bắt buộc */ }
}
export async function forgotPassword(code, phone, note) { const c = await sb(); ok(await c.rpc('request_password_reset', { p_code: code, p_phone: phone, p_note: note || '' })); }

export async function setupAdmin(code, name, shop, password) {
  const c = await sb(); setRemember(false);
  const email = `${code.toLowerCase()}@${EMAIL_DOMAIN}`;
  const r = ok(await c.auth.signUp({ email, password }));
  if (!r.session) throw new AppError('Supabase đang bật "Confirm email". Hãy tắt tuỳ chọn này (xem HƯỚNG DẪN) rồi thử lại.');
  ok(await c.rpc('bootstrap_admin', { p_code: code, p_name: name, p_shop: shop || null }));
}

// Tạo tài khoản đăng nhập mới (email nội bộ, không gửi thư) bằng client tạm
async function createLogin(code, password) {
  const t = await tempClient();
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 6);
  const email = `${String(code).toLowerCase().replace(/[^a-z0-9]/g, '')}.${rand}@${EMAIL_DOMAIN}`;
  const r = ok(await t.auth.signUp({ email, password }));
  if (!r.user) throw new AppError('Không tạo được tài khoản đăng nhập.');
  if (t !== await getClient()) { try { await t.auth.signOut({ scope: 'local' }); } catch { /* bỏ qua */ } }
  return { userId: r.user.id, email };
}
export async function addStaff(p, tempPassword) {
  const c = await sb();
  const { userId, email } = await createLogin(p.code, tempPassword);
  return ok(await c.rpc('add_staff', { p, p_user: userId, p_email: email }));
}
export async function resetPassword(staffId, code, tempPassword) {
  const c = await sb();
  const { userId, email } = await createLogin(code, tempPassword);
  ok(await c.rpc('relink_account', { p_staff: staffId, p_user: userId, p_email: email }));
}

// ---------- Đọc dữ liệu ----------
const noteOut = n => ({ by: n.by, at: loc(n.at), t: n.t });
export async function loadCore(day) {
  const c = await sb();
  const q = (t, cols = '*') => c.from(t).select(cols);
  const [st, pos, set, setp, priv, rt, rl, tk, lv, rq] = await Promise.all([
    q('staff', 'id,code,name,pos_id,dept,phone,email,start_date,active,must_change'), q('positions'), q('settings').eq('id', 1).maybeSingle(),
    q('settings_private').eq('id', 1).maybeSingle(), q('staff_private'), q('routines'), q('routine_logs').eq('day', day),
    q('tasks'), q('leaves'), q('requests')
  ]);
  const salary = Object.fromEntries((ok(priv) || []).map(r => [r.staff_id, r.salary]));
  const D = { staff: {}, pos: {}, cfg: {}, routines: {}, rlog: {}, tasks: {}, leaves: {}, reqs: {} };
  for (const r of ok(st) || []) D.staff[r.id] = { code: r.code, name: r.name, pos: r.pos_id, dept: r.dept, phone: r.phone, email: r.email, start: r.start_date || '', active: r.active, mustChange: r.must_change, salary: salary[r.id] };
  for (const r of ok(pos) || []) D.pos[r.id] = { name: r.name, perms: r.perms || {}, o: r.ord };
  const s = ok(set) || {}, sp = ok(setp);
  D.cfg = { shop: s.shop, grace: s.grace, penalty: s.penalty, std: s.std, annual: s.annual, shifts: s.shifts, pwPrefix: s.pw_prefix, pwMode: s.pw_mode, code: sp?.punch_code || '' };
  for (const r of ok(rt) || []) D.routines[r.id] = { t: r.t, dept: r.dept, o: r.ord };
  D.rlog[day] = { items: Object.fromEntries((ok(rl) || []).map(r => [r.routine_id, { by: r.by_id, at: r.at }])) };
  for (const r of ok(tk) || []) D.tasks[r.id] = { title: r.title, desc: r.descr, sid: r.sid || '', dept: r.dept, pri: r.pri, due: r.due || '', status: r.status, check: r.checklist || [], notes: (r.notes || []).map(noteOut), by: r.created_by, at: loc(r.created_at), reviewAt: loc(r.review_at), doneAt: loc(r.done_at) };
  for (const r of ok(lv) || []) D.leaves[r.id] = { sid: r.sid, type: r.type, from: r.d_from, to: r.d_to, reason: r.reason, status: r.status, at: loc(r.created_at), dBy: r.decided_by, dAt: loc(r.decided_at) };
  for (const r of ok(rq) || []) D.reqs[r.id] = { sid: r.sid, type: r.type, date: r.day || '', task: r.task_id || '', title: r.title, before: r.before || {}, after: r.after || {}, reason: r.reason, status: r.status, at: loc(r.created_at), dBy: r.decided_by, dAt: loc(r.decided_at), dNote: r.decide_note };
  return D;
}
export async function loadMonths(from, to) {
  const c = await sb();
  const [a, s] = await Promise.all([
    c.from('attendance').select('*').gte('day', from).lte('day', to),
    c.from('schedules').select('*').gte('day', from).lte('day', to)
  ]);
  const att = {}, sched = {};
  for (const r of ok(a) || []) { const k = r.day.slice(0, 7) + '_' + r.staff_id; (att[k] ??= { month: r.day.slice(0, 7), sid: r.staff_id, days: {} }).days[r.day.slice(8)] = { in: r.time_in || '', out: r.time_out || '', inNote: r.in_note, outNote: r.out_note, adj: r.adj, adjBy: r.adj_by, adjAt: loc(r.adj_at), adjNote: r.adj_note }; }
  for (const r of ok(s) || []) { const k = r.day.slice(0, 7) + '_' + r.staff_id; (sched[k] ??= { month: r.day.slice(0, 7), sid: r.staff_id, days: {} }).days[r.day.slice(8)] = r.code; }
  return { att, sched };
}
export async function subscribe(cb) {
  const c = await sb();
  if (!c.channel) return () => {};
  const ch = c.channel('vet-hr').on('postgres_changes', { event: '*', schema: 'public' }, p => cb(p.table)).subscribe();
  return () => { try { c.removeChannel(ch); } catch { /* bỏ qua */ } };
}

// ---------- Ghi dữ liệu ----------
export async function punch(code, note) { const c = await sb(); return ok(await c.rpc('punch', { p_code: code || '', p_note: note || '' })); }
export async function setShifts(rows) { const c = await sb(); ok(await c.from('schedules').upsert(rows.map(r => ({ staff_id: r.sid, day: r.day, code: r.code || '' })), { onConflict: 'staff_id,day' })); }
export async function saveAtt(sid, day, v) { const c = await sb(); ok(await c.from('attendance').upsert({ staff_id: sid, day, time_in: v.in || null, time_out: v.out || null, adj_note: v.adjNote || '' }, { onConflict: 'staff_id,day' })); }
export async function saveTask(t) { const c = await sb(); ok(await c.from('tasks').upsert({ id: t.id, title: t.title, descr: t.desc || '', sid: t.sid || null, dept: t.dept || '', pri: Number(t.pri) || 2, due: t.due || null, status: t.status, checklist: (t.check || []).map(x => ({ t: x.t, ok: !!x.ok })) })); }
export async function taskProgress(id, { status = null, check = null, note = null }) { const c = await sb(); ok(await c.rpc('task_progress', { p_id: id, p_status: status, p_check: check, p_note: note })); }
export async function delTask(id) { const c = await sb(); ok(await c.from('tasks').delete().eq('id', id)); }
export async function toggleRoutine(day, rid, on, byId, at) { const c = await sb(); if (on) ok(await c.from('routine_logs').insert({ day, routine_id: rid, by_id: byId, at })); else ok(await c.from('routine_logs').delete().eq('day', day).eq('routine_id', rid)); }
export async function addLeave(l) { const c = await sb(); ok(await c.from('leaves').insert({ sid: l.sid, type: l.type, d_from: l.from, d_to: l.to, reason: l.reason || '', status: l.status || 'pending' })); }
export async function decideLeave(id, status) { const c = await sb(); ok(await c.from('leaves').update({ status }).eq('id', id)); }
export async function delLeave(id) { const c = await sb(); ok(await c.from('leaves').delete().eq('id', id)); }
export async function addReq(r) { const c = await sb(); ok(await c.from('requests').insert({ sid: r.sid, type: r.type, day: r.date || null, task_id: r.task || null, title: r.title || '', before: r.before || {}, after: r.after || {}, reason: r.reason || '' })); }
export async function delReq(id) { const c = await sb(); ok(await c.from('requests').delete().eq('id', id)); }
export async function decideReq(id, okv, note) { const c = await sb(); ok(await c.rpc('decide_request', { p_id: id, p_ok: okv, p_note: note || '' })); }
export async function saveStaff(id, d, withSalary) {
  const c = await sb();
  ok(await c.from('staff').update({ code: d.code, name: d.name, pos_id: d.pos || null, dept: d.dept, phone: d.phone || '', email: d.email || '', start_date: d.start || null, active: d.active !== false }).eq('id', id));
  if (withSalary) ok(await c.from('staff_private').upsert({ staff_id: id, salary: Number(d.salary) || 0 }));
}
export async function saveSettings(v) {
  const c = await sb();
  ok(await c.from('settings').update({ shop: v.shop, grace: v.grace, penalty: v.penalty, std: v.std, annual: v.annual, shifts: v.shifts, pw_prefix: v.pwPrefix, pw_mode: v.pwMode }).eq('id', 1));
  ok(await c.from('settings_private').update({ punch_code: v.code || '' }).eq('id', 1));
}
export async function saveRoutine(r) { const c = await sb(); ok(await c.from('routines').upsert({ id: r.id, t: r.t, dept: r.dept, ord: r.o || 0 })); }
export async function delRoutine(id) { const c = await sb(); ok(await c.from('routines').delete().eq('id', id)); }
export async function savePos(p) { const c = await sb(); ok(await c.from('positions').upsert({ id: p.id, name: p.name, perms: p.perms || {}, ord: p.o || 0 })); }
export async function delPos(id) { const c = await sb(); ok(await c.from('positions').delete().eq('id', id)); }

export const monthRange = months => { const s = [...months].sort(); const last = s[s.length - 1]; const [y, m] = last.split('-').map(Number); return [s[0] + '-01', last + '-' + pad(new Date(y, m, 0).getDate())]; };
