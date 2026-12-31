import React, { createContext, useContext, useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingBag, Menu, X, Milk, Leaf, ShieldCheck, Search, Plus, Minus,
  Trash2, ArrowRight, Phone, MapPin, MessageCircle, LogOut, Package,
  CheckCircle, AlertCircle
} from 'lucide-react';
import { supabase, isConfigured } from './supabase';
import { QRCodeSVG } from 'qrcode.react';

const BUSINESS = 'Siddhart Udyog Samuh';
const WHATSAPP = '917775088555';
const PHONE = '7775088555';
const ALT_PHONE = '9689548289';

const CartCtx = createContext(null);
const useCart = () => useContext(CartCtx);
const money = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const fallbackProducts = [
  { id: 'khava', name: 'Khava', description: 'Rich and creamy traditional khava.', price: 250, unit: 'kg', available: true, image_url: '/images/khava.jpg' },
  { id: 'paneer', name: 'Paneer', description: 'Soft, fresh paneer for everyday cooking.', price: 300, unit: 'kg', available: true, image_url: '/images/paneer.jpg' },
  { id: 'milk', name: 'Milk (Dudh)', description: 'Fresh milk for your daily needs. Contact us for today’s price.', price: null, unit: 'litre', price_on_request: true, available: true, image_url: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=900' },
  { id: 'lassi', name: 'Lassi', description: 'Refreshing dairy goodness. Contact us for today’s price.', price: null, unit: 'litre', price_on_request: true, available: true, image_url: '/images/lassi.jpg' },
  { id: 'ghee', name: 'Ghee', description: 'Aromatic ghee for your kitchen.', price: 300, unit: 'kg', available: true, image_url: '/images/ghee.jpg' },
  { id: 'Pedha', name: 'Pedha', description: 'A delightful traditional milk sweet.', price: 200, unit: 'kg', available: true, image_url: '/images/pedha.jpg' }
];

function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('siddhart-cart') || '[]'); }
    catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem('siddhart-cart', JSON.stringify(items));
  }, [items]);
  const add = (product, quantity = 1) => setItems(old => {
    const found = old.find(x => x.id === product.id);
    return found
      ? old.map(x => x.id === product.id ? { ...x, quantity: x.quantity + quantity } : x)
      : [...old, { ...product, quantity }];
  });
  const change = (id, quantity) => setItems(old => old.map(x =>
    x.id === id ? { ...x, quantity: Math.max(1, quantity) } : x
  ));
  const remove = id => setItems(old => old.filter(x => x.id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((sum, x) => sum + x.quantity, 0);
  const total = items.reduce((sum, x) => sum + (Number(x.price) || 0) * x.quantity, 0);
  return <CartCtx.Provider value={{ items, add, change, remove, clear, count, total }}>{children}</CartCtx.Provider>;
}

function useProducts() {
  const [products, setProducts] = useState(fallbackProducts);
  const [loading, setLoading] = useState(Boolean(isConfigured));
  const reload = async () => {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase.from('products').select('*').order('created_at');
    if (!error && data?.length) setProducts(data);
    setLoading(false);
  };
  useEffect(() => { reload(); }, []);
  return { products, reload, loading, setProducts };
}

function Header() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const nav = [['Home', '/'], ['Products', '/products'], ['About Us', '/about'], ['Contact Us', '/contact']];
  return (
    <header className="header">
      <div className="nav-wrap">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark"><Milk size={24} /></span>
          <span><b>{BUSINESS}</b><small>मिल्क & मिल्क प्रॉडक्ट</small></span>
        </Link>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
        <nav className={open ? 'nav open' : 'nav'}>
          {nav.map(([label, path]) => <NavLink key={path} to={path} onClick={() => setOpen(false)}>{label}</NavLink>)}
          <NavLink to="/cart" className="cart-link" onClick={() => setOpen(false)}>
            <ShoppingBag size={18} /> Cart <span className="cart-count">{count}</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link to="/" className="brand footer-brand"><span className="brand-mark"><Milk /></span><span><b>{BUSINESS}</b><small>मिल्क & मिल्क प्रॉडक्ट</small></span></Link>
          <p>Freshness and quality in every bite. Thank you for choosing our dairy products.</p>
        </div>
        <div><h4>Quick Links</h4><Link to="/products">Our Products</Link><Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link><Link to="/admin">Admin Login</Link></div>
        <div>
          <h4>Contact</h4>
          <p><MapPin size={16} /> Ghugii, Post Mendha, Dharashiv, Maharashtra</p>
          <p><Phone size={16} /> {PHONE} / {ALT_PHONE}</p>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp Us</a>
        </div>
      </div>
      <div className="copyright">© {new Date().getFullYear()} {BUSINESS}. All rights reserved.</div>
    </footer>
  );
}

