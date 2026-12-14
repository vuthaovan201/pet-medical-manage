import { useState, useEffect } from 'react';
import { useApp } from './store.jsx';
import * as api from './lib/api.js';
import { DEMO } from './lib/backend.js';
import { pwProblems } from './lib/util.js';
import { Icon, Paw, PwInput, PwRules } from './ui.jsx';

function Shell({ children }) {
  const { pub } = useApp();
  return <div className="gate"><aside className="g-side">
    <div className="g-brand"><Paw s={44} /><div><b>{pub.shop || 'Phòng khám thú y'}</b><small>Quản lý nhân sự</small></div></div>
    <h2>Chấm công, lịch ca và công việc của cả đội ở một nơi</h2>
    <ul className="g-feat"><li><Icon n="lock" /><span>Mỗi nhân viên một tài khoản, quyền theo đúng vị trí</span></li><li><Icon n="clock" /><span>Vào ca, ra ca ngay trên điện thoại</span></li><li><Icon n="send" /><span>Gửi đề nghị sửa công, đổi ca để quản lý duyệt</span></li></ul>
    <div className="g-art"><Paw s={360} /></div>
  </aside><main className="g-main"><div className="g-card">{children}</div></main></div>;
}

function useBusy() { const [b, setB] = useState(false); return [b, async f => { setB(true); try { await f(); } finally { setB(false); } }]; }

function Login({ go }) {
  const { refreshAccount } = useApp();
  const [code, setCode] = useState(''), [pw, setPw] = useState(''), [rem, setRem] = useState(false), [err, setErr] = useState(''), [busy, wrap] = useBusy();
  const submit = e => { e.preventDefault(); setErr(''); if (!code.trim() || !pw) { setErr('Nhập mã nhân viên và mật khẩu.'); return; } wrap(async () => { try { await api.login(code.trim(), pw, rem); await refreshAccount(); } catch (x) { setErr(x.message); } }); };
  return <>
    <h1>Đăng nhập</h1><p className="mut">Dùng mã nhân viên và mật khẩu được cấp.</p>
    <form className="f" onSubmit={submit} noValidate>
      <label>Mã nhân viên<input value={code} onChange={e => setCode(e.target.value)} autoComplete="username" autoCapitalize="characters" spellCheck={false} placeholder="VD: NV001" /></label>
      <PwInput label="Mật khẩu" value={pw} onChange={setPw} auto="current-password" />
      <label className="cb"><input type="checkbox" checked={rem} onChange={e => setRem(e.target.checked)} /> Ghi nhớ đăng nhập trên thiết bị này</label>
      <p className="err" role="alert">{err}</p>
      <button className="btn pri big-b" disabled={busy}>{busy ? 'Đang kiểm tra…' : 'Đăng nhập'}</button>
      <button type="button" className="lnk" onClick={() => go('forgot')}>Quên mật khẩu?</button>
    </form>
    {DEMO && <DemoHint />}
  </>;
}
function DemoHint() {
  const [acc, setAcc] = useState(null);
  useEffect(() => { import('./lib/mock.js').then(m => setAcc(m.DEMO_ACCOUNTS)); }, []);
  return <div className="note" style={{ marginTop: 18, borderRadius: 12, textAlign: 'left' }}><b>Bản demo</b> — dữ liệu mẫu, lưu trong trình duyệt này. Tài khoản thử:<br />{acc?.map(([c, p, r]) => <span key={c}>{c} / <code>{p}</code> — {r}<br /></span>)}</div>;
}

function Forgot({ go }) {
  const [code, setCode] = useState(''), [phone, setPhone] = useState(''), [note, setNote] = useState(''), [err, setErr] = useState(''), [busy, wrap] = useBusy();
  const submit = e => { e.preventDefault(); setErr(''); if (!code.trim() || !phone.trim()) { setErr('Nhập mã nhân viên và số điện thoại.'); return; } wrap(async () => { try { await api.forgotPassword(code.trim(), phone, note); go('sent'); } catch (x) { setErr(x.message); } }); };
  return <>
    <h1>Quên mật khẩu</h1><p className="mut">Nhập mã nhân viên và số điện thoại đã đăng ký. Nếu thông tin khớp hồ sơ, quản lý sẽ nhận được yêu cầu và cấp cho bạn mật khẩu tạm.</p>
    <form className="f" onSubmit={submit} noValidate>
      <label>Mã nhân viên<input value={code} onChange={e => setCode(e.target.value)} autoCapitalize="characters" spellCheck={false} placeholder="VD: NV005" /></label>
      <label>Số điện thoại đã đăng ký<input value={phone} onChange={e => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" /></label>
      <label>Ghi chú cho quản lý<input value={note} onChange={e => setNote(e.target.value)} placeholder="Không bắt buộc" /></label>
      <p className="err" role="alert">{err}</p>
      <button className="btn pri big-b" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi yêu cầu cấp lại'}</button>
      <button type="button" className="lnk" onClick={() => go('login')}>← Quay lại đăng nhập</button>
    </form>
  </>;
}
const Sent = ({ go }) => <>
  <h1>Đã gửi yêu cầu</h1><p className="mut">Nếu mã nhân viên và số điện thoại khớp hồ sơ, quản lý đã nhận được yêu cầu cấp lại mật khẩu. Hãy gặp quản lý để nhận mật khẩu tạm; lần đăng nhập tới bạn sẽ đặt mật khẩu mới.</p>
  <button className="btn dark big-b" onClick={() => go('login')}>Về màn hình đăng nhập</button></>;

export function ChangePwForm({ forced, onDone }) {
  const { refreshAccount, toast } = useApp();
  const [cur, setCur] = useState(''), [nw, setNw] = useState(''), [cf, setCf] = useState(''), [err, setErr] = useState(''), [busy, wrap] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr('');
    if (!forced && !cur) { setErr('Nhập mật khẩu hiện tại.'); return; }
    const bad = pwProblems(nw); if (bad.length) { setErr('Mật khẩu mới chưa đạt: ' + bad.join('; ') + '.'); return; }
    if (nw !== cf) { setErr('Hai lần nhập mật khẩu mới không khớp.'); return; }
    if (!forced && nw === cur) { setErr('Mật khẩu mới phải khác mật khẩu cũ.'); return; }
    wrap(async () => { try { await api.changePassword(nw, forced ? null : cur); toast('Đã đổi mật khẩu'); onDone?.(); await refreshAccount(); } catch (x) { setErr(x.message); } });
  };
  return <form className="f" onSubmit={submit} noValidate>
    {!forced && <PwInput label="Mật khẩu hiện tại" value={cur} onChange={setCur} auto="current-password" />}
    <PwInput label="Mật khẩu mới" value={nw} onChange={setNw} /><PwRules v={nw} />
    <PwInput label="Nhập lại mật khẩu mới" value={cf} onChange={setCf} />
    <p className="err" role="alert">{err}</p>
    {!forced && <p className="mut sm">Quên mật khẩu hiện tại? Đăng xuất rồi chọn “Quên mật khẩu?” ở màn hình đăng nhập. Đổi xong, các thiết bị khác đang đăng nhập sẽ bị đăng xuất.</p>}
    <button className={'btn ' + (forced ? 'pri big-b' : 'dark')} disabled={busy}>{busy ? 'Đang lưu…' : forced ? 'Lưu mật khẩu & vào hệ thống' : 'Đổi mật khẩu'}</button>
  </form>;
}

