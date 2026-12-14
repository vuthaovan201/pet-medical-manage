import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, STable } from '../ui.jsx';
import * as api from '../lib/api.js';
import { today, addD, fdate, fdt, nDays, short, LTYPES } from '../lib/util.js';

const lvSt = l => l.status === 'ok' ? <span className="st c-blue">Đã duyệt</span> : l.status === 'no' ? <span className="st c-red">Từ chối</span> : <span className="st c-amber">Chờ duyệt</span>;

function LeaveForm() {
  const { L, run, closeModal, toast } = useApp(); const mg = L.can('leave'), t = addD(today(), 1);
  const [sid, setSid] = useState(L.ME), [type, setType] = useState(LTYPES[0]), [from, setFrom] = useState(t), [to, setTo] = useState(t), [reason, setReason] = useState('');
  const save = async () => {
    if (!from || !to) return toast('Hãy điền đủ thông tin'); if (to < from) return toast('Ngày kết thúc phải sau ngày bắt đầu');
    const l = { sid: mg ? sid : L.ME, type, from, to, reason, status: mg ? 'ok' : 'pending' };
    const warn = type === 'Phép năm' && L.cfg().annual - L.usedAnnual(l.sid) < nDays(l);
    if (await run(() => api.addLeave(l), warn ? 'Đã lưu. Lưu ý: vượt số ngày phép năm còn lại' : mg ? 'Đã tạo và duyệt đơn' : 'Đã gửi đơn, chờ quản lý duyệt', { reload: 'core' })) closeModal();
  };
  return <Modal title="Đơn xin nghỉ" footer={<><span className="sp" /><button className="btn dark" onClick={save}>Gửi đơn</button></>}>
    <div className="f">
      {mg && <label>Nhân viên<select value={sid} onChange={e => setSid(e.target.value)}>{L.staffList().map(s => <option key={s.id} value={s.id}>{s.code} – {s.name}</option>)}</select></label>}
      <label>Loại nghỉ<select value={type} onChange={e => setType(e.target.value)}>{LTYPES.map(x => <option key={x}>{x}</option>)}</select></label>
      <div className="row2"><label>Từ ngày<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><label>Đến ngày<input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div>
      <label>Lý do<textarea rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="Nêu ngắn gọn lý do" /></label>
      {mg && <p className="mut sm">Đơn do người có quyền duyệt tạo sẽ được duyệt ngay.</p>}
    </div></Modal>;
}

function Table({ list, mg }) {
  const { L, run } = useApp();
  if (!list.length) return <p className="mut">Chưa có đơn nào.</p>;
  const cols = [...(mg ? ['Nhân viên'] : []), 'Loại', 'Thời gian', 'Số ngày', 'Lý do', 'Trạng thái', ''];
  return <STable cols={cols} rows={list.map(l => ({ key: l.id, cells: [
    ...(mg ? [<><b>{L.nm(l.sid)}</b> <Code c={L.cd(l.sid)} /></>] : []), l.type, fdate(l.from) + (l.to !== l.from ? ' – ' + fdate(l.to) : ''), nDays(l), l.reason,
    <>{lvSt(l)}{l.dBy && <div className="mut sm">{short(L.nm(l.dBy))} · {fdt(l.dAt)}</div>}</>,
    l.status === 'pending' ? (mg ? <><button className="btn sm dark" onClick={() => run(() => api.decideLeave(l.id, 'ok'), 'Đã duyệt đơn', { reload: 'core' })}>Duyệt</button> <button className="btn sm" onClick={() => run(() => api.decideLeave(l.id, 'no'), 'Đã từ chối đơn', { reload: 'core' })}>Từ chối</button></>
      : l.sid === L.ME ? <button className="btn sm" onClick={() => run(() => api.delLeave(l.id), 'Đã huỷ đơn', { reload: 'core' })}>Huỷ đơn</button> : null) : null] }))} />;
}

export default function Leaves() {
  const { L, openModal } = useApp(); const [tab, setTab] = useState('pending');
  const mg = L.can('leave'), c = L.cfg(), A = L.leavesArr().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const btn = <button className="btn pri" onClick={() => openModal(<LeaveForm />)}><Icon n="plus" />Tạo đơn nghỉ</button>;
  if (!mg) { const mine = A.filter(l => l.sid === L.ME), u = L.usedAnnual(L.ME);
    return <div className="wrap"><div className="ph"><h1>Nghỉ phép</h1>{btn}</div>
      <div className="mini"><div><b>{Math.max(0, c.annual - u)}/{c.annual}</b><span>ngày phép năm còn lại</span></div><div><b>{mine.filter(l => l.status === 'pending').length}</b><span>đơn chờ duyệt</span></div><div><b>{u}</b><span>ngày phép đã dùng</span></div></div>
      <div className="card"><Table list={mine} mg={false} /></div></div>; }
  const pl = A.filter(l => l.status === 'pending');
  return <div className="wrap"><div className="ph"><h1>Nghỉ phép</h1><div className="seg">{[['pending', `Chờ duyệt (${pl.length})`], ['all', 'Tất cả đơn']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>{btn}</div>
    <div className="card"><Table list={tab === 'pending' ? pl : A} mg /></div>
    <div className="card" style={{ marginTop: 16 }}><h2>Phép năm còn lại · {today().slice(0, 4)}</h2><div style={{ marginTop: 10 }}>{L.staffList().map(s => { const u = L.usedAnnual(s.id), left = Math.max(0, c.annual - u); return <div key={s.id} className="rk b"><span>{short(s.name)} <Code c={s.code} /></span><div className="bar"><i style={{ width: (c.annual ? left / c.annual * 100 : 0) + '%' }} /></div><span className="sm"><b>{left}</b>/{c.annual} ngày</span></div>; })}</div></div>
  </div>;
}
