'use strict';

/* ============================================================
   PDV — carrinho, busca, pagamento e detalhes da venda
   ============================================================ */

let searchResults = [];
let searchActive = 0;
let saleFinishing = false;

/* ---------- carrinho ---------- */
function cartSubtotal() {
  return round2(cart.reduce((sum, it) => sum + it.price * it.qty, 0));
}
function cartQty() {
  return cart.reduce((sum, it) => sum + it.qty, 0);
}
function readDiscount() {
  const el = document.getElementById('pdv-discount');
  if (!el) return 0;
  const raw = Math.max(0, parseMoney(el.value));
  if (discountMode === 'percent') return round2(cartSubtotal() * Math.min(raw, 100) / 100);
  return Math.min(raw, cartSubtotal());
}
function readDiscountInput() {
  const el = document.getElementById('pdv-discount');
  return el ? Math.max(0, parseMoney(el.value)) : 0;
}
function updateDiscountModeButton() {
  const button = document.getElementById('disc-mode');
  if (!button) return;
  button.textContent = discountMode === 'percent' ? '%' : 'R$';
  button.title = discountMode === 'percent' ? 'Desconto em porcentagem (clique para usar reais)' : 'Desconto em reais (clique para usar porcentagem)';
  button.setAttribute('aria-label', button.title);
}
function toggleDiscountMode() {
  if (saleFinishing) return;
  const input = document.getElementById('pdv-discount');
  if (!input) return;
  const subtotal = cartSubtotal();
  const amount = readDiscount();
  discountMode = discountMode === 'percent' ? 'value' : 'percent';
  const nextValue = discountMode === 'percent'
    ? (subtotal > 0 ? amount / subtotal * 100 : 0)
    : amount;
  input.value = inputMoney(round2(nextValue));
  updateDiscountModeButton();
  updateTotals();
  saveCartState();
}
function cartTotal() {
  return round2(Math.max(0, cartSubtotal() - readDiscount()));
}
function renderCart() {
  const wrap = document.getElementById('cart-list');
  const count = cartQty();
  document.getElementById('cart-count').textContent = `${count} ${count === 1 ? 'item' : 'itens'}`;

  if (!cart.length) {
    const hasProducts = db.products.length > 0;
    wrap.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('cart')}</div>
        <p><strong>Nenhum item ainda</strong></p>
        <p>${hasProducts ? 'Busque um produto acima e aperte Enter para adicionar.' : 'Cadastre seu primeiro produto para começar a vender.'}</p>
        ${hasProducts ? '' : '<button class="btn primary sm" data-go-products>Cadastrar produto</button>'}
      </div>`;
    wrap.querySelector('[data-go-products]')?.addEventListener('click', () => {
      go('produtos');
      openProductModal(null);
    });
  } else {
    wrap.innerHTML = `
      <div class="cart-head">
        <span>Produto</span><span>Qtd.</span><span class="ta-r">Preço</span><span class="ta-r">Total</span><span></span>
      </div>
      ${cart.map(it => `
        <div class="cart-row">
          <div class="cart-prod">
            <strong>${esc(it.name)}</strong>
            <small>${esc(it.code)} · ${fmt(it.price)} cada</small>
          </div>
          <div class="qty-stepper">
            <button class="qty-btn" data-cart="dec" data-id="${it.productId}" aria-label="Diminuir quantidade">${iconSvg('minus')}</button>
            <span>${it.qty}</span>
            <button class="qty-btn" data-cart="inc" data-id="${it.productId}" aria-label="Aumentar quantidade">${iconSvg('plus')}</button>
          </div>
          <div class="ta-r money c-price">${fmt(it.price)}</div>
          <div class="ta-r money strong c-total">${fmt(it.price * it.qty)}</div>
          <button class="icon-btn danger c-del" data-cart="del" data-id="${it.productId}" aria-label="Remover item">${iconSvg('trash')}</button>
        </div>`).join('')}`;
  }
  updateTotals();
  document.querySelectorAll('.pay-btn').forEach(btn => { btn.disabled = cart.length === 0; });
}
function updateTotals() {
  const totalEl = document.getElementById('pdv-total');
  if (!totalEl) return;
  totalEl.textContent = fmt(cartTotal());
}
function addToCart(productId) {
  if (saleFinishing) return;
  const product = db.products.find(p => p.id === productId);
  if (!product) return;
  if (product.stock <= 0) {
    toast(`"${product.name}" está sem estoque.`, 'warn');
    return;
  }
  const line = cart.find(it => it.productId === productId);
  const inCart = line ? line.qty : 0;
  if (inCart >= product.stock) {
    toast(`Só restam ${product.stock} unidades de "${product.name}".`, 'warn');
    return;
  }
  if (line) {
    line.qty += 1;
    line.price = product.price;
    line.cost = product.cost;
  } else {
    cart.push({ productId: product.id, code: product.code, name: product.name, price: product.price, cost: product.cost, qty: 1 });
  }
  saveCartState();
  renderCart();
  const input = document.getElementById('pdv-search');
  if (input) { input.value = ''; input.focus(); }
  hideSearchResults();
}
function changeCartQty(productId, delta) {
  if (saleFinishing) return;
  const line = cart.find(it => it.productId === productId);
  if (!line) return;
  const product = db.products.find(p => p.id === productId);
  const max = product ? product.stock : line.qty;
  if (delta > 0 && line.qty >= max) {
    toast(`Só restam ${max} unidades de "${line.name}".`, 'warn');
    return;
  }
  line.qty = Math.max(1, Math.min(max, line.qty + delta));
  saveCartState();
  renderCart();
}
async function removeCartLine(productId) {
  if (saleFinishing) return;
  const line = cart.find(it => it.productId === productId);
  if (!line) return;
  const qtyAtClick = line.qty;
  const row = Array.from(document.querySelectorAll('#cart-list .cart-row'))
    .find(el => el.querySelector('[data-id]')?.dataset.id === productId);
  await animateRemoval(row);
  if (!cart.includes(line)) return;
  if (line.qty !== qtyAtClick) { renderCart(); return; }
  cart = cart.filter(it => it !== line);
  saveCartState();
  renderCart();
}
function clearCart(silent) {
  if (saleFinishing) return;
  cart = [];
  saleCustomer = null;
  setPayOptionsOpen(false);
  const discountEl = document.getElementById('pdv-discount');
  if (discountEl) discountEl.value = '0,00';
  saveCartState();
  renderCart();
  renderCustomerBar();
  if (!silent) toast('Venda cancelada.', 'ok');
  const input = document.getElementById('pdv-search');
  if (input) input.focus();
}

/* ---------- cliente da venda ---------- */
function renderCustomerBar() {
  const nameEl = document.getElementById('sale-customer-name');
  const avatarEl = document.getElementById('sale-customer-avatar');
  if (!nameEl || !avatarEl) return;
  nameEl.textContent = saleCustomer ? saleCustomer.name : 'Cliente avulso';
  avatarEl.textContent = saleCustomer ? storeInitials(saleCustomer.name) : '?';
}
function setSaleCustomer(customer) {
  saleCustomer = customer ? { id: customer.id, name: customer.name } : null;
  saveCartState();
  renderCustomerBar();
}

/* ---------- busca de produtos ---------- */
function matchProducts(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return db.products
    .filter(p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q))
    .slice(0, 8);
}
function renderSearchResults() {
  const input = document.getElementById('pdv-search');
  const box = document.getElementById('pdv-results');
  const query = input.value;
  searchResults = matchProducts(query);
  searchActive = 0;
  if (!query.trim()) { hideSearchResults(); return; }
  if (!searchResults.length) {
    box.innerHTML = `<div class="result-empty">Nenhum produto encontrado para "${esc(query.trim())}".</div>`;
    box.hidden = false;
    return;
  }
  box.innerHTML = searchResults.map((p, i) => {
    const out = p.stock <= 0;
    return `
      <button class="result-item ${i === 0 ? 'active' : ''}" data-result="${p.id}" ${out ? 'disabled' : ''}>
        <div class="ri-main">
          <div class="ri-name">${esc(p.name)}</div>
          <div class="ri-sub">${esc(p.code)} · ${esc(p.category)}</div>
        </div>
        <div class="ri-stock">${out ? 'sem estoque' : p.stock + ' em estoque'}</div>
        <div class="ri-price">${fmt(p.price)}</div>
      </button>`;
  }).join('');
  box.hidden = false;
}
function hideSearchResults() {
  const box = document.getElementById('pdv-results');
  if (box) { box.hidden = true; box.innerHTML = ''; }
  searchResults = [];
}
function highlightSearchResult() {
  const items = document.querySelectorAll('#pdv-results .result-item');
  items.forEach((el, i) => el.classList.toggle('active', i === searchActive));
  const active = items[searchActive];
  if (active) active.scrollIntoView({ block: 'nearest' });
}
function submitSearch() {
  if (searchResults.length) {
    const p = searchResults[Math.max(0, Math.min(searchActive, searchResults.length - 1))];
    if (p) addToCart(p.id);
  } else {
    const input = document.getElementById('pdv-search');
    const matches = matchProducts(input.value);
    if (matches.length) addToCart(matches[0].id);
    else if (input.value.trim()) toast('Nenhum produto encontrado com esse nome ou código.', 'warn');
  }
}

/* ---------- pagamento ---------- */
function startPayment(method) {
  if (saleFinishing) return;
  if (!cart.length) {
    toast('Adicione pelo menos um produto para vender.', 'warn');
    return;
  }
  const subtotal = cartSubtotal();
  const discount = Math.min(readDiscount(), subtotal);
  const total = round2(subtotal - discount);
  if (method === 'dinheiro') openCashModal(total);
  else if (method === 'pix') openPixModal(total);
  else confirmSale(method, total);
}
async function copyText(text, message = 'Copiado!') {
  try {
    await navigator.clipboard.writeText(text);
    toast(message, 'ok');
  } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast(message, 'ok'); }
    catch (e) { toast('Não foi possível copiar. Selecione o texto manualmente.', 'warn'); }
    ta.remove();
  }
}
function openPixModal(total) {
  const pixQr = db.settings.pixQr;
  const pixKey = db.settings.pixKey;
  const hasAny = !!(pixQr || pixKey);
  const subtotal = cartSubtotal();
  const discount = round2(Math.max(0, subtotal - total));
  const chargeItems = cart.map(item => `
    <li class="pix-charge-item">
      <span class="pix-charge-product"><strong>${esc(item.name)}</strong><small>${item.qty} × ${fmt(item.price)}</small></span>
      <strong class="pix-charge-line-total">${fmt(item.price * item.qty)}</strong>
    </li>`).join('');
  openModal({
    title: 'Receber no Pix',
    wide: true,
    body: `
      <div class="pix-charge-summary">
        <div class="pix-charge-heading">
          <div><span>Cobrança desta venda</span><small>Valor calculado pelos produtos e quantidades do carrinho</small></div>
          <strong>${fmt(total)}</strong>
        </div>
        <ul class="pix-charge-items">${chargeItems}</ul>
        ${discount > 0 ? `<div class="pix-charge-discount"><span>Desconto</span><strong>− ${fmt(discount)}</strong></div>` : ''}
      </div>
      <div class="pix-grid">
        <div>
          ${pixQr
            ? `<p class="form-note" style="margin:0 0 10px">Mostre o QR Code para o cliente pagar. Quando o pagamento cair, clique em <strong>Receber e finalizar</strong>.</p>`
            : `<p class="form-note" style="margin:0 0 10px">${hasAny
                ? 'Use a chave Pix abaixo para receber do cliente.'
                : 'Nenhum QR Code cadastrado ainda. Você pode receber pelo seu aplicativo e confirmar a venda normalmente.'}</p>`}
          ${pixKey ? `
            <div class="field">
              <span>Chave Pix</span>
              <div style="display:flex;gap:6px">
                <input id="pix-key-field" value="${esc(pixKey)}" readonly>
                <button class="btn ghost" type="button" data-copy-key>${iconSvg('copy')} Copiar</button>
              </div>
            </div>` : ''}
          ${!hasAny ? `
            <div class="settings-row" style="border:1px solid var(--line);border-left:3px solid var(--accent);padding:11px 13px;margin-top:6px">
              <div><strong>Cadastre seu QR Code</strong><p>Abra Configurações → Pix e envie a imagem. Ela aparece aqui na hora da venda.</p></div>
            </div>` : ''}
        </div>
        <div>
          <div class="pix-preview">
            ${pixQr
              ? `<img src="${pixQr}" alt="QR Code Pix da loja">`
              : `<div class="pix-empty">${iconSvg('qr')}Sem QR Code cadastrado</div>`}
          </div>
        </div>
      </div>`,
    footer: `<button class="btn ghost" data-close>Cancelar</button>
             <button class="btn success" data-confirm>Receber e finalizar</button>`,
    onMount: (el, close) => {
      el.querySelector('[data-copy-key]')?.addEventListener('click', () => copyText(pixKey, 'Chave Pix copiada.'));
      el.querySelector('[data-confirm]').addEventListener('click', () => {
        close();
        finishSale('pix', total, total, 0);
      });
    },
  });
}
async function confirmSale(method, total) {
  const label = paymentLabel(method);
  const ok = await confirmDialog({
    title: `Finalizar venda em ${label}?`,
    message: `O total é <strong>${fmt(total)}</strong>. Deseja concluir a venda?`,
    confirmText: 'Finalizar venda',
  });
  if (ok) finishSale(method, total, total, 0);
}
function openCashModal(total) {
  const quick = [10, 20, 50, 100, 200].filter(v => v >= total && v > total).slice(0, 3);
  openModal({
    title: 'Pagamento em dinheiro',
    body: `
      <div class="cash-total"><span>Total a pagar</span><strong>${fmt(total)}</strong></div>
      <div class="form-grid">
        <label class="field span-2">
          <span>Valor recebido (R$)</span>
          <input id="cash-paid" inputmode="decimal" value="${inputMoney(total)}" autocomplete="off">
        </label>
      </div>
      <div class="quick-cash" id="quick-cash">
        <button class="btn ghost sm" data-cash="${inputMoney(total)}">Valor exato</button>
        ${quick.map(v => `<button class="btn ghost sm" data-cash="${inputMoney(v)}">R$ ${v}</button>`).join('')}
      </div>
      <div class="change-box" id="change-box">
        <span>Troco</span><strong>R$ 0,00</strong>
      </div>`,
    footer: `<button class="btn ghost" data-close>Cancelar</button>
             <button class="btn success" data-confirm>Finalizar venda</button>`,
    onMount: (el, close) => {
      const paidInput = el.querySelector('#cash-paid');
      const box = el.querySelector('#change-box');
      const confirmBtn = el.querySelector('[data-confirm]');
      const update = () => {
        const paid = parseMoney(paidInput.value);
        const diff = round2(paid - total);
        if (diff < 0) {
          box.className = 'change-box bad';
          box.innerHTML = `<span>Faltam</span><strong>${fmt(-diff)}</strong>`;
          confirmBtn.disabled = true;
        } else {
          box.className = 'change-box ok';
          box.innerHTML = `<span>Troco</span><strong>${fmt(diff)}</strong>`;
          confirmBtn.disabled = false;
        }
        return { paid, diff };
      };
      paidInput.addEventListener('input', update);
      el.querySelectorAll('[data-cash]').forEach(btn => btn.addEventListener('click', () => {
        paidInput.value = inputMoney(parseMoney(btn.dataset.cash));
        update();
        paidInput.focus();
      }));
      confirmBtn.addEventListener('click', () => {
        const { paid, diff } = update();
        if (paid < total) { toast('O valor recebido é menor que o total.', 'warn'); return; }
        close();
        finishSale('dinheiro', total, paid, diff);
      });
      update();
      setTimeout(() => { paidInput.focus(); paidInput.select(); }, 60);
    },
  });
}
function openInvoiceSetupNotice(sale) {
  openModal({
    title: 'Emitir nota fiscal',
    body: `
      <div class="invoice-setup-note">
        <span class="invoice-setup-icon">${iconSvg('file')}</span>
        <div>
          <strong>Emissão fiscal ainda não configurada</strong>
          <p>A venda #${sale.number}, no valor de ${fmt(sale.total)}, foi salva. Esta instalação ainda não está conectada a um emissor fiscal.</p>
        </div>
      </div>
      <p class="confirm-text">Para emitir uma nota fiscal oficial, é necessário configurar os dados fiscais da loja, conectar um emissor, assinar digitalmente o documento e receber a autorização da Secretaria da Fazenda.</p>`,
    footer: '<button class="btn primary" data-close>Entendi</button>',
  });
}

function openSaleCompletion(sale) {
  openModal({
    title: 'Compra realizada',
    body: `
      <div class="sale-complete">
        <span class="sale-complete-mark">${iconSvg('check')}</span>
        <div><strong>Venda concluída com sucesso</strong><p>Venda #${sale.number} · ${esc(paymentLabel(sale.payment))}</p></div>
      </div>
      <div class="sale-complete-summary">
        <span>Total recebido</span><strong>${fmt(sale.total)}</strong>
        <span>Itens</span><strong>${saleItemsCount(sale)}</strong>
        <span>Cliente</span><strong>${esc(sale.customerName || 'Cliente avulso')}</strong>
      </div>`,
    footer: '<button class="btn ghost" data-invoice>Emitir nota fiscal</button><button class="btn primary" data-close>Concluir</button>',
    onMount: (layer, close) => {
      layer.querySelector('[data-invoice]').addEventListener('click', () => {
        close();
        setTimeout(() => openInvoiceSetupNotice(sale), 180);
      });
    },
  });
}

function showSaleProcessing() {
  const layer = document.createElement('div');
  layer.className = 'sale-processing-layer';
  layer.setAttribute('role', 'alertdialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-live', 'assertive');
  layer.innerHTML = `
    <div class="sale-processing-card">
      <span class="sale-processing-spinner" aria-hidden="true"></span>
      <strong>Finalizando compra</strong>
      <p>Estamos registrando a venda. Aguarde um instante.</p>
      <span class="sale-processing-progress" aria-hidden="true"><i></i></span>
    </div>`;
  document.body.appendChild(layer);
  return layer;
}

function setPayOptionsOpen(open) {
  const options = document.getElementById('pay-options');
  const toggle = document.getElementById('pay-toggle');
  const label = document.getElementById('pay-toggle-label');
  if (!options || !toggle) return;
  options.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.classList.toggle('active', open);
  if (label) label.textContent = open ? 'Ocultar opções' : 'Pagar';
}

async function finishSale(payment, total, paid, change) {
  if (!cart.length || saleFinishing) return;
  saleFinishing = true;
  const processing = showSaleProcessing();
  const keepProcessingFocused = event => {
    if (event.key === 'Escape' || event.key === 'F2') {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  document.addEventListener('keydown', keepProcessingFocused, true);

  try {
    await new Promise(resolve => setTimeout(resolve, 3000));
    const subtotal = cartSubtotal();
    const discount = round2(subtotal - total);
    const sale = {
      id: uid('sale'),
      number: db.nextSale,
      date: new Date().toISOString(),
      items: cart.map(it => ({
        productId: it.productId,
        code: it.code,
        name: it.name,
        qty: it.qty,
        price: it.price,
        cost: it.cost,
        total: round2(it.price * it.qty),
      })),
      subtotal,
      discount,
      total,
      payment,
      paid,
      change: round2(change),
      customerId: saleCustomer ? saleCustomer.id : '',
      customerName: saleCustomer ? saleCustomer.name : 'Cliente avulso',
      status: 'ok',
    };
    db.nextSale += 1;

    sale.items.forEach(it => {
      const p = db.products.find(x => x.id === it.productId);
      if (!p) return;
      p.stock = Math.max(0, p.stock - it.qty);
      addMovement(p, 'venda', it.qty, `Venda #${sale.number}`, new Date(sale.date));
    });
    db.sales.push(sale);
    save();
    cart = [];
    saleCustomer = null;
    const discountEl = document.getElementById('pdv-discount');
    if (discountEl) discountEl.value = '0,00';
    saveCartState();
    processing.remove();
    toast(`Compra realizada · Venda #${sale.number} · ${fmt(sale.total)}`, 'ok', 6500);
    openSaleCompletion(sale);
    try {
      renderAll();
      renderCustomerBar();
      setPayOptionsOpen(false);
    } catch (error) {
      console.error('A venda foi salva, mas a tela não conseguiu atualizar completamente.', error);
    }
    const input = document.getElementById('pdv-search');
    if (input) input.focus();
  } catch (error) {
    console.error('Não foi possível concluir a venda.', error);
    toast('Não foi possível concluir a compra. Revise os dados e tente novamente.', 'err', 6500);
  } finally {
    document.removeEventListener('keydown', keepProcessingFocused, true);
    processing.remove();
    saleFinishing = false;
  }
}

