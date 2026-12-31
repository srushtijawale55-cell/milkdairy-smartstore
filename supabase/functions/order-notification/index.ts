// Deploy with Supabase CLI. Set RESEND_API_KEY, ADMIN_EMAIL and SUPABASE_URL.
// Optional WhatsApp Cloud API: set WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID,
// and ADMIN_WHATSAPP (E.164 digits, e.g. 9177...). Never put these secrets in Vite env.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  try {
    const { order_id } = await req.json();
    if (!order_id) return Response.json({ error: 'order_id required' }, { status: 400 });
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: order, error } = await supabase.from('orders').select('*,order_items(*)').eq('order_number', order_id).single();
    if (error || !order) return Response.json({ error: 'Order not found' }, { status: 404 });
    const lines = order.order_items.map((i: any) => `${i.product_name} × ${i.quantity} ${i.unit} — ₹${i.line_total}`).join('\n');
    const message = `New order ${order.order_number}\nCustomer: ${order.customer_name}\nMobile: ${order.mobile}\nAddress: ${order.address}, ${order.village}\nItems:\n${lines}\nTotal: ₹${order.total_amount}\nInstructions: ${order.instructions || 'None'}`;
    const results: Record<string, string> = {};
    const resend = Deno.env.get('RESEND_API_KEY'); const adminEmail = Deno.env.get('ADMIN_EMAIL');
    if (resend && adminEmail) {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${resend}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: Deno.env.get('EMAIL_FROM') || 'Siddhart Orders <onboarding@resend.dev>', to: [adminEmail], subject: `New dairy order ${order.order_number}`, text: message }) });
      results.email = r.ok ? 'sent' : `failed: ${await r.text()}`;
    } else results.email = 'not_configured';
    const token = Deno.env.get('WHATSAPP_TOKEN'), phoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID'), adminWa = Deno.env.get('ADMIN_WHATSAPP');
    if (token && phoneId && adminWa) {
      const r = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: adminWa, type: 'text', text: { body: message } }) });
      results.whatsapp = r.ok ? 'sent' : `failed: ${await r.text()}`;
    } else results.whatsapp = 'not_configured';
    return Response.json({ order_id, notifications: results });
  } catch (e) { return Response.json({ error: String(e) }, { status: 500 }); }
});
