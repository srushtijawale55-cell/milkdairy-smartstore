-- Siddhart Udyog Samuh: run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admins where user_id = auth.uid()); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10,2) check (price is null or price >= 0),
  unit text not null default 'kg' check (unit in ('kg','litre','piece')),
  price_on_request boolean not null default false,
  image_url text,
  available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('SUS-' || upper(substr(encode(gen_random_bytes(6),'hex'),1,10))),
  customer_name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  address text not null,
  village text not null,
  instructions text not null default '',
  total_amount numeric(10,2) not null check(total_amount >= 0),
  status text not null default 'Pending' check(status in ('Pending','Confirmed','Preparing','Delivered','Cancelled')),
  created_at timestamptz not null default now()
);
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit text not null,
  unit_price numeric(10,2) not null check(unit_price >= 0),
  quantity integer not null check(quantity between 1 and 999),
  line_total numeric(10,2) not null check(line_total >= 0)
);
create table if not exists public.customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  message text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.business_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.customer_enquiries enable row level security;
alter table public.business_settings enable row level security;

create policy "Admins can read admins" on public.admins for select to authenticated using (public.is_admin());
create policy "Anyone can view available products" on public.products for select to anon, authenticated using (available or public.is_admin());
create policy "Admins manage products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins read orders" on public.orders for select to authenticated using (public.is_admin());
create policy "Admins update orders" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins read order items" on public.order_items for select to authenticated using (public.is_admin());
create policy "Admins read enquiries" on public.customer_enquiries for select to authenticated using (public.is_admin());
create policy "Anyone can submit enquiry" on public.customer_enquiries for insert to anon, authenticated with check (char_length(name) between 2 and 100 and mobile ~ '^[6-9][0-9]{9}$' and char_length(message) between 2 and 2000);
create policy "Admins manage business settings" on public.business_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Public can read public contact settings" on public.business_settings for select to anon, authenticated using (key in ('phone','whatsapp'));

-- Customers cannot directly insert orders/items. This RPC validates prices from the DB
-- and stores product name, unit and price snapshots in one transaction.
create or replace function public.place_customer_order(
  p_customer_name text, p_mobile text, p_address text, p_village text,
  p_instructions text, p_items jsonb
) returns jsonb language plpgsql security definer set search_path = public
as $$
declare v_order_id uuid; v_order_number text; v_total numeric(10,2) := 0; v_item jsonb; v_product public.products%rowtype; v_qty integer; v_line numeric(10,2);
begin
  if length(trim(p_customer_name)) not between 2 and 100 then raise exception 'Enter a valid customer name'; end if;
  if p_mobile !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid 10-digit mobile number'; end if;
  if length(trim(p_address)) not between 5 and 500 then raise exception 'Enter a complete delivery address'; end if;
  if length(trim(p_village)) not between 2 and 100 then raise exception 'Enter a valid village name'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then raise exception 'Cart is empty or too large'; end if;
  insert into public.orders(customer_name,mobile,address,village,instructions,total_amount)
  values(trim(p_customer_name),p_mobile,trim(p_address),trim(p_village),coalesce(left(trim(p_instructions),1000),''),0)
  returning id,order_number into v_order_id,v_order_number;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if (v_item->>'quantity') !~ '^[0-9]{1,3}$' then raise exception 'Invalid quantity'; end if;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty < 1 or v_qty > 999 then raise exception 'Invalid quantity'; end if;
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and available=true for share;
    if not found then raise exception 'A product is unavailable'; end if;
    if v_product.price is null or v_product.price_on_request then raise exception 'A product needs price confirmation'; end if;
    v_line := v_product.price * v_qty; v_total := v_total + v_line;
    insert into public.order_items(order_id,product_id,product_name,unit,unit_price,quantity,line_total)
    values(v_order_id,v_product.id,v_product.name,v_product.unit,v_product.price,v_qty,v_line);
  end loop;
  update public.orders set total_amount=v_total where id=v_order_id;
  return jsonb_build_object('order_id',v_order_number,'total_amount',v_total);
end; $$;
revoke all on function public.place_customer_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.place_customer_order(text,text,text,text,text,jsonb) to anon, authenticated;

-- Seed catalog. Re-running will not duplicate these product names.
insert into public.products(name,description,price,unit,price_on_request,available,image_url)
select v.name,v.description,v.price,v.unit,v.price_on_request,true,v.image_url
from (values
 ('Khava','Rich and creamy traditional khava.',250::numeric,'kg',false,'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900'),
 ('Paneer','Soft, fresh paneer for everyday cooking.',300::numeric,'kg',false,'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900'),
 ('Milk (Dudh)','Fresh milk for your daily needs.',null::numeric,'litre',true,'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=900'),
 ('Lassi','Refreshing dairy goodness.',null::numeric,'litre',true,'https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=900'),
 ('Ghee','Aromatic ghee for your kitchen.',300::numeric,'kg',false,'https://images.unsplash.com/photo-1630409346824-4f0e7b080087?w=900'),
 ('Pedha','A delightful traditional milk sweet.',200::numeric,'kg',false,'https://images.unsplash.com/photo-1605197161470-5d8e3f6f3c4d?w=900')
) as v(name,description,price,unit,price_on_request,image_url)
where not exists(select 1 from public.products p where lower(p.name)=lower(v.name));
insert into public.business_settings(key,value) values('phone','7775088555'),('whatsapp','7775088555') on conflict(key) do nothing;

-- Product image bucket: public reads; only admins upload/update/delete.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy "Public can view product images" on storage.objects for select using (bucket_id='product-images');
create policy "Admins upload product images" on storage.objects for insert to authenticated with check (bucket_id='product-images' and public.is_admin());
create policy "Admins update product images" on storage.objects for update to authenticated using (bucket_id='product-images' and public.is_admin()) with check (bucket_id='product-images' and public.is_admin());
create policy "Admins delete product images" on storage.objects for delete to authenticated using (bucket_id='product-images' and public.is_admin());
