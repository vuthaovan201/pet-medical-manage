// Hàm tiện ích dùng chung: ngày giờ, định dạng, mật khẩu tạm
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
export const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const today = () => ymd(new Date());
export const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const toMin = t => { if (!t || !/^\d{1,2}:\d{2}/.test(t)) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + ' giờ' + (r ? ' ' + r + ' phút' : '') : r + ' phút'; };
export const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const WDL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const fdate = s => s ? pad(parse(s).getDate()) + '/' + pad(parse(s).getMonth() + 1) : '';
export const fdt = s => s ? fdate(s.slice(0, 10)) + ' ' + s.slice(11, 16) : '';
export const money = n => Math.round(n || 0).toLocaleString('vi-VN') + ' ₫';
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));
export const daysIn = m => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };
export const mAdd = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
export const mLabel = m => 'Tháng ' + Number(m.slice(5)) + '/' + m.slice(0, 4);
export const monday = s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
export const nDays = l => Math.round((parse(l.to) - parse(l.from)) / 864e5) + 1;
const words = n => String(n || '?').trim().split(/\s+/);
export const short = n => words(n).slice(-2).join(' ');
export const ini = n => { const p = words(n); return ((p.length > 1 ? p[0][0] : '') + p[p.length - 1][0]).toUpperCase(); };
export const hue = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
export const digits = x => String(x || '').replace(/\D/g, '');
// Mốc thời gian máy chủ (timestamptz) -> 'YYYY-MM-DDTHH:MM' giờ địa phương
export const loc = ts => { if (!ts) return ''; const d = new Date(ts); return isNaN(d) ? '' : ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };

export const DEPTS = ['Quản lý', 'Phòng khám', 'Phẫu thuật', 'Cửa hàng', 'Spa & lưu chuồng'];
export const LTYPES = ['Phép năm', 'Nghỉ ốm', 'Việc riêng (không lương)', 'Nghỉ bù'];
export const SHK = ['HC', 'S', 'C', 'D'];
export const SHN = { HC: 'HC', S: 'Sáng', C: 'Chiều', D: 'Đêm', OFF: 'Nghỉ' };
export const COLS = [['todo', 'Cần làm'], ['doing', 'Đang làm'], ['review', 'Chờ duyệt'], ['done', 'Hoàn thành']];
export const ST = { WORK: ['Đang làm', 'blue'], OK: ['Đúng giờ', 'blue'], LATE: ['Đi muộn', 'mag'], ABS: ['Vắng không phép', 'red'], MISS: ['Chưa chấm công', 'mag'], WAIT: ['Chưa tới ca', 'mut'], P: ['Nghỉ phép', 'amber'], OFF: ['Nghỉ theo lịch', 'mut'], EXTRA: ['Làm ngoài lịch', 'blue'], NOOUT: ['Quên chấm ra', 'amber'] };
export const PERMS = [['att', 'Chấm công', 'Xem công của mọi người, sửa công trực tiếp'], ['sched', 'Lịch ca', 'Xếp và sửa lịch ca'], ['task', 'Công việc', 'Giao việc, sửa và duyệt mọi công việc'], ['leave', 'Nghỉ phép', 'Duyệt đơn nghỉ'], ['req', 'Yêu cầu chỉnh sửa', 'Duyệt yêu cầu sửa công, đổi ca, gia hạn việc, đổi thông tin'], ['staff', 'Nhân viên', 'Thêm, sửa hồ sơ, cấp mật khẩu cho nhân viên'], ['report', 'Báo cáo', 'Xem báo cáo và lương tạm tính'], ['settings', 'Cài đặt & phân quyền', 'Đổi cài đặt, cấp quyền cho từng vị trí']];
export const ALL = Object.fromEntries(PERMS.map(([k]) => [k, true]));
export const RT = { att: 'Sửa công', shift: 'Đổi ca', task: 'Gia hạn công việc', info: 'Thông tin cá nhân', pw: 'Cấp lại mật khẩu' };
export const ROLES_HINT = ['Quản lý cửa hàng', 'Bác sĩ thú y', 'Bác sĩ phẫu thuật', 'Kỹ thuật viên thú y', 'Thu ngân', 'Nhân viên bán hàng & kho', 'Groomer (spa)', 'Chăm sóc lưu chuồng'];
export const DEF = { shop: 'Phòng khám thú y', code: '', pwPrefix: 'Phongkham', pwMode: 'rand', grace: 5, penalty: 50000, std: 26, annual: 12, shifts: { HC: { n: 'Hành chính', s: '08:00', e: '17:00' }, S: { n: 'Ca sáng', s: '08:00', e: '14:00' }, C: { n: 'Ca chiều', s: '14:00', e: '20:00' }, D: { n: 'Trực đêm', s: '20:00', e: '08:00' } } };

// Quy tắc mật khẩu: 8–16 ký tự, hoa, thường, số, ký tự đặc biệt, không khoảng trắng
export const PWR = [
  ['len', 'Từ 8 đến 16 ký tự', x => x.length >= 8 && x.length <= 16],
  ['up', 'Có chữ hoa (A–Z)', x => /[A-Z]/.test(x)],
  ['lo', 'Có chữ thường (a–z)', x => /[a-z]/.test(x)],
  ['num', 'Có chữ số (0–9)', x => /[0-9]/.test(x)],
  ['sp', 'Có ký tự đặc biệt (! @ # $ % …)', x => /[!-/:-@[-`{-~]/.test(x)],
  ['ws', 'Không có khoảng trắng', x => x.length > 0 && !/\s/.test(x)]
];
export const pwProblems = x => PWR.filter(r => !r[2](x)).map(r => r[1][0].toLowerCase() + r[1].slice(1));

// Mật khẩu tạm theo mẫu Tiềntố@số
export const pwPre = x => { let t = String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').replace(/[^A-Za-z]/g, '').slice(0, 11); if (t.length < 3) t = DEF.pwPrefix; return t[0].toUpperCase() + t.slice(1).toLowerCase(); };
export function tempPw(cfg, staffCode) {
  const pre = pwPre(cfg.pwPrefix);
  let num = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0');
  if (cfg.pwMode === 'seq') { const n = parseInt(String(staffCode || '').replace(/\D/g, ''), 10); if (n) num = String(n).padStart(2, '0'); }
  return pre + '@' + num;
}
export const pwExample = (pre, mode) => pwPre(pre) + '@' + (mode === 'seq' ? '11' : '4827');
