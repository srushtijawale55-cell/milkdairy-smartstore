# Siddhart Udyog Samuh — Dairy E-commerce

A React + Vite storefront with a Supabase PostgreSQL backend, customer cart/checkout, secure owner dashboard, product image storage, enquiries, and a server-side order notification function.

## Business details already filled in
- Business: Siddhart Udyog Samuh — मिल्क & मिल्क प्रॉडक्ट
- Location: Ghugii, Post Mendha, Taluka & District Dharashiv, Maharashtra, India
- Phone / WhatsApp: 7775088555; alternate phone: 9689548289
- Khava ₹250/kg; Paneer ₹300/kg; Ghee ₹300/kg; Pedha ₹200/kg
- Milk and Lassi are set to **Price on request** because a confirmed price was not provided.
- Email and social media links are not configured because they were not provided.

## 1. Install and run in VS Code
1. Install Node.js LTS from https://nodejs.org/.
2. Extract this ZIP, open the `siddhart-dairy` folder in VS Code.
3. Open Terminal → New Terminal and run:
   ```bash
   npm install
   ```
4. Copy `.env.example` to `.env.local` and fill in your Supabase Project URL and anon/public key.
5. Run:
   ```bash
   npm run dev
   ```
6. Open the local URL printed by Vite (usually http://localhost:5173). Live Server is not used for this React app; run it with Vite.

## 2. Supabase database setup
1. Create a project at https://supabase.com/.
2. Open SQL Editor → New query.
3. Paste and run the complete `supabase/schema.sql` file.
4. In Project Settings → API, copy Project URL and anon/public key into `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
5. Restart Vite after editing environment variables (`Ctrl+C`, then `npm run dev`).

## 3. Create the admin account securely
1. In Supabase → Authentication → Users → Add user, create the owner's email/password account.
2. Copy that user's UUID.
3. In SQL Editor, run this using the real UUID:
   ```sql
   insert into public.admins(user_id) values ('PASTE-AUTH-USER-UUID-HERE');
   ```
4. Visit `/admin` and sign in. The dashboard route is `/admin/dashboard`.
5. Never put a service-role key, database password, email API key, or WhatsApp token in `.env.local` or frontend source. Only the Supabase anon/public key belongs in Vite frontend config; RLS and RPC enforce access.

## 4. Order notifications (optional server-side setup)
The order is committed to PostgreSQL first. The storefront then invokes the Edge Function. A notification failure does not roll back the saved order; check the dashboard for every order.

Install Supabase CLI, log in, link the project, then deploy:
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy order-notification
supabase secrets set RESEND_API_KEY=YOUR_RESEND_KEY ADMIN_EMAIL=YOUR_ADMIN_EMAIL EMAIL_FROM='Siddhart Orders <verified-sender@your-domain>'
```
For WhatsApp Cloud API, set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `ADMIN_WHATSAPP` as function secrets. You must configure a Meta WhatsApp Business Cloud API sender and comply with Meta's messaging/template rules. This integration sends a text notification to the configured admin number; it is not a customer WhatsApp order confirmation.

## 5. Product images and prices
- Admin → Products lets you add/edit/delete products, update prices and units, set availability, paste an image URL, or upload an image to Supabase Storage.
- Uploaded images are limited to 5 MB and JPEG/PNG/WebP.
- Price and availability are loaded from the database. Checkout calls the `place_customer_order` SQL function, which checks current database prices and availability and snapshots product name, unit, price and quantity into `order_items`.
- Milk and Lassi are intentionally not orderable online until the owner enters a price and turns off “Price on request”.

## 6. Deploy the website
1. Push this folder to a private/public GitHub repository.
2. Import it into Vercel or Netlify.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's Environment Variables.
4. Build command: `npm run build`; output directory: `dist`.
5. Add an SPA rewrite so routes such as `/admin/dashboard` resolve to `index.html` (Vercel handles common Vite SPA routing; for Netlify add a `_redirects` file with `/* /index.html 200`).
6. Redeploy after environment variables are set. Connect a custom domain if desired.

## 7. Test checklist
- [ ] Public products load from Supabase and show current database prices.
- [ ] Search/category filters work.
- [ ] Add, remove, increase/decrease cart quantities; refresh page and confirm cart persists.
- [ ] Price-on-request items cannot be submitted before price confirmation.
- [ ] Checkout rejects invalid mobile numbers and missing required details.
- [ ] Place an order and confirm a unique order number and item price snapshots in `orders` / `order_items`.
- [ ] Refresh dashboard and verify order appears; update each status.
- [ ] Sign out and verify dashboard data is inaccessible.
- [ ] Add/edit/delete product and upload an image as admin.
- [ ] Submit enquiry and verify it appears in `customer_enquiries` (visible to admins).
- [ ] Test mobile viewport and a real Android browser.
- [ ] Configure and test Edge Function email/WhatsApp notifications separately.

## Notes / configuration still required
- Supabase project URL and anon key, owner admin account, and deployment account.
- Confirmed Milk and Lassi prices.
- Confirm whether the public business phone and WhatsApp number should both be 7775088555; alternate phone 9689548289 is displayed as a second contact number.
- Business email and social profile URLs, if you want them displayed.
- Exact Google Maps pin / plus code. The map currently searches Ghugii, Dharashiv and should be checked by the owner.

## Security notes
RLS is enabled for all application tables. Public users can read available products and submit constrained enquiries. Customer order creation is through a security-definer RPC that fetches prices server-side and inserts the order and snapshot rows atomically. Only UUIDs in `public.admins` can use admin policies. Do not expose the Supabase service-role key. Review the SQL policies and test with a non-admin account before going live.
