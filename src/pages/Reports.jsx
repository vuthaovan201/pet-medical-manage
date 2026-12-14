import { useState, useEffect } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Code, MonthPicker, STable, Modal } from '../ui.jsx';
import { today, mLabel, money, short } from '../lib/util.js';

export default function Reports() {
  const { L, needMonths, toast, openModal } = useApp(); const [m, setM] = useState(today().slice(0, 7));
  useEffect(() => { needMonths([m]); }, [m, needMonths]);
  const R = L.staffList().map(s => ({ s, r: L.monthStats(s.id, m) })), c = L.cfg();
  const T = R.reduce((a, { r }) => ({ cong: a.cong + r.cong, hrs: a.hrs + r.hrs, late: a.late + r.late, lm: a.lm + r.lateMin, abs: a.abs + r.abs, tAll: a.tAll + r.tAll, tOn: a.tOn + r.tOn, lv: a.lv + r.leave }), { cong: 0, hrs: 0, late: 0, lm: 0, abs: 0, tAll: 0, tOn: 0, lv: 0 });
  const pu = T.cong ? Math.round((T.cong - T.late) / T.cong * 100) : 0;
  const P = R.filter(x => x.r.cong).sort((a, b) => a.r.punct - b.r.punct), Q = R.filter(x => x.r.tAll).sort((a, b) => a.r.tOn / a.r.tAll - b.r.tOn / b.r.tAll), worst = P[0];
  const copy = () => {
    const h = ['Mã NV', 'Nhân viên', 'Bộ phận', 'Công', 'Giờ làm', 'Đi muộn', 'Phút muộn', 'Về sớm', 'Vắng', 'Nghỉ phép', 'Việc xong', 'Việc được giao', 'Lương tạm tính'];
    const txt = [h, ...R.map(({ s, r }) => [s.code, s.name, s.dept, r.cong, r.hrs.toFixed(1), r.late, r.lateMin, r.early, r.abs, r.leave, r.tDone, r.tAll, Math.round(r.pay)])].map(a => a.join('\t')).join('\n');
    navigator.clipboard.writeText(txt).then(() => toast('Đã sao chép — dán vào Excel hoặc Google Sheets'), () => openModal(<Modal title="Sao chép bảng"><p className="mut sm" style={{ marginBottom: 8 }}>Chọn tất cả và sao chép:</p><textarea rows={10} readOnly value={txt} /></Modal>));
  };
  return <>
    <section className="hero"><div className="wrap"><div className="hero-top"><div><p className="eyebrow">Báo cáo nhân sự · {mLabel(m)}</p><h1>{T.cong ? `Đúng giờ ${pu}% số buổi làm` : 'Chưa có dữ liệu chấm công'}</h1>
      <p className="sub">{T.late} lượt đi muộn, tổng {T.lm} phút{T.abs ? ` · ${T.abs} buổi vắng không phép` : ''}{worst && worst.r.late ? <> · cần nhắc nhở nhiều nhất: <b className="c-pink">{L.nmc(worst.s.id)}</b></> : null}</p></div><MonthPicker m={m} set={setM} /></div>
      <div className="kpis">{[['Ngày công', T.cong], ['Giờ làm', T.hrs.toFixed(0)], ['Đi muộn', T.late], ['Vắng', T.abs], ['Ngày nghỉ phép', T.lv], ['Việc xong đúng hạn', T.tAll ? T.tOn + '/' + T.tAll : '–']].map(([l, v]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div></div></section>
    <div className="wrap"><div className="g2">
      <div className="card"><h2>Tỉ lệ đúng giờ theo nhân viên</h2><p className="mut sm" style={{ margin: '4px 0 10px' }}>Xếp từ thấp đến cao</p>{P.length ? P.map(({ s, r }) => <div key={s.id} className="rk b"><span>{short(s.name)} <Code c={s.code} /></span><div className="bar"><i style={{ width: r.punct + '%', ...(r.punct < 85 ? { background: 'var(--mag)' } : {}) }} /></div><span className="sm"><b>{r.punct}%</b> · {r.late} muộn</span></div>) : <p className="mut">Chưa có dữ liệu.</p>}</div>
      <div className="card"><h2>Việc hoàn thành đúng hạn</h2><p className="mut sm" style={{ margin: '4px 0 10px' }}>Tính theo hạn chót trong tháng</p>{Q.length ? Q.map(({ s, r }) => <div key={s.id} className="rk b"><span>{short(s.name)} <Code c={s.code} /></span><div className="bar"><i style={{ width: r.tOn / r.tAll * 100 + '%' }} /></div><span className="sm"><b>{r.tOn}/{r.tAll}</b> việc</span></div>) : <p className="mut">Chưa có công việc có hạn trong tháng.</p>}</div></div>
      <div className="card" style={{ marginTop: 16 }}><div className="ch"><h2>Bảng tổng hợp</h2><button className="btn sm" onClick={copy}><Icon n="copy" s={16} />Sao chép bảng (dán vào Excel)</button></div>
        <div className="scroll"><STable cols={['Nhân viên', 'Công', 'Giờ làm', 'Đi muộn', 'Phút muộn', 'Về sớm', 'Vắng', 'Nghỉ phép', 'Việc xong', 'Lương tạm tính']} rows={R.map(({ s, r }) => ({ key: s.id, cells: [<><b>{s.name}</b> <Code c={s.code} /></>, r.cong, r.hrs.toFixed(1).replace('.', ','), <span className={r.late ? 'c-mag' : ''}>{r.late}</span>, r.lateMin, r.early, <span className={r.abs ? 'c-red' : ''}>{r.abs}</span>, r.leave, r.tAll ? r.tDone + '/' + r.tAll : '–', <b>{s.salary == null ? '—' : money(r.pay)}</b>] }))} /></div>
        <p className="mut sm" style={{ marginTop: 10 }}>Lương tạm tính = lương cơ bản ÷ {c.std} công chuẩn × (ngày công + ngày phép năm) − {money(c.penalty)} mỗi lần đi muộn. Chỉnh mức phạt và công chuẩn trong Cài đặt.</p></div>
    </div>
  </>;
}
