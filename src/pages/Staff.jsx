import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, Av, StChip, STable } from '../ui.jsx';
import { openPwApprove, TempPwModal } from './Requests.jsx';
import * as api from '../lib/api.js';
import { today, addD, parse, fdate, WD, DEPTS, tempPw } from '../lib/util.js';

const nextCode = staff => { const n = Math.max(0, ...Object.values(staff).map(s => +((/^NV(\d+)$/i.exec(s.code || '') || [])[1] || 0))); return 'NV' + String(n + 1).padStart(3, '0'); };

function StaffModal({ id }) {
  const { L, S, run, openModal, closeModal, toast } = useApp();
  const s = id ? S.staff[id] : null, P = L.posArr(), t = today();
  const plain = P.filter(p => !Object.values(p.perms || {}).some(Boolean));
  const [d, setD] = useState(() => s ? { ...s } : { code: nextCode(S.staff), pos: (plain[0] || P[P.length - 1] || {}).id || '', name: '', dept: DEPTS[1], phone: '', email: '', salary: 0, start: t, active: true });
  const [busy, setBusy] = useState(false); const upd = p => setD(v => ({ ...v, ...p }));
  const save = async () => {
    const code = String(d.code || '').toUpperCase().replace(/\s+/g, ''), name = String(d.name || '').trim();
    if (!name) return toast('Hãy nhập họ tên'); if (!/^[A-Z0-9._-]{2,20}$/.test(code)) return toast('Mã nhân viên chỉ gồm chữ không dấu, số, dấu . _ - (2–20 ký tự)');
    if (Object.entries(S.staff).some(([k, v]) => k !== id && String(v.code).toUpperCase() === code)) return toast('Mã ' + code + ' đã thuộc về nhân viên khác');
    if (!d.pos) return toast('Hãy chọn vị trí');
    const dup = Object.entries(S.staff).find(([k, v]) => k !== id && String(v.name).trim().toLowerCase() === name.toLowerCase());
    const v = { ...d, code, name, salary: Number(String(d.salary).replace(/\D/g, '')) || 0 };
    setBusy(true);
    if (id) {
      const ok = await run(() => api.saveStaff(id, v, true), dup ? `Đã lưu. Lưu ý: trùng tên với ${dup[1].code}, hãy phân biệt bằng mã` : 'Đã cập nhật nhân viên', { reload: 'core' });
      setBusy(false); if (ok) closeModal(); return;
    }
    const pw = tempPw(L.cfg(), code);
    const nid = await run(() => api.addStaff({ code, name, pos_id: v.pos, dept: v.dept, phone: v.phone, email: v.email, start_date: v.start || null, salary: v.salary }, pw), dup ? `Đã thêm. Lưu ý: trùng tên với ${dup[1].code}` : 'Đã thêm nhân viên', { reload: 'core' });
    setBusy(false); if (nid) openModal(<TempPwModal sid={nid} pw={pw} />);
  };
  let prof = null;
  if (s) {
    const r = L.monthStats(id, t.slice(0, 7)), open = L.tasksArr().filter(k => k.sid === id && k.status !== 'done');
    prof = <><div className="mini"><div><b>{r.cong}</b><span>công tháng này</span></div><div><b>{r.hrs.toFixed(0)}</b><span>giờ làm</span></div><div><b className={r.late ? 'c-mag' : ''}>{r.late}</b><span>đi muộn · {r.lateMin}p</span></div><div><b>{r.abs}</b><span>vắng</span></div><div><b>{open.length}</b><span>việc đang mở</span></div></div>
      <p className="lbl">7 ngày gần nhất</p>
      <div style={{ marginBottom: 16 }}><STable cols={['Ngày', 'Ca', 'Vào – ra', 'Trạng thái']} rows={[...Array(7)].map((_, k) => addD(t, -k)).map(x => { const i = L.info(id, x); return { key: x, cells: [WD[parse(x).getDay()] + ' ' + fdate(x), i.sh ? i.sh.n : i.code === 'OFF' ? 'Nghỉ' : '—', i.a?.in ? i.a.in + ' – ' + (i.a.out || '…') : '—', <StChip i={i} />] }; })} /></div>
      <p className="lbl">Tài khoản đăng nhập</p>
      <div className="acct"><span>{s.active === false ? <span className="st c-mut">Đã nghỉ việc — không đăng nhập được</span> : s.mustChange ? <span className="st c-amber">Chờ đổi mật khẩu lần đầu</span> : <span className="st c-blue">Đang hoạt động</span>}</span>
        {id === L.ME ? <span className="mut sm">Tự đổi trong mục Tài khoản</span> : s.active !== false && <button className="btn sm" onClick={() => openPwApprove(openModal, id)}><Icon n="key" s={16} />Cấp mật khẩu tạm mới</button>}</div>
      <p className="lbl">Thông tin</p></>;
  }
  return <Modal title={s ? <>{s.name} <Code c={s.code} /></> : 'Thêm nhân viên'} footer={<><span className="sp" /><button className="btn dark" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : s ? 'Lưu' : 'Thêm & cấp mật khẩu tạm'}</button></>}>
    {prof}
    <div className="f">
      <div className="row2" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)' }}><label>Mã nhân viên<input value={d.code} onChange={e => upd({ code: e.target.value })} autoComplete="off" autoCapitalize="characters" /></label><label>Họ và tên<input value={d.name} onChange={e => upd({ name: e.target.value })} autoComplete="off" /></label></div>
      <p className="mut sm" style={{ marginTop: -6 }}>Mã là duy nhất, dùng để đăng nhập và phân biệt nhân viên trùng tên.</p>
      <div className="row2"><label>Vị trí<select value={d.pos || ''} onChange={e => upd({ pos: e.target.value })}>{!d.pos && <option value="">— Chọn vị trí —</option>}{P.map(p => <option key={p.id} value={p.id}>{p.name} · {L.permSum(p.perms)}</option>)}</select></label>
        <label>Bộ phận<select value={d.dept} onChange={e => upd({ dept: e.target.value })}>{DEPTS.map(x => <option key={x}>{x}</option>)}</select></label></div>
      <div className="row2"><label>Số điện thoại<input inputMode="tel" value={d.phone || ''} onChange={e => upd({ phone: e.target.value })} /></label><label>Email<input type="email" value={d.email || ''} onChange={e => upd({ email: e.target.value })} /></label></div>
      <div className="row2"><label>Lương cơ bản / tháng (₫)<input inputMode="numeric" value={d.salary ? Number(String(d.salary).replace(/\D/g, '')).toLocaleString('vi-VN') : ''} onChange={e => upd({ salary: e.target.value.replace(/\D/g, '') })} /></label><label>Ngày vào làm<input type="date" value={d.start || ''} onChange={e => upd({ start: e.target.value })} /></label></div>
      <p className="mut sm">Số điện thoại dùng để xác minh khi nhân viên quên mật khẩu. Quyền hạn đi theo vị trí{L.can('settings') ? <> — chỉnh ở mục <a href="#phan-quyen" onClick={() => closeModal()}>Phân quyền</a></> : ''}. Gán vị trí có quyền quản lý cần quyền “Cài đặt & phân quyền”.</p>
      {s && <label className="cb"><input type="checkbox" checked={d.active === false} onChange={e => upd({ active: !e.target.checked })} disabled={id === L.ME} /> Đã nghỉ việc (khoá đăng nhập, ẩn khỏi lịch ca và chấm công)</label>}
    </div></Modal>;
}
export const openStaff = (openModal, id) => openModal(<StaffModal key={id || 'new'} id={id} />);