/* ---------- resumo do dia / últimas vendas ---------- */
function renderDaySummary() {
  const now = new Date();
  const today = okSales().filter(s => sameDay(new Date(s.date), now));
  const total = sumSales(today);
  const count = today.length;
  const items = today.reduce((sum, s) => sum + saleItemsCount(s), 0);
  const ticket = count ? total / count : 0;
  const productCount = new Map();
  today.forEach(s => s.items.forEach(it => productCount.set(it.name, (productCount.get(it.name) || 0) + it.qty)));
  let top = null;
  productCount.forEach((qty, name) => { if (!top || qty > top.qty) top = { name, qty }; });

  document.getElementById('day-summary').innerHTML = `
    <div class="big">${fmt(total)}</div>
    <div class="meta">${count ? `${count} ${count === 1 ? 'venda' : 'vendas'} hoje` : 'Nenhuma venda hoje ainda'}</div>
    <div class="mini-grid">
      <div class="mini-stat"><small>Ticket médio</small><strong>${fmt(ticket)}</strong></div>
      <div class="mini-stat"><small>Itens vendidos</small><strong>${items}</strong></div>
    </div>
    ${top ? `<div class="day-top">${iconSvg('award')} Mais vendido hoje: <strong>${esc(top.name)}</strong> · ${top.qty} un.</div>` : ''}`;
}
function renderRecentSales() {
  const list = okSales()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
  const wrap = document.getElementById('recent-sales');
  if (!list.length) {
    wrap.innerHTML = `<li class="list-empty">As vendas recentes vão aparecer aqui.</li>`;
    return;
  }
  wrap.innerHTML = list.map(s => {
    const fullSummary = s.items.map(it => `${it.name} ×${it.qty}`).join(' · ');
    const visibleItems = s.items.slice(0, 2).map(it => `${esc(it.name)} ×${it.qty}`);
    if (s.items.length > 2) visibleItems.push(`+ ${s.items.length - 2} item(ns)`);
    return `
      <li class="recent-item" data-sale="${esc(s.id)}" title="Abrir venda #${s.number}">
        <span class="recent-info">
          <strong class="recent-products" title="${esc(fullSummary)}">${visibleItems.join(' · ')}</strong>
          <span class="recent-meta">${dateShort(new Date(s.date))} · ${timeShort(new Date(s.date))} · ${esc(paymentLabel(s.payment))} · ${esc(s.customerName || 'Cliente avulso')}</span>
        </span>
        <strong class="recent-total">${fmt(s.total)}</strong>
      </li>`;
  }).join('');
}

