import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, Tag } from '../ui.jsx';
import * as api from '../lib/api.js';
import { today, addD, parse, fdate, fdt, WD, SHK, RT, tempPw } from '../lib/util.js';

export function reqDesc(L, r) {
  const b = r.before || {}, a = r.after || {}, dl = r.date ? `${WD[parse(r.date).getDay()]} ${fdate(r.date)} · ` : '';
  const ch = (l, x, y, k) => <span key={k}>{k ? ' · ' : ''}{l}: <s className="mut">{x || '—'}</s> → <b>{y || '—'}</b></span>;
  if (r.type === 'att') return <>{dl}{ch('Vào', b.in, a.in, 0)}{ch('Ra', b.out, a.out, 1)}</>;
  if (r.type === 'shift') return <>{dl}{ch('Ca', L.shName(b.code), L.shName(a.code), 0)}</>;
  if (r.type === 'task') return <>“{L.S.tasks[r.task]?.title || r.title}” · {ch('Hạn', fdate(b.due), fdate(a.due), 0)}</>;
  if (r.type === 'pw') return <>Báo quên mật khẩu · số điện thoại xác minh khớp hồ sơ</>;
  if (r.type === 'info') return <>{[['phone', 'SĐT'], ['email', 'Email']].filter(([k]) => (a[k] || '') !== (b[k] || '')).map(([k, l], i) => ch(l, b[k], a[k], i))}</>;
  return null;
}

function RejectModal({ r }) {
  const { L, run, closeModal } = useApp(); const [note, setNote] = useState('');
  return <Modal title="Từ chối yêu cầu" footer={<><span className="sp" /><button className="btn dark" onClick={async () => { if (await run(() => api.decideReq(r.id, false, note), 'Đã từ chối yêu cầu')) closeModal(); }}>Từ chối</button></>}>
    <div className="f"><p className="rq-d">{reqDesc(L, r)}</p><label>Lý do từ chối (gửi lại cho nhân viên)<input value={note} onChange={e => setNote(e.target.value)} placeholder="Không bắt buộc" /></label></div></Modal>;
}
export function decide(run, id, ok, openModal, L, r) {
  if (!ok) { openModal(<RejectModal r={r} />); return; }
  run(() => api.decideReq(id, true, ''), 'Đã duyệt và áp dụng thay đổi');
}

export function TempPwModal({ sid, pw }) {
  const { L, toast } = useApp();
  return <Modal title="Mật khẩu tạm">
    <p><b>{L.nm(sid)}</b> <Code c={L.cd(sid)} /></p>
    <div className="pwbox"><code>{pw}</code><button className="btn" onClick={() => navigator.clipboard.writeText(pw).then(() => toast('Đã sao chép mật khẩu tạm'), () => toast('Không sao chép được, hãy chép tay'))}><Icon n="copy" s={16} />Sao chép</button></div>
    <p className="mut sm">Mật khẩu này <b>chỉ hiện một lần</b>. Hãy đưa trực tiếp cho nhân viên. Khi đăng nhập lần đầu bằng mật khẩu này, họ sẽ phải đặt mật khẩu mới. Mật khẩu cũ (nếu có) đã hết hiệu lực.</p>
  </Modal>;
}
function PwApprove({ sid }) {
  const { L, run, openModal } = useApp(); const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); const pw = tempPw(L.cfg(), L.cd(sid)); const ok = await run(() => api.resetPassword(sid, L.cd(sid), pw), null); setBusy(false); if (ok) openModal(<TempPwModal sid={sid} pw={pw} />); };
  return <Modal title="Cấp mật khẩu tạm" footer={<><span className="sp" /><button className="btn" onClick={() => openModal(null)}>Huỷ</button><button className="btn dark" disabled={busy} onClick={go}>{busy ? 'Đang cấp…' : 'Cấp mật khẩu tạm'}</button></>}>
    <p>Cấp mật khẩu tạm mới cho <b>{L.nm(sid)}</b> <Code c={L.cd(sid)} />?</p>
    <p className="mut sm" style={{ marginTop: 8 }}>Mật khẩu hiện tại sẽ hết hiệu lực và nhân viên bị đăng xuất khỏi mọi thiết bị. Yêu cầu quên mật khẩu đang chờ (nếu có) sẽ được đóng.</p></Modal>;
}
export const openPwApprove = (openModal, sid) => openModal(<PwApprove sid={sid} />);