function ProductCard({ p }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const askPrice = p.price_on_request || p.price == null;
  const image = p.image_url || fallbackProducts.find(x => x.name === p.name)?.image_url || fallbackProducts[0].image_url;
  const message = encodeURIComponent(`Hello, please share today's price for ${p.name}.`);
  return (
    <article className="product-card">
      <div className="product-image"><img src={image} alt={p.name} />{!p.available && <span className="sold-tag">Unavailable</span>}</div>
      <div className="product-info">
        <div className="product-heading"><h3>{p.name}</h3><span className="unit">per {p.unit}</span></div>
        <p>{p.description}</p>
        <div className="product-bottom"><strong>{askPrice ? 'Price on request' : `${money(p.price)} / ${p.unit}`}</strong></div>
        <div className="card-actions">
          <div className="qty">
            <button onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={14} /></button>
            <span>{qty}</span>
            <button onClick={() => setQty(qty + 1)}><Plus size={14} /></button>
          </div>
          {askPrice
            ? <a className="btn btn-small" href={`https://wa.me/${WHATSAPP}?text=${message}`} target="_blank" rel="noreferrer">Ask Price</a>
            : <button className="btn btn-small" disabled={p.available === false} onClick={() => add(p, qty)}>Add to Cart</button>}
        </div>
      </div>
    </article>
  );
}

function Home() {
  const { products } = useProducts();
  return <>
 <section
  className="hero"
  style={{
    backgroundImage: "linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.35)), url('/images/dairy-shop-hero.jpg')",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat"
  }}
>
      <div className="hero-overlay" />
      <div className="container hero-content">
        <span className="eyebrow"><Leaf size={16} /> GOODNESS FROM OUR DAIRY</span>
        <h1>Freshness and Quality<br /><em>in Every Bite.</em></h1>
        <p>Discover the taste of dairy goodness with Siddhart Udyog Samuh, Ghugii.</p>
        <Link className="btn" to="/products">Shop Now <ArrowRight size={18} /></Link>
        <div className="hero-note"><ShieldCheck size={17} /> Quality • Care • Customer Trust</div>
      </div>
    </section>
    <section className="section container">
      <div className="section-title"><span className="eyebrow">OUR SELECTION</span><h2>Fresh picks for your family</h2><p>Explore our dairy favourites, thoughtfully prepared for your table.</p></div>
      <div className="product-grid">{products.filter(p => p.available).slice(0, 3).map(p => <ProductCard key={p.id} p={p} />)}</div>
      <div className="center"><Link to="/products" className="btn btn-outline">View All Products <ArrowRight size={18} /></Link></div>
    </section>
    <section className="section features-section"><div className="container">
      <div className="section-title"><span className="eyebrow">WHY CHOOSE US</span><h2>Simple goodness, every day</h2></div>
      <div className="features-grid">
        <Feature icon={<Milk />} title="Dairy Goodness" text="A selection of everyday dairy favourites." />
        <Feature icon={<ShieldCheck />} title="Quality & Care" text="We value freshness, cleanliness and customer trust." />
        <Feature icon={<HeartIcon />} title="Local Service" text="A local business serving our community." />
      </div>
    </div></section>
  </>;
}

function HeartIcon() { return <span aria-hidden="true">♡</span>; }
function Feature({ icon, title, text }) { return <div className="feature"><span>{icon}</span><h3>{title}</h3><p>{text}</p></div>; }

