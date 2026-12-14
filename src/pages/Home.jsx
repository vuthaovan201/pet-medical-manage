import { useApp } from '../store.jsx';
import { Av, Code, Clock, Tag } from '../ui.jsx';
import { PunchCard, RoutineCard, TaskRows } from './shared.jsx';
import { openTask } from './Tasks.jsx';
import { openStaff } from './Staff.jsx';
import { decide, reqDesc, openPwApprove } from './Requests.jsx';
import * as api from '../lib/api.js';
import { today, parse, fdate, fdt, WDL, toMin, nowHM, dur, short, ST, mLabel, nDays, addD } from '../lib/util.js';

function Timeline({ rows }) {
  const { L, openModal } = useApp();
  const A = 420, B = 1320, pc = m => Math.max(0, Math.min(100, (m - A) / (B - A) * 100)), n = toMin(nowHM());
  const ticks = []; for (let h = 7; h <= 21; h += 2) ticks.push(h);
  return <div className="panel">
    <div className="tl-h"><div className="mut sm">Nhân viên có ca</div><div className="tl-x">{ticks.map(h => <span key={h} style={{ left: pc(h * 60) + '%' }}>{h}h</span>)}</div></div>
    {rows.map(({ s, i }) => {
      const bars = []; let s0, e0;
      if (i.sh) { s0 = toMin(i.sh.s); e0 = toMin(i.sh.e); if (e0 <= s0) e0 += 1440; bars.push(<i key="p" className={'plan' + (i.st === 'MISS' ? ' miss' : '')} style={{ left: pc(s0) + '%', width: pc(e0) - pc(s0) + '%' }} />); if (i.late && i.a) bars.push(<i key="l" className="lt" style={{ left: pc(s0) + '%', width: pc(s0 + i.late) - pc(s0) + '%' }} />); }
      if (i.a?.in) { const a = toMin(i.a.in); let e = i.a.out ? toMin(i.a.out) : n; if (e < a) e += 1440; bars.push(<i key="a" className="act" style={{ left: pc(a) + '%', width: Math.max(.8, pc(e) - pc(a)) + '%' }} />); }
      bars.push(<i key="n" className="now" style={{ left: pc(n) + '%' }} />);
      return <div key={s.id} className="tl-r" onClick={() => L.can('staff') && openStaff(openModal, s.id)}>
        <div className="tl-n"><Av s={s} z={30} /><span><b>{short(s.name)} <Code c={s.code} /></b><small>{i.sh ? i.sh.n : 'Ngoài lịch'}{i.a?.in ? ' · vào ' + i.a.in : ''} · <span className={'c-' + (ST[i.st]?.[1] || 'mut')}>{ST[i.st]?.[0] || ''}</span></small></span></div>
        <div className="tl-t">{bars}</div></div>;
    })}
    <div className="key"><span><i style={{ background: 'var(--soft)', border: '1px dashed var(--mut)' }} />Ca theo lịch</span><span><i style={{ background: 'var(--blue)' }} />Thời gian có mặt</span><span><i style={{ background: 'var(--mag)' }} />Phần đi muộn</span><span><i style={{ width: 2, background: 'var(--mag)' }} />Bây giờ</span></div>
  </div>;
}

function TodoCard({ over, rev, pl, rows, rq }) {
  const { L, run, openModal } = useApp(); const t = today(), it = [];
  rq.forEach(r => it.push(<li key={'r' + r.id}><span><b>{L.nm(r.sid)}</b> <Code c={L.cd(r.sid)} /> đề nghị {({ att: 'sửa công', shift: 'đổi ca', task: 'gia hạn việc', info: 'đổi thông tin', pw: 'cấp lại mật khẩu' })[r.type]}<small>{reqDesc(L, r)}{r.reason ? ' · “' + r.reason + '”' : ''}</small></span><span className="acts">{r.type === 'pw' ? <button className="btn sm dark" onClick={() => openPwApprove(openModal, r.sid)}>Cấp mật khẩu tạm</button> : <button className="btn sm dark" onClick={() => decide(run, r.id, true)}>Duyệt</button>}<button className="btn sm" onClick={() => decide(run, r.id, false, openModal, L, r)}>Từ chối</button></span></li>));
  pl.forEach(l => it.push(<li key={'l' + l.id}><span><b>{L.nm(l.sid)}</b> <Code c={L.cd(l.sid)} /> xin {l.type.toLowerCase()}<small>{fdate(l.from)}{l.to !== l.from ? ' – ' + fdate(l.to) : ''} · {nDays(l)} ngày · {l.reason}</small></span><span className="acts"><button className="btn sm dark" onClick={() => run(() => api.decideLeave(l.id, 'ok'), 'Đã duyệt đơn', { reload: 'core' })}>Duyệt</button><button className="btn sm" onClick={() => run(() => api.decideLeave(l.id, 'no'), 'Đã từ chối đơn', { reload: 'core' })}>Từ chối</button></span></li>));
  rows.filter(r => r.i.st === 'MISS').forEach(({ s, i }) => it.push(<li key={'m' + s.id}><Av s={s} z={30} /><span><b>{s.name}</b> <Code c={s.code} /> chưa chấm công<small>{i.sh.n} bắt đầu {i.sh.s}{s.phone ? ' · SĐT ' + s.phone : ''}</small></span><Tag k="mag">Trễ {dur(toMin(nowHM()) - toMin(i.sh.s))}</Tag></li>));
  rev.forEach(x => it.push(<li key={'v' + x.id}><span><b>{short(L.nm(x.sid))}</b> <Code c={L.cd(x.sid)} /> gửi duyệt: {x.title}<small>{x.reviewAt ? 'Gửi lúc ' + fdt(x.reviewAt) : ''}</small></span><button className="btn sm" onClick={() => openTask(openModal, x.id)}>Xem</button></li>));
  over.forEach(x => { const n = Math.round((parse(t) - parse(x.due)) / 864e5); it.push(<li key={'o' + x.id}><span>{x.title}<small>{L.nmc(x.sid)} · hạn {fdate(x.due)}</small></span><Tag k="mag">Quá {n} ngày</Tag></li>); });
  return <div className="card"><div className="ch"><h2>Cần xử lý</h2><b className={it.length ? 'c-mag' : ''}>{it.length}</b></div>{it.length ? <ul className="list">{it}</ul> : <p className="mut">Không có việc cần xử lý.</p>}</div>;
}