function renderParked() {
  const card = document.getElementById('hold-card');
  const list = document.getElementById('hold-list');
  const count = document.getElementById('hold-count');
  if (!card || !list || !count) return;
  const parked = Array.isArray(db.parked) ? db.parked : [];
  count.textContent = String(parked.length);
  card.hidden = parked.length === 0;
  list.innerHTML = parked.map(hold => {
    const quantity = hold.items.reduce((sum, item) => sum + item.qty, 0);
    const total = hold.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const customer = hold.customerName || 'Cliente avulso';
    const items = hold.items.slice(0, 2).map(item => `${esc(item.name)} ×${item.qty}`).join(' · ');
    const more = hold.items.length > 2 ? ` · +${hold.items.length - 2} produto(s)` : '';
    return `<div class="hold-item">
      <div class="hold-main"><strong>${esc(customer)} · ${quantity} ${quantity === 1 ? 'item' : 'itens'}</strong>
        <small>${dateTimeShort(new Date(hold.createdAt))} · ${items}${more}</small></div>
      <span class="hold-total">${fmt(total)}</span>
      <button class="hold-resume" type="button" data-hold-resume="${esc(hold.id)}">Retomar</button>
      <button class="hold-drop" type="button" data-hold-remove="${esc(hold.id)}" aria-label="Remover atendimento em espera">${iconSvg('x')}</button>
    </div>`;
  }).join('');
}

