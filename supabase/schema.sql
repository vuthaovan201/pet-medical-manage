-- =====================================================================
--  QUẢN LÝ NHÂN SỰ PHÒNG KHÁM THÚ Y — cơ sở dữ liệu & phân quyền
--  Chạy TOÀN BỘ file này một lần trong Supabase → SQL Editor → Run.
--  Chạy lại nhiều lần vẫn an toàn (không xoá dữ liệu đã có).
-- =====================================================================

-- ---------- 1. BẢNG ----------
create table if not exists public.positions(
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 80),
  perms jsonb not null default '{}'::jsonb,
  ord int not null default 0
);

create table if not exists public.staff(
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9._-]{2,20}$'),
  name text not null check (length(trim(name)) between 1 and 120),
  pos_id uuid references public.positions(id) on delete restrict,
  dept text not null default 'Phòng khám',
  phone text not null default '',
  email text not null default '',
  start_date date,
  active boolean not null default true,
  user_id uuid unique references auth.users(id) on delete set null,
  login_email text unique,
  must_change boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.staff_private(
  staff_id uuid primary key references public.staff(id) on delete cascade,
  salary bigint not null default 0 check (salary >= 0)
);

create table if not exists public.settings(
  id int primary key default 1 check (id = 1),
  shop text not null default 'Phòng khám thú y',
  grace int not null default 5 check (grace between 0 and 120),
  penalty int not null default 50000 check (penalty >= 0),
  std int not null default 26 check (std between 1 and 31),
  annual int not null default 12 check (annual between 0 and 60),
  shifts jsonb not null default '{"HC":{"n":"Hành chính","s":"08:00","e":"17:00"},"S":{"n":"Ca sáng","s":"08:00","e":"14:00"},"C":{"n":"Ca chiều","s":"14:00","e":"20:00"},"D":{"n":"Trực đêm","s":"20:00","e":"08:00"}}'::jsonb,
  pw_prefix text not null default 'Phongkham' check (pw_prefix ~ '^[A-Z][a-z]{2,10}$'),
  pw_mode text not null default 'rand' check (pw_mode in ('rand','seq')),
  tz text not null default 'Asia/Ho_Chi_Minh'
);
insert into public.settings(id) values (1) on conflict (id) do nothing;

create table if not exists public.settings_private(
  id int primary key default 1 check (id = 1),
  punch_code text not null default ''
);
insert into public.settings_private(id) values (1) on conflict (id) do nothing;

create table if not exists public.schedules(
  staff_id uuid not null references public.staff(id) on delete cascade,
  day date not null,
  code text not null check (code in ('HC','S','C','D','OFF','')),
  primary key (staff_id, day)
);

