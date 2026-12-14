-- (KHÔNG BẮT BUỘC) Dữ liệu mẫu: các vị trí thường gặp ở phòng khám thú y + việc định kỳ hằng ngày.
-- Chạy SAU schema.sql. Có thể sửa / xoá lại trong app (mục Phân quyền, Cài đặt).
insert into public.positions(name, perms, ord) values
  ('Bác sĩ trưởng',            '{"task":true,"sched":true}', 2),
  ('Bác sĩ thú y',             '{}', 3),
  ('Bác sĩ phẫu thuật',        '{}', 4),
  ('Kỹ thuật viên thú y',      '{}', 5),
  ('Kỹ thuật viên phẫu thuật', '{}', 6),
  ('Thu ngân',                 '{}', 7),
  ('Nhân viên bán hàng & kho', '{}', 8),
  ('Groomer (spa)',            '{}', 9),
  ('Chăm sóc lưu chuồng',      '{}', 10)
on conflict (name) do nothing;

insert into public.routines(t, dept, ord)
select * from (values
  ('Tiệt trùng dụng cụ phẫu thuật', 'Phẫu thuật', 1),
  ('Ghi nhiệt độ tủ vắc-xin (2–8°C) sáng & chiều', 'Phòng khám', 2),
  ('Khử khuẩn bàn khám & phòng chờ', 'Phòng khám', 3),
  ('Cho ăn, dọn chuồng & ghi sổ thú lưu trú', 'Spa & lưu chuồng', 4),
  ('Kiểm tra hạn dùng thuốc trên kệ', 'Cửa hàng', 5),
  ('Đối chiếu tồn kho hàng bán trong ngày', 'Cửa hàng', 6),
  ('Chốt két & doanh thu cuối ngày', 'Cửa hàng', 7),
  ('Phân loại & bàn giao rác thải y tế', 'Phẫu thuật', 8)
) v(t, dept, ord)
where not exists (select 1 from public.routines);