function holdCurrentSale() {
  if (saleFinishing) return;
  if (!cart.length) {
    toast('Adicione produtos antes de colocar o atendimento em espera.', 'warn');
    return;
  }
  const discount = document.getElementById('pdv-discount');
  db.parked.push({
    id: uid('hold'),
    createdAt: new Date().toISOString(),
    items: cart.map(item => ({ ...item })),
    discount: discount?.value || '0,00',
    discountMode,
    customerId: saleCustomer?.id || '',
    customerName: saleCustomer?.name || 'Cliente avulso',
  });
  save();
  clearCart(true);
  renderParked();
  toast('Atendimento guardado em espera.', 'ok');
}

async function resumeParked(holdId) {
  if (saleFinishing) return;
  const hold = db.parked.find(item => item.id === holdId);
  if (!hold) return;
  if (cart.length) {
    const ok = await confirmDialog({
      title: 'Trocar de atendimento?',
      message: 'O carrinho atual será substituído pelo atendimento em espera.',
      confirmText: 'Trocar atendimento',
    });
    if (!ok) return;
  }
  cart = hold.items.map(item => ({ ...item }));
  saleCustomer = hold.customerId
    ? { id: hold.customerId, name: hold.customerName || db.customers.find(customer => customer.id === hold.customerId)?.name || 'Cliente' }
    : null;
  discountMode = hold.discountMode === 'percent' ? 'percent' : 'value';
  const discount = document.getElementById('pdv-discount');
  if (discount) discount.value = hold.discount || '0,00';
  db.parked = db.parked.filter(item => item.id !== holdId);
  save();
  saveCartState();
  updateDiscountModeButton();
  renderCart();
  renderCustomerBar();
  renderParked();
  toast('Atendimento retomado.', 'ok');
  document.getElementById('pdv-search')?.focus();
}

