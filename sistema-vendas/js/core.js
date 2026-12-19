'use strict';

/* ============================================================
   TStech — núcleo: dados, utilidades, modais e navegação
   ============================================================ */

const STORAGE_KEY = 'pdvfacil.v1';
const CART_KEY = 'pdvfacil.cart.v1';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = v => brl.format(Number.isFinite(v) ? v : 0);
const round2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- números e datas ---------- */
function parseMoney(v) {
  if (typeof v === 'number') return round2(v);
  let s = String(v ?? '').trim().replace(/[R$\s]/g, '');
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) s = s.replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? round2(n) : 0;
}
function parseIntSafe(v, fallback = 0) {
  const n = parseInt(String(v ?? '').replace(/\D+/g, ''), 10);
  return Number.isFinite(n) ? n : fallback;
}
function inputMoney(v) {
  return (Number.isFinite(v) ? v : 0).toFixed(2).replace('.', ',');
}
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();
const sameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
const dayLabel = d => d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
const dateShort = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const timeShort = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dateTimeShort = d => `${dateShort(d)} ${timeShort(d)}`;
const fullDate = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const monthLabel = d => d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') + '/' + String(d.getFullYear()).slice(2);
const paymentLabel = m => PAYMENTS[m] ? PAYMENTS[m].label : (m || '—');

const PAYMENTS = {
  dinheiro: { label: 'Dinheiro', icon: 'banknote', color: 'green' },
  pix: { label: 'Pix', icon: 'pix', color: 'teal' },
  debito: { label: 'Débito', icon: 'card', color: 'blue' },
  credito: { label: 'Crédito', icon: 'card', color: 'orange' },
};
const PAYMENT_ORDER = ['dinheiro', 'pix', 'debito', 'credito'];

/* ---------- ícones ---------- */
const ICONS = {
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
  'cash-drawer': '<path d="M4 5h16v5H4z"/><path d="M3 10h18v10H3z"/><path d="M6 13h12v4H6z"/><path d="M9 15h6"/><path d="M7 5V3m10 2V3"/>',
  'box-open': '<path d="m3 8 9 4 9-4"/><path d="m12 12 0 9"/><path d="m3 8 1 11 8 2 8-2 1-11"/><path d="m3 8 2-5 7 3 7-3 2 5"/><path d="m5 3 3 6m11-6-3 6"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  chart: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  pix: '<path d="M12 2l10 10-10 10L2 12z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
  copy: '<rect x="9" y="9" width="13" height="13"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  store: '<path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9"/><path d="M14.5 9.5H11a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H10"/>',
  handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
};
function iconSvg(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}
function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = iconSvg(el.dataset.icon); });
}

/* ---------- estado ---------- */
let db = null;
let cart = [];
let saleCustomer = null;
let discountMode = 'value';
let currentView = 'inicio';
let storageOK = true;
let screenBusy = false;
const uiState = {
  prodSearch: '',
  prodCategory: 'all',
  stockFilter: 'all',
  salesFilter: 'hoje',
  custSearch: '',
};

