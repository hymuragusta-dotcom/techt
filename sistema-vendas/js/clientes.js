'use strict';

/* ============================================================
   CLIENTES — cadastro, histórico e seleção na venda
   ============================================================ */

function customerSales(customerId) {
  return okSales().filter(s => s.customerId === customerId);
}
function customerTotals(customerId) {
  const list = customerSales(customerId);
  const total = sumSales(list);
  const last = list.slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  return { count: list.length, total, last: last ? new Date(last.date) : null };
}

function renderCustomers() {
  renderCustStats();
  renderCustTable();
}
function renderCustStats() {
  const stats = document.getElementById('cust-stats');
  if (!stats) return;

  const now = new Date();
  const monthSales = okSales().filter(s => sameMonth(new Date(s.date), now) && s.customerId);
  const spenders = new Map();
  monthSales.forEach(s => {
    const cur = spenders.get(s.customerId) || { name: s.customerName, total: 0 };
    cur.total = round2(cur.total + s.total);
    spenders.set(s.customerId, cur);
  });
  const top = [...spenders.values()].sort((a, b) => b.total - a.total)[0];
  const monthTotal = round2(monthSales.reduce((sum, s) => sum + s.total, 0));

  stats.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Clientes cadastrados</div>
      <div class="stat-value">${db.customers.length}</div>
      <div class="stat-sub">${db.customers.filter(c => customerTotals(c.id).count > 0).length} já compraram</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Compras com cliente (mês)</div>
      <div class="stat-value">${monthSales.length}</div>
      <div class="stat-sub">${fmt(monthTotal)} no mês</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Ticket médio (mês)</div>
      <div class="stat-value">${fmt(monthSales.length ? round2(monthTotal / monthSales.length) : 0)}</div>
      <div class="stat-sub">média das compras com cliente</div>
    </div>
    <div class="stat-card accent">
      <div class="stat-label">Cliente do mês</div>
      <div class="stat-value small">${top ? esc(top.name) : 'Sem compras ainda'}</div>
      <div class="stat-sub">${top ? `${fmt(top.total)} em compras` : 'as compras com cliente aparecem aqui'}</div>
    </div>`;
}
function renderCustTable() {
  const table = document.getElementById('cust-table');
  if (!table) return;

  if (!db.customers.length) {
    table.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('users')}</div>
        <p><strong>Nenhum cliente cadastrado</strong></p>
        <p>Cadastre seus clientes para saber quem compra mais e ligar as vendas a cada pessoa.</p>
        <button class="btn primary" data-new-customer>+ Cadastrar cliente</button>
      </div>`;
    return;
  }

  const q = uiState.custSearch.trim().toLowerCase();
  let list = db.customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  if (q) list = list.filter(c => (c.name + ' ' + c.phone + ' ' + c.email + ' ' + c.note).toLowerCase().includes(q));

  if (!list.length) {
    table.innerHTML = `
      <div class="empty-state">
        <div class="empty-ico">${iconSvg('search')}</div>
        <p><strong>Nenhum cliente encontrado</strong></p>
        <p>Tente outro nome, telefone ou e-mail.</p>
      </div>`;
    return;
  }

  table.innerHTML = `
    <div class="table-inner">
      <div class="table-head cust-grid">
        <span></span><span>Cliente</span><span>Telefone</span><span>E-mail</span>
        <span class="ta-c">Compras</span><span class="ta-r">Total gasto</span><span></span>
      </div>
      ${list.map(c => {
        const t = customerTotals(c.id);
        const since = c.createdAt ? `cliente desde ${dateShort(new Date(c.createdAt))}` : 'cliente';
        return `
          <div class="table-row cust-grid">
            <div><span class="cust-avatar">${esc(storeInitials(c.name))}</span></div>
            <div class="cust-name">
              <strong>${esc(c.name)}</strong>
              <small>${esc(c.note || since)}</small>
            </div>
            <div>${c.phone ? esc(c.phone) : '<span class="muted">—</span>'}</div>
            <div>${c.email ? esc(c.email) : '<span class="muted">—</span>'}</div>
            <div class="ta-c">${t.count}</div>
            <div class="ta-r money strong">${fmt(t.total)}</div>
            <div class="row-actions">
              <button class="icon-btn" data-edit-customer="${c.id}" title="Editar cliente">${iconSvg('edit')}</button>
              <button class="icon-btn danger" data-del-customer="${c.id}" title="Excluir cliente">${iconSvg('trash')}</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