create table if not exists public.attendance(
  staff_id uuid not null references public.staff(id) on delete cascade,
  day date not null,
  time_in text check (time_in is null or time_in ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  time_out text check (time_out is null or time_out ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  in_note text not null default '',
  out_note text not null default '',
  adj boolean not null default false,
  adj_by uuid references public.staff(id) on delete set null,
  adj_at timestamptz,
  adj_note text not null default '',
  primary key (staff_id, day)
);

create table if not exists public.tasks(
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 300),
  descr text not null default '',
  sid uuid references public.staff(id) on delete set null,
  dept text not null default '',
  pri int not null default 2 check (pri between 1 and 3),
  due date,
  status text not null default 'todo' check (status in ('todo','doing','review','done')),
  checklist jsonb not null default '[]'::jsonb,
  notes jsonb not null default '[]'::jsonb,
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now(),
  review_at timestamptz,
  done_at timestamptz
);

create table if not exists public.leaves(
  id uuid primary key default gen_random_uuid(),
  sid uuid not null references public.staff(id) on delete cascade,
  type text not null check (type in ('Phép năm','Nghỉ ốm','Việc riêng (không lương)','Nghỉ bù')),
  d_from date not null,
  d_to date not null,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending','ok','no')),
  created_at timestamptz not null default now(),
  decided_by uuid references public.staff(id) on delete set null,
  decided_at timestamptz,
  check (d_to >= d_from)
);

create table if not exists public.requests(
  id uuid primary key default gen_random_uuid(),
  sid uuid not null references public.staff(id) on delete cascade,
  type text not null check (type in ('att','shift','task','info','pw')),
  day date,
  task_id uuid references public.tasks(id) on delete cascade,
  title text not null default '',
  before jsonb not null default '{}'::jsonb,
  after jsonb not null default '{}'::jsonb,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending','ok','no')),
  created_at timestamptz not null default now(),
  decided_by uuid references public.staff(id) on delete set null,
  decided_at timestamptz,
  decide_note text not null default ''
);

create table if not exists public.routines(
  id uuid primary key default gen_random_uuid(),
  t text not null check (length(trim(t)) between 1 and 200),
  dept text not null default '',
  ord int not null default 0
);

create table if not exists public.routine_logs(
  day date not null,
  routine_id uuid not null references public.routines(id) on delete cascade,
  by_id uuid not null references public.staff(id) on delete cascade,
  at text not null default '',
  primary key (day, routine_id)
);

create index if not exists attendance_day_idx on public.attendance(day);
create index if not exists schedules_day_idx on public.schedules(day);
create index if not exists requests_status_idx on public.requests(status);

-- ---------- 2. HÀM PHÂN QUYỀN ----------
-- id nhân viên của người đang đăng nhập (null nếu chưa đổi mật khẩu lần đầu / đã nghỉ việc)
create or replace function public.my_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.staff where user_id = auth.uid() and active and not must_change
$$;

create or replace function public.has_perm(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select (pos.perms ->> p)::boolean
    from public.staff s join public.positions pos on pos.id = s.pos_id
    where s.user_id = auth.uid() and s.active and not s.must_change
  ), false)
$$;

create or replace function public.is_mgr() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.staff s join public.positions pos on pos.id = s.pos_id
    where s.user_id = auth.uid() and s.active and not s.must_change
      and exists (select 1 from jsonb_each_text(pos.perms) e where e.value = 'true')
  )
$$;

create or replace function public.pos_elevated(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select exists(select 1 from jsonb_each_text(perms) e where e.value = 'true')
                   from public.positions where id = p), false)
$$;

-- ---------- 3. TRIGGER BẢO VỆ ----------
-- Gán vị trí có quyền quản lý cần quyền "Cài đặt & phân quyền"
create or replace function public.staff_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or current_setting('app.rpc', true) = 'bootstrap' then return new; end if;
  if tg_op = 'UPDATE' and (new.user_id is distinct from old.user_id or new.login_email is distinct from old.login_email
     or (new.must_change is distinct from old.must_change and new.must_change = false))
     and coalesce(current_setting('app.rpc', true), '') = '' then
    raise exception 'Không được sửa trực tiếp thông tin tài khoản đăng nhập';
  end if;
  if (tg_op = 'INSERT' or new.pos_id is distinct from old.pos_id)
     and public.pos_elevated(new.pos_id) and not public.has_perm('settings') then
    raise exception 'Cần quyền "Cài đặt & phân quyền" để gán vị trí có quyền quản lý';
  end if;
  return new;
end $$;
drop trigger if exists staff_guard on public.staff;
create trigger staff_guard before insert or update on public.staff for each row execute function public.staff_guard();

-- Luôn phải còn ít nhất một người đang làm giữ quyền "Cài đặt & phân quyền"
create or replace function public.ensure_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return null; end if;
  if exists (select 1 from public.staff) and not exists (
    select 1 from public.staff s join public.positions p on p.id = s.pos_id
    where s.active and s.user_id is not null and (p.perms ->> 'settings')::boolean
  ) then
    raise exception 'Cần ít nhất một người đang làm giữ quyền "Cài đặt & phân quyền"';
  end if;
  return null;
end $$;
drop trigger if exists ensure_admin_staff on public.staff;
create trigger ensure_admin_staff after update or delete on public.staff for each statement execute function public.ensure_admin();
drop trigger if exists ensure_admin_pos on public.positions;
create trigger ensure_admin_pos after update or delete on public.positions for each statement execute function public.ensure_admin();

