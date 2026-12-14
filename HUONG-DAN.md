# Hướng dẫn cài đặt — App quản lý nhân sự phòng khám thú y

App web (React + Vite) dùng được trên **điện thoại và máy tính**, cài lên màn hình điện thoại như một ứng dụng.
Dữ liệu, đăng nhập và phân quyền nằm trên **Supabase**; giao diện chạy trên **Vercel**.

Tổng thời gian cài đặt lần đầu: khoảng 20–30 phút. Không cần biết lập trình.

---

## 0. Bạn cần chuẩn bị

| Tài khoản | Dùng để | Ghi chú |
|---|---|---|
| GitHub | Lưu mã nguồn | Đăng ký bằng email |
| Vercel | Chạy app, cấp đường link | Có thể đăng nhập bằng GitHub |
| Supabase | Cơ sở dữ liệu + đăng nhập | Tạo riêng ở supabase.com **hoặc** tạo ngay trong Vercel (Cách A bên dưới) |

> Gói miễn phí của các dịch vụ thường đủ cho cửa hàng nhỏ. Hãy xem bảng giá hiện hành của từng dịch vụ khi đăng ký.

---

## 1. Đưa mã nguồn lên GitHub

1. Giải nén file zip.
2. Vào github.com → **New repository** → đặt tên (vd. `vet-hr`) → chọn **Private** → **Create repository**.
3. Trên trang repo vừa tạo, bấm **uploading an existing file** (hoặc **Add file → Upload files**).
4. Mở thư mục đã giải nén, **chọn tất cả file và thư mục bên trong** (không chọn chính thư mục ngoài cùng), kéo thả vào trang GitHub.
   - Thư mục `public/icons`, `src/pages`, `src/lib`, `supabase` phải giữ đúng cấu trúc.
   - Các file bắt đầu bằng dấu chấm (`.gitignore`, `.env.example`, `.env.demo`) có thể bị ẩn trên máy — không sao nếu thiếu.
5. Bấm **Commit changes**.

---

## 2. Tạo cơ sở dữ liệu Supabase

### Cách A — Tạo ngay trong Vercel (ít bước chép khoá)
Làm **sau** bước 3.1 (đã import repo vào Vercel):
1. Vercel → mở project → tab **Storage** (hoặc **Integrations / Marketplace**) → chọn **Supabase** → **Create**.
2. Chọn khu vực gần Việt Nam (vd. **Singapore**), đặt tên, xác nhận.
3. Vercel tự gắn biến môi trường của Supabase vào project. App đã được cấu hình để tự nhận các biến này.
4. Bấm nút mở **Supabase dashboard** từ trang Storage để làm tiếp mục **2.3** và **2.4**.

### Cách B — Tạo trực tiếp ở supabase.com
1. Đăng ký supabase.com → **New project** → đặt tên → đặt **Database password** (lưu lại cẩn thận) → Region: **Singapore** → **Create**.
2. Đợi 1–2 phút cho project khởi tạo xong.

### 2.3. Chạy file cơ sở dữ liệu (bắt buộc)
1. Supabase → **SQL Editor** → **New query**.
2. Mở file `supabase/schema.sql` (trong zip) bằng Notepad/TextEdit → chọn tất cả → dán vào → **Run**.
   Thấy dòng "Success" là được. Chạy lại nhiều lần cũng không mất dữ liệu.
3. (Không bắt buộc) Làm tương tự với `supabase/mau-vi-tri-viec-dinh-ky.sql` để có sẵn các vị trí (Bác sĩ, Kỹ thuật viên, Thu ngân…) và việc định kỳ mẫu.

### 2.4. Cài đặt đăng nhập (bắt buộc)
Supabase → **Authentication** → **Sign In / Providers** (hoặc **Providers → Email**):
- **Email**: bật.
- **Confirm email**: **TẮT**. (App dùng địa chỉ email nội bộ, không gửi thư.)
- **Allow new users to sign up**: **BẬT** (app tạo tài khoản nhân viên qua cơ chế này; người lạ tự đăng ký cũng không xem được dữ liệu nào).
- **Password requirements** (nếu có): độ dài tối thiểu **8**, yêu cầu **chữ thường, chữ hoa, số và ký tự đặc biệt**.

