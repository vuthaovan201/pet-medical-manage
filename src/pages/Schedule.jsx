import { useState, useEffect } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, Av } from '../ui.jsx';
import { openReq } from './Requests.jsx';
import * as api from '../lib/api.js';
import { today, parse, fdate, WD, WDL, addD, monday, short, SHK, SHN } from '../lib/util.js';

function CellModal({ sid, d }) {
  const { L, run, closeModal } = useApp(); const c = L.cfg(), cur = L.shiftOf(sid, d);
  const set = async code => { if (await run(() => api.setShifts([{ sid, day: d, code }]), null, { reload: 'months' })) closeModal(); };
  return <Modal title={<>{L.nm(sid)} <Code c={L.cd(sid)} /></>}>
    <p className="mut" style={{ marginBottom: 14 }}>{WDL[parse(d).getDay()]}, {fdate(d)}</p>
    <div className="shp">{SHK.map(k => <button key={k} className={'sh sh-' + k} onClick={() => set(k)} aria-pressed={cur === k} style={cur === k ? { outline: '2px solid var(--mag)' } : undefined}>{c.shifts[k].n}<small>{c.shifts[k].s}–{c.shifts[k].e}</small></button>)}
      <button className="sh sh-OFF" onClick={() => set('OFF')}>Nghỉ</button><button className="sh sh-" onClick={() => set('')}>Bỏ trống</button></div>
  </Modal>;
}

export default function Schedule() {
  const { L, run, openModal, needMonths, toast } = useApp();
  const [week, setWeek] = useState(monday(today()));
  const days = [...Array(7)].map((_, k) => addD(week, k)), t = today(), mg = L.can('sched'), c = L.cfg(), list = L.staffList();
  useEffect(() => { needMonths([week.slice(0, 7), addD(week, 6).slice(0, 7), addD(week, -7).slice(0, 7)]); }, [week, needMonths]);
  const doc = list.filter(s => /bác sĩ/i.test(L.roleOf(s)));
  const copyWeek = () => {
    const src = addD(week, -7), rows = [];
    list.forEach(s => { for (let k = 0; k < 7; k++) { const d = addD(week, k), code = L.shiftOf(s.id, addD(src, k)); if (code && !L.shiftOf(s.id, d)) rows.push({ sid: s.id, day: d, code }); } });
    if (!rows.length) { toast('Không có ô trống nào để chép'); return; }
    run(() => api.setShifts(rows), 'Đã chép lịch tuần trước', { reload: 'months' });
  };
  return <div className="wrap">
    <div className="ph"><h1>Lịch ca</h1><div className="mp"><button className="ib" onClick={() => setWeek(addD(week, -7))} aria-label="Tuần trước"><Icon n="left" /></button><b>{fdate(days[0])} – {fdate(days[6])}</b><button className="ib" onClick={() => setWeek(addD(week, 7))} aria-label="Tuần sau"><Icon n="right" /></button>{week !== monday(t) && <button className="btn sm" onClick={() => setWeek(monday(t))}>Tuần này</button>}</div></div>
    <div className="fl" style={{ alignItems: 'center' }}><p className="sm mut" style={{ flex: 1 }}>{SHK.map((k, i) => <span key={k}>{i ? ' · ' : ''}<b>{c.shifts[k].n}</b> {c.shifts[k].s}–{c.shifts[k].e}</span>)}</p>{mg && <button className="btn" onClick={copyWeek}><Icon n="copy" s={18} />Chép lịch tuần trước vào ô trống</button>}</div>
    <div className="sx"><table className="wk"><thead><tr><th></th>{days.map(d => <th key={d} className={d === t ? 'td' : ''}>{WD[parse(d).getDay()]}<small>{fdate(d)}</small></th>)}</tr></thead><tbody>
      {list.map(s => <tr key={s.id} className={s.id === L.ME ? 'me' : ''}><th><div><Av s={s} z={30} /><span><b>{short(s.name)} <Code c={s.code} /></b><small>{L.roleOf(s)}</small></span></div></th>
        {days.map(d => { const code = L.shiftOf(s.id, d), lv = L.leaveOn(s.id, d), lab = lv ? 'Phép' : code ? SHN[code] : '', cls = 'sh ' + (lv ? 'sh-P' : 'sh-' + (code || ''));
          return <td key={d}>{mg ? <button className={cls} onClick={() => openModal(<CellModal sid={s.id} d={d} />)} aria-label={`${s.name} ${fdate(d)}`}>{lab || '+'}</button>
            : s.id === L.ME ? <button className={cls} onClick={() => openReq(openModal, 'shift', d)} aria-label={'Đề nghị đổi ca ' + fdate(d)}>{lab || '–'}{L.pendFor('shift', d) ? ' •' : ''}</button>
              : <span className={cls}>{lab || '–'}</span>}</td>; })}</tr>)}
      <tr className="cov"><th>Bác sĩ trực</th>{days.map(d => { const am = doc.filter(s => !L.leaveOn(s.id, d) && ['HC', 'S'].includes(L.shiftOf(s.id, d))).length, pm = doc.filter(s => !L.leaveOn(s.id, d) && ['HC', 'C'].includes(L.shiftOf(s.id, d))).length, nt = doc.filter(s => L.shiftOf(s.id, d) === 'D').length; return <td key={d}><span className={am ? '' : 'c-mag'}>Sáng {am}</span><br /><span className={pm ? '' : 'c-mag'}>Chiều {pm}</span>{nt ? <><br />Đêm {nt}</> : null}</td>; })}</tr>
    </tbody></table></div>
    <p className="sm mut" style={{ marginTop: 10 }}>{mg ? 'Bấm vào ô để xếp ca. Dòng cuối đếm số bác sĩ có mặt mỗi buổi; số 0 được tô hồng để kịp bổ sung người.' : 'Bạn chỉ xem được lịch. Muốn đổi ca, bấm vào ô của mình (dòng tô xanh) để gửi đề nghị cho quản lý.'}</p>
  </div>;
}