-- Sửa công trực tiếp: ghi lại ai sửa, lúc nào
create or replace function public.att_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce(current_setting('app.rpc', true), '') <> '' then return new; end if;
  new.adj := true; new.adj_by := public.my_id(); new.adj_at := now();
  return new;
end $$;
drop trigger if exists att_stamp on public.attendance;
create trigger att_stamp before insert or update on public.attendance for each row execute function public.att_stamp();

-- Công việc: người tạo, mốc thời gian gửi duyệt / hoàn thành
create or replace function public.task_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(public.my_id(), new.created_by); new.created_at := now();
    if new.status = 'done' then new.done_at := now(); end if;
  else
    new.created_by := old.created_by; new.created_at := old.created_at;
    if new.status = 'review' and old.status <> 'review' then new.review_at := now(); end if;
    if new.status = 'done' and old.status <> 'done' then new.done_at := now(); end if;
    if new.status <> 'done' then new.done_at := null; end if;
  end if;
  return new;
end $$;
drop trigger if exists task_stamp on public.tasks;
create trigger task_stamp before insert or update on public.tasks for each row execute function public.task_stamp();

-- Đơn nghỉ: ghi người duyệt
create or replace function public.leave_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    if new.status <> 'pending' then new.decided_by := public.my_id(); new.decided_at := now(); else new.decided_by := null; new.decided_at := null; end if;
  elsif new.status is distinct from old.status then
    new.decided_by := public.my_id(); new.decided_at := now();
  end if;
  return new;
end $$;
drop trigger if exists leave_stamp on public.leaves;
create trigger leave_stamp before insert or update on public.leaves for each row execute function public.leave_stamp();

create or replace function public.req_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  new.created_at := now(); new.status := 'pending'; new.decided_by := null; new.decided_at := null; new.decide_note := '';
  return new;
end $$;
drop trigger if exists req_stamp on public.requests;
create trigger req_stamp before insert on public.requests for each row execute function public.req_stamp();

-- ---------- 4. QUY TẮC TRUY CẬP (RLS) ----------
alter table public.positions enable row level security;
alter table public.staff enable row level security;
alter table public.staff_private enable row level security;
alter table public.settings enable row level security;
alter table public.settings_private enable row level security;
alter table public.schedules enable row level security;
alter table public.attendance enable row level security;
alter table public.tasks enable row level security;
alter table public.leaves enable row level security;
alter table public.requests enable row level security;
alter table public.routines enable row level security;
alter table public.routine_logs enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'vet_%' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Vị trí & phân quyền
create policy vet_pos_read  on public.positions for select to authenticated using (public.my_id() is not null);
create policy vet_pos_write on public.positions for all to authenticated using (public.has_perm('settings')) with check (public.has_perm('settings'));
-- Nhân viên
create policy vet_staff_read  on public.staff for select to authenticated using (public.my_id() is not null or user_id = auth.uid());
create policy vet_staff_write on public.staff for all to authenticated using (public.has_perm('staff')) with check (public.has_perm('staff'));
-- Lương: quản lý nhân sự, người xem báo cáo, hoặc chính mình
create policy vet_priv_read  on public.staff_private for select to authenticated using (public.has_perm('staff') or public.has_perm('report') or staff_id = public.my_id());
create policy vet_priv_write on public.staff_private for all to authenticated using (public.has_perm('staff')) with check (public.has_perm('staff'));
-- Cài đặt (tên cửa hàng, ca làm) — ai cũng đọc được để hiện ở màn hình đăng nhập
create policy vet_set_read  on public.settings for select to anon, authenticated using (true);
create policy vet_set_write on public.settings for update to authenticated using (public.has_perm('settings')) with check (public.has_perm('settings'));
-- Mã chấm công tại quầy: chỉ quản lý thấy
create policy vet_setp_read  on public.settings_private for select to authenticated using (public.has_perm('settings') or public.has_perm('att'));
create policy vet_setp_write on public.settings_private for update to authenticated using (public.has_perm('settings')) with check (public.has_perm('settings'));
-- Lịch ca: cả đội xem, người có quyền Lịch ca sửa
create policy vet_sch_read  on public.schedules for select to authenticated using (public.my_id() is not null);
create policy vet_sch_write on public.schedules for all to authenticated using (public.has_perm('sched')) with check (public.has_perm('sched'));
-- Chấm công: xem của mình (quản lý xem tất cả); chỉ quyền Chấm công được sửa trực tiếp
create policy vet_att_read  on public.attendance for select to authenticated using (staff_id = public.my_id() or public.is_mgr());
create policy vet_att_write on public.attendance for all to authenticated using (public.has_perm('att')) with check (public.has_perm('att'));
-- Công việc: cả đội xem; người có quyền Công việc tạo/sửa/xoá (nhân viên cập nhật tiến độ qua hàm task_progress)
create policy vet_task_read  on public.tasks for select to authenticated using (public.my_id() is not null);
create policy vet_task_write on public.tasks for all to authenticated using (public.has_perm('task')) with check (public.has_perm('task'));
-- Nghỉ phép
create policy vet_lv_read on public.leaves for select to authenticated using (sid = public.my_id() or public.has_perm('leave'));
create policy vet_lv_ins  on public.leaves for insert to authenticated with check ((sid = public.my_id() and status = 'pending') or public.has_perm('leave'));
create policy vet_lv_upd  on public.leaves for update to authenticated using (public.has_perm('leave')) with check (public.has_perm('leave'));
create policy vet_lv_del  on public.leaves for delete to authenticated using ((sid = public.my_id() and status = 'pending') or public.has_perm('leave'));
-- Yêu cầu chỉnh sửa
create policy vet_rq_read on public.requests for select to authenticated using (
  sid = public.my_id() or (type = 'pw' and public.has_perm('staff')) or (type <> 'pw' and public.has_perm('req')));