async function removeParked(holdId) {
  const hold = db.parked.find(item => item.id === holdId);
  if (!hold) return;
  const ok = await confirmDialog({
    title: 'Remover atendimento em espera?',
    message: 'Os produtos deste atendimento serão retirados da lista de espera.',
    confirmText: 'Remover atendimento',
    danger: true,
  });
  if (!ok) return;
  db.parked = db.parked.filter(item => item.id !== holdId);
  save();
  renderParked();
  toast('Atendimento removido da espera.', 'ok');
}

/* ---------- detalhe / cancelamento ---------- */
function openSaleDetail(saleId) {
  const sale = db.sales.find(s => s.id === saleId);
  if (!sale) return;
  const cancelled = sale.status !== 'ok';
  const payment = PAYMENTS[sale.payment] || PAYMENTS.dinheiro;
  const body = `
    <div class="detail-head" style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px">
      <div>
        <div style="font-weight:800;font-size:18px">Venda #${sale.number}</div>
        <div class="muted" style="font-size:13px">${fullDate(new Date(sale.date))} às ${timeShort(new Date(sale.date))}</div>
      </div>
      <span class="pill ${cancelled ? 'red' : 'green'}">${cancelled ? 'Cancelada' : 'Concluída'}</span>
    </div>
    <div class="detail-list">
      ${sale.items.map(it => `
        <div class="detail-item">
          <div class="di-name">${esc(it.name)}<small>${it.qty} × ${fmt(it.price)}</small></div>
          <div class="di-total">${fmt(it.total)}</div>
        </div>`).join('')}
    </div>
    <div class="detail-totals">
      <div><span class="muted">Subtotal</span><span>${fmt(sale.subtotal)}</span></div>
      ${sale.discount ? `<div><span class="muted">Desconto</span><span>− ${fmt(sale.discount)}</span></div>` : ''}
      <div class="grand"><span>Total</span><strong>${fmt(sale.total)}</strong></div>
      <div><span class="muted">Cliente</span><span>${esc(sale.customerName || 'Cliente avulso')}</span></div>
      <div><span class="muted">Pagamento</span><span>${payment.label}</span></div>
      ${sale.payment === 'dinheiro' ? `<div><span class="muted">Recebido</span><span>${fmt(sale.paid)}</span></div>
      <div><span class="muted">Troco</span><span>${fmt(sale.change)}</span></div>` : ''}
      ${cancelled ? `<div><span class="muted">Cancelada em</span><span>${sale.cancelledAt ? dateTimeShort(new Date(sale.cancelledAt)) : '—'}</span></div>` : ''}
    </div>`;
  const footer = cancelled
    ? `<button class="btn ghost" data-close>Fechar</button>`
    : `<button class="btn ghost" data-close>Fechar</button>
       <button class="btn ghost" data-print-sale>${iconSvg('printer')} Imprimir comprovante</button>
       <button class="btn ghost-danger" data-cancel-sale>Cancelar venda</button>`;
  const closeDetail = openModal({
    title: 'Detalhes da venda',
    body,
    footer,
    onMount: (el) => {
      el.querySelector('[data-print-sale]')?.addEventListener('click', () => printSaleReceipt(sale));
      const cancelBtn = el.querySelector('[data-cancel-sale]');
      if (!cancelBtn) return;
      cancelBtn.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Cancelar esta venda?',
          message: `A venda <strong>#${sale.number}</strong> será marcada como cancelada e os itens voltam para o estoque.`,
          confirmText: 'Sim, cancelar venda',
          danger: true,
        });
        if (!ok) return;
        await animateRemoval(document.querySelector(`#sales-table [data-sale="${sale.id}"]`));
        cancelSale(sale);
        closeDetail();
      });
    },
  });
}
function cancelSale(sale) {
  if (sale.status !== 'ok') return;
  sale.status = 'cancelled';
  sale.cancelledAt = new Date().toISOString();
  sale.items.forEach(it => {
    const p = db.products.find(x => x.id === it.productId);
    if (!p) return;
    p.stock += it.qty;
    addMovement(p, 'estorno', it.qty, `Cancelamento da venda #${sale.number}`, new Date());
  });
  save();
  renderAll();
  toast(`Venda #${sale.number} cancelada. Itens devolvidos ao estoque.`, 'ok');
}

