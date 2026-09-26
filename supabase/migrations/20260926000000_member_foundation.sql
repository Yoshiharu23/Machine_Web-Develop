-- B03: 会員の資格・所属・運用役割を分離する。B04までは個人データを原則拒否。
create table public.departments (
  id text primary key check (id in ('finance', 'ai-data', 'app-development')),
  name text not null check (char_length(name) between 1 and 80)
);

create table public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

create table public.department_memberships (
  member_id uuid not null references public.members(id) on delete cascade,
  department_id text not null references public.departments(id),
  primary key (member_id, department_id)
);

create table public.member_operation_roles (
  member_id uuid not null references public.members(id) on delete cascade,
  role text not null check (role in ('operator', 'operations_lead')),
  primary key (member_id, role)
);

create table public.operator_department_scopes (
  member_id uuid not null references public.members(id) on delete cascade,
  department_id text not null references public.departments(id),
  primary key (member_id, department_id)
);

comment on table public.members is '会員資格。Authアカウントの存在だけではアプリ利用を許可しない。';
comment on table public.member_operation_roles is 'アプリの運用役割。開発者のインフラ権限を含めない。';
comment on table public.operator_department_scopes is '運用の担当部門。所属・運用役割とは別に認可時に照合する。';

alter table public.departments enable row level security;
alter table public.members enable row level security;
alter table public.department_memberships enable row level security;
alter table public.member_operation_roles enable row level security;
alter table public.operator_department_scopes enable row level security;

revoke all on public.departments, public.members, public.department_memberships,
  public.member_operation_roles, public.operator_department_scopes from anon, authenticated;
grant select on public.departments, public.members, public.department_memberships,
  public.member_operation_roles, public.operator_department_scopes to anon, authenticated;
grant all on public.departments, public.members, public.department_memberships,
  public.member_operation_roles, public.operator_department_scopes to service_role;

-- 部門名のみ公開情報。会員・所属・運用役割はポリシー未定義により全件拒否。
create policy departments_public_read on public.departments
  for select to anon, authenticated using (true);