function ReqForm({ type, k }) {
  const { L, run, closeModal, toast } = useApp(); const t = today(), c = L.cfg(), m = L.me();
  const T = L.tasksArr().filter(x => x.sid === L.ME && x.status !== 'done');
  const [date, setDate] = useState(type === 'att' ? (k || t) : type === 'shift' ? (k || addD(t, 1)) : '');
  const a0 = type === 'att' ? (L.attOf(L.ME, date) || {}) : {};
  const [tin, setIn] = useState(a0.in || ''), [tout, setOut] = useState(a0.out || '');
  const [code, setCode] = useState('HC'), [task, setTask] = useState(k || T[0]?.id || '');
  const tk = L.S.tasks[task]; const [due, setDue] = useState(() => addD(tk?.due > t ? tk.due : t, 2));
  const [phone, setPhone] = useState(m?.phone || ''), [email, setEmail] = useState(m?.email || ''), [reason, setReason] = useState('');
  const changeDate = d => { setDate(d); if (type === 'att') { const a = L.attOf(L.ME, d) || {}; setIn(a.in || ''); setOut(a.out || ''); } };
  const send = async () => {
    const r = { sid: L.ME, type, reason: reason.trim() };
    if (type !== 'info' && !r.reason) return toast('Hãy ghi lý do');
    if (type === 'att') { if (!date || date > t) return toast('Chọn ngày không quá hôm nay'); if (!tin) return toast('Cần có giờ vào'); const a = L.attOf(L.ME, date) || {}; r.date = date; r.before = { in: a.in || '', out: a.out || '' }; r.after = { in: tin, out: tout }; if (tin === r.before.in && tout === r.before.out) return toast('Giờ đề nghị giống giờ hiện tại'); }
    if (type === 'shift') { if (!date) return toast('Chọn ngày'); r.date = date; r.before = { code: L.shiftOf(L.ME, date) }; r.after = { code }; if (code === r.before.code) return toast('Ca đề nghị giống ca hiện tại'); }
    if (type === 'task') { const x = L.S.tasks[task]; if (!x) return toast('Chọn công việc'); r.task = task; r.title = x.title; r.before = { due: x.due || '' }; r.after = { due }; if (!due || due <= r.before.due) return toast('Hạn mới phải sau hạn hiện tại'); }
    if (type === 'info') { r.before = { phone: m.phone || '', email: m.email || '' }; r.after = { phone: phone.trim(), email: email.trim() }; if (r.after.phone === r.before.phone && r.after.email === r.before.email) return toast('Thông tin chưa thay đổi'); }
    if (await run(() => api.addReq(r), 'Đã gửi yêu cầu, chờ quản lý duyệt', { reload: 'core' })) closeModal();
  };
  if (type === 'task' && !T.length) return <Modal title="Đề nghị gia hạn công việc"><p className="mut">Bạn không có việc đang mở.</p></Modal>;
  return <Modal title={'Đề nghị ' + RT[type].toLowerCase()} footer={<><span className="sp" /><button className="btn pri" onClick={send}><Icon n="send" s={18} />Gửi yêu cầu</button></>}>
    <div className="f">
      {type === 'att' && <><label>Ngày<input type="date" max={t} value={date} onChange={e => changeDate(e.target.value)} /></label><div className="row2"><label>Giờ vào đúng<input type="time" value={tin} onChange={e => setIn(e.target.value)} /></label><label>Giờ ra đúng<input type="time" value={tout} onChange={e => setOut(e.target.value)} /></label></div></>}
      {type === 'shift' && <><label>Ngày<input type="date" value={date} onChange={e => changeDate(e.target.value)} /></label><p className="mut sm">Ca hiện tại: <b>{L.shName(L.shiftOf(L.ME, date))}</b></p><label>Xin đổi sang<select value={code} onChange={e => setCode(e.target.value)}>{SHK.map(x => <option key={x} value={x}>{c.shifts[x].n} ({c.shifts[x].s}–{c.shifts[x].e})</option>)}<option value="OFF">Nghỉ ca này</option></select></label></>}
      {type === 'task' && <><label>Công việc<select value={task} onChange={e => { setTask(e.target.value); const x = L.S.tasks[e.target.value]; setDue(addD(x?.due > t ? x.due : t, 2)); }}>{T.map(x => <option key={x.id} value={x.id}>{x.title} · hạn {fdate(x.due)}</option>)}</select></label><label>Hạn mới<input type="date" min={t} value={due} onChange={e => setDue(e.target.value)} /></label></>}
      {type === 'info' && <div className="row2"><label>Số điện thoại<input inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label><label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label></div>}
      <label>Lý do{type === 'info' ? ' (không bắt buộc)' : ''}<textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder={type === 'att' ? 'VD: quên bấm ra ca, đã bàn giao lúc 20:10' : 'Nêu ngắn gọn lý do'} /></label>
      <p className="mut sm">Yêu cầu sẽ được gửi tới người có quyền duyệt.</p>
    </div></Modal>;
}
export const openReq = (openModal, type, k) => openModal(<ReqForm key={type + (k || '')} type={type} k={k} />);

