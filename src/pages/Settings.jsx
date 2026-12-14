import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon } from '../ui.jsx';
import * as api from '../lib/api.js';
import { SHK, DEF, DEPTS, pwPre, pwExample, uid } from '../lib/util.js';

export default function Settings() {
  const { L, S, run, toast, setPub } = useApp(); const c = L.cfg();
  const [v, setV] = useState(() => ({ shop: c.shop, code: c.code, grace: c.grace, penalty: c.penalty, std: c.std, annual: c.annual, pwPrefix: pwPre(c.pwPrefix), pwMode: c.pwMode, shifts: JSON.parse(JSON.stringify(c.shifts)) }));
  const [rt, setRt] = useState(''), [rd, setRd] = useState(DEPTS[1]);
  const upd = p => setV(x => ({ ...x, ...p })), sh = (k, f, val) => setV(x => ({ ...x, shifts: { ...x.shifts, [k]: { ...x.shifts[k], [f]: val } } }));
  const save = () => {
    const shifts = {}; SHK.forEach(k => shifts[k] = { n: v.shifts[k].n.trim() || DEF.shifts[k].n, s: v.shifts[k].s || DEF.shifts[k].s, e: v.shifts[k].e || DEF.shifts[k].e });
    const out = { shop: v.shop.trim() || DEF.shop, code: String(v.code || '').trim(), grace: Math.max(0, Math.min(120, Number(v.grace) || 0)), penalty: Math.max(0, Number(String(v.penalty).replace(/\D/g, '')) || 0), std: Math.max(1, Math.min(31, Number(v.std) || 26)), annual: Math.max(0, Math.min(60, Number(v.annual) || 0)), pwPrefix: pwPre(v.pwPrefix), pwMode: v.pwMode === 'seq' ? 'seq' : 'rand', shifts };
    run(() => api.saveSettings(out), 'Đã lưu cài đặt', { reload: 'core' }).then(ok => ok && setPub(p => ({ ...p, shop: out.shop })));
  };
  const R = Object.entries(S.routines).map(([id, x]) => ({ id, ...x })).sort((a, b) => (a.o || 0) - (b.o || 0));
  const addRt = () => { if (!rt.trim()) return toast('Nhập tên việc'); run(() => api.saveRoutine({ id: uid(), t: rt.trim(), dept: rd, o: Math.max(0, ...R.map(r => r.o || 0)) + 1 }), 'Đã thêm', { reload: 'core' }).then(ok => ok && setRt('')); };
  return <div className="wrap"><div className="ph"><h1>Cài đặt</h1><button className="btn dark" onClick={save}>Lưu cài đặt</button></div><div className="g2">
    <div className="card f"><h2>Chấm công & lương</h2>
      <label>Tên cửa hàng<input value={v.shop} onChange={e => upd({ shop: e.target.value })} /></label>
      <label>Mã chấm công tại quầy<input value={v.code} onChange={e => upd({ code: e.target.value })} inputMode="numeric" placeholder="Để trống nếu không dùng" /></label>
      <p className="mut sm" style={{ marginTop: -6 }}>Nhân viên phải nhập mã này khi vào/ra ca. Máy chủ kiểm tra mã và ghi giờ theo đồng hồ máy chủ. Đổi mã định kỳ và chỉ dán ở quầy để hạn chế chấm công hộ.</p>
      <div className="row2"><label>Cho phép trễ (phút)<input type="number" min="0" value={v.grace} onChange={e => upd({ grace: e.target.value })} /></label><label>Phạt mỗi lần đi muộn (₫)<input inputMode="numeric" value={Number(String(v.penalty).replace(/\D/g, '') || 0).toLocaleString('vi-VN')} onChange={e => upd({ penalty: e.target.value.replace(/\D/g, '') })} /></label></div>
      <div className="row2"><label>Công chuẩn / tháng<input type="number" min="1" value={v.std} onChange={e => upd({ std: e.target.value })} /></label><label>Phép năm / người<input type="number" min="0" value={v.annual} onChange={e => upd({ annual: e.target.value })} /></label></div></div>
    <div className="card f"><h2>Mật khẩu tạm cho tài khoản</h2><p className="mut sm" style={{ marginTop: -4 }}>Dùng khi thêm nhân viên mới, khi cấp lại hoặc khi nhân viên quên mật khẩu. Lần đăng nhập đầu, nhân viên bắt buộc đổi sang mật khẩu riêng.</p>
      <label>Tiền tố<input value={v.pwPrefix} onChange={e => upd({ pwPrefix: e.target.value })} maxLength={11} autoComplete="off" /></label>
      <label>Phần số phía sau<select value={v.pwMode} onChange={e => upd({ pwMode: e.target.value })}><option value="rand">4 số ngẫu nhiên (khuyên dùng)</option><option value="seq">Số thứ tự theo mã NV</option></select></label>
      <p className="sm">Ví dụ cho nhân viên NV011: <b style={{ fontFamily: 'ui-monospace,Menlo,monospace', fontSize: 16 }}>{pwExample(v.pwPrefix, v.pwMode)}</b></p>
      <p className="mut sm">{v.pwMode === 'seq' ? 'Lưu ý: ai biết quy tắc đều đoán được mật khẩu tạm của người khác (NV011 → …@11). Hãy đưa mật khẩu ngay và nhắc nhân viên đăng nhập đổi liền.' : 'Tiền tố cố định giúp dễ đọc, dễ nhớ; 4 số ngẫu nhiên khiến người khác không đoán được.'}</p></div>
    <div className="card f"><h2>Ca làm việc</h2>{SHK.map(k => <div key={k} className="row2" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr)' }}><label>Tên ca<input value={v.shifts[k].n} onChange={e => sh(k, 'n', e.target.value)} /></label><label>Bắt đầu<input type="time" value={v.shifts[k].s} onChange={e => sh(k, 's', e.target.value)} /></label><label>Kết thúc<input type="time" value={v.shifts[k].e} onChange={e => sh(k, 'e', e.target.value)} /></label></div>)}<p className="mut sm">Giờ kết thúc nhỏ hơn giờ bắt đầu nghĩa là ca qua đêm.</p></div>
    <div className="card"><h2>Việc định kỳ hằng ngày</h2><p className="mut sm" style={{ margin: '4px 0 8px' }}>Danh sách nhân viên đánh dấu mỗi ngày (vệ sinh, tiệt trùng, kiểm kho…).</p>
      <ul className="list">{R.map(r => <li key={r.id}><span>{r.t}<small>{r.dept}</small></span><button className="ib sm" onClick={() => run(() => api.delRoutine(r.id), 'Đã xoá', { reload: 'core' })} aria-label={'Xoá ' + r.t}><Icon n="x" s={16} /></button></li>)}</ul>
      <div className="f" style={{ marginTop: 10 }}><input value={rt} onChange={e => setRt(e.target.value)} placeholder="VD: Kiểm tra nhiệt độ tủ vắc-xin" aria-label="Việc định kỳ mới" /><div className="add"><select value={rd} onChange={e => setRd(e.target.value)} aria-label="Bộ phận">{DEPTS.map(d => <option key={d}>{d}</option>)}</select><button className="btn" onClick={addRt}>Thêm</button></div></div></div>
  </div></div>;
}
