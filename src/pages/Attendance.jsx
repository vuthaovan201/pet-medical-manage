import { useState, useEffect } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, StChip, MonthPicker, STable, Tag } from '../ui.jsx';
import { PunchCard } from './shared.jsx';
import { openReq } from './Requests.jsx';
import * as api from '../lib/api.js';
import { today, parse, fdate, fdt, WD, WDL, pad, daysIn, short, SHK, SHN } from '../lib/util.js';

function AttEdit({ sid, d }) {
  const { L, run, closeModal } = useApp(); const a = L.attOf(sid, d) || {}, code0 = L.shiftOf(sid, d), c = L.cfg();
  const [sh, setSh] = useState(code0), [tin, setIn] = useState(a.in || ''), [tout, setOut] = useState(a.out || ''), [note, setNote] = useState(a.adjNote || '');
  const save = async () => {
    if (tout && !tin) return run(async () => { throw new Error('Cần có giờ vào trước giờ ra'); });
    const ok = await run(async () => {
      if (sh !== code0) await api.setShifts([{ sid, day: d, code: sh }]);
      if (tin !== (a.in || '') || tout !== (a.out || '') || note !== (a.adjNote || '')) await api.saveAtt(sid, d, { in: tin, out: tout, adjNote: note });
    }, 'Đã lưu điều chỉnh', { reload: 'months' });
    if (ok) closeModal();
  };
  return <Modal title={<>{L.nm(sid)} <Code c={L.cd(sid)} /></>} footer={<><span className="sp" /><button className="btn dark" onClick={save}>Lưu điều chỉnh</button></>}>
    <p className="mut" style={{ marginBottom: 12 }}>Điều chỉnh công · {WDL[parse(d).getDay()]}, {fdate(d)}/{d.slice(0, 4)}</p>
    <div className="f">
      <label>Ca làm<select value={sh} onChange={e => setSh(e.target.value)}><option value="">— Không có ca —</option>{SHK.map(k => <option key={k} value={k}>{c.shifts[k].n} ({c.shifts[k].s}–{c.shifts[k].e})</option>)}<option value="OFF">Nghỉ theo lịch</option></select></label>
      <div className="row2"><label>Giờ vào<input type="time" value={tin} onChange={e => setIn(e.target.value)} /></label><label>Giờ ra<input type="time" value={tout} onChange={e => setOut(e.target.value)} /></label></div>
      <label>Lý do điều chỉnh<input value={note} onChange={e => setNote(e.target.value)} placeholder="VD: quên chấm công, đã đối chiếu camera" /></label>
      {a.inNote && <p className="mut sm">Nhân viên ghi khi vào: “{a.inNote}”</p>}{a.outNote && <p className="mut sm">Nhân viên ghi khi ra: “{a.outNote}”</p>}
      {a.adj && <p className="mut sm">Lần sửa trước: {L.nmc(a.adjBy)} · {fdt(a.adjAt)}</p>}
    </div></Modal>;
}
export const openAttEdit = (openModal, sid, d) => openModal(<AttEdit sid={sid} d={d} />);

function cellCode(i) {
  if (i.st === 'P') return ['P', 'amber']; if (i.st === 'ABS') return ['V', 'red']; if (i.st === 'NOOUT') return ['!', 'amber']; if (i.st === 'MISS') return ['?', 'mag'];
  if (i.a?.in) return i.late ? ['M', 'mag'] : ['X', 'blue']; if (i.st === 'OFF') return ['–', 'mut']; if (i.code) return [SHN[i.code]?.[0] || '', 'mut']; return ['', ''];
}

function Today() {
  const { L, openModal } = useApp(); const t = today(), rows = L.staffList().map(s => ({ s, i: L.info(s.id, t) }));
  return <div className="card"><div className="ch"><h2>Hôm nay · {fdate(t)}</h2><span className="mut sm">Bấm Sửa để điều chỉnh công</span></div>
    <STable cols={['Nhân viên', 'Ca', 'Vào', 'Ra', 'Giờ', 'Trạng thái', '']} rows={rows.map(({ s, i }) => ({ key: s.id, cells: [
      <><b>{s.name}</b> <Code c={s.code} />{i.a?.inNote && <div className="mut sm">“{i.a.inNote}”</div>}{i.a?.adj && <div className="mut sm">Đã điều chỉnh</div>}</>,
      i.sh ? i.sh.n : i.code === 'OFF' ? 'Nghỉ' : '—', i.a?.in || '—', i.a?.out || '—', i.hrs ? i.hrs.toFixed(1).replace('.', ',') : '—', <StChip i={i} />,
      <button className="btn sm" onClick={() => openAttEdit(openModal, s.id, t)}>Sửa</button>] }))} /></div>;
}

