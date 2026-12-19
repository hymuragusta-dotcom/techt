'use strict';

/* ============================================================
   ESTOQUE — visão geral, ajustes e histórico
   ============================================================ */

function renderStock() {
  const stats = document.getElementById('stock-stats');
  const totalItems = db.products.reduce((sum, p) => sum + p.stock, 0);
  const stockValue = round2(db.products.reduce((sum, p) => sum + p.cost * p.stock, 0));
  const alerts = lowStockCount();
  const out = db.products.filter(p => p.stock <= 0).length;

  stats.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Produtos cadastrados</div>
      <div class="stat-value">${db.products.length}</div>
      <div class="stat-sub">${productCategories().length} ${productCategories().length === 1 ? 'categoria' : 'categorias'}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Itens em estoque</div>
      <div class="stat-value">${totalItems}</div>
      <div class="stat-sub">unidades no total</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Valor do estoque</div>
      <div class="stat-value">${fmt(stockValue)}</div>
      <div class="stat-sub">pelo preço de custo</div>
    </div>
    <div class="stat-card ${alerts ? '' : 'accent'}">
      <div class="stat-label">Precisam repor</div>
      <div class="stat-value">${alerts}</div>
      <div class="stat-sub">${out ? `${out} esgotado${out > 1 ? 's' : ''}` : 'nenhum esgotado'}</div>
    </div>`;

  renderStockTable();
  renderStockHistory();
}

function renderStockTable() {
  const wrap = document.getElementById('stock-table');
  if (!db.products.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('layers')}</div>
        <p><strong>Nenhum produto no estoque</strong></p>
        <p>Cadastre produtos para acompanhar as quantidades por aqui.</p>
        <button class="btn primary" data-stock-new>+ Cadastrar produto</button>
      </div>`;
    return;
  }

  let list = db.products.slice().sort((a, b) => {
    const sa = stockState(a), sb = stockState(b);
    const order = { red: 0, yellow: 1, green: 2 };
    if (order[sa.cls] !== order[sb.cls]) return order[sa.cls] - order[sb.cls];
    return a.name.localeCompare(b.name, 'pt-BR');
  });

  if (uiState.stockFilter === 'low') list = list.filter(p => p.stock > 0 && p.stock <= p.min);
  if (uiState.stockFilter === 'out') list = list.filter(p => p.stock <= 0);

  if (!list.length) {
    wrap.innerHTML = `<div class="list-empty" style="padding:26px 0">${uiState.stockFilter === 'out' ? 'Nenhum produto esgotado.' : 'Nenhum produto com estoque baixo.'}</div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="table-inner">
      <div class="table-head stock-grid">
        <span>Produto</span><span>Estoque atual</span><span class="ta-r">Mínimo</span><span>Situação</span><span></span>
      </div>
      ${list.map(p => {
        const st = stockState(p);
        const pct = p.stock <= 0 ? 0 : Math.min(100, Math.round((p.stock / Math.max(p.min * 2, 1)) * 100));
        return `
          <div class="table-row stock-grid">
            <div>
              <strong>${esc(p.name)}</strong>
              <span class="sub">${esc(p.code)} · ${esc(p.category)}</span>
            </div>
            <div>
              <div class="money"><strong>${p.stock}</strong> un.</div>
              <div class="stock-bar ${st.cls === 'green' ? '' : st.cls}"><span style="width:${pct}%"></span></div>
            </div>
            <div class="ta-r money">${p.min}</div>
            <div><span class="pill ${st.cls}">${st.label}</span></div>
            <div class="row-actions">
              <button class="btn ghost sm" data-stock-in="${p.id}">+ Entrada</button>
              <button class="btn ghost sm" data-stock-out="${p.id}">− Saída</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function renderStockHistory() {
  const wrap = document.getElementById('stock-history');
  const list = db.movements
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 15);

  if (!list.length) {
    wrap.innerHTML = `<div class="list-empty">As entradas, saídas e vendas vão aparecer aqui.</div>`;
    return;
  }
  const meta = {
    entrada: { label: 'Entrada', cls: 'green', sign: '+' },
    saida: { label: 'Saída', cls: 'yellow', sign: '−' },
    venda: { label: 'Venda', cls: 'blue', sign: '−' },
    estorno: { label: 'Estorno', cls: 'red', sign: '+' },
  };
  wrap.innerHTML = `<div class="detail-list">${list.map(m => {
    const info = meta[m.type] || meta.entrada;
    return `
      <div class="detail-item">
        <div class="di-name">
          <strong>${esc(m.name)}</strong>
          <small>${dateShort(new Date(m.date))} ${timeShort(new Date(m.date))} · ${esc(m.reason || info.label)}</small>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="pill ${info.cls}">${info.label}</span>
          <span class="di-total">${info.sign} ${m.qty} un.</span>
        </div>
      </div>`;
  }).join('')}</div>`;
}

