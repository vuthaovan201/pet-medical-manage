# Quản lý nhân sự — Phòng khám thú y & Pet shop

Web app (React + Vite + Supabase) cho điện thoại và máy tính:

- **Đăng nhập** bằng mã nhân viên + mật khẩu; mật khẩu tạm, bắt buộc đổi lần đầu, quên/đổi mật khẩu.
- **Phân quyền theo vị trí** (8 quyền), kiểm tra trên máy chủ.
- **Chấm công** vào/ra ca theo giờ máy chủ, mã tại quầy, ca đêm, bảng công tháng, sửa công có lưu vết.
- **Lịch ca** theo tuần, cảnh báo thiếu bác sĩ.
- **Công việc** dạng Kanban, checklist, trao đổi, việc định kỳ hằng ngày.
- **Nghỉ phép**, **yêu cầu chỉnh sửa** (sửa công, đổi ca, gia hạn việc, đổi thông tin) và duyệt.
- **Báo cáo tháng**: công, giờ, đi muộn, vắng, lương tạm tính, sao chép sang Excel.
- Cài lên màn hình điện thoại (PWA).

👉 Xem **[HUONG-DAN.md](HUONG-DAN.md)** để cài đặt từng bước.

```bash
npm install
npm run demo   # xem thử với dữ liệu mẫu, không cần Supabase
npm run dev    # chạy với Supabase (cần .env.local, xem .env.example)
npm run build
```