/* ---------- dados iniciais ---------- */
function seedProducts() {
  const rows = [
    ['Camiseta Básica Branca P', 'Vestuário', 22.00, 49.90, 12, 3],
    ['Camiseta Básica Branca M', 'Vestuário', 22.00, 49.90, 8, 3],
    ['Caneca Cerâmica 300ml', 'Casa', 9.50, 29.90, 20, 5],
    ['Boné Aba Curva Preto', 'Acessórios', 18.00, 44.90, 6, 3],
    ['Garrafa Térmica 500ml', 'Casa', 32.00, 79.90, 4, 5],
    ['Mouse Sem Fio', 'Eletrônicos', 35.00, 89.90, 10, 4],
    ['Fone Bluetooth', 'Eletrônicos', 55.00, 129.90, 3, 4],
    ['Caderno A5 Pautado', 'Papelaria', 7.00, 19.90, 25, 8],
  ];
  return rows.map((r, i) => ({
    id: uid('prod'),
    code: String(i + 1).padStart(3, '0'),
    name: r[0],
    category: r[1],
    cost: r[2],
    price: r[3],
    stock: r[4],
    min: r[5],
    createdAt: new Date().toISOString(),
  }));
}
function emptyData(withSeed) {
  return {
    products: withSeed ? seedProducts() : [],
    sales: [],
    movements: [],
    customers: [],
    parked: [],
    settings: { storeName: 'Minha Loja', pixKey: '', pixQr: '' },
    nextSale: 1,
  };
}
function normalizeData(d) {
  const products = (Array.isArray(d.products) ? d.products : []).filter(p => p && typeof p === 'object').map(p => ({
    id: p.id || uid('prod'),
    code: String(p.code ?? '').trim() || '000',
    name: String(p.name ?? 'Sem nome'),
    category: String(p.category ?? 'Sem categoria'),
    cost: Math.max(0, parseMoney(p.cost)),
    price: Math.max(0, parseMoney(p.price)),
    stock: Math.max(0, parseIntSafe(p.stock)),
    min: Math.max(0, parseIntSafe(p.min)),
    createdAt: p.createdAt || new Date().toISOString(),
  }));
  const sales = (Array.isArray(d.sales) ? d.sales : []).filter(s => s && Array.isArray(s.items)).map(s => ({
    id: s.id || uid('sale'),
    number: parseIntSafe(s.number),
    date: s.date || new Date().toISOString(),
    items: s.items.map(it => ({
      productId: it.productId || '',
      code: String(it.code ?? ''),
      name: String(it.name ?? 'Item'),
      qty: Math.max(1, parseIntSafe(it.qty, 1)),
      price: Math.max(0, parseMoney(it.price)),
      cost: Math.max(0, parseMoney(it.cost)),
      total: round2(Math.max(0, parseMoney(it.total || it.price * it.qty))),
    })),
    subtotal: Math.max(0, parseMoney(s.subtotal)),
    discount: Math.max(0, parseMoney(s.discount)),
    total: Math.max(0, parseMoney(s.total)),
    payment: PAYMENTS[s.payment] ? s.payment : 'dinheiro',
    paid: Math.max(0, parseMoney(s.paid ?? s.total)),
    change: Math.max(0, parseMoney(s.change)),
    customerId: String(s.customerId ?? ''),
    customerName: String(s.customerName ?? ''),
    status: s.status === 'cancelled' ? 'cancelled' : 'ok',
    cancelledAt: s.cancelledAt || null,
    demo: !!s.demo,
  }));
  const movements = (Array.isArray(d.movements) ? d.movements : []).filter(m => m && typeof m === 'object').map(m => ({
    id: m.id || uid('mv'),
    date: m.date || new Date().toISOString(),
    productId: m.productId || '',
    name: String(m.name ?? ''),
    type: ['entrada', 'saida', 'venda', 'estorno'].includes(m.type) ? m.type : 'entrada',
    qty: Math.max(0, parseIntSafe(m.qty)),
    reason: String(m.reason ?? ''),
  }));
  const customers = (Array.isArray(d.customers) ? d.customers : []).filter(c => c && typeof c === 'object').map(c => ({
    id: c.id || uid('cli'),
    name: String(c.name ?? 'Sem nome').trim() || 'Sem nome',
    phone: String(c.phone ?? '').trim(),
    email: String(c.email ?? '').trim(),
    note: String(c.note ?? '').trim(),
    createdAt: c.createdAt || new Date().toISOString(),
  }));
  const rawSettings = (d.settings && typeof d.settings === 'object') ? d.settings : {};
  const savedPixQr = typeof rawSettings.pixQr === 'string' ? rawSettings.pixQr : '';
  const settings = {
    storeName: String(rawSettings.storeName ?? '').trim() || 'Minha Loja',
    pixKey: String(rawSettings.pixKey ?? '').trim(),
    pixQr: savedPixQr === 'assets/pix-qrcode-loja.jpeg' ? '' : savedPixQr,
  };
  const parked = (Array.isArray(d.parked) ? d.parked : [])
    .filter(p => p && Array.isArray(p.items))
    .map(p => ({
      id: p.id || uid('hold'),
      createdAt: p.createdAt || new Date().toISOString(),
      items: p.items.filter(it => it && typeof it === 'object').map(it => ({
        productId: it.productId || '',
        code: String(it.code ?? ''),
        name: String(it.name ?? 'Item'),
        qty: Math.max(1, parseIntSafe(it.qty, 1)),
        price: Math.max(0, parseMoney(it.price)),
        cost: Math.max(0, parseMoney(it.cost)),
      })),
      discount: String(p.discount ?? ''),
      discountMode: p.discountMode === 'percent' ? 'percent' : 'value',
      customerId: String(p.customerId ?? ''),
      customerName: String(p.customerName ?? ''),
    }))
    .filter(p => p.items.length);
  const maxNumber = sales.reduce((m, s) => Math.max(m, s.number || 0), 0);
  return { products, sales, movements, customers, parked, settings, nextSale: Math.max(parseIntSafe(d.nextSale, 1), maxNumber + 1) };
}
function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeData(JSON.parse(raw));
  } catch (err) {
    console.warn('Não foi possível ler os dados salvos.', err);
    storageOK = false;
  }
  return emptyData(true);
}
function save(quiet) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    storageOK = false;
    console.warn('Não foi possível salvar.', err);
    if (!quiet) toast('Não foi possível salvar os dados neste navegador.', 'err');
  }
}
function saveCartState() {
  try {
    const discountEl = document.getElementById('pdv-discount');
    localStorage.setItem(CART_KEY, JSON.stringify({
      items: cart,
      discount: discountEl ? discountEl.value : '',
      discountMode,
      customerId: saleCustomer ? saleCustomer.id : '',
    }));
  } catch (err) { /* sem problema */ }
}
function loadCartState() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return '';
    const state = JSON.parse(raw);
    if (!Array.isArray(state.items)) return '';
    cart = state.items.map(it => {
      const p = db.products.find(x => x.id === it.productId);
      if (!p || p.stock <= 0) return null;
      const qty = Math.max(1, Math.min(parseIntSafe(it.qty, 1), p.stock));
      return { productId: p.id, code: p.code, name: p.name, price: p.price, cost: p.cost, qty };
    }).filter(Boolean);
    if (state.customerId) {
      const c = db.customers.find(x => x.id === state.customerId);
      if (c) saleCustomer = { id: c.id, name: c.name };
    }
    if (state.discountMode === 'percent') discountMode = 'percent';
    return typeof state.discount === 'string' ? state.discount : '';
  } catch (err) { cart = []; return ''; }
}