create policy vet_rq_ins on public.requests for insert to authenticated with check (sid = public.my_id() and type <> 'pw');
create policy vet_rq_del on public.requests for delete to authenticated using (sid = public.my_id() and status = 'pending');
-- Việc định kỳ
create policy vet_rt_read  on public.routines for select to authenticated using (public.my_id() is not null);
create policy vet_rt_write on public.routines for all to authenticated using (public.has_perm('settings')) with check (public.has_perm('settings'));
create policy vet_rl_read  on public.routine_logs for select to authenticated using (public.my_id() is not null);
create policy vet_rl_ins   on public.routine_logs for insert to authenticated with check (by_id = public.my_id());
create policy vet_rl_del   on public.routine_logs for delete to authenticated using (by_id = public.my_id() or public.is_mgr());

-- ---------- 5. HÀM NGHIỆP VỤ (chạy trên máy chủ) ----------
-- Tra email đăng nhập từ mã nhân viên (dùng ở màn hình đăng nhập)
create or replace function public.login_email(p_code text) returns text
language sql stable security definer set search_path = public as $$
  select login_email from public.staff where code = upper(trim(p_code)) and active and user_id is not null
$$;

-- Thông tin tài khoản của người đang đăng nhập
create or replace function public.my_account() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', id, 'code', code, 'name', name, 'must_change', must_change, 'active', active)
  from public.staff where user_id = auth.uid()
$$;

-- Gọi sau khi người dùng đã đổi mật khẩu thành công
create or replace function public.password_changed() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.rpc', 'pw', true);
  update public.staff set must_change = false where user_id = auth.uid() and active;
end $$;

