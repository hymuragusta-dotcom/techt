'use strict';

/* ============================================================
   PRODUTOS — cadastro, edição e exclusão
   ============================================================ */

function nextProductCode() {
  const nums = db.products.map(p => parseInt(p.code, 10)).filter(n => Number.isFinite(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return String(next).padStart(3, '0');
}
function productCategories() {
  return [...new Set(db.products.map(p => p.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
function stockState(p) {
  if (p.stock <= 0) return { label: 'Esgotado', cls: 'red', critical: true };
  if (p.stock <= p.min && isCriticalStock(p)) return { label: 'Muito baixo', cls: 'red', critical: true };
  if (p.stock <= p.min) return { label: 'Baixo', cls: 'yellow' };
  return { label: 'Normal', cls: 'green', critical: false };
}
function rebuildCategoryFilter() {
  const select = document.getElementById('prod-filter-category');
  const cats = productCategories();
  if (uiState.prodCategory !== 'all' && !cats.includes(uiState.prodCategory)) uiState.prodCategory = 'all';
  select.innerHTML = `<option value="all">Todas as categorias</option>` +
    cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  select.value = uiState.prodCategory;
}
function renderProducts() {
  rebuildCategoryFilter();
  const wrap = document.getElementById('prod-table');
  if (!db.products.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('box')}</div>
        <p><strong>Nenhum produto cadastrado</strong></p>
        <p>Cadastre o primeiro produto para começar a vender.</p>
        <button class="btn primary" data-new-product>+ Cadastrar produto</button>
      </div>`;
    return;
  }

  const q = uiState.prodSearch.trim().toLowerCase();
  let list = db.products.slice().sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true }));
  if (q) list = list.filter(p => (p.name + ' ' + p.code + ' ' + p.category).toLowerCase().includes(q));
  if (uiState.prodCategory !== 'all') list = list.filter(p => p.category === uiState.prodCategory);

  if (!list.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('search')}</div>
        <p><strong>Nenhum produto encontrado</strong></p>
        <p>Tente outro nome, código ou categoria.</p>
      </div>`;
    return;
  }

  const rows = list.map(p => {
    const margin = p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0;
    const st = stockState(p);
    return `
      <div class="table-row prod-grid">
        <div><span class="pill gray">${esc(p.code)}</span></div>
        <div>
          <strong>${esc(p.name)}</strong>
          <span class="sub">${esc(p.category)}</span>
        </div>
        <div class="ta-r money">${fmt(p.cost)}</div>
        <div class="ta-r money strong">${fmt(p.price)}</div>
        <div class="ta-r"><span class="pill ${margin >= 0 ? 'blue' : 'red'}">${margin.toFixed(0)}%</span></div>
        <div class="ta-r"><span class="pill ${st.cls}">${p.stock}</span></div>
        <div class="row-actions">
          <button class="icon-btn" data-edit="${p.id}" title="Editar">${iconSvg('edit')}</button>
          <button class="icon-btn danger" data-del="${p.id}" title="Excluir">${iconSvg('trash')}</button>
        </div>
      </div>`;
  }).join('');

  wrap.innerHTML = `
    <div class="table-inner">
      <div class="table-head prod-grid">
        <span>Código</span><span>Produto</span><span class="ta-r">Custo</span>
        <span class="ta-r">Preço</span><span class="ta-r">Margem</span><span class="ta-r">Estoque</span><span></span>
      </div>
      ${rows}
    </div>`;
}

/* ---------- modal de produto ---------- */
function openProductModal(product) {
  const isNew = !product;
  const cats = productCategories();
  const code = isNew ? nextProductCode() : product.code;
  openModal({
    title: isNew ? 'Novo produto' : 'Editar produto',
    body: `
      <form id="prod-form" class="form-grid" autocomplete="off">
        <label class="field span-2">
          <span>Nome do produto *</span>
          <input name="name" maxlength="80" required placeholder="Ex.: Camiseta básica P" value="${isNew ? '' : esc(product.name)}">
        </label>
        <label class="field">
          <span>Código</span>
          <input name="code" maxlength="20" placeholder="Ex.: 001" value="${esc(code)}">
        </label>
        <label class="field">
          <span>Categoria</span>
          <input name="category" maxlength="40" list="category-list" placeholder="Ex.: Vestuário" value="${isNew ? '' : esc(product.category)}">
          <datalist id="category-list">${cats.map(c => `<option value="${esc(c)}"></option>`).join('')}</datalist>
        </label>
        <label class="field">
          <span>Custo (R$)</span>
          <input name="cost" inputmode="decimal" placeholder="0,00" value="${isNew ? '' : inputMoney(product.cost)}">
        </label>
        <label class="field">
          <span>Preço de venda (R$) *</span>
          <input name="price" inputmode="decimal" placeholder="0,00" value="${isNew ? '' : inputMoney(product.price)}">
        </label>
        ${isNew ? `
          <label class="field">
            <span>Estoque inicial</span>
            <input name="stock" inputmode="numeric" placeholder="0" value="0">
          </label>` : `
          <div class="field">
            <span>Estoque atual</span>
            <input value="${product.stock}" disabled>
          </div>`}
        <label class="field">
          <span>Estoque mínimo (alerta)</span>
          <input name="min" inputmode="numeric" placeholder="0" value="${isNew ? '0' : product.min}">
        </label>
        <p class="form-note">${isNew
          ? 'A margem é calculada sozinha: preço de venda menos o custo.'
          : 'Para mudar a quantidade em estoque, use a aba Estoque (assim fica registrado o motivo).'}</p>
      </form>`,
    footer: `<button class="btn ghost" data-close>Cancelar</button>
             <button class="btn primary" data-save>Salvar produto</button>`,
    onMount: (el, close) => {
      const form = el.querySelector('#prod-form');
      const saveBtn = el.querySelector('[data-save]');
      const saveProduct = () => {
        const name = form.elements.name.value.trim();
        const codeValue = form.elements.code.value.trim() || nextProductCode();
        const category = form.elements.category.value.trim() || 'Sem categoria';
        const cost = Math.max(0, parseMoney(form.elements.cost.value));
        const price = parseMoney(form.elements.price.value);
        const min = Math.max(0, parseIntSafe(form.elements.min.value));
        const stock = isNew ? Math.max(0, parseIntSafe(form.elements.stock.value)) : product.stock;

        if (name.length < 2) { toast('Digite o nome do produto.', 'warn'); form.elements.name.focus(); return; }
        if (price <= 0) { toast('Informe um preço de venda maior que zero.', 'warn'); form.elements.price.focus(); return; }
        if (db.products.some(p => p.code.toLowerCase() === codeValue.toLowerCase() && (!product || p.id !== product.id))) {
          toast('Já existe outro produto com esse código.', 'warn'); form.elements.code.focus(); return;
        }

        if (isNew) {
          const novo = {
            id: uid('prod'),
            code: codeValue,
            name,
            category,
            cost,
            price,
            stock,
            min,
            createdAt: new Date().toISOString(),
          };
          db.products.push(novo);
          if (stock > 0) addMovement(novo, 'entrada', stock, 'Estoque inicial');
        } else {
          product.name = name;
          product.code = codeValue;
          product.category = category;
          product.cost = cost;
          product.price = price;
          product.min = min;
          cart.forEach(it => {
            if (it.productId !== product.id) return;
            it.name = name; it.code = codeValue; it.price = price; it.cost = cost;
          });
        }
        save();
        saveCartState();
        close();
        renderAll();
        renderCart();
        toast(isNew ? 'Produto cadastrado!' : 'Produto atualizado!', 'ok');
      };
      form.addEventListener('submit', e => { e.preventDefault(); saveProduct(); });
      saveBtn.addEventListener('click', saveProduct);
      setTimeout(() => { form.elements.name?.focus(); }, 60);
    },
  });
}

async function deleteProduct(product) {
  const ok = await confirmDialog({
    title: 'Excluir produto?',
    message: `"<strong>${esc(product.name)}</strong>" sairá do cadastro e do carrinho. As vendas antigas continuam no histórico.`,
    confirmText: 'Excluir produto',
    danger: true,
  });
  if (!ok) return;
  await animateRemoval(document.querySelector(`#prod-table [data-del="${product.id}"]`)?.closest('.table-row'));
  db.products = db.products.filter(p => p.id !== product.id);
  cart = cart.filter(it => it.productId !== product.id);
  save();
  saveCartState();
  renderAll();
  toast('Produto excluído.', 'ok');
}

/* ---------- eventos ---------- */
function initProducts() {
  document.getElementById('prod-search').addEventListener('input', e => {
    uiState.prodSearch = e.target.value;
    renderProducts();
  });
  document.getElementById('prod-filter-category').addEventListener('change', e => {
    uiState.prodCategory = e.target.value;
    renderProducts();
  });
  document.getElementById('prod-new').addEventListener('click', () => openProductModal(null));
  document.getElementById('prod-table').addEventListener('click', e => {
    const newBtn = e.target.closest('[data-new-product]');
    if (newBtn) { openProductModal(null); return; }
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      const product = db.products.find(p => p.id === editBtn.dataset.edit);
      if (product) openProductModal(product);
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const product = db.products.find(p => p.id === delBtn.dataset.del);
      if (product) deleteProduct(product);
    }
  });
}
