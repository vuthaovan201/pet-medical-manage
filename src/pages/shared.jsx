import { useState } from 'react';
import { useApp } from '../store.jsx';
import { Icon, Modal, Code, Clock, Tag } from '../ui.jsx';
import * as api from '../lib/api.js';
import { today, parse, fdate, WDL, toMin, nowHM, dur, short, COLS } from '../lib/util.js';

function PunchModal({ sid }) {
  const { L, run, closeModal } = useApp(); const c = L.cfg(), t = today(), op = L.openRec(sid), i = L.info(sid, t), n = toMin(nowHM());
  const [code, setCode] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  let warn = '';
  if (!op && i.sh) { const s0 = toMin(i.sh.s); if (n - s0 > c.grace) warn = `Bạn đang vào muộn ${dur(n - s0)} so với giờ bắt đầu ${i.sh.s}.`; }
  if (op) { const oi = L.info(sid, op); if (oi.sh) { const s0 = toMin(oi.sh.s); let e0 = toMin(oi.sh.e); if (e0 <= s0) e0 += 1440; const nn = op < t ? n + 1440 : n; if (e0 - nn > c.grace) warn = `Bạn đang về sớm ${dur(e0 - nn)} so với giờ kết thúc ${oi.sh.e}.`; } }
  const go = async () => { setBusy(true); const r = await run(() => api.punch(code, note), r => (r.action === 'out' ? 'Đã ra ca lúc ' : 'Đã vào ca lúc ') + r.time, { reload: 'months' }); setBusy(false); if (r) closeModal(); };
  return <Modal title={op ? 'Kết thúc ca' : 'Vào ca'} footer={<><span className="sp" /><button className="btn pri" disabled={busy} onClick={go}>{busy ? 'Đang ghi…' : 'Xác nhận ' + (op ? 'ra ca' : 'vào ca')}</button></>}>
    <div className="f"><div><div className="big"><Clock /></div><p>{L.nmc(sid)} · {i.sh ? `${i.sh.n} ${i.sh.s}–${i.sh.e}` : 'Không có ca theo lịch'}</p><p className="mut sm">Giờ chấm công được lấy theo đồng hồ máy chủ.</p></div>
      {warn && <p className="warn">{warn}</p>}
      <label>Mã chấm công tại quầy<input value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="Để trống nếu cửa hàng không dùng mã" /></label>
      <label>Ghi chú{warn ? ' (lý do)' : ''}<input value={note} onChange={e => setNote(e.target.value)} placeholder={warn ? 'VD: kẹt xe, đã báo quản lý' : 'Không bắt buộc'} /></label>
    </div></Modal>;
}

export function PunchCard({ s }) {
  const { L, openModal } = useApp(); if (!s) return null;
  const t = today(), d = parse(t), i = L.info(s.id, t), op = L.openRec(s.id), oi = op && op !== t ? L.info(s.id, op) : i;
  return <div className="punch"><div>
    <p className="mut">{WDL[d.getDay()]}, {fdate(t)}/{d.getFullYear()}</p><div className="big"><Clock /></div>
    <p><b>{i.sh ? `${i.sh.n} · ${i.sh.s}–${i.sh.e}` : i.st === 'P' ? 'Hôm nay bạn nghỉ phép' : 'Hôm nay không có ca'}</b></p>
    {oi.a?.in && <p className="mut">Vào {oi.a.in}{oi.a.out ? ' · Ra ' + oi.a.out : ''}{oi.late ? <> · <span className="c-mag">muộn {dur(oi.late)}</span></> : null}{op && op !== t ? ' (ca đêm qua)' : ''}</p>}
  </div>
    {i.a?.out && !op ? <div className="done">Đã xong ca · {i.hrs.toFixed(1).replace('.', ',')} giờ</div>
      : <button className={'punch-b' + (op ? ' out' : '')} onClick={() => openModal(<PunchModal sid={s.id} />)}><Icon n={op ? 'check' : 'clock'} s={30} />{op ? 'Kết thúc ca' : 'Vào ca'}</button>}
  </div>;
}

export function RoutineCard() {
  const { L, S, run, toast } = useApp(); const t = today(), log = S.rlog[t]?.items || {};
  const R = Object.entries(S.routines).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.o || 0) - (b.o || 0));
  if (!R.length) return <div className="card"><h2>Việc định kỳ hôm nay</h2><p className="mut" style={{ marginTop: 8 }}>Chưa có việc định kỳ.{L.can('settings') ? ' Thêm trong Cài đặt.' : ''}</p></div>;
  const myD = L.me()?.dept, list = L.isMgr() ? R : [...R.filter(r => r.dept === myD), ...R.filter(r => r.dept !== myD)], done = R.filter(r => log[r.id]).length;
  const toggle = r => { const l = log[r.id]; if (l && !L.isMgr() && l.by !== L.ME) { toast('Chỉ người đã đánh dấu hoặc quản lý mới bỏ được'); return; } run(() => api.toggleRoutine(t, r.id, !l, L.ME, nowHM()), null, { reload: 'core' }); };
  return <div className="card"><div className="ch"><h2>Việc định kỳ hôm nay</h2><b className={done === R.length ? 'c-blue' : ''}>{done}/{R.length}</b></div><div className="bar"><i style={{ width: done / R.length * 100 + '%' }} /></div>
    <ul className="list" style={{ marginTop: 8 }}>{list.map(r => { const l = log[r.id]; return <li key={r.id}><button className={'ck' + (l ? ' on' : '')} onClick={() => toggle(r)} aria-pressed={!!l} aria-label={'Đánh dấu ' + r.t}>{l && <Icon n="check" s={16} />}</button><span><span>{r.t}</span><small>{r.dept}{l ? <> · {short(L.nm(l.by))} <Code c={L.cd(l.by)} /> lúc {l.at}</> : null}</small></span></li>; })}</ul></div>;
}

export function TaskRows({ list, onOpen }) {
  const { L } = useApp();
  return <ul className="list">{list.map(x => <li key={x.id}><span><a href="#cong-viec" onClick={e => { e.preventDefault(); onOpen(x.id); }} style={{ textDecoration: 'none', fontWeight: 600 }}>{x.title}</a><small>{COLS.find(c => c[0] === x.status)?.[1]}{x.due ? ' · hạn ' + fdate(x.due) : ''}</small></span>{x.pri == 1 && <Tag k="mag">Gấp</Tag>}{L.isOver(x) && <Tag k="mag">Quá hạn</Tag>}</li>)}</ul>;
}