-- Chấm công vào/ra ca: dùng GIỜ MÁY CHỦ, kiểm tra mã tại quầy
create or replace function public.punch(p_code text default '', p_note text default '') returns json
language plpgsql security definer set search_path = public as $$
declare me uuid := public.my_id(); v_tz text; v_code text; v_now timestamp; v_day date; v_hm text; v_y date;
begin
  if me is null then raise exception 'Bạn chưa đăng nhập hoặc chưa đổi mật khẩu lần đầu'; end if;
  perform set_config('app.rpc', 'punch', true);
  select tz into v_tz from public.settings where id = 1;
  select punch_code into v_code from public.settings_private where id = 1;
  if coalesce(v_code, '') <> '' and coalesce(trim(p_code), '') <> v_code then raise exception 'Mã chấm công không đúng'; end if;
  v_now := now() at time zone coalesce(v_tz, 'Asia/Ho_Chi_Minh');
  v_day := v_now::date; v_hm := to_char(v_now, 'HH24:MI'); v_y := v_day - 1;
  if exists (select 1 from public.attendance where staff_id = me and day = v_day and coalesce(time_in,'') <> '' and coalesce(time_out,'') = '') then
    update public.attendance set time_out = v_hm, out_note = left(coalesce(p_note,''), 300) where staff_id = me and day = v_day;
    return json_build_object('action', 'out', 'day', v_day, 'time', v_hm);
  end if;
  if exists (select 1 from public.attendance a join public.schedules s on s.staff_id = a.staff_id and s.day = a.day
             where a.staff_id = me and a.day = v_y and s.code = 'D' and coalesce(a.time_in,'') <> '' and coalesce(a.time_out,'') = '') then
    update public.attendance set time_out = v_hm, out_note = left(coalesce(p_note,''), 300) where staff_id = me and day = v_y;
    return json_build_object('action', 'out', 'day', v_y, 'time', v_hm);
  end if;
  if exists (select 1 from public.attendance where staff_id = me and day = v_day and coalesce(time_out,'') <> '') then
    raise exception 'Hôm nay bạn đã kết thúc ca';
  end if;
  insert into public.attendance(staff_id, day, time_in, in_note) values (me, v_day, v_hm, left(coalesce(p_note,''), 300))
  on conflict (staff_id, day) do update set time_in = excluded.time_in, in_note = excluded.in_note;
  return json_build_object('action', 'in', 'day', v_day, 'time', v_hm);
end $$;

