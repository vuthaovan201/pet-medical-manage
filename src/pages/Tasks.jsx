import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, Av, Tag } from '../ui.jsx';
import { RoutineCard } from './shared.jsx';
import { openReq } from './Requests.jsx';
import * as api from '../lib/api.js';
import { today, fdate, fdt, uid, short, DEPTS, COLS } from '../lib/util.js';

function TaskModal({ id }) {
  const { L, S, run, closeModal, openModal } = useApp();
  const x0 = id ? S.tasks[id] : null, mg = L.can('task');
  const [d, setD] = useState(() => x0 ? JSON.parse(JSON.stringify({ id, ...x0 })) : { id: uid(), title: '', desc: '', sid: '', dept: L.me()?.dept || DEPTS[1], pri: 2, due: today(), status: 'todo', check: [], notes: [], _new: true });
  const [newC, setNewC] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const live = id ? S.tasks[id] : null; // dữ liệu mới nhất từ máy chủ (trao đổi, trạng thái)
  const mine = live?.sid === L.ME, dis = !mg;
  const upd = p => setD(v => ({ ...v, ...p }));
  const wrap = async (fn, msg, close) => { setBusy(true); const ok = await run(fn, msg, { reload: 'core' }); setBusy(false); if (ok && close) closeModal(); return ok; };
  const save = st => { if (!d.title.trim()) { run(async () => { throw new Error('Hãy nhập tên công việc'); }); return; } wrap(() => api.saveTask({ ...d, title: d.title.trim(), status: st || d.status }), d._new ? 'Đã giao việc' : 'Đã lưu công việc', true); };
  const prog = (p, msg, close) => wrap(() => api.taskProgress(id, p), msg, close);
  const toggleCk = k => {
    const check = d.check.map((c, i) => i === k ? { ...c, ok: !c.ok } : c);
    if (mg) { upd({ check }); return; }
    if (!mine) return;
    upd({ check }); prog({ check });
  };
  const sendNote = async () => { if (!note.trim() || d._new) return; if (await prog({ note: note.trim() })) setNote(''); };
  const dn = d.check.filter(c => c.ok).length, status = live?.status || d.status;
  let sb = null;
  if (!d._new && (mg || mine)) {
    if (status === 'todo') sb = <button className="btn pri" disabled={busy} onClick={() => mg ? save('doing') : prog({ status: 'doing' }, 'Đã bắt đầu', true)}>Bắt đầu làm</button>;
    if (status === 'doing') sb = <><button className="btn pri" disabled={busy} onClick={() => mg ? save('review') : prog({ status: 'review' }, 'Đã gửi quản lý duyệt', true)}>Gửi duyệt</button>{mg && <button className="btn" disabled={busy} onClick={() => save('done')}>Hoàn thành</button>}</>;
    if (status === 'review') sb = mg ? <><button className="btn pri" disabled={busy} onClick={() => save('done')}>Duyệt hoàn thành</button><button className="btn" disabled={busy} onClick={() => save('doing')}>Trả lại</button></> : <Tag k="amb">Đang chờ quản lý duyệt</Tag>;
    if (status === 'done') sb = mg ? <button className="btn" disabled={busy} onClick={() => save('doing')}>Mở lại</button> : <Tag>Đã hoàn thành</Tag>;
  }
  return <Modal title={d._new ? 'Giao việc mới' : 'Chi tiết công việc'} footer={<>{sb}<span className="sp" />
    {mg && !d._new && <button className="btn ghost" disabled={busy} onClick={() => wrap(() => api.delTask(id), 'Đã xoá công việc', true)}>Xoá</button>}
    {!mg && mine && status !== 'done' && <button className="btn" onClick={() => openReq(openModal, 'task', id)}><Icon n="send" s={18} />Đề nghị gia hạn</button>}
    {mg && <button className="btn dark" disabled={busy} onClick={() => save()}>{d._new ? 'Giao việc' : 'Lưu thay đổi'}</button>}</>}>
    <div className="f">
      {!mg && !d._new && <p className="mut sm">{mine ? 'Bạn cập nhật tiến độ, đánh dấu danh sách kiểm và trao đổi. Muốn đổi hạn chót, hãy gửi đề nghị gia hạn.' : 'Bạn chỉ xem được công việc này.'}{L.pendFor('task', id) && <> <Tag k="amb">Có đề nghị gia hạn đang chờ duyệt</Tag></>}</p>}
      <label>Tên công việc<input value={d.title} disabled={dis} onChange={e => upd({ title: e.target.value })} placeholder="VD: Kiểm kê kho thức ăn hạt" /></label>
      <label>Mô tả<textarea rows={2} value={d.desc} disabled={dis} onChange={e => upd({ desc: e.target.value })} /></label>
      <div className="row2"><label>Người phụ trách<select value={d.sid || ''} disabled={dis} onChange={e => upd({ sid: e.target.value })}><option value="">— Chưa giao —</option>{L.staffList().map(s => <option key={s.id} value={s.id}>{s.code} – {s.name}</option>)}</select></label>
        <label>Bộ phận<select value={d.dept} disabled={dis} onChange={e => upd({ dept: e.target.value })}>{DEPTS.map(x => <option key={x}>{x}</option>)}</select></label></div>
      <div className="row2"><label>Mức ưu tiên<select value={d.pri} disabled={dis} onChange={e => upd({ pri: Number(e.target.value) })}><option value={1}>Gấp</option><option value={2}>Bình thường</option><option value={3}>Thấp</option></select></label>
        <label>Hạn chót<input type="date" value={d.due || ''} disabled={dis} onChange={e => upd({ due: e.target.value })} /></label></div>
      <div><p className="lbl">Danh sách kiểm {d.check.length ? `(${dn}/${d.check.length})` : ''}</p>
        <ul className="cl">{d.check.map((c, k) => <li key={k}><button className={'ck' + (c.ok ? ' on' : '')} onClick={() => toggleCk(k)} aria-pressed={!!c.ok} aria-label={c.t} disabled={!mg && !mine}>{c.ok && <Icon n="check" s={16} />}</button><span>{c.t}</span>{mg && <button className="ib sm" onClick={() => upd({ check: d.check.filter((_, i) => i !== k) })} aria-label="Xoá mục"><Icon n="x" s={16} /></button>}</li>)}</ul>
        {mg && <div className="add"><input value={newC} onChange={e => setNewC(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && newC.trim()) { e.preventDefault(); upd({ check: [...d.check, { t: newC.trim(), ok: false }] }); setNewC(''); } }} placeholder="Thêm mục kiểm…" /><button className="btn" onClick={() => { if (newC.trim()) { upd({ check: [...d.check, { t: newC.trim(), ok: false }] }); setNewC(''); } }}>Thêm</button></div>}
      </div>
      {!d._new && <div><p className="lbl">Trao đổi & báo cáo tiến độ</p>
        <ul className="notes">{(live?.notes || []).map((n, k) => <li key={k}><b>{L.nm(n.by)}</b> <Code c={L.cd(n.by)} /> <span className="mut sm">{fdt(n.at)}</span><p>{n.t}</p></li>)}{!(live?.notes || []).length && <li className="mut">Chưa có trao đổi.</li>}</ul>
        {(mg || mine) && <div className="add"><input value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); sendNote(); } }} placeholder="Viết cập nhật…" /><button className="btn" disabled={busy} onClick={sendNote}>Gửi</button></div>}</div>}
      {!d._new && <p className="mut sm">Tạo bởi {L.nmc(live?.by)} · {fdt(live?.at)}{live?.doneAt ? ' · hoàn thành ' + fdt(live.doneAt) : ''}</p>}
    </div></Modal>;
}
export const openTask = (openModal, id) => openModal(<TaskModal key={id || 'new'} id={id} />);