> Tên menu trên Supabase có thể thay đổi đôi chút theo thời gian; tìm các tuỳ chọn có tên tương tự.

### 2.5. Lấy địa chỉ & khoá (chỉ Cách B)
Supabase → **Project Settings → API** (hoặc **API Keys**), chép 2 giá trị:
- **Project URL** — dạng `https://xxxx.supabase.co`
- Khoá **anon public** (project mới có thể gọi là **publishable key**, dạng `sb_publishable_...`)

> ⚠️ **Không bao giờ** dùng khoá `service_role` / **secret key** cho app này.

---

## 3. Đưa app lên Vercel

### 3.1. Import repo
1. vercel.com → **Add New… → Project** → chọn repo `vet-hr` trên GitHub → **Import**.
2. **Framework Preset**: Vite (Vercel tự nhận). Build Command: `npm run build`. Output Directory: `dist`.

### 3.2. Khai báo biến môi trường (Cách B)
Trước khi bấm Deploy, mở **Environment Variables** và thêm:

| Tên | Giá trị |
|---|---|
| `VITE_SUPABASE_URL` | Project URL ở bước 2.5 |
| `VITE_SUPABASE_ANON_KEY` | Khoá anon / publishable ở bước 2.5 |

(Cách A: Vercel đã tự thêm, bỏ qua bước này.)

### 3.3. Deploy
Bấm **Deploy**. Xong sẽ có link dạng `https://vet-hr-xxxx.vercel.app`.

> Đổi biến môi trường sau khi đã deploy → vào **Deployments** → **Redeploy** để áp dụng.
> Muốn dùng tên miền riêng (vd. `nhansu.tencuahang.vn`): Vercel → project → **Settings → Domains**.

---

## 4. Lần đầu mở app

1. Mở link app → màn hình **Thiết lập lần đầu** → nhập tên cửa hàng, mã NV của bạn (vd. `NV001`), họ tên, mật khẩu → **Tạo tài khoản quản lý**.
   Tài khoản này có **toàn quyền**.
2. **Cài đặt**: đặt *Mã chấm công tại quầy*, giờ các ca, mức phạt đi muộn, tiền tố mật khẩu tạm.
3. **Phân quyền**: tạo/sửa vị trí và tick quyền cho từng vị trí.
4. **Nhân viên → Thêm nhân viên**: nhập mã NV, họ tên, vị trí, **số điện thoại** (dùng để xác minh khi quên mật khẩu).
   App hiện **mật khẩu tạm một lần duy nhất** (vd. `Phongkham@4827`) → đưa trực tiếp cho nhân viên.
5. Nhân viên đăng nhập bằng **mã NV + mật khẩu tạm** → bắt buộc đặt mật khẩu mới (8–16 ký tự, có hoa, thường, số, ký tự đặc biệt).
6. **Lịch ca**: xếp ca tuần đầu tiên; các tuần sau dùng nút *Chép lịch tuần trước*.

### Quên mật khẩu
- Nhân viên bấm **Quên mật khẩu?** → nhập mã NV + SĐT → quản lý thấy yêu cầu ở mục **Yêu cầu** → **Duyệt & cấp mật khẩu tạm**.
- Quản lý cũng có thể vào hồ sơ nhân viên → **Cấp mật khẩu tạm mới** bất cứ lúc nào. Mật khẩu cũ hết hiệu lực ngay.

---

## 5. Cài app lên điện thoại

- **Android (Chrome)**: mở link app → menu ⋮ → **Cài đặt ứng dụng / Thêm vào màn hình chính**. Hoặc trong app: bấm tên mình → **Cài app**.
- **iPhone (Safari)**: mở link app → nút **Chia sẻ** → **Thêm vào MH chính**.