function Feed() {
  const { L, S } = useApp(); const t = today(), ev = [];
  L.staffList().forEach(s => { const a = L.attOf(s.id, t); if (a?.in) { const i = L.info(s.id, t); ev.push([a.in, s.id, 'vào ca' + (i.late ? ` · muộn ${dur(i.late)}` : ''), a.inNote]); } if (a?.out) ev.push([a.out, s.id, 'kết thúc ca', a.outNote]); });
  Object.entries(S.rlog[t]?.items || {}).forEach(([rid, l]) => ev.push([l.at, l.by, 'xong: ' + (S.routines[rid]?.t || 'việc định kỳ')]));
  L.tasksArr().forEach(x => { if ((x.doneAt || '').startsWith(t)) ev.push([x.doneAt.slice(11, 16), x.sid, 'hoàn thành: ' + x.title]); if ((x.reviewAt || '').startsWith(t)) ev.push([x.reviewAt.slice(11, 16), x.sid, 'gửi duyệt: ' + x.title]); (x.notes || []).forEach(n => { if ((n.at || '').startsWith(t)) ev.push([n.at.slice(11, 16), n.by, `cập nhật “${x.title}”`, n.t]); }); });
  L.leavesArr().forEach(l => { if ((l.at || '').startsWith(t)) ev.push([l.at.slice(11, 16), l.sid, 'gửi đơn ' + l.type.toLowerCase()]); });
  L.reqsArr().forEach(r => { if ((r.at || '').startsWith(t)) ev.push([r.at.slice(11, 16), r.sid, 'gửi yêu cầu ' + ({ att: 'sửa công', shift: 'đổi ca', task: 'gia hạn việc', info: 'đổi thông tin', pw: 'cấp lại mật khẩu' })[r.type]]); });
  ev.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  return <div className="card"><div className="ch"><h2>Hoạt động hôm nay</h2><span className="mut sm">{ev.length} sự kiện</span></div>
    {ev.length ? <ul className="list feed">{ev.slice(0, 14).map((e, k) => <li key={k}><time>{e[0]}</time><span><b>{short(L.nm(e[1]))}</b> <Code c={L.cd(e[1])} /> {e[2]}{e[3] ? <small>“{e[3]}”</small> : null}</span></li>)}</ul> : <p className="mut">Chưa có hoạt động.</p>}</div>;
}

function LateCard() {
  const { L } = useApp(); const m = today().slice(0, 7);
  const R = L.staffList().map(s => ({ s, r: L.monthStats(s.id, m) })).filter(x => x.r.late || x.r.abs).sort((a, b) => b.r.late - a.r.late || b.r.abs - a.r.abs), mx = Math.max(1, ...R.map(x => x.r.late));
  return <div className="card"><div className="ch"><h2>Đi muộn & vắng · {mLabel(m)}</h2>{L.can('report') && <a href="#bao-cao" className="sm">Báo cáo</a>}</div>
    {R.length ? R.slice(0, 8).map(({ s, r }) => <div key={s.id} className="rk"><span>{short(s.name)} <Code c={s.code} /></span><div className="bar"><i style={{ width: r.late / mx * 100 + '%' }} /></div><span className="sm"><b>{r.late}</b> lần · {r.lateMin} phút{r.abs ? <> · <span className="c-red">{r.abs} vắng</span></> : null}</span></div>) : <p className="mut">Cả đội đều đúng giờ tháng này.</p>}</div>;
}