/* ---------- cadastro / edição ---------- */
function openCustomerModal(customer, onSaved) {
  const isNew = !customer;
  openModal({
    title: isNew ? 'Novo cliente' : 'Editar cliente',
    body: `
      <form id="cust-form" class="form-grid" autocomplete="off">
        <label class="field span-2">
          <span>Nome do cliente *</span>
          <input name="name" maxlength="80" required placeholder="Ex.: Maria Silva" value="${isNew ? '' : esc(customer.name)}">
        </label>
        <label class="field">
          <span>Telefone / WhatsApp</span>
          <input name="phone" maxlength="24" inputmode="tel" placeholder="(00) 00000-0000" value="${isNew ? '' : esc(customer.phone)}">
        </label>
        <label class="field">
          <span>E-mail</span>
          <input name="email" maxlength="80" inputmode="email" placeholder="cliente@email.com" value="${isNew ? '' : esc(customer.email)}">
        </label>
        <label class="field span-2">
          <span>Observação</span>
          <textarea name="note" maxlength="160" placeholder="Ex.: prefere contato por WhatsApp">${isNew ? '' : esc(customer.note)}</textarea>
        </label>
        <p class="form-note">O cliente pode ser escolhido na tela de Vendas, no topo do carrinho.</p>
      </form>`,
    footer: `<button class="btn ghost" data-close>Cancelar</button>
             <button class="btn primary" data-save>Salvar cliente</button>`,
    onMount: (el, close) => {
      const form = el.querySelector('#cust-form');
      const saveBtn = el.querySelector('[data-save]');
      const submit = () => {
        const name = form.elements.name.value.trim();
        const phone = form.elements.phone.value.trim();
        const email = form.elements.email.value.trim();
        const note = form.elements.note.value.trim();
        if (name.length < 2) { toast('Digite o nome do cliente.', 'warn'); form.elements.name.focus(); return; }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          toast('Confira o e-mail do cliente.', 'warn'); form.elements.email.focus(); return;
        }
        let saved;
        if (isNew) {
          saved = { id: uid('cli'), name, phone, email, note, createdAt: new Date().toISOString() };
          db.customers.push(saved);
        } else {
          customer.name = name;
          customer.phone = phone;
          customer.email = email;
          customer.note = note;
          saved = customer;
          if (saleCustomer && saleCustomer.id === saved.id) saleCustomer.name = name;
        }
        save();
        close();
        renderAll();
        toast(isNew ? 'Cliente cadastrado!' : 'Cliente atualizado!', 'ok');
        if (onSaved) onSaved(saved);
      };
      form.addEventListener('submit', e => { e.preventDefault(); submit(); });
      saveBtn.addEventListener('click', submit);
      setTimeout(() => form.elements.name?.focus(), 60);
    },
  });
}

async function deleteCustomer(customer) {
  const t = customerTotals(customer.id);
  const ok = await confirmDialog({
    title: 'Excluir cliente?',
    message: `"<strong>${esc(customer.name)}</strong>" sairá do cadastro.${t.count
      ? ` ${t.count === 1 ? 'A venda dessa pessoa continua' : `As ${t.count} vendas dessa pessoa continuam`} no histórico.`
      : ''}`,
    confirmText: 'Excluir cliente',
    danger: true,
  });
  if (!ok) return;
  await animateRemoval(document.querySelector(`#cust-table [data-del-customer="${customer.id}"]`)?.closest('.table-row'));
  db.customers = db.customers.filter(c => c.id !== customer.id);
  if (saleCustomer && saleCustomer.id === customer.id) setSaleCustomer(null);
  save();
  renderAll();
  toast('Cliente excluído.', 'ok');
}

