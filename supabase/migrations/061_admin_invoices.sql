-- Standalone admin invoices & receipts (no product_orders / inventory coupling).

create table if not exists public.admin_document_sequences (
  document_type text not null,
  year int not null,
  last_value int not null default 0,
  primary key (document_type, year),
  constraint admin_document_sequences_type_valid check (document_type in ('invoice', 'receipt')),
  constraint admin_document_sequences_year_valid check (year >= 2000 and year <= 2100),
  constraint admin_document_sequences_last_value_valid check (last_value >= 0)
);

create table if not exists public.admin_invoices (
  id text primary key,
  document_type text not null,
  document_number text,
  status text not null default 'draft',
  customer_id text,
  customer_name text not null default '',
  customer_email text not null default '',
  customer_phone text not null default '',
  customer_address text not null default '',
  subtotal_amount numeric(14, 2) not null default 0,
  discount_amount numeric(14, 2) not null default 0,
  tax_amount numeric(14, 2) not null default 0,
  total_amount numeric(14, 2) not null default 0,
  currency text not null default 'UGX',
  issue_date date,
  due_date date,
  paid_at timestamptz,
  payment_method text,
  payment_reference text not null default '',
  notes text not null default '',
  internal_notes text not null default '',
  linked_invoice_id text references public.admin_invoices(id) on delete set null,
  emailed_at timestamptz,
  email_to text not null default '',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create unique index if not exists admin_invoices_document_number_uidx
  on public.admin_invoices (document_number)
  where document_number is not null;

create index if not exists admin_invoices_status_idx on public.admin_invoices (status);
create index if not exists admin_invoices_document_type_idx on public.admin_invoices (document_type);
create index if not exists admin_invoices_created_at_idx on public.admin_invoices (created_at desc);
create index if not exists admin_invoices_customer_email_idx on public.admin_invoices (customer_email);
create index if not exists admin_invoices_customer_name_idx on public.admin_invoices (customer_name);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoices_document_type_valid'
      and conrelid = 'public.admin_invoices'::regclass
  ) then
    alter table public.admin_invoices add constraint admin_invoices_document_type_valid check (
      document_type in ('invoice', 'receipt')
    );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoices_status_valid'
      and conrelid = 'public.admin_invoices'::regclass
  ) then
    alter table public.admin_invoices add constraint admin_invoices_status_valid check (
      status in ('draft', 'issued', 'paid', 'void')
    );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoices_currency_ugx'
      and conrelid = 'public.admin_invoices'::regclass
  ) then
    alter table public.admin_invoices add constraint admin_invoices_currency_ugx check (currency = 'UGX');
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoices_amounts_non_negative'
      and conrelid = 'public.admin_invoices'::regclass
  ) then
    alter table public.admin_invoices add constraint admin_invoices_amounts_non_negative check (
      subtotal_amount >= 0
      and discount_amount >= 0
      and tax_amount >= 0
      and total_amount >= 0
    );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoices_payment_method_valid'
      and conrelid = 'public.admin_invoices'::regclass
  ) then
    alter table public.admin_invoices add constraint admin_invoices_payment_method_valid check (
      payment_method is null
      or payment_method in ('cash', 'mobile_money', 'bank_transfer', 'card', 'other')
    );
  end if;
end $$;

create table if not exists public.admin_invoice_line_items (
  id text primary key,
  invoice_id text not null references public.admin_invoices(id) on delete cascade,
  sort_order int not null default 0,
  product_id text,
  description text not null,
  sku text,
  quantity numeric(14, 3) not null default 1,
  unit_amount numeric(14, 2) not null default 0,
  line_discount_amount numeric(14, 2) not null default 0,
  line_total_amount numeric(14, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists admin_invoice_line_items_invoice_id_idx
  on public.admin_invoice_line_items (invoice_id, sort_order);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoice_line_items_description_not_blank'
      and conrelid = 'public.admin_invoice_line_items'::regclass
  ) then
    alter table public.admin_invoice_line_items add constraint admin_invoice_line_items_description_not_blank check (
      length(trim(description)) > 0
    );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoice_line_items_qty_positive'
      and conrelid = 'public.admin_invoice_line_items'::regclass
  ) then
    alter table public.admin_invoice_line_items add constraint admin_invoice_line_items_qty_positive check (quantity > 0);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'admin_invoice_line_items_amounts_non_negative'
      and conrelid = 'public.admin_invoice_line_items'::regclass
  ) then
    alter table public.admin_invoice_line_items add constraint admin_invoice_line_items_amounts_non_negative check (
      unit_amount >= 0
      and line_discount_amount >= 0
      and line_total_amount >= 0
    );
  end if;
end $$;

create or replace function public.admin_invoices_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists admin_invoices_set_updated_at on public.admin_invoices;
create trigger admin_invoices_set_updated_at
  before update on public.admin_invoices
  for each row
  execute procedure public.admin_invoices_set_updated_at();

create or replace function public.next_admin_document_number(p_type text)
returns text
language plpgsql
as $$
declare
  v_year int := extract(year from now())::int;
  v_prefix text;
  v_next int;
begin
  if p_type not in ('invoice', 'receipt') then
    raise exception 'Invalid document type: %', p_type;
  end if;

  v_prefix := case when p_type = 'invoice' then 'INV' else 'RCP' end;

  insert into public.admin_document_sequences (document_type, year, last_value)
  values (p_type, v_year, 1)
  on conflict (document_type, year)
  do update set last_value = public.admin_document_sequences.last_value + 1
  returning last_value into v_next;

  return v_prefix || '-' || v_year::text || '-' || lpad(v_next::text, 5, '0');
end;
$$;

alter table public.admin_document_sequences enable row level security;
alter table public.admin_invoices enable row level security;
alter table public.admin_invoice_line_items enable row level security;

comment on table public.admin_invoices is 'Standalone admin invoices and receipts (not tied to product_orders).';
comment on table public.admin_invoice_line_items is 'Line items for admin invoices/receipts; product_id optional for catalog lines.';
comment on table public.admin_document_sequences is 'Yearly counters for INV-/RCP- document numbers.';
comment on function public.next_admin_document_number(text) is 'Atomically allocate next INV-YYYY-##### or RCP-YYYY-#####.';