function MgrHome() {
  const { L } = useApp(); const t = today(), d = parse(t), c = L.cfg(), list = L.staffList();
  const rows = list.map(s => ({ s, i: L.info(s.id, t) })), on = rows.filter(r => r.i.sh || r.i.a?.in), cnt = k => rows.filter(r => r.i.st === k).length;
  const working = cnt('WORK'), late = rows.filter(r => r.i.late > 0).length, miss = cnt('MISS'), lv = cnt('P');
  const T = L.tasksArr(), over = L.can('task') ? T.filter(L.isOver) : [], rev = L.can('task') ? T.filter(x => x.status === 'review') : [];
  const pl = L.can('leave') ? L.leavesArr().filter(l => l.status === 'pending') : [], rq = L.reqsArr().filter(r => r.status === 'pending' && L.canAp(r));
  const title = working ? `${working} người đang làm việc` : on.length ? 'Chưa ai vào ca' : 'Hôm nay chưa xếp ca';
  const missRows = L.can('att') ? rows : [];
  return <>
    <section className="hero"><div className="wrap">
      <div className="hero-top"><div><p className="eyebrow">{WDL[d.getDay()]}, {fdate(t)}/{d.getFullYear()} · <Clock /></p><h1>{title}</h1>
        <p className="sub">{on.length} người có ca hôm nay{late ? <> · <b className="c-pink">{late} đi muộn</b></> : null}{miss ? <> · <b className="c-pink">{miss} chưa chấm công</b></> : null}</p></div>
        {c.code && L.can('att') && <div className="code-box"><small>Mã chấm công tại quầy</small><b>{c.code}</b></div>}</div>
      <div className="kpis">{[['Đang làm', working], ['Đi muộn', late], ['Chưa chấm công', miss], ['Nghỉ phép', lv], ['Việc quá hạn', over.length], ['Chờ duyệt', rev.length + pl.length + rq.length]].map(([l, v]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div>
      {on.length ? <Timeline rows={on} /> : <div className="panel"><p className="mut">Chưa xếp ca cho hôm nay. <a href="#lich-ca">Mở lịch ca</a></p></div>}
    </div></section>
    <div className="wrap g2"><TodoCard over={over} rev={rev} pl={pl} rows={missRows} rq={rq} /><RoutineCard /><Feed /><LateCard /></div>
  </>;
}

function StaffHome() {
  const { L, openModal } = useApp(); const m = L.me(), t = today(), c = L.cfg(), ms = L.monthStats(m.id, t.slice(0, 7));
  const my = L.tasksArr().filter(x => x.sid === m.id && x.status !== 'done').sort((a, b) => (a.pri || 2) - (b.pri || 2) || String(a.due || '9').localeCompare(String(b.due || '9')));
  const nx = [...Array(7)].map((_, k) => addD(t, k)).map(x => ({ x, code: L.shiftOf(m.id, x), lv: L.leaveOn(m.id, x) }));
  return <>
    <section className="hero"><div className="wrap"><p className="eyebrow">{m.code} · {L.roleOf(m)} · {m.dept}</p><h1>Chào {short(m.name)}</h1>
      <p className="sub">{my.length ? `Bạn có ${my.length} việc đang mở` : 'Không có việc đang mở'}{ms.late ? ` · ${ms.late} lần đi muộn tháng này` : ''}</p>
      <div className="panel" style={{ marginTop: 20 }}><PunchCard s={m} /></div></div></section>
    <div className="wrap g2">
      <div className="card"><div className="ch"><h2>Việc của tôi</h2><a href="#cong-viec" className="sm">Tất cả</a></div>{my.length ? <TaskRows list={my} onOpen={id => openTask(openModal, id)} /> : <p className="mut">Không có việc đang mở.</p>}</div>
      <RoutineCard />
      <div className="card"><h2>{mLabel(t.slice(0, 7))} của tôi</h2><div className="mini" style={{ marginTop: 12 }}><div><b>{ms.cong}</b><span>công</span></div><div><b>{ms.hrs.toFixed(0)}</b><span>giờ làm</span></div><div><b className={ms.late ? 'c-mag' : ''}>{ms.late}</b><span>lần đi muộn</span></div><div><b>{Math.max(0, c.annual - L.usedAnnual(m.id))}</b><span>ngày phép còn</span></div></div><a href="#cham-cong" className="sm">Xem bảng công chi tiết</a></div>
      <div className="card"><h2>Lịch ca 7 ngày tới</h2><ul className="list" style={{ marginTop: 8 }}>{nx.map(({ x, code, lv }) => { const sh = c.shifts[code]; return <li key={x}><span><b>{WDL[parse(x).getDay()]}</b> {fdate(x)}{x === t && <> <Tag>Hôm nay</Tag></>}</span><span className="sm">{lv ? <Tag k="amb">Nghỉ phép</Tag> : sh ? `${sh.n} ${sh.s}–${sh.e}` : <span className="mut">{code === 'OFF' ? 'Nghỉ' : 'Chưa xếp'}</span>}</span></li>; })}</ul></div>
    </div>
  </>;
}

export default function Home() {
  const { L } = useApp();
  if (!L.staffList().length) return <div className="wrap"><p className="mut">Đang tải dữ liệu…</p></div>;
  return L.isMgr() ? <MgrHome /> : <StaffHome />;
}