/* ---------- escolher cliente na venda ---------- */
function openCustomerPicker() {
  let query = '';
  const closePicker = openModal({
    title: 'Cliente desta venda',
    body: `
      <div class="field" style="margin-bottom:10px">
        <input id="picker-search" type="text" placeholder="Buscar cliente por nome ou telefone…" autocomplete="off">
      </div>
      <div class="picker-list" id="picker-list"></div>`,
    footer: `<button class="btn ghost" data-clear>Cliente avulso</button>
             <button class="btn primary" data-new-customer>+ Novo cliente</button>`,
    onMount: (el, close) => {
      const listEl = el.querySelector('#picker-list');
      const searchEl = el.querySelector('#picker-search');
      const renderList = () => {
        const q = query.trim().toLowerCase();
        let list = db.customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        if (q) list = list.filter(c => (c.name + ' ' + c.phone + ' ' + c.email).toLowerCase().includes(q));
        if (!list.length) {
          listEl.innerHTML = `<div class="list-empty" style="padding:22px 0">${db.customers.length
            ? 'Nenhum cliente encontrado.'
            : 'Nenhum cliente cadastrado ainda.<br>Use <strong>+ Novo cliente</strong> abaixo.'}</div>`;
          return;
        }
        listEl.innerHTML = list.map(c => {
          const t = customerTotals(c.id);
          const selected = saleCustomer && saleCustomer.id === c.id;
          return `
            <button class="picker-item" data-pick="${c.id}">
              <span class="cust-avatar">${esc(storeInitials(c.name))}</span>
              <span class="pi-main">
                <strong>${esc(c.name)}</strong>
                <small>${esc(c.phone || c.email || 'sem contato')}</small>
              </span>
              <span class="pi-count">${selected ? 'selecionado' : `${t.count} ${t.count === 1 ? 'compra' : 'compras'}`}</span>
            </button>`;
        }).join('');
      };
      renderList();
      searchEl.addEventListener('input', () => { query = searchEl.value; renderList(); });
      listEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-pick]');
        if (!btn) return;
        const c = db.customers.find(x => x.id === btn.dataset.pick);
        if (!c) return;
        setSaleCustomer(c);
        close();
        toast(`Cliente da venda: ${c.name}`, 'ok');
      });
      el.querySelector('[data-clear]').addEventListener('click', () => {
        setSaleCustomer(null);
        close();
        toast('Venda como consumidor final.', 'ok');
      });
      el.querySelector('[data-new-customer]').addEventListener('click', () => {
        openCustomerModal(null, c => { setSaleCustomer(c); close(); });
      });
      setTimeout(() => searchEl.focus(), 60);
    },
  });
  return closePicker;
}

/* ---------- eventos ---------- */
function initCustomers() {
  document.getElementById('cust-search').addEventListener('input', e => {
    uiState.custSearch = e.target.value;
    renderCustomers();
  });
  document.getElementById('cust-new').addEventListener('click', () => openCustomerModal(null));
  document.getElementById('cust-table').addEventListener('click', e => {
    const newBtn = e.target.closest('[data-new-customer]');
    if (newBtn) { openCustomerModal(null); return; }
    const editBtn = e.target.closest('[data-edit-customer]');
    if (editBtn) {
      const c = db.customers.find(x => x.id === editBtn.dataset.editCustomer);
      if (c) openCustomerModal(c);
      return;
    }
    const delBtn = e.target.closest('[data-del-customer]');
    if (delBtn) {
      const c = db.customers.find(x => x.id === delBtn.dataset.delCustomer);
      if (c) deleteCustomer(c);
    }
  });
}
