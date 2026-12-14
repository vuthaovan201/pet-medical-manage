import { useEffect, useState } from 'react';
import { useApp } from './store.jsx';
import { ini, hue, ST, dur, PWR, nowHM, mLabel } from './lib/util.js';

const I = { eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6', logout: 'M9 21H5V3h4 M16 17l5-5-5-5 M21 12H9', lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4', inbox: 'M3 13h5l2 3h4l2-3h5 M5 5h14l2 8v6H3v-6z', key: 'M15 7a4 4 0 1 0-3.9 4.9L4 19v2h3l1-1v-2h2v-2h2l1.9-1.9A4 4 0 0 0 15 7z M16 6h.01', send: 'M22 2 11 13 M22 2l-7 20-4-9-9-4z', home: 'M3 10.5 12 3l9 7.5V21H3z M9 21v-6h6v6', clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 7v5l3 2', cal: 'M4 5h16v16H4z M4 10h16 M9 3v4 M15 3v4', task: 'M4 4h16v16H4z M8 12l3 3 5-6', leave: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7 M9 17h5', users: 'M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M2 21c0-4 3-6 7-6s7 2 7 6 M16 3.5a4 4 0 0 1 0 7.5 M18 15c2.5.5 4 2.5 4 6', chart: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2', gear: 'M12 15a3 3 0 1 0 0-6a3 3 0 1 0 0 6 M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z', more: 'M5 12h.01 M12 12h.01 M19 12h.01', plus: 'M12 5v14 M5 12h14', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', x: 'M6 6l12 12 M18 6 6 18', check: 'M5 12l5 5 9-10', copy: 'M9 9h11v11H9z M5 15H4V4h11v1' };
export const Icon = ({ n, s = 20 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === 'more' ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>;
export const Paw = ({ s = 34 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="6" cy="9.5" rx="2.1" ry="2.6" /><ellipse cx="10" cy="5.6" rx="2.1" ry="2.7" /><ellipse cx="14.5" cy="5.6" rx="2.1" ry="2.7" /><ellipse cx="18.4" cy="9.6" rx="2.1" ry="2.6" /><path d="M12.2 11.2c2.9 0 6 3.6 6 6.4 0 2-1.4 2.9-3 2.9-1.2 0-2-.6-3-.6s-1.9.6-3.1.6c-1.6 0-3-.9-3-2.9 0-2.8 3.2-6.4 6.1-6.4z" /></svg>;
export const Av = ({ s, z }) => <span className="av" style={{ '--h': hue(s.id), ...(z ? { '--s': z + 'px' } : {}) }} aria-hidden="true">{ini(s.name)}</span>;
export const Code = ({ c }) => c ? <span className="code">{c}</span> : null;
export const StChip = ({ i }) => i.st ? <span className={'st c-' + ST[i.st][1]}>{ST[i.st][0]}{i.late && i.st === 'WORK' ? ' · muộn ' + dur(i.late) : ''}</span> : <span className="st c-mut">Không có ca</span>;
export const Tag = ({ k = 'blue', children }) => <span className={'tag ' + k}>{children}</span>;

export function Clock() { const [t, setT] = useState(nowHM()); useEffect(() => { const i = setInterval(() => setT(nowHM()), 5000); return () => clearInterval(i); }, []); return <>{t}</>; }

export function MonthPicker({ m, set }) {
  const [y, mo] = m.split('-').map(Number);
  const go = n => { const d = new Date(y, mo - 1 + n, 1); set(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); };
  return <div className="mp"><button className="ib" onClick={() => go(-1)} aria-label="Tháng trước"><Icon n="left" /></button><b>{mLabel(m)}</b><button className="ib" onClick={() => go(1)} aria-label="Tháng sau"><Icon n="right" /></button></div>;
}

export function Modal({ title, children, footer, onClose }) {
  const { closeModal } = useApp(); const close = onClose || closeModal;
  useEffect(() => { const k = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [close]);
  return <div className="ov" onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="sheet" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
      <header><h2>{title}</h2><button className="ib" onClick={close} aria-label="Đóng"><Icon n="x" /></button></header>
      {children}
      {footer && <footer>{footer}</footer>}
    </div>
  </div>;
}

export function Toast() {
  const { toastMsg } = useApp(); const [show, setShow] = useState(false);
  useEffect(() => { if (!toastMsg) return; setShow(true); const t = setTimeout(() => setShow(false), 3200); return () => clearTimeout(t); }, [toastMsg]);
  return <div id="toast" className={show ? 'on' : ''} role="status" aria-live="polite">{toastMsg?.m}</div>;
}

export function PwInput({ label, value, onChange, auto = 'new-password', id }) {
  const [vis, setVis] = useState(false);
  return <label>{label}<span className="pw"><input id={id} type={vis ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={auto} spellCheck={false} autoCapitalize="off" /><button type="button" className="eye" onClick={() => setVis(v => !v)} aria-label={vis ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}><Icon n="eye" s={18} /></button></span></label>;
}
export const PwRules = ({ v }) => <ul className="rules">{PWR.map(([k, l, f]) => <li key={k} className={f(v) ? 'ok' : ''}>{l}</li>)}</ul>;

// Bảng tự xếp dọc trên điện thoại (nhãn cột hiện trước mỗi ô)
export function STable({ cols, rows, className = '' }) {
  return <table className={'stack ' + className}><thead><tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.key ?? i}>{r.cells.map((c, j) => <td key={j} data-l={cols[j]}>{c}</td>)}</tr>)}</tbody></table>;
}