/* ---------- loja ---------- */
function storeInitials(name) {
  const parts = String(name || 'Minha Loja').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ML';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
function applyStoreName() {
  if (!db) return;
  const name = (db.settings.storeName || 'Minha Loja').trim() || 'Minha Loja';
  document.title = `${name} — TStech`;
  const nameEl = document.getElementById('store-name');
  if (nameEl) nameEl.textContent = name;
  const avatar = document.getElementById('store-avatar');
  if (avatar) avatar.textContent = storeInitials(name);
}

/* ---------- movimentações ---------- */
function addMovement(product, type, qty, reason, date = new Date()) {
  db.movements.push({
    id: uid('mv'),
    date: date.toISOString(),
    productId: product.id,
    name: product.name,
    type,
    qty,
    reason,
  });
}

/* ---------- utilidades de venda ---------- */
function saleItemsCount(sale) {
  return sale.items.reduce((sum, it) => sum + it.qty, 0);
}
function okSales() {
  return db.sales.filter(s => s.status === 'ok');
}
function sumSales(list) {
  return round2(list.reduce((sum, s) => sum + (s.total || 0), 0));
}
function saleProfit(sale) {
  return round2(sale.items.reduce((sum, it) => sum + (it.price - (it.cost || 0)) * it.qty, 0) - (sale.discount || 0));
}

/* ---------- animação ---------- */
function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function animateOut(el, duration = 260) {
  return new Promise(resolve => {
    if (!el || prefersReducedMotion() || typeof el.animate !== 'function') { resolve(); return; }
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    const anim = el.animate([
      { opacity: 1, transform: 'translateX(0) scale(1)' },
      { opacity: 0, transform: 'translateX(18px) scale(.98)' },
    ], { duration, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    anim.onfinish = finish;
    anim.oncancel = finish;
    setTimeout(finish, duration + 120);
  });
}

/* ---------- toast ---------- */
function toast(message, type = 'ok', ms = 3600) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
  }, ms);
}