function printSaleReceipt(sale) {
  const paper = window.open('', '_blank', 'width=420,height=680');
  if (!paper) { toast('Permita a janela de impressão do comprovante.', 'warn'); return; }
  const rows = sale.items.map(it => '<tr><td>' + esc(it.name) + '<small>' + it.qty + ' × ' + fmt(it.price) + '</small></td><td>' + fmt(it.total) + '</td></tr>').join('');
  const cash = sale.payment === 'dinheiro' ? '<br>Recebido: ' + fmt(sale.paid) + ' · Troco: ' + fmt(sale.change) : '';
  paper.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comprovante da venda #' + sale.number + '</title><style>body{font:14px Arial,sans-serif;color:#111;max-width:340px;margin:24px auto;padding:0 12px}header{text-align:center;border-bottom:1px dashed #777;padding-bottom:12px}h1{font-size:19px;margin:0 0 5px}p{margin:4px 0;color:#444;font-size:12px}.meta{padding:12px 0;border-bottom:1px dashed #777;font-size:12px}table{width:100%;border-collapse:collapse;margin:12px 0}td{padding:6px 0;vertical-align:top}td:last-child{text-align:right;white-space:nowrap}small{display:block;color:#555;margin-top:3px}.total{border-top:1px dashed #777;padding-top:10px;font-size:18px;font-weight:bold;display:flex;justify-content:space-between}.thanks{text-align:center;margin-top:18px;font-size:12px}</style></head><body><header><h1>' + esc(db.settings.storeName || 'Minha Loja') + '</h1><p>Comprovante de venda</p></header><div class="meta">Venda #' + sale.number + ' · ' + dateTimeShort(new Date(sale.date)) + (sale.customerName ? '<br>Cliente: ' + esc(sale.customerName) : '') + '</div><table>' + rows + '</table><div class="total"><span>Total</span><span>' + fmt(sale.total) + '</span></div><p>Pagamento: ' + paymentLabel(sale.payment) + cash + '</p><div class="thanks">Obrigado pela preferência!</div></body></html>');
  paper.document.close();
  setTimeout(() => { paper.focus(); paper.print(); }, 180);
}