function Products() {
  const { products, loading } = useProducts();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const shown = products.filter(p =>
    (filter === 'All' || p.unit === filter) &&
    (p.name + ' ' + (p.description || '')).toLowerCase().includes(search.toLowerCase())
  );
  return (
    <main className="container page">
      <PageIntro label="OUR PRODUCTS" title="Dairy favourites, all in one place" text="Browse our products and add your favourites to your cart." />
      <div className="toolbar">
        <div className="search-box"><Search size={18} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search dairy products..." /></div>
        <div className="filters">{['All', 'kg', 'litre'].map(f => <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f === 'All' ? 'All Products' : f === 'kg' ? 'Per kg' : 'Per litre'}</button>)}</div>
      </div>
      {loading ? <Loading /> : shown.length ? <div className="product-grid">{shown.map(p => <ProductCard key={p.id} p={p} />)}</div> : <Empty title="No products found" text="Try another search or product category." />}
    </main>
  );
}

function PageIntro({ label, title, text }) {
  return <div className="page-intro"><span className="eyebrow">{label}</span><h1>{title}</h1><p>{text}</p></div>;
}
function Loading() { return <div className="loading">Loading…</div>; }
function Empty({ title, text }) { return <div className="empty"><ShoppingBag size={32} /><h3>{title}</h3><p>{text}</p></div>; }

function Cart() {
  const { items, change, remove, total } = useCart();
  return (
    <main className="container page">
      <PageIntro label="YOUR BASKET" title="Shopping Cart" text="Review your items before placing your order." />
      {!items.length ? <Empty title="Your cart is empty" text="Browse our dairy products and add something fresh." /> : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map(x => <div className="cart-row" key={x.id}>
              <img src={x.image_url} alt={x.name} />
              <div className="cart-product"><h3>{x.name}</h3><small>{x.price_on_request || x.price == null ? 'Price on request' : `${money(x.price)} / ${x.unit}`}</small></div>
              <div className="qty"><button onClick={() => change(x.id, x.quantity - 1)}><Minus size={14} /></button><span>{x.quantity}</span><button onClick={() => change(x.id, x.quantity + 1)}><Plus size={14} /></button></div>
              <strong>{x.price_on_request || x.price == null ? '—' : money(x.price * x.quantity)}</strong>
              <button className="icon-btn danger" onClick={() => remove(x.id)} aria-label="Remove"><Trash2 size={18} /></button>
            </div>)}
          </div>
          <aside className="cart-summary"><h2>Order Summary</h2><p>Subtotal <strong>{money(total)}</strong></p><p className="summary-note">Delivery charges, if any, will be confirmed by our team.</p>
            {items.some(x => x.price_on_request || x.price == null) && <p className="notice"><AlertCircle size={16} /> Some products need price confirmation on WhatsApp.</p>}
            <Link to="/checkout" className="btn">Proceed to Checkout <ArrowRight size={18} /></Link>
            <Link to="/products" className="continue-link">Continue Shopping</Link>
          </aside>
        </div>
      )}
    </main>
  );
}