function Card({ x }) {
  const { L, S, openModal } = useApp(); const s = S.staff[x.sid], ck = x.check || [], dn = ck.filter(c => c.ok).length, od = L.isOver(x);
  return <button className="tk" onClick={() => openTask(openModal, x.id)}>{x.pri == 1 && <span><Tag k="mag">Gấp</Tag></span>}<b>{x.title}</b>
    <span className="tm">{s ? <><Av s={{ id: x.sid, ...s }} z={24} /><span>{short(s.name)} <Code c={s.code} /></span></> : <span className="mut">Chưa giao</span>}
      {x.due && <span className={od ? 'c-mag' : 'mut'}>{od ? 'Quá hạn · ' : ''}{fdate(x.due)}</span>}{ck.length > 0 && <span className="mut">{dn}/{ck.length} mục</span>}{(x.notes || []).length > 0 && <span className="mut">{x.notes.length} trao đổi</span>}</span></button>;
}

export default function Tasks() {
  const { L, openModal } = useApp();
  const [q, setQ] = useState(''), [who, setWho] = useState(''), [dept, setDept] = useState('');
  let T = L.tasksArr();
  if (q) { const s = q.toLowerCase(); T = T.filter(x => (x.title + ' ' + (x.desc || '')).toLowerCase().includes(s)); }
  if (who) T = T.filter(x => x.sid === (who === 'me' ? L.ME : who));
  if (dept) T = T.filter(x => x.dept === dept);
  T.sort((a, b) => (a.pri || 2) - (b.pri || 2) || String(a.due || '9').localeCompare(String(b.due || '9')));
  return <div className="wrap">
    <div className="ph"><h1>Công việc</h1>{L.can('task') && <button className="btn pri" onClick={() => openTask(openModal, null)}><Icon n="plus" />Giao việc</button>}</div>
    <div className="fl"><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm công việc…" aria-label="Tìm công việc" />
      <select value={who} onChange={e => setWho(e.target.value)} aria-label="Người phụ trách"><option value="">Mọi người</option><option value="me">Việc của tôi</option>{L.staffList().map(s => <option key={s.id} value={s.id}>{s.code} – {s.name}</option>)}</select>
      <select value={dept} onChange={e => setDept(e.target.value)} aria-label="Bộ phận"><option value="">Mọi bộ phận</option>{DEPTS.map(d => <option key={d}>{d}</option>)}</select></div>
    <div className="jump">{COLS.map(([k, l]) => <button key={k} onClick={() => document.getElementById('col-' + k)?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })}>{l} <b>{T.filter(x => x.status === k).length}</b></button>)}</div>
    <div className="board">{COLS.map(([k, l]) => { const C = T.filter(x => x.status === k); if (k === 'done') C.sort((a, b) => String(b.doneAt || '').localeCompare(String(a.doneAt || ''))); return <section key={k} className="col4" id={'col-' + k}><h3>{l}<span>{C.length}</span></h3>{C.slice(0, k === 'done' ? 15 : 300).map(x => <Card key={x.id} x={x} />)}{!C.length && <p className="mut sm" style={{ padding: 4 }}>Trống</p>}</section>; })}</div>
    <div className="g2" style={{ marginTop: 16 }}><RoutineCard /></div>
  </div>;
}