function NewReq() {
  const { openModal } = useApp();
  return <Modal title="Gửi yêu cầu"><div className="pick">{[['att', 'Sửa công', 'Quên chấm công, giờ vào/ra bị sai', 'clock'], ['shift', 'Đổi ca', 'Xin đổi hoặc nghỉ một ca đã xếp', 'cal'], ['task', 'Gia hạn công việc', 'Xin lùi hạn chót việc được giao', 'task'], ['info', 'Thông tin cá nhân', 'Đổi số điện thoại, email', 'users']].map(([k, l, d, ic]) => <button key={k} onClick={() => openReq(openModal, k)}><Icon n={ic} /><span><b>{l}</b><small>{d}</small></span></button>)}</div></Modal>;
}

const rqSt = r => r.status === 'ok' ? <span className="st c-blue">Đã duyệt</span> : r.status === 'no' ? <span className="st c-red">Từ chối</span> : <span className="st c-amber">Chờ duyệt</span>;
function Item({ r, ap }) {
  const { L, run, openModal } = useApp();
  return <div className="rq"><div className="rq-h"><Tag>{RT[r.type]}</Tag>{ap && <><b>{L.nm(r.sid)}</b> <Code c={L.cd(r.sid)} /></>}<span className="mut sm">{fdt(r.at)}</span><span className="sp" />{rqSt(r)}</div>
    <div className="rq-d">{reqDesc(L, r)}</div>{r.reason && <div className="sm">Lý do: {r.reason}</div>}
    {r.status !== 'pending' && <div className="mut sm">{r.status === 'ok' ? 'Duyệt' : 'Từ chối'} bởi {L.nmc(r.dBy)} · {fdt(r.dAt)}{r.dNote ? ' · “' + r.dNote + '”' : ''}</div>}
    {r.status === 'pending' && <div className="acts">
      {ap && (r.type === 'pw' ? <button className="btn sm dark" onClick={() => openPwApprove(openModal, r.sid)}>Duyệt & cấp mật khẩu tạm</button> : <button className="btn sm dark" onClick={() => decide(run, r.id, true)}>Duyệt & áp dụng</button>)}
      {ap && <button className="btn sm" onClick={() => decide(run, r.id, false, openModal, L, r)}>Từ chối</button>}
      {r.sid === L.ME && r.type !== 'pw' && <button className="btn sm ghost" onClick={() => run(() => api.delReq(r.id), 'Đã rút yêu cầu', { reload: 'core' })}>Rút yêu cầu</button>}
    </div>}</div>;
}

export default function Requests() {
  const { L, openModal } = useApp(); const [tab, setTab] = useState('pending');
  const ap = L.can('req') || L.can('staff'), A = L.reqsArr(), mine = A.filter(r => r.sid === L.ME), pend = A.filter(r => r.status === 'pending' && L.canAp(r));
  const btn = <button className="btn pri" onClick={() => openModal(<NewReq />)}><Icon n="send" s={18} />Gửi yêu cầu</button>;
  if (!ap) return <div className="wrap"><div className="ph"><h1>Yêu cầu chỉnh sửa</h1>{btn}</div>
    <div className="card" style={{ marginBottom: 16 }}><p>Tài khoản của bạn ở chế độ <b>xem</b>. Khi cần sửa công, đổi ca, gia hạn việc hay cập nhật thông tin cá nhân, hãy gửi yêu cầu. Quản lý duyệt xong, thay đổi được áp dụng tự động.</p></div>
    <div className="card">{mine.length ? mine.map(r => <Item key={r.id} r={r} ap={false} />) : <p className="mut">Bạn chưa gửi yêu cầu nào.</p>}</div></div>;
  const list = tab === 'pending' ? pend : tab === 'mine' ? mine : A;
  return <div className="wrap"><div className="ph"><h1>Yêu cầu chỉnh sửa</h1><div className="seg">{[['pending', `Chờ duyệt (${pend.length})`], ['all', 'Tất cả'], ['mine', 'Của tôi']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>{btn}</div>
    <div className="card">{list.length ? list.map(r => <Item key={r.id} r={r} ap={L.canAp(r)} />) : <p className="mut">Không có yêu cầu nào{tab === 'pending' ? ' đang chờ' : ''}.</p>}</div></div>;
}