function Change() {
  const { acc } = useApp();
  return <>
    <h1>Đặt mật khẩu mới</h1><p className="mut">Chào {acc?.name}. Bạn đang dùng mật khẩu tạm, hãy đặt mật khẩu riêng để tiếp tục.</p>
    <ChangePwForm forced />
    <button type="button" className="lnk" style={{ display: 'block', margin: '8px auto 0' }} onClick={() => api.logout()}>Đăng xuất</button>
  </>;
}

function Setup() {
  const { refreshAccount, pub } = useApp();
  const [shop, setShop] = useState(pub.shop || ''), [code, setCode] = useState('NV001'), [name, setName] = useState(''), [nw, setNw] = useState(''), [cf, setCf] = useState(''), [err, setErr] = useState(''), [busy, wrap] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr('');
    const c = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9._-]{2,20}$/.test(c)) { setErr('Mã nhân viên chỉ gồm chữ không dấu, số, dấu . _ - (2–20 ký tự).'); return; }
    if (!name.trim()) { setErr('Nhập họ tên.'); return; }
    const bad = pwProblems(nw); if (bad.length) { setErr('Mật khẩu chưa đạt: ' + bad.join('; ') + '.'); return; }
    if (nw !== cf) { setErr('Hai lần nhập mật khẩu không khớp.'); return; }
    wrap(async () => { try { await api.setupAdmin(c, name.trim(), shop.trim(), nw); await refreshAccount(); } catch (x) { setErr(x.message); } });
  };
  return <>
    <h1>Thiết lập lần đầu</h1><p className="mut">Chưa có tài khoản nào. Tạo tài khoản quản lý đầu tiên; các nhân viên khác sẽ được thêm sau khi đăng nhập.</p>
    <form className="f" onSubmit={submit} noValidate>
      <label>Tên cửa hàng<input value={shop} onChange={e => setShop(e.target.value)} /></label>
      <div className="row2" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,2fr)' }}><label>Mã NV<input value={code} onChange={e => setCode(e.target.value)} autoCapitalize="characters" /></label><label>Họ và tên<input value={name} onChange={e => setName(e.target.value)} /></label></div>
      <PwInput label="Mật khẩu" value={nw} onChange={setNw} /><PwRules v={nw} />
      <PwInput label="Nhập lại mật khẩu" value={cf} onChange={setCf} />
      <p className="err" role="alert">{err}</p>
      <button className="btn pri big-b" disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo tài khoản quản lý'}</button>
    </form>
  </>;
}

export default function AuthScreen() {
  const { phase, refreshAccount } = useApp();
  const [view, setView] = useState('login');
  let body;
  if (phase === 'loading') body = <><h1>Đang tải…</h1><p className="mut">Đang kết nối máy chủ.</p></>;
  else if (phase === 'noconfig') body = <><h1>Chưa cấu hình máy chủ</h1><p className="mut">Thiếu biến môi trường <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code>. Xem file HUONG-DAN.md, mục “Cấu hình Vercel”.</p></>;
  else if (phase === 'offline') body = <><h1>Không kết nối được</h1><p className="mut">Không tải được dữ liệu từ máy chủ. Kiểm tra mạng, hoặc kiểm tra đã chạy file <code>supabase/schema.sql</code> chưa.</p><button className="btn dark big-b" onClick={refreshAccount}>Thử lại</button></>;
  else if (phase === 'setup') body = <Setup />;
  else if (phase === 'change') body = <Change />;
  else body = view === 'forgot' ? <Forgot go={setView} /> : view === 'sent' ? <Sent go={setView} /> : <Login go={setView} />;
  return <Shell>{body}</Shell>;
}