function Checkout() {
  const { items, total, clear } = useCart();
  const nav = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    address: '',
    village: 'Ghugii',
    instructions: ''
  });

  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const upiId = 'shrawanesanchita@nyes';
  const payeeName = 'Siddhart Udyog Samuh';

  const upiLink = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${Number(total).toFixed(2)}&cu=INR&tn=${encodeURIComponent('Dairy Order Payment')}`;

  const submit = async e => {
    e.preventDefault();
    setError('');

    if (!items.length) {
      setError('Your cart is empty.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (items.some(x => x.price_on_request || x.price == null)) {
      setError('Please confirm the price of all products before ordering.');
      return;
    }

    if (!supabase) {
      setError('Supabase is not configured.');
      return;
    }

    setBusy(true);

    try {
      const { data: dbProducts, error: productError } = await supabase
        .from('products')
        .select('id, name');

      if (productError) throw productError;

      const orderId = crypto.randomUUID();

      const { error: orderError } = await supabase
        .from('orders')
        .insert({
          id: orderId,
          customer_name: form.full_name,
          mobile: form.mobile,
          address: form.address,
          village: form.village,
          instructions: form.instructions,
          total,
          status: 'Pending',
          payment_method: paymentMethod,
          payment_status: 'Pending'
        });

      if (orderError) throw orderError;

      const orderItems = items.map(x => {
        const matchedProduct = dbProducts.find(
          p => p.id === x.id ||
            p.name.trim().toLowerCase() === x.name.trim().toLowerCase()
        );

        if (!matchedProduct) {
          throw new Error(`Product not found in database: ${x.name}`);
        }

        return {
          order_id: orderId,
          product_id: matchedProduct.id,
          product_name: x.name,
          quantity: x.quantity,
          unit: x.unit,
          unit_price: Number(x.price),
          line_total: Number(x.price) * x.quantity
        };
      });

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;
      const { data: notificationData, error: notificationError } =
  await supabase.functions.invoke('order-notification', {
    body: { order_id: orderId }
  });

if (notificationError) {
  console.error('Email notification error:', notificationError);
} else {
  console.log('Email notification response:', notificationData);
}

      clear();

      nav('/confirmation', {
        state: { orderId, total, paymentMethod }
      });

    } catch (err) {
      setError(err.message || 'Unable to place your order.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container page">
      <PageIntro
        label="CHECKOUT"
        title="Complete Your Order"
        text="Enter your details to place your dairy order."
      />

      <form className="form-card" onSubmit={submit}>
        <div className="field">
          <label>Full Name</label>
          <input
            required
            value={form.full_name}
            onChange={e => setForm({ ...form, full_name: e.target.value })}
          />
        </div>

        <div className="field">
          <label>Mobile Number</label>
          <input
            required
            maxLength="10"
            inputMode="numeric"
            value={form.mobile}
            onChange={e => setForm({ ...form, mobile: e.target.value })}
          />
        </div>

        <div className="field">
          <label>Village</label>
          <input
            required
            value={form.village}
            onChange={e => setForm({ ...form, village: e.target.value })}
          />
        </div>

        <div className="field">
          <label>Full Address</label>
          <textarea
            required
            rows="3"
            value={form.address}
            onChange={e => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <div className="field">
          <label>Additional Instructions (Optional)</label>
          <textarea
            rows="2"
            value={form.instructions}
            onChange={e => setForm({ ...form, instructions: e.target.value })}
          />
        </div>

        <h3>Order Total: {money(total)}</h3>

        {/* PAYMENT METHOD */}
        <div className="field payment-method-field">
          <label className="payment-heading">
            Choose Payment Method
          </label>

          <div className="payment-option">
            <input
              type="radio"
              id="payment-cod"
              name="paymentMethod"
              value="COD"
              checked={paymentMethod === 'COD'}
              onChange={() => setPaymentMethod('COD')}
            />
            <label htmlFor="payment-cod">
              Cash on Delivery
            </label>
          </div>

          <div className="payment-option">
            <input
              type="radio"
              id="payment-upi"
              name="paymentMethod"
              value="UPI"
              checked={paymentMethod === 'UPI'}
              onChange={() => setPaymentMethod('UPI')}
            />
            <label htmlFor="payment-upi">
              UPI Payment
            </label>
          </div>
        </div>

        {/* UPI QR PAYMENT */}
        {paymentMethod === 'UPI' && (
          <div className="field upi-payment-box">
            <h3>Scan & Pay Using UPI</h3>

            <p>Payee: {payeeName}</p>

            <h2>{money(total)}</h2>

            <div style={{
              display: 'flex',
              justifyContent: 'center',
              padding: '15px',
              background: '#ffffff',
              borderRadius: '12px'
            }}>
              <QRCodeSVG
                value={upiLink}
                size={220}
                level="H"
                includeMargin={true}
              />
            </div>

            <p><strong>UPI ID:</strong> {upiId}</p>

            <a
              href={upiLink}
              className="btn"
              style={{ textDecoration: 'none', textAlign: 'center' }}
            >
              Pay Now Using UPI App
            </a>

            <p>
              Scan the QR code or use the Pay Now option.
            </p>

            <p>
              Payment status will remain Pending until verified by admin.
            </p>
          </div>
        )}

        {error && <p className="error-message">{error}</p>}

        <button className="btn" type="submit" disabled={busy || !items.length}>
          {busy ? 'Placing Order...' : 'Place Order'}
        </button>
      </form>
    </main>
  );
}


function Confirmation() {
  const loc = useLocation();
  return <main className="container page confirmation"><CheckCircle size={62} /><span className="eyebrow">ORDER RECEIVED</span><h1>Thank you for your order!</h1><p>Your order has been submitted successfully.</p>{loc.state?.orderId && <div className="order-id">Order ID <b>{loc.state.orderId}</b><br />Order total <b>{money(loc.state.total)}</b></div>}<p>Our team will contact you to confirm your order.</p><Link to="/products" className="btn">Continue Shopping</Link></main>;
}

function About() {
  return <main className="container page">
    <PageIntro label="ABOUT US" title="A local dairy business built on care" text="Siddhart Udyog Samuh — मिल्क & मिल्क प्रॉडक्ट — Ghugii, Dharashiv." />
    <div className="about-grid">
      <img src="/images/dairy-farm.jpg" alt="Dairy farm landscape" />
      <div><span className="eyebrow">OUR COMMITMENT</span><h2>Goodness, quality and trust.</h2>
        <p>Siddhart Udyog Samuh serves customers from Ghugii, Maharashtra, with a selection of dairy products for everyday use.</p>
        <p>We are committed to keeping quality, freshness, cleanliness and customer satisfaction at the centre of our work.</p>
        <h3>Our Mission</h3><p>To serve customers with care and make dairy products accessible through a simple, convenient shopping experience.</p>
        <h3>Our Vision</h3><p>To build lasting customer trust through consistent service and a continued focus on quality.</p>
      </div>
    </div>
  </main>;
}

function Contact() {
  const [form, setForm] = useState({ name: '', mobile: '', message: '' });
  const [status, setStatus] = useState('');

const submit = async e => {
  e.preventDefault();
  setError('');

  if (!items.length) {
    setError('Your cart is empty.');
    return;
  }

  if (!/^[6-9]\d{9}$/.test(form.mobile)) {
    setError('Please enter a valid 10-digit mobile number.');
    return;
  }

  if (items.some(x => x.price_on_request || x.price == null)) {
    setError('Please confirm the price of all products before ordering.');
    return;
  }

  if (!supabase) {
    setError('Supabase is not configured.');
    return;
  }

  setBusy(true);

  try {
    const { data: dbProducts, error: productError } = await supabase
      .from('products')
      .select('id, name');

    if (productError) throw productError;

    const orderId = crypto.randomUUID();

    const { error: orderError } = await supabase
      .from('orders')
      .insert({
        id: orderId,
        customer_name: form.full_name,
        mobile: form.mobile,
        address: form.address,
        village: form.village,
        instructions: form.instructions,
        total,
        status: 'Pending',
        payment_method: paymentMethod,
        payment_status: 'Pending'
      });

    if (orderError) throw orderError;

    const orderItems = items.map(x => {
      const matchedProduct = dbProducts.find(
        p => p.id === x.id ||
          p.name.trim().toLowerCase() === x.name.trim().toLowerCase()
      );

      if (!matchedProduct) {
        throw new Error(`Product not found in database: ${x.name}`);
      }

      return {
        order_id: orderId,
        product_id: matchedProduct.id,
        product_name: x.name,
        quantity: x.quantity,
        unit: x.unit,
        unit_price: Number(x.price),
        line_total: Number(x.price) * x.quantity
      };
    });

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) throw itemsError;

    // Send order notification
    const { data: notificationData, error: notificationError } =
      await supabase.functions.invoke('order-notification', {
        body: { order_id: orderId }
      });

    if (notificationError) {
      console.error('Notification error:', notificationError);
    } else {
      console.log('Notification response:', notificationData);
    }

    clear();

    nav('/confirmation', {
      state: { orderId, total, paymentMethod }
    });

  } catch (err) {
    setError(err.message || 'Unable to place your order.');
  } finally {
    setBusy(false);
  }
};


function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const login = async e => {
    e.preventDefault();
    setError('');
    if (!supabase) { setError('Configure Supabase in .env.local first.'); return; }
    setBusy(true);
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (loginError) setError(loginError.message);
    else nav('/admin/dashboard');
  };
  return <main className="container page admin-login"><div className="form-card">
    <div className="admin-icon"><ShieldCheck /></div><span className="eyebrow">OWNER ACCESS</span><h1>Admin Login</h1><p>Sign in to manage products and customer orders.</p>
    <form onSubmit={login}>
      <div className="field"><label>Email</label><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Admin email" /></div>
      <div className="field"><label>Password</label><input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" /></div>
      {error && <p className="error-message">{error}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
    </form>
  </div></main>;
}


function AdminDashboard() {
  const [session, setSession] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState('orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [updatingOrder, setUpdatingOrder] = useState(null);

  const nav = useNavigate();

  const load = async () => {
    if (!supabase) {
      setLoading(false);
      setError('Supabase is not configured.');
      return;
    }

    setLoading(true);

    const [
      { data: os, error: oe },
      { data: ps, error: pe }
    ] = await Promise.all([
      supabase.from('orders')
        .select('*,order_items(*)')
        .order('created_at', { ascending: false }),

      supabase.from('products')
        .select('*')
        .order('created_at')
    ]);

    if (oe || pe) {
      setError((oe || pe).message);
    } else {
      setOrders(os || []);
      setProducts(ps || []);
      setError('');
    }

    setLoading(false);
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setError('Supabase is not configured.');
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        nav('/admin');
      } else {
        setSession(data.session);
        load();
      }
    });
  }, []);

  // UPDATE ORDER STATUS
  const updateOrderStatus = async (orderId, newStatus) => {
    if (!supabase) return;

    setUpdatingOrder(orderId);
    setError('');

    const { error: updateError } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (updateError) {
      setError(updateError.message);
    } else {
      setOrders(oldOrders =>
        oldOrders.map(order =>
          order.id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );
    }

    setUpdatingOrder(null);
  };

  const logout = async () => {
    await supabase?.auth.signOut();
    nav('/admin');
  };

  const saveProduct = async e => {
    e.preventDefault();

    if (!editing || !supabase) return;

    setSaving(true);

    const payload = {
      name: editing.name,
      description: editing.description,
      price: editing.price === '' ? null : Number(editing.price),
      unit: editing.unit,
      available: Boolean(editing.available),
      price_on_request: Boolean(editing.price_on_request),
      image_url: editing.image_url
    };

    const result = editing.id
      ? await supabase.from('products').update(payload).eq('id', editing.id)
      : await supabase.from('products').insert(payload);

    setSaving(false);

    if (result.error) {
      setError(result.error.message);
    } else {
      setEditing(null);
      setError('');
      load();
    }
  };

  const deleteProduct = async id => {
    if (!window.confirm('Delete this product?')) return;

    const { error: deleteError } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      load();
    }
  };

  if (loading) {
    return <main className="container page"><Loading /></main>;
  }

  if (!session) {
    return (
      <main className="container page">
        <Empty title="Admin access required" text="Please sign in to continue." />
        <Link className="btn" to="/admin">Admin Login</Link>
      </main>
    );
  }

  return (
    <main className="container page admin-dashboard">

      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">OWNER AREA</span>
          <h1>Admin Dashboard</h1>
          <p>Manage your dairy products and customer orders.</p>
        </div>

        <button className="btn btn-outline" onClick={logout}>
          <LogOut size={16} /> Logout
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="admin-tabs">
        <button
          className={tab === 'orders' ? 'active' : ''}
          onClick={() => setTab('orders')}
        >
          Orders ({orders.length})
        </button>

        <button
          className={tab === 'products' ? 'active' : ''}
          onClick={() => setTab('products')}
        >
          Products ({products.length})
        </button>
      </div>

      {tab === 'orders' ? (

        <section className="admin-panel">

          <div className="panel-heading">
            <h2>Customer Orders</h2>
            <button className="btn btn-small" onClick={load}>
              Refresh
            </button>
          </div>

          {!orders.length ? (
            <Empty
              title="No orders yet"
              text="New customer orders will appear here."
            />
          ) : (
            orders.map(order => (

              <article className="order-card" key={order.id}>

                <div>
                  <h3>
                    {order.customer_name || order.full_name || 'Customer'}
                  </h3>

                  <p>
                    {order.mobile} · {order.village || ''}
                  </p>

                  <small>{order.address || ''}</small>
                </div>

                <div>
                  <strong>{money(order.total)}</strong>

                  <select
                    value={order.status || 'Pending'}
                    disabled={updatingOrder === order.id}
                    onChange={e =>
                      updateOrderStatus(order.id, e.target.value)
                    }
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  {updatingOrder === order.id && (
                    <small>Updating...</small>
                  )}
                </div>

                <div>
                  {(order.order_items || []).map(item => (
                    <p key={item.id || item.product_name}>
                      {item.product_name || item.name} × {item.quantity}
                    </p>
                  ))}
                </div>

              </article>

            ))
          )}

        </section>

      ) : (

        <section className="admin-panel">

          <div className="panel-heading">
            <h2>Manage Products</h2>

            <button
              className="btn btn-small"
              onClick={() => setEditing({
                name: '',
                description: '',
                price: '',
                unit: 'kg',
                available: true,
                price_on_request: false,
                image_url: ''
              })}
            >
              <Plus size={16} /> Add Product
            </button>
          </div>

          {editing && (
            <form
              className="form-card product-edit-form"
              onSubmit={saveProduct}
            >
              <h3>{editing.id ? 'Edit Product' : 'Add Product'}</h3>

              <div className="field">
                <label>Product name</label>
                <input
                  required
                  value={editing.name}
                  onChange={e =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                />
              </div>

              <div className="field">
                <label>Description</label>
                <textarea
                  value={editing.description || ''}
                  onChange={e =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                />
              </div>

              <div className="field">
                <label>Price</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editing.price ?? ''}
                  onChange={e =>
                    setEditing({ ...editing, price: e.target.value })
                  }
                />
              </div>

              <div className="field">
                <label>Unit</label>
                <select
                  value={editing.unit}
                  onChange={e =>
                    setEditing({ ...editing, unit: e.target.value })
                  }
                >
                  <option value="kg">kg</option>
                  <option value="litre">litre</option>
                  <option value="piece">piece</option>
                </select>
              </div>

              <div className="field">
                <label>Image URL</label>
                <input
                  value={editing.image_url || ''}
                  onChange={e =>
                    setEditing({ ...editing, image_url: e.target.value })
                  }
                />
              </div>

              <label>
                <input
                  type="checkbox"
                  checked={Boolean(editing.available)}
                  onChange={e =>
                    setEditing({
                      ...editing,
                      available: e.target.checked
                    })
                  }
                /> Available
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={Boolean(editing.price_on_request)}
                  onChange={e =>
                    setEditing({
                      ...editing,
                      price_on_request: e.target.checked
                    })
                  }
                /> Price on request
              </label>

              <div className="form-actions">
                <button className="btn" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Product'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="admin-product-list">

            {products.map(p => (
              <div className="admin-product-row" key={p.id}>

                <img
                  src={p.image_url || fallbackProducts[0].image_url}
                  alt=""
                />

                <div>
                  <strong>{p.name}</strong>
                  <small>
                    {p.price_on_request || p.price == null
                      ? 'Price on request'
                      : money(p.price)} / {p.unit}
                  </small>
                </div>

                <button
                  className="btn btn-small btn-outline"
                  onClick={() =>
                    setEditing({ ...p, price: p.price ?? '' })
                  }
                >
                  Edit
                </button>

                <button
                  className="icon-btn danger"
                  onClick={() => deleteProduct(p.id)}
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 size={16} />
                </button>

              </div>
            ))}

          </div>

        </section>
      )}

    </main>
  );
}


function App() {
  return <CartProvider><Header /><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/products" element={<Products />} />
    <Route path="/cart" element={<Cart />} />
    <Route path="/checkout" element={<Checkout />} />
    <Route path="/confirmation" element={<Confirmation />} />
    <Route path="/about" element={<About />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/admin" element={<AdminLogin />} />
    <Route path="/admin/dashboard" element={<AdminDashboard />} />
    <Route path="*" element={<main className="container page"><Empty title="Page not found" text="The page you are looking for does not exist." /></main>} />
  </Routes><Footer /></CartProvider>;
}

export default App;