App mở toàn màn hình như ứng dụng thường, có biểu tượng riêng.

---

## 6. Chạy thử trên máy tính (không bắt buộc)

Cần cài Node.js 20 trở lên.
```bash
npm install
npm run demo     # bản DEMO: dữ liệu mẫu lưu trong trình duyệt, không cần Supabase
# hoặc dùng Supabase thật:
cp .env.example .env.local   # rồi điền URL + khoá
npm run dev
```
Tài khoản bản demo hiện ngay ở màn hình đăng nhập.

---

## 7. Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| App báo **"Chưa cấu hình máy chủ"** | Thiếu `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` trên Vercel → thêm rồi **Redeploy**. |
| **"Không kết nối được"** ngay khi mở | Chưa chạy `supabase/schema.sql`, hoặc URL/khoá sai. |
| Thiết lập lần đầu báo **"Confirm email"** | Tắt *Confirm email* (mục 2.4). Vào Supabase → Authentication → Users, xoá user vừa tạo dở rồi làm lại. |
| Báo **"Supabase đang tắt đăng ký tài khoản"** | Bật *Allow new users to sign up* (mục 2.4). |
| Báo **địa chỉ đăng nhập nội bộ bị từ chối** (email invalid) | Thêm biến `VITE_LOGIN_EMAIL_DOMAIN` trên Vercel với một tên miền bất kỳ bạn sở hữu (vd. `nhanvien.tencuahang.vn`; không có thư nào được gửi tới đó) → Redeploy. |
| Báo **"Mật khẩu chưa đủ mạnh theo cài đặt của máy chủ"** | Cài đặt mật khẩu trên Supabase đang chặt hơn app; nới lại theo mục 2.4. |
| **Quản lý duy nhất quên mật khẩu** | Xem đoạn SQL bên dưới. |

**Cấp lại mật khẩu cho quản lý khi không còn ai đăng nhập được:**
1. Supabase → **Authentication → Users → Add user → Create new user**: email `quanly.reset@nhanvien.local`, mật khẩu tạm (vd. `Phongkham@2468`), tick **Auto Confirm User**.
2. Supabase → **SQL Editor**, chạy (sửa mã NV cho đúng):
```sql
update public.staff
set user_id = (select id from auth.users where email = 'quanly.reset@nhanvien.local'),
    login_email = 'quanly.reset@nhanvien.local',
    must_change = true
where code = 'NV001';
```
3. Đăng nhập app bằng `NV001` + mật khẩu tạm → đặt mật khẩu mới.

---

## 8. Bảo mật — điều nên biết

- Mọi quyền (ai được sửa công, xếp ca, duyệt đơn, xem lương…) đều do **máy chủ Supabase kiểm tra** bằng Row Level Security, không chỉ ẩn trên giao diện.
- Giờ chấm công lấy theo **đồng hồ máy chủ** và kiểm tra **mã tại quầy** trên máy chủ.
- Mật khẩu do Supabase Auth lưu trữ (đã mã hoá), app không lưu mật khẩu.
- Khoá `anon/publishable` được phép công khai trong app web; khoá `service_role/secret` thì không.
- Mỗi lần cấp mật khẩu tạm, tài khoản đăng nhập cũ bị huỷ ngay.

## 9. Cấu trúc thư mục

```
supabase/schema.sql                    Cơ sở dữ liệu + phân quyền + hàm nghiệp vụ (chạy 1 lần)
supabase/mau-vi-tri-viec-dinh-ky.sql   Dữ liệu mẫu (không bắt buộc)
src/lib/api.js                         Mọi thao tác với máy chủ
src/lib/logic.js                       Tính công, đi muộn, thống kê, quyền
src/lib/mock.js                        Bản demo chạy trong trình duyệt
src/pages/*.jsx                        Các màn hình
public/manifest.webmanifest, sw.js     Cài app lên điện thoại (PWA)
```