/* ---------- eventos do PDV ---------- */
function initPDV() {
  const input = document.getElementById('pdv-search');
  input.addEventListener('input', renderSearchResults);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' && searchResults.length) {
      e.preventDefault();
      searchActive = Math.min(searchActive + 1, searchResults.length - 1);
      highlightSearchResult();
    } else if (e.key === 'ArrowUp' && searchResults.length) {
      e.preventDefault();
      searchActive = Math.max(searchActive - 1, 0);
      highlightSearchResult();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submitSearch();
    } else if (e.key === 'Escape') {
      hideSearchResults();
      e.stopPropagation();
    }
  });
  input.addEventListener('blur', () => {
    setTimeout(() => {
      if (!document.getElementById('pdv-results')?.contains(document.activeElement)) hideSearchResults();
    }, 120);
  });

  document.getElementById('pdv-results').addEventListener('click', e => {
    const btn = e.target.closest('[data-result]');
    if (btn) addToCart(btn.dataset.result);
  });

  document.getElementById('cart-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-cart]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.cart === 'inc') changeCartQty(id, 1);
    if (btn.dataset.cart === 'dec') changeCartQty(id, -1);
    if (btn.dataset.cart === 'del') removeCartLine(id);
  });

  document.getElementById('pay-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-pay]');
    if (btn && !btn.disabled) startPayment(btn.dataset.pay);
  });
  document.getElementById('pay-toggle').addEventListener('click', () => {
    const options = document.getElementById('pay-options');
    const opening = !!options?.hidden;
    setPayOptionsOpen(opening);
    if (opening) setTimeout(() => options.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 40);
  });

  document.getElementById('sale-customer-pick').addEventListener('click', openCustomerPicker);
  document.getElementById('pdv-hold').addEventListener('click', holdCurrentSale);
  document.getElementById('hold-list').addEventListener('click', e => {
    const resume = e.target.closest('[data-hold-resume]');
    const remove = e.target.closest('[data-hold-remove]');
    if (resume) resumeParked(resume.dataset.holdResume);
    else if (remove) removeParked(remove.dataset.holdRemove);
  });

  document.getElementById('pdv-cancel').addEventListener('click', async () => {
    if (!cart.length) { toast('O carrinho já está vazio.', 'warn'); return; }
    const ok = await confirmDialog({
      title: 'Cancelar esta venda?',
      message: 'Os itens do carrinho serão removidos. Nenhuma venda será registrada.',
      confirmText: 'Sim, cancelar',
      danger: true,
    });
    if (!ok) return;
    clearCart();
  });

  const discount = document.getElementById('pdv-discount');
  updateDiscountModeButton();
  document.getElementById('disc-mode').addEventListener('click', toggleDiscountMode);
  discount.addEventListener('input', () => { updateTotals(); saveCartState(); });
  discount.addEventListener('blur', () => {
    const max = discountMode === 'percent' ? 100 : cartSubtotal();
    const value = Math.min(readDiscountInput(), max);
    discount.value = inputMoney(value);
    saveCartState();
    updateTotals();
  });

  document.getElementById('recent-sales').addEventListener('click', e => {
    const item = e.target.closest('[data-sale]');
    if (item) openSaleDetail(item.dataset.sale);
  });
}