function Month({ m, setM }) {
  const { L, openModal } = useApp(); const N = daysIn(m);
  return <>
    <div className="ph" style={{ marginBottom: 12 }}><MonthPicker m={m} set={setM} /><p className="sm mut"><b className="c-blue">X</b> đủ công · <b className="c-mag">M</b> đi muộn · <b className="c-red">V</b> vắng · <b className="c-amber">P</b> nghỉ phép · <b className="c-amber">!</b> quên chấm ra · <b className="c-mag">?</b> chưa chấm hôm nay</p></div>
    <div className="sx"><table className="mx"><thead><tr><th>Nhân viên</th>{[...Array(N)].map((_, k) => { const w = parse(m + '-' + pad(k + 1)).getDay(); return <th key={k} className={w === 0 ? 'we' : ''}>{k + 1}<small>{WD[w]}</small></th>; })}<th>Công</th><th>Muộn</th><th>Vắng</th></tr></thead>
      <tbody>{L.staffList().map(s => { const r = L.monthStats(s.id, m); return <tr key={s.id}><td>{short(s.name)} <Code c={s.code} /></td>
        {[...Array(N)].map((_, k) => { const d = m + '-' + pad(k + 1), i = L.info(s.id, d), [c, col] = cellCode(i); return <td key={k}><button className={'c-' + col} onClick={() => openAttEdit(openModal, s.id, d)} title={`${s.name} ${fdate(d)}`}>{c}</button></td>; })}
        <td className="tot">{r.cong}</td><td className={'tot ' + (r.late ? 'c-mag' : '')}>{r.late}</td><td className={'tot ' + (r.abs ? 'c-red' : '')}>{r.abs}</td></tr>; })}</tbody></table></div>
  </>;
}

function MySheet({ sid, m, setM }) {
  const { L, openModal } = useApp(); const N = daysIn(m), t = today(), r = L.monthStats(sid, m), rows = [];
  for (let k = N; k >= 1; k--) { const d = m + '-' + pad(k); if (d > t) continue; const i = L.info(sid, d); if (!i.st && !i.code) continue; rows.push({ d, i }); }
  return <>
    <div className="ph" style={{ marginBottom: 12 }}><h2>Bảng công</h2><MonthPicker m={m} set={setM} /></div>
    <div className="mini"><div><b>{r.cong}</b><span>công</span></div><div><b>{r.hrs.toFixed(0)}</b><span>giờ làm</span></div><div><b className={r.late ? 'c-mag' : ''}>{r.late}</b><span>đi muộn ({r.lateMin} phút)</span></div><div><b>{r.abs}</b><span>vắng</span></div><div><b>{r.leave}</b><span>nghỉ phép</span></div></div>
    <div className="card">{rows.length ? <><p className="mut sm" style={{ marginBottom: 8 }}>Thấy sai hoặc quên chấm công? Bấm “Đề nghị sửa” ở ngày đó, quản lý duyệt xong bảng công tự cập nhật.</p>
      <STable cols={['Ngày', 'Ca', 'Vào', 'Ra', 'Giờ', 'Trạng thái', '']} rows={rows.map(({ d, i }) => ({ key: d, cells: [<b>{WD[parse(d).getDay()]} {fdate(d)}</b>, i.sh ? i.sh.n : i.code === 'OFF' ? 'Nghỉ' : '—', i.a?.in || '—', i.a?.out || '—', i.hrs ? i.hrs.toFixed(1).replace('.', ',') : '—', <><StChip i={i} />{L.pendFor('att', d) && <> <Tag k="amb">Đang chờ duyệt</Tag></>}</>, <button className="btn sm" onClick={() => openReq(openModal, 'att', d)}>Đề nghị sửa</button>] }))} /></> : <p className="mut">Chưa có dữ liệu tháng này.</p>}</div>
  </>;
}

export default function Attendance() {
  const { L, openModal, needMonths } = useApp(); const m = L.me();
  const [tab, setTab] = useState('today'), [month, setMonth] = useState(today().slice(0, 7));
  useEffect(() => { needMonths([month]); }, [month, needMonths]);
  if (!L.can('att')) return <div className="wrap"><div className="ph"><h1>Chấm công</h1><button className="btn" onClick={() => openReq(openModal, 'att', today())}><Icon n="send" s={18} />Đề nghị sửa công</button></div>
    <div className="card" style={{ marginBottom: 16 }}><PunchCard s={m} /></div><MySheet sid={m.id} m={month} setM={setMonth} /></div>;
  return <div className="wrap"><div className="ph"><h1>Chấm công</h1><div className="seg">{[['today', 'Hôm nay'], ['month', 'Bảng công tháng']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div></div>
    {tab === 'today' ? <><div className="card" style={{ marginBottom: 16 }}><PunchCard s={m} /></div><Today /></> : <Month m={month} setM={setMonth} />}</div>;
}
