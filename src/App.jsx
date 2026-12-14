import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './store.jsx';
import AuthScreen, { ChangePwForm } from './auth.jsx';
import { Icon, Paw, Av, Modal, Toast } from './ui.jsx';
import * as api from './lib/api.js';
import { DEMO } from './lib/backend.js';
import { installState, onInstallChange, promptInstall } from './lib/install.js';
import Home from './pages/Home.jsx';
import Attendance from './pages/Attendance.jsx';
import Schedule from './pages/Schedule.jsx';
import Tasks from './pages/Tasks.jsx';
import Leaves from './pages/Leaves.jsx';
import Requests, { openReq } from './pages/Requests.jsx';
import Staff from './pages/Staff.jsx';
import Reports from './pages/Reports.jsx';
import Permissions from './pages/Permissions.jsx';
import Settings from './pages/Settings.jsx';

export const VIEWS = {
  'tong-quan': ['Tổng quan', 'home', Home], 'cham-cong': ['Chấm công', 'clock', Attendance], 'lich-ca': ['Lịch ca', 'cal', Schedule],
  'cong-viec': ['Công việc', 'task', Tasks], 'nghi-phep': ['Nghỉ phép', 'leave', Leaves], 'yeu-cau': ['Yêu cầu', 'inbox', Requests],
  'nhan-vien': ['Nhân viên', 'users', Staff, 'staff'], 'bao-cao': ['Báo cáo', 'chart', Reports, 'report'],
  'phan-quyen': ['Phân quyền', 'key', Permissions, 'settings'], 'cai-dat': ['Cài đặt', 'gear', Settings, 'settings']
};
const TABS = ['tong-quan', 'cham-cong', 'cong-viec', 'yeu-cau'];

function useHash() {
  const [h, setH] = useState(() => location.hash.slice(1));
  useEffect(() => { const f = () => { setH(location.hash.slice(1)); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return h;
}

function Account() {
  const { L, openModal } = useApp(); const m = L.me(); if (!m) return null;
  return <Modal title="Tài khoản">
    <div className="sc-h" style={{ marginBottom: 10 }}><Av s={m} z={46} /><span><b>{m.name}</b><small>{m.code} · {L.roleOf(m)} · {m.dept}</small></span></div>
    <p className="mut sm" style={{ marginBottom: 14 }}>Quyền: {L.permSum(L.permsOf(m))}</p>
    <div className="pick">
      <button onClick={() => openModal(<Modal title="Đổi mật khẩu"><ChangePwForm onDone={() => openModal(null)} /></Modal>)}><Icon n="key" /><span><b>Đổi mật khẩu</b><small>8–16 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt</small></span></button>
      <button onClick={() => openReq(openModal, 'info')}><Icon n="users" /><span><b>Cập nhật thông tin cá nhân</b><small>Gửi đề nghị đổi SĐT, email</small></span></button>
      <button onClick={() => { openModal(null); api.logout(); }}><Icon n="logout" /><span><b>Đăng xuất</b></span></button>
    </div>
    <InstallTip />
  </Modal>;
}

function InstallTip() {
  const [, force] = useState(0);
  useEffect(() => onInstallChange(() => force(x => x + 1)), []);
  const st = installState();
  if (st.standalone) return null;
  if (st.canPrompt) return <div className="install"><Icon n="plus" /><span style={{ flex: 1 }}>Cài app lên màn hình điện thoại / máy tính để mở nhanh như ứng dụng.</span><button className="btn sm dark" onClick={() => promptInstall()}>Cài app</button></div>;
  if (st.ios) return <div className="install"><Icon n="plus" /><span>Trên iPhone: mở bằng Safari → bấm nút <b>Chia sẻ</b> → <b>Thêm vào MH chính</b> để cài app.</span></div>;
  return null;
}

function More({ views }) {
  const { L, openModal } = useApp(); const bd = L.badges();
  return <Modal title="Chức năng"><div className="pick">
    {views.map(([k, v]) => <button key={k} onClick={() => { openModal(null); location.hash = k; }}><Icon n={v[1]} /><span><b>{v[0]}</b></span>{bd[k] ? <span className="badge">{bd[k]}</span> : null}</button>)}
    <button onClick={() => openModal(<Account />)}><Icon n="lock" /><span><b>Tài khoản & mật khẩu</b><small>{L.nmc(L.ME)}</small></span></button>
  </div></Modal>;
}

function Main() {
  const { L, pub, S, modal, openModal } = useApp();
  const hash = useHash();
  const allowed = Object.entries(VIEWS).filter(([, v]) => !v[3] || L.can(v[3]));
  const cur = allowed.some(([k]) => k === hash) ? hash : 'tong-quan';
  const Page = VIEWS[cur][2], m = L.me(), bd = L.badges(), shop = S.cfg.shop || pub.shop || 'Phòng khám thú y';
  useEffect(() => { document.title = VIEWS[cur][0] + ' · ' + shop; }, [cur, shop]);
  const B = k => bd[k] ? <span className="badge">{bd[k]}</span> : null;
  return <>
    <div className="app">
      <aside id="side">
        <div className="brand"><Paw /><span><b>{shop}</b><small>Quản lý nhân sự</small></span></div>
        <nav id="nav" aria-label="Chức năng">{allowed.map(([k, v]) => <a key={k} href={'#' + k} className={k === cur ? 'on' : ''} aria-current={k === cur ? 'page' : undefined}><Icon n={v[1]} /><span>{v[0]}</span>{B(k)}</a>)}</nav>
        <button id="meS" onClick={() => openModal(<Account />)} aria-label="Tài khoản">{m && <Av s={m} />}<span><b>{m?.name}</b><small>{m?.code} · {L.roleOf(m)}</small></span><Icon n="right" s={18} /></button>
      </aside>
      <div>
        <header className="top"><div className="brand"><Paw s={28} /><span><b>{shop}</b><small>Quản lý nhân sự</small></span></div><button id="meT" onClick={() => openModal(<Account />)} aria-label="Tài khoản">{m ? <Av s={m} z={36} /> : <Icon n="users" />}</button></header>
        <main id="main">{DEMO && <div className="note">Bản demo — dữ liệu mẫu chỉ lưu trong trình duyệt này.</div>}<Page /></main>
      </div>
    </div>
    <nav id="tabs" aria-label="Chức năng chính">
      {TABS.map(k => <a key={k} href={'#' + k} className={k === cur ? 'on' : ''}><span className="ti"><Icon n={VIEWS[k][1]} s={22} />{B(k)}</span><span>{VIEWS[k][0]}</span></a>)}
      <button className={TABS.includes(cur) ? '' : 'on'} onClick={() => openModal(<More views={allowed.filter(([k]) => !TABS.includes(k))} />)}><span className="ti"><Icon n="more" s={22} />{bd['nghi-phep'] ? <span className="badge"></span> : null}</span><span>Thêm</span></button>
    </nav>
    {modal}
  </>;
}

function Root() {
  const { phase, modal } = useApp();
  useEffect(() => { document.body.classList.toggle('auth', phase !== 'in'); }, [phase]);
  return <>{phase === 'in' ? <Main /> : <><div id="gate"><AuthScreen /></div>{modal}</>}<Toast /></>;
}

export default function App() { return <AppProvider><Root /></AppProvider>; }
