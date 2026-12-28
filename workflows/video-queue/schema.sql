create table public.video_orders (
  order_id text primary key,
  status text not null default 'pending'
    check (status in ('pending','submitting','rendering','failed','timeout','delivered')),
  job_id text unique,
  message_id text
);
alter table public.video_orders enable row level security;
