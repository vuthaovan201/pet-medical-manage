import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal } from '../ui.jsx';
import * as api from '../lib/api.js';
import { PERMS, ALL, uid } from '../lib/util.js';

function PosEdit({ id }) {
  const { L, S, run, closeModal } = useApp(); const p = S.pos[id], n = L.staffList(true).filter(s => s.pos === id).length; const [name, setName] = useState(p.name);
  return <Modal title="Vị trí" footer={<>{!n && <button className="btn ghost" onClick={async () => { if (await run(() => api.delPos(id), 'Đã xoá vị trí', { reload: 'core' })) closeModal(); }}>Xoá vị trí</button>}<span className="sp" /><button className="btn dark" onClick={async () => { if (!name.trim()) return; if (await run(() => api.savePos({ id, ...p, name: name.trim() }), 'Đã đổi tên', { reload: 'core' })) closeModal(); }}>Lưu</button></>}>
    <div className="f"><label>Tên vị trí<input value={name} onChange={e => setName(e.target.value)} /></label><p className="mut sm">{n ? `${n} người đang giữ vị trí này. Chuyển họ sang vị trí khác trước khi xoá.` : 'Chưa có ai giữ vị trí này.'}</p></div></Modal>;
}

export default function Permissions() {
  const { L, run, toast, openModal } = useApp(); const P = L.posArr(), list = L.staffList();
  const [nn, setNn] = useState(''), [pre, setPre] = useState('none');
  const cnt = pid => list.filter(s => s.pos === pid);
  const setPerms = (p, perms) => { if (!L.keepAdmin(p.id, perms)) { toast('Cần ít nhất một vị trí có người giữ quyền Cài đặt & phân quyền'); return; } run(() => api.savePos({ ...p, perms }), null, { reload: 'core' }); };
  const add = () => { const n = nn.trim(); if (!n) return toast('Nhập tên vị trí'); if (P.some(p => p.name.toLowerCase() === n.toLowerCase())) return toast('Vị trí này đã có'); run(() => api.savePos({ id: uid(), name: n, perms: pre === 'all' ? { ...ALL } : {}, o: Math.max(0, ...P.map(p => p.o || 0)) + 1 }), 'Đã thêm vị trí', { reload: 'core' }).then(ok => ok && setNn('')); };
  return <div className="wrap"><div className="ph"><h1>Phân quyền</h1></div>
    <div className="card" style={{ marginBottom: 16 }}><p>Mỗi vị trí có một bộ quyền; nhân viên nhận quyền theo vị trí được gán trong hồ sơ. Vị trí không có quyền nào chỉ được <b>xem</b> dữ liệu của mình, lịch ca, công việc và <b>gửi yêu cầu chỉnh sửa</b>. Mọi quyền đều được máy chủ kiểm tra, không chỉ ẩn trên giao diện.</p></div>
    {P.length ? <div className="sx"><table className="pm"><thead><tr><th style={{ textAlign: 'left' }}>Vị trí</th>{PERMS.map(([k, l, d]) => <th key={k} title={d}>{l}</th>)}<th></th></tr></thead><tbody>
      {P.map(p => { const n = cnt(p.id); return <tr key={p.id}><th><b>{p.name}</b><small>{n.length} người · {L.permSum(p.perms)}</small><span style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}><button className="btn sm" onClick={() => setPerms(p, { ...ALL })}>Toàn quyền</button><button className="btn sm" onClick={() => setPerms(p, {})}>Chỉ xem</button></span></th>
        {PERMS.map(([k, l]) => { const on = !!p.perms?.[k]; return <td key={k}><button className={'ck' + (on ? ' on' : '')} onClick={() => setPerms(p, { ...(p.perms || {}), [k]: !on })} aria-pressed={on} aria-label={`${p.name}: ${l}`}>{on && <Icon n="check" s={16} />}</button></td>; })}
        <td><button className="ib sm" onClick={() => openModal(<PosEdit id={p.id} />)} aria-label={'Sửa ' + p.name}><Icon n="gear" s={16} /></button></td></tr>; })}
    </tbody></table></div> : <div className="card"><p className="mut">Chưa có vị trí nào.</p></div>}
    <div className="g2" style={{ marginTop: 16 }}>
      <div className="card f"><h2>Thêm vị trí</h2><label>Tên vị trí<input value={nn} onChange={e => setNn(e.target.value)} placeholder="VD: Trưởng ca cửa hàng" /></label><label>Quyền ban đầu<select value={pre} onChange={e => setPre(e.target.value)}><option value="none">Nhân viên – chỉ xem & gửi yêu cầu</option><option value="all">Quản lý – toàn quyền</option></select></label><div><button className="btn dark" onClick={add}>Thêm vị trí</button></div></div>
      <div className="card"><h2>Ý nghĩa từng quyền</h2><ul className="list" style={{ marginTop: 8 }}>{PERMS.map(([k, l, d]) => <li key={k}><span><b>{l}</b><small>{d}</small></span></li>)}</ul></div>
      <div className="card"><h2>Ai đang giữ vị trí nào</h2><ul className="list" style={{ marginTop: 8 }}>{P.map(p => <li key={p.id}><span><b>{p.name}</b><small>{cnt(p.id).map(s => s.name + ' ' + s.code).join(', ') || 'Chưa có ai'}</small></span></li>)}</ul></div>
    </div></div>;
}