export default function Staff() {
  const { L, openModal } = useApp(); const [q, setQ] = useState(''), [dept, setDept] = useState('');
  const t = today(), m = t.slice(0, 7);
  let list = L.staffList(true);
  if (q) { const s = q.toLowerCase(); list = list.filter(x => [x.code, x.name, L.roleOf(x), x.phone].join(' ').toLowerCase().includes(s)); }
  if (dept) list = list.filter(x => x.dept === dept);
  list.sort((a, b) => (a.active === false) - (b.active === false));
  return <div className="wrap">
    <div className="ph"><h1>Nhân viên <span className="mut">{L.staffList().length}</span></h1><button className="btn pri" onClick={() => openStaff(openModal, null)}><Icon n="plus" />Thêm nhân viên</button></div>
    <div className="fl"><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm theo mã NV, tên, vị trí, SĐT…" aria-label="Tìm nhân viên" /><select value={dept} onChange={e => setDept(e.target.value)} aria-label="Bộ phận"><option value="">Mọi bộ phận</option>{DEPTS.map(d => <option key={d}>{d}</option>)}</select></div>
    {list.length ? <div className="sg">{list.map(s => { const i = L.info(s.id, t), r = L.monthStats(s.id, m); return <button key={s.id} className={'sc' + (s.active === false ? ' off' : '')} onClick={() => openStaff(openModal, s.id)}>
      <span className="sc-h"><Av s={s} z={46} /><span><b>{s.name}</b><small><Code c={s.code} /> {L.roleOf(s)} · {s.dept}</small></span></span>
      <span className="sc-s">{s.active === false ? <span className="st c-mut">Đã nghỉ việc</span> : s.mustChange ? <span className="st c-amber">Chưa đổi mật khẩu lần đầu</span> : <StChip i={i} />}<span className="mut">{s.phone}</span></span>
      <span className="sc-m"><span><b>{r.cong}</b>công</span><span><b>{r.hrs.toFixed(0)}</b>giờ</span><span><b className={r.late ? 'c-mag' : ''}>{r.late}</b>đi muộn</span><span><b>{r.tAll ? r.tDone + '/' + r.tAll : '–'}</b>việc</span></span></button>; })}</div> : <p className="mut">Không tìm thấy nhân viên.</p>}
  </div>;
}