-- Nhân viên cập nhật tiến độ việc được giao (trạng thái, đánh dấu checklist, trao đổi)
create or replace function public.task_progress(p_id uuid, p_status text default null, p_check jsonb default null, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := public.my_id(); t public.tasks; mgr boolean := public.has_perm('task'); ok boolean;
begin
  if me is null then raise exception 'Bạn chưa đăng nhập'; end if;
  select * into t from public.tasks where id = p_id for update;
  if not found then raise exception 'Không tìm thấy công việc'; end if;
  if not mgr and t.sid is distinct from me then raise exception 'Chỉ người phụ trách hoặc quản lý mới cập nhật được'; end if;
  if p_status is not null and p_status <> t.status then
    if not mgr and not ((t.status = 'todo' and p_status = 'doing') or (t.status = 'doing' and p_status = 'review')) then
      raise exception 'Bạn không đổi được sang trạng thái này';
    end if;
    update public.tasks set status = p_status where id = p_id;
  end if;
  if p_check is not null then
    if not mgr then
      select jsonb_array_length(p_check) = jsonb_array_length(t.checklist)
         and coalesce(bool_and(a.v ->> 't' = b.v ->> 't'), true)
        into ok
        from jsonb_array_elements(p_check) with ordinality a(v, i)
        join jsonb_array_elements(t.checklist) with ordinality b(v, i) on a.i = b.i;
      if not coalesce(ok, false) then raise exception 'Chỉ được đánh dấu các mục có sẵn'; end if;
    end if;
    update public.tasks set checklist = (
      select coalesce(jsonb_agg(jsonb_build_object('t', left(e ->> 't', 200), 'ok', coalesce((e ->> 'ok')::boolean, false)) order by i), '[]'::jsonb)
      from jsonb_array_elements(p_check) with ordinality x(e, i)) where id = p_id;
  end if;
  if coalesce(trim(p_note), '') <> '' then
    update public.tasks set notes = notes || jsonb_build_array(jsonb_build_object('by', me, 'at', now(), 't', left(trim(p_note), 1000))) where id = p_id;
  end if;
end $$;

-- Duyệt / từ chối yêu cầu chỉnh sửa — duyệt xong tự áp dụng thay đổi
create or replace function public.decide_request(p_id uuid, p_ok boolean, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := public.my_id(); r public.requests;
begin
  select * into r from public.requests where id = p_id for update;
  if not found then raise exception 'Không tìm thấy yêu cầu'; end if;
  if r.status <> 'pending' then raise exception 'Yêu cầu đã được xử lý'; end if;
  if r.type = 'pw' then
    if not public.has_perm('staff') then raise exception 'Bạn không có quyền'; end if;
    if p_ok then raise exception 'Hãy dùng nút "Duyệt & cấp mật khẩu tạm"'; end if;
  elsif not public.has_perm('req') then raise exception 'Bạn không có quyền duyệt yêu cầu';
  end if;
  perform set_config('app.rpc', 'decide', true);
  if p_ok then
    if r.type = 'att' then
      insert into public.attendance(staff_id, day, time_in, time_out, adj, adj_by, adj_at, adj_note)
      values (r.sid, r.day, nullif(r.after ->> 'in', ''), nullif(r.after ->> 'out', ''), true, me, now(), 'Duyệt yêu cầu: ' || r.reason)
      on conflict (staff_id, day) do update set time_in = excluded.time_in, time_out = excluded.time_out,
        adj = true, adj_by = me, adj_at = now(), adj_note = excluded.adj_note;
    elsif r.type = 'shift' then
      insert into public.schedules(staff_id, day, code) values (r.sid, r.day, coalesce(r.after ->> 'code', ''))
      on conflict (staff_id, day) do update set code = excluded.code;
    elsif r.type = 'task' then
      update public.tasks set due = (r.after ->> 'due')::date,
        notes = notes || jsonb_build_array(jsonb_build_object('by', me, 'at', now(), 't', 'Đã duyệt gia hạn đến ' || to_char((r.after ->> 'due')::date, 'DD/MM')))
      where id = r.task_id;
    elsif r.type = 'info' then
      update public.staff set phone = coalesce(r.after ->> 'phone', phone), email = coalesce(r.after ->> 'email', email) where id = r.sid;
    end if;
  end if;
  update public.requests set status = case when p_ok then 'ok' else 'no' end, decided_by = me, decided_at = now(),
    decide_note = left(coalesce(p_note, ''), 300) where id = p_id;
end $$;

-- Quên mật khẩu (chưa đăng nhập): kiểm tra mã NV + SĐT, tạo yêu cầu cho quản lý
create or replace function public.request_password_reset(p_code text, p_phone text, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
declare s public.staff;
begin
  select * into s from public.staff where code = upper(trim(p_code)) and active;
  if not found or regexp_replace(coalesce(s.phone, ''), '\D', '', 'g') = ''
     or regexp_replace(s.phone, '\D', '', 'g') <> regexp_replace(coalesce(p_phone, ''), '\D', '', 'g') then
    perform pg_sleep(0.4); return;
  end if;
  if exists (select 1 from public.requests where sid = s.id and type = 'pw' and status = 'pending') then return; end if;
  perform set_config('app.rpc', 'pw', true);
  insert into public.requests(sid, type, reason) values (s.id, 'pw', left(coalesce(p_note, ''), 300));
end $$;

-- Thêm nhân viên mới, gắn với tài khoản đăng nhập vừa tạo
create or replace function public.add_staff(p jsonb, p_user uuid, p_email text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.has_perm('staff') then raise exception 'Bạn không có quyền thêm nhân viên'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'Tài khoản đăng nhập không tồn tại'; end if;
  if exists (select 1 from public.staff where user_id = p_user) then raise exception 'Tài khoản đăng nhập đã được dùng'; end if;
  perform set_config('app.rpc', 'add', true);
  insert into public.staff(code, name, pos_id, dept, phone, email, start_date, active, user_id, login_email, must_change)
  values (upper(trim(p ->> 'code')), trim(p ->> 'name'), nullif(p ->> 'pos_id', '')::uuid, coalesce(p ->> 'dept', ''),
          coalesce(p ->> 'phone', ''), coalesce(p ->> 'email', ''), nullif(p ->> 'start_date', '')::date, true, p_user, lower(p_email), true)
  returning id into v_id;
  insert into public.staff_private(staff_id, salary) values (v_id, greatest(coalesce((p ->> 'salary')::bigint, 0), 0));
  return v_id;
end $$;

-- Cấp mật khẩu tạm: chuyển nhân viên sang tài khoản đăng nhập mới, huỷ tài khoản cũ
create or replace function public.relink_account(p_staff uuid, p_user uuid, p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare v_old uuid; me uuid := public.my_id();
begin
  if not public.has_perm('staff') then raise exception 'Bạn không có quyền cấp mật khẩu'; end if;
  if p_staff = me then raise exception 'Hãy tự đổi mật khẩu trong mục Tài khoản'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'Tài khoản đăng nhập không tồn tại'; end if;
  if exists (select 1 from public.staff where user_id = p_user) then raise exception 'Tài khoản đăng nhập đã được dùng'; end if;
  select user_id into v_old from public.staff where id = p_staff for update;
  if not found then raise exception 'Không tìm thấy nhân viên'; end if;
  perform set_config('app.rpc', 'relink', true);
  update public.staff set user_id = p_user, login_email = lower(p_email), must_change = true where id = p_staff;
  update public.requests set status = 'ok', decided_by = me, decided_at = now(), decide_note = 'Đã cấp mật khẩu tạm'
   where sid = p_staff and type = 'pw' and status = 'pending';
  if v_old is not null then
    begin delete from auth.users where id = v_old; exception when others then null; end;
  end if;
end $$;

-- Thiết lập lần đầu: người đầu tiên trở thành quản lý toàn quyền
create or replace function public.bootstrap_admin(p_code text, p_name text, p_shop text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_pos uuid; v_id uuid;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  if exists (select 1 from public.staff) then raise exception 'Hệ thống đã được thiết lập'; end if;
  perform set_config('app.rpc', 'bootstrap', true);
  select id into v_pos from public.positions where (perms ->> 'settings')::boolean order by ord limit 1;
  if v_pos is null then
    insert into public.positions(name, perms, ord) values ('Quản lý cửa hàng',
      '{"att":true,"sched":true,"task":true,"leave":true,"req":true,"staff":true,"report":true,"settings":true}', 1)
    on conflict (name) do update set perms = excluded.perms returning id into v_pos;
  end if;
  insert into public.staff(code, name, pos_id, dept, active, user_id, login_email, must_change, start_date)
  values (upper(trim(p_code)), trim(p_name), v_pos, 'Quản lý', true, auth.uid(), lower(auth.jwt() ->> 'email'), false, current_date)
  returning id into v_id;
  insert into public.staff_private(staff_id, salary) values (v_id, 0);
  if coalesce(trim(p_shop), '') <> '' then update public.settings set shop = trim(p_shop) where id = 1; end if;
  return v_id;
end $$;

create or replace function public.is_setup() returns boolean
language sql stable security definer set search_path = public as $$ select exists (select 1 from public.staff) $$;

-- ---------- 6. QUYỀN TRUY CẬP HÀM & BẢNG ----------
grant usage on schema public to anon, authenticated;
grant select on public.settings to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.my_id(), public.has_perm(text), public.is_mgr(), public.pos_elevated(uuid) to anon, authenticated;
grant execute on function public.login_email(text), public.request_password_reset(text, text, text), public.is_setup() to anon, authenticated;
grant execute on function public.my_account(), public.password_changed(), public.punch(text, text),
  public.task_progress(uuid, text, jsonb, text), public.decide_request(uuid, boolean, text),
  public.add_staff(jsonb, uuid, text), public.relink_account(uuid, uuid, text), public.bootstrap_admin(text, text, text) to authenticated;

-- ---------- 7. CẬP NHẬT TRỰC TIẾP (Realtime) ----------
do $$ declare t text; begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['staff','positions','settings','schedules','attendance','tasks','leaves','requests','routines','routine_logs'] loop
      begin execute format('alter publication supabase_realtime add table public.%I', t);
      exception when duplicate_object then null; end;
    end loop;
  end if;
end $$;