/* ---------- modais ---------- */
const modalStack = [];
function openModal({ title, body, footer = '', wide = false, onMount = null, onClose = null }) {
  const layer = document.createElement('div');
  layer.className = 'modal-layer';
  layer.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          <button class="icon-btn" data-close aria-label="Fechar">${iconSvg('x')}</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
      </div>
    </div>`;
  document.getElementById('modal-root').appendChild(layer);
  hydrateIcons(layer);

  let closed = false;
  const entry = { el: layer, close: null };
  const close = () => {
    if (closed) return;
    closed = true;
    layer.classList.add('closing');
    const i = modalStack.indexOf(entry);
    if (i >= 0) modalStack.splice(i, 1);
    setTimeout(() => layer.remove(), 220);
    if (onClose) onClose();
  };
  entry.close = close;
  modalStack.push(entry);

  layer.querySelector('.modal-backdrop').addEventListener('click', e => {
    if (e.target.classList.contains('modal-backdrop')) close();
  });
  layer.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', close));
  if (onMount) onMount(layer, close);
  return close;
}
function closeModal() {
  const top = modalStack[modalStack.length - 1];
  if (top) top.close();
}
function confirmDialog({ title, message, confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false }) {
  return new Promise(resolve => {
    let done = false;
    const finish = val => { if (!done) { done = true; resolve(val); } };
    openModal({
      title,
      body: `<p class="confirm-text">${message}</p>`,
      footer: `<button class="btn ghost" data-close>${esc(cancelText)}</button>
               <button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(confirmText)}</button>`,
      onClose: () => finish(false),
      onMount: (el, close) => {
        el.querySelector('[data-yes]').addEventListener('click', () => { finish(true); close(); });
      },
    });
  });
}

function animateRemoval(element, duration = 250) {
  if (!element || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise(resolve => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      element.removeEventListener('animationend', finish);
      resolve();
    };
    element.addEventListener('animationend', finish, { once: true });
    element.classList.add('is-removing');
    setTimeout(finish, duration + 40);
  });
}

/* ---------- navegação ---------- */
const VIEW_INFO = {
  vendas: ['Vender', 'Monte a venda e escolha como o cliente vai pagar.'],
  produtos: ['Produtos', 'Cadastre e organize os produtos da sua loja.'],
  estoque: ['Estoque', 'Veja o que tem, o que acabou e o que precisa repor.'],
  financeiro: ['Financeiro', 'Quanto entrou, o que mais vendeu e o histórico de vendas.'],
  clientes: ['Clientes', 'Cadastre seus clientes e veja quem mais compra.'],
};
function transitionScreens(from, to) {
  const reveal = () => {
    from.hidden = true;
    from.classList.remove('screen-out');
    to.hidden = false;
    to.classList.add('screen-in');
    setTimeout(() => to.classList.remove('screen-in'), 440);
    screenBusy = false;
  };
  if (from.hidden) { reveal(); return; }
  if (screenBusy) return;
  screenBusy = true;
  from.classList.add('screen-out');
  setTimeout(reveal, 220);
}
function showStart() {
  if (screenBusy) return;
  const start = document.getElementById('start-screen');
  const app = document.getElementById('app-shell');
  if (!start.hidden) { renderStart(); return; }
  currentView = 'inicio';
  renderStart();
  transitionScreens(app, start);
  window.scrollTo({ top: 0 });
}
function go(view, opts = {}) {
  if (window.__financeIntroActive) return;
  if (view === 'inicio') { showStart(); return; }
  if (!VIEW_INFO[view]) return;
  if (view === 'financeiro' && currentView !== 'financeiro' && !opts.instant && typeof playFinanceIntro === 'function') {
    playFinanceIntro(() => goDirect(view));
    return;
  }
  goDirect(view);
}
function goDirect(view) {
  if (!VIEW_INFO[view]) return;
  const start = document.getElementById('start-screen');
  const app = document.getElementById('app-shell');
  if (currentView === view && !app.hidden) {
    renderView(view);
    if (view === 'vendas') {
      const input = document.getElementById('pdv-search');
      if (input) setTimeout(() => input.focus(), 30);
    }
    return;
  }
  if (screenBusy) return;
  currentView = view;
  app.classList.remove('sales-entry');
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.dataset.view === view));
  const [title, sub] = VIEW_INFO[view];
  document.getElementById('view-title').textContent = title;
  document.getElementById('view-sub').textContent = sub;
  renderView(view);
  window.scrollTo({ top: 0 });
  transitionScreens(start, app);
  if (view === 'vendas') {
    const input = document.getElementById('pdv-search');
    if (input) setTimeout(() => input.focus(), 260);
  }
}
function openSellView() {
  const start = document.getElementById('start-screen');
  const app = document.getElementById('app-shell');
  if (!db) {
    toast('O sistema ainda está carregando. Tente novamente em instantes.', 'warn');
    return;
  }
  screenBusy = false;
  currentView = 'vendas';
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.dataset.view === 'vendas'));
  const [title, sub] = VIEW_INFO.vendas;
  document.getElementById('view-title').textContent = title;
  document.getElementById('view-sub').textContent = sub;
  start.classList.remove('screen-out', 'screen-in');
  app.classList.remove('screen-out', 'screen-in', 'sales-entry');
  start.hidden = true;
  app.hidden = false;
  app.classList.add('sales-entry');
  setTimeout(() => app.classList.remove('sales-entry'), 700);
  window.scrollTo({ top: 0 });
  try {
    renderView('vendas');
  } catch (error) {
    console.error('Não foi possível atualizar o caixa:', error);
    toast('O caixa abriu, mas houve um erro ao atualizar os dados da venda.', 'err', 7000);
  }
  const input = document.getElementById('pdv-search');
  if (input) setTimeout(() => input.focus(), 60);
}
function renderView(view) {
  if (view === 'vendas') { renderCart(); renderCustomerBar(); renderDaySummary(); renderRecentSales(); renderParked(); }
  if (view === 'produtos') renderProducts();
  if (view === 'estoque') renderStock();
  if (view === 'financeiro') renderFinance();
  if (view === 'clientes') renderCustomers();
}

/* Captura o CTA antes da inicialização dos demais módulos do aplicativo. */
document.addEventListener('click', e => {
  const target = e.target instanceof Element ? e.target.closest('#start-screen .tile.hero[data-target="vendas"]') : null;
  if (!target) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (target.classList.contains('is-clicked')) return;
  const actionLabel = target.querySelector('.hero-action span:first-child');
  const previousLabel = actionLabel?.textContent || '';
  target.classList.add('is-clicked');
  target.setAttribute('aria-busy', 'true');
  if (actionLabel) actionLabel.textContent = 'Abrindo atendimento…';
  setTimeout(() => {
    target.classList.remove('is-clicked');
    target.removeAttribute('aria-busy');
    if (actionLabel) actionLabel.textContent = previousLabel;
    openSellView();
  }, prefersReducedMotion() ? 0 : 420);
}, true);

function renderStart() {
  if (!db) return;
  applyStoreName();
  const now = new Date();
  const today = db.sales.filter(s => s.status === 'ok' && sameDay(new Date(s.date), now));
  const month = db.sales.filter(s => s.status === 'ok' && sameMonth(new Date(s.date), now));
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  const todayItems = today.reduce((n, s) => n + saleItemsCount(s), 0);

  set('tile-vendas-meta', `${today.length} ${today.length === 1 ? 'venda' : 'vendas'} hoje · iniciar atendimento`);
  set('tile-today-value', fmt(sumSales(today)));
  set('tile-today-meta', today.length
    ? `${today.length} ${today.length === 1 ? 'venda' : 'vendas'} · ${todayItems} ${todayItems === 1 ? 'item' : 'itens'}`
    : 'nenhuma venda ainda');
  set('tile-month-value', fmt(sumSales(month)));
  set('tile-month-meta', `${month.length} ${month.length === 1 ? 'venda' : 'vendas'} no mês`);

  const low = lowStockCount();
  const lowProducts = db.products.filter(p => p.stock <= p.min);
  const criticalCount = lowProducts.filter(isCriticalStock).length;
  set('tile-low-value', String(low));
  set('tile-low-meta', criticalCount
    ? `${criticalCount} ${criticalCount === 1 ? 'crítico' : 'críticos'} · ${low} abaixo do mínimo`
    : low
      ? `${low === 1 ? 'produto precisa' : 'produtos precisam'} repor`
      : 'tudo em ordem');
  set('tile-low-label', criticalCount ? 'Estoque crítico' : low ? 'Estoque baixo' : 'Estoque normal');
  const lowTile = document.getElementById('tile-low');
  const lowDot = document.getElementById('tile-low-dot');
  const lowAlert = document.getElementById('tile-low-alert');
  if (lowTile) {
    lowTile.classList.toggle('stock-critical-state', criticalCount > 0);
    lowTile.title = criticalCount ? `${criticalCount} produto(s) com estoque muito baixo ou esgotado` : low ? `${low} produto(s) abaixo do mínimo` : 'Estoque normal';
  }
  if (lowDot) lowDot.hidden = !low || criticalCount > 0;
  if (lowAlert) lowAlert.hidden = criticalCount === 0;

  const map = new Map();
  month.forEach(s => s.items.forEach(it => {
    const key = it.productId || it.name;
    const cur = map.get(key) || { name: it.name, qty: 0 };
    cur.qty += it.qty;
    map.set(key, cur);
  }));
  const top = [...map.values()].sort((a, b) => b.qty - a.qty)[0];
  set('tile-top-name', top ? top.name : 'Sem vendas ainda');
  set('tile-top-meta', top
    ? `${top.qty} ${top.qty === 1 ? 'unidade vendida' : 'unidades vendidas'} no mês`
    : 'os campeões aparecem aqui');

  set('tile-prod-meta', `${db.products.length} ${db.products.length === 1 ? 'produto cadastrado' : 'produtos cadastrados'}`);
  const items = db.products.reduce((n, p) => n + p.stock, 0);
  set('tile-stock-meta', `${items} ${items === 1 ? 'item em estoque' : 'itens em estoque'}`);
  const profit = round2(month.reduce((sum, s) => sum + saleProfit(s), 0));
  set('tile-fin-meta', `lucro de ${fmt(profit)} no mês`);
  set('tile-cust-meta', db.customers.length
    ? `${db.customers.length} ${db.customers.length === 1 ? 'cliente cadastrado' : 'clientes cadastrados'}`
    : 'nenhum cadastrado');
}
function renderAll() {
  renderStart();
  if (currentView !== 'inicio') renderView(currentView);
}

/* ---------- estoque baixo ---------- */
function lowStockCount() {
  return db.products.filter(p => p.stock <= p.min).length;
}
function isCriticalStock(product) {
  return product.stock <= 0 || product.stock <= Math.max(1, Math.floor(product.min / 2));
}

/* ---------- relógio ---------- */
function startClock() {
  const timeEl = document.getElementById('clock-time');
  const dateEl = document.getElementById('clock-date');
  const tick = () => {
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    dateEl.textContent = now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'short' });
  };
  tick();
  setInterval(tick, 15000);
}