function openStockModal(product, initialType = 'entrada') {
  const reasons = {
    entrada: ['Compra de fornecedor', 'Devolução de cliente', 'Ajuste de inventário', 'Outro'],
    saida: ['Perda / avaria', 'Uso interno', 'Ajuste de inventário', 'Outro'],
  };
  let type = initialType;
  openModal({
    title: 'Movimentar estoque',
    body: `
      <div class="stock-prod">
        <strong>${esc(product.name)}</strong>
        <span>Estoque atual: <strong>${product.stock} un.</strong></span>
      </div>
      <form id="stock-form" class="form-grid">
        <div class="seg span-2" id="stock-type">
          <button type="button" class="seg-btn ${type === 'entrada' ? 'active' : ''}" data-type="entrada">+ Entrada</button>
          <button type="button" class="seg-btn ${type === 'saida' ? 'active' : ''}" data-type="saida">− Saída</button>
        </div>
        <label class="field">
          <span>Quantidade *</span>
          <input name="qty" inputmode="numeric" value="1" autocomplete="off">
        </label>
        <label class="field">
          <span>Motivo</span>
          <select name="reason" id="stock-reason">
            ${reasons[type].map(r => `<option>${r}</option>`).join('')}
          </select>
        </label>
        <p class="form-note" id="stock-hint">Digite quantas unidades estão entrando no estoque.</p>
      </form>`,
    footer: `<button class="btn ghost" data-close>Cancelar</button>
             <button class="btn primary" data-save>Salvar movimentação</button>`,
    onMount: (el, close) => {
      const form = el.querySelector('#stock-form');
      const reasonSelect = el.querySelector('#stock-reason');
      const hint = el.querySelector('#stock-hint');
      const buttons = el.querySelectorAll('#stock-type .seg-btn');
      buttons.forEach(btn => btn.addEventListener('click', () => {
        type = btn.dataset.type;
        buttons.forEach(b => b.classList.toggle('active', b === btn));
        reasonSelect.innerHTML = reasons[type].map(r => `<option>${r}</option>`).join('');
        hint.textContent = type === 'entrada'
          ? 'Digite quantas unidades estão entrando no estoque.'
          : 'Digite quantas unidades estão saindo do estoque.';
      }));
      const saveBtn = el.querySelector('[data-save]');
      const submit = () => {
        const qty = parseIntSafe(form.elements.qty.value);
        const reason = reasonSelect.value || (type === 'entrada' ? 'Entrada manual' : 'Saída manual');
        if (qty <= 0) { toast('Informe uma quantidade maior que zero.', 'warn'); form.elements.qty.focus(); return; }
        if (type === 'saida' && qty > product.stock) {
          toast(`Estoque insuficiente: restam ${product.stock} unidades.`, 'warn');
          form.elements.qty.focus();
          return;
        }
        product.stock += type === 'entrada' ? qty : -qty;
        addMovement(product, type, qty, reason);
        save();
        close();
        renderAll();
        renderCart();
        toast(type === 'entrada'
          ? `+${qty} un. de "${product.name}" no estoque.`
          : `−${qty} un. de "${product.name}" no estoque.`, 'ok');
      };
      saveBtn.addEventListener('click', submit);
      form.addEventListener('submit', e => { e.preventDefault(); submit(); });
      setTimeout(() => { form.elements.qty.focus(); form.elements.qty.select(); }, 60);
    },
  });
}

function initStock() {
  document.getElementById('stock-filters').addEventListener('click', e => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    uiState.stockFilter = chip.dataset.filter;
    document.querySelectorAll('#stock-filters .chip').forEach(c => c.classList.toggle('active', c === chip));
    renderStock();
  });
  document.getElementById('stock-table').addEventListener('click', e => {
    const newBtn = e.target.closest('[data-stock-new]');
    if (newBtn) { go('produtos'); openProductModal(null); return; }
    const inBtn = e.target.closest('[data-stock-in]');
    if (inBtn) {
      const p = db.products.find(x => x.id === inBtn.dataset.stockIn);
      if (p) openStockModal(p, 'entrada');
      return;
    }
    const outBtn = e.target.closest('[data-stock-out]');
    if (outBtn) {
      const p = db.products.find(x => x.id === outBtn.dataset.stockOut);
      if (p) openStockModal(p, 'saida');
    }
  });
}
