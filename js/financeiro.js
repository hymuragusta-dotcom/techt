'use strict';

/* ============================================================
   FINANCEIRO — entradas, mais vendidos e histórico de vendas
   ============================================================ */

function barList(containerId, rows, emptyText, colorFor) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!rows.length) {
    el.innerHTML = `<div class="list-empty">${emptyText}</div>`;
    return;
  }
  const max = Math.max(...rows.map(r => Math.abs(r.value)), 1);
  el.innerHTML = rows.map((r, i) => `
    <div class="bar-row" title="${esc(r.title || r.label)}">
      <span class="bar-label">${esc(r.label)}</span>
      <div class="bar-track">
        <div class="bar-fill ${colorFor ? colorFor(r, i) : ''}" style="width:${r.value ? Math.max(3, (Math.abs(r.value) / max) * 100) : 0}%;--d:${i * 45}ms"></div>
      </div>
      <span class="bar-value">${esc(r.display)}</span>
    </div>`).join('');
}

function renderFinance() {
  const now = new Date();
  const previousDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const comparisonDay = Math.min(now.getDate(), new Date(previousDate.getFullYear(), previousDate.getMonth() + 1, 0).getDate());
  const comparisonCutoff = new Date(previousDate.getFullYear(), previousDate.getMonth(), comparisonDay, 23, 59, 59, 999);
  const ok = okSales();
  const today = ok.filter(s => sameDay(new Date(s.date), now));
  const month = ok.filter(s => sameMonth(new Date(s.date), now));
  const previousMonth = ok.filter(s => {
    const date = new Date(s.date);
    return sameMonth(date, previousDate) && date <= comparisonCutoff;
  });
  const cancelledMonth = db.sales.filter(s => s.status !== 'ok' && sameMonth(new Date(s.cancelledAt || s.date), now));
  const todayTotal = sumSales(today);
  const monthTotal = sumSales(month);
  const previousMonthTotal = sumSales(previousMonth);
  const ticket = month.length ? monthTotal / month.length : 0;
  const profit = round2(month.reduce((sum, s) => sum + saleProfit(s), 0));
  const costOfGoods = round2(month.reduce((sum, s) => sum + s.items.reduce((n, it) => n + (it.cost || 0) * it.qty, 0), 0));
  const discounts = round2(month.reduce((sum, s) => sum + (s.discount || 0), 0));
  const grossMargin = monthTotal ? profit / monthTotal * 100 : 0;
  const todayItems = today.reduce((n, s) => n + saleItemsCount(s), 0);

  document.getElementById('fin-cards').innerHTML = `
    <div class="stat-card accent">
      <div class="stat-label">Entrou hoje</div>
      <div class="stat-value">${fmt(todayTotal)}</div>
      <div class="stat-sub">${today.length} ${today.length === 1 ? 'venda' : 'vendas'} · ${todayItems} ${todayItems === 1 ? 'item' : 'itens'}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Entrou este mês</div>
      <div class="stat-value">${fmt(monthTotal)}</div>
      <div class="stat-sub">${month.length} ${month.length === 1 ? 'venda' : 'vendas'}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Ticket médio (mês)</div>
      <div class="stat-value">${fmt(ticket)}</div>
      <div class="stat-sub">valor médio por venda</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Lucro estimado (mês)</div>
      <div class="stat-value" style="color:${profit < 0 ? '#b91c1c' : '#15803d'}">${fmt(profit)}</div>
      <div class="stat-sub">preço de venda − custo</div>
    </div>`;

  document.getElementById('fin-detail-cards').innerHTML = `
    <div class="stat-card"><div class="stat-label">Custo das mercadorias</div><div class="stat-value">${fmt(costOfGoods)}</div><div class="stat-sub">custo dos itens vendidos no mês</div></div>
    <div class="stat-card"><div class="stat-label">Descontos concedidos</div><div class="stat-value">${fmt(discounts)}</div><div class="stat-sub">redução aplicada nas vendas</div></div>
    <div class="stat-card"><div class="stat-label">Margem bruta estimada</div><div class="stat-value">${monthTotal ? `${grossMargin.toFixed(1).replace('.', ',')}%` : '—'}</div><div class="stat-sub">lucro bruto sobre as entradas</div></div>
    <div class="stat-card"><div class="stat-label">Vendas canceladas</div><div class="stat-value">${cancelledMonth.length}</div><div class="stat-sub">neste mês</div></div>`;

  const comparisonMax = Math.max(monthTotal, previousMonthTotal, 1);
  const revenueChange = previousMonthTotal
    ? `${monthTotal >= previousMonthTotal ? '+' : ''}${((monthTotal - previousMonthTotal) / previousMonthTotal * 100).toFixed(1).replace('.', ',')}%`
    : (monthTotal ? 'Sem base anterior' : 'Sem entradas nos dois meses');
  const changeClass = previousMonthTotal && monthTotal < previousMonthTotal ? 'down' : 'up';
  const monthComparison = document.getElementById('fin-month-comparison');
  if (monthComparison) monthComparison.innerHTML = `
    <div class="compare-summary"><span>Variação das entradas</span><strong class="${changeClass}">${esc(revenueChange)}</strong></div>
    <div class="compare-row"><span>Este mês</span><div class="compare-track"><i style="width:${monthTotal ? Math.max(2, monthTotal / comparisonMax * 100) : 0}%"></i></div><strong>${fmt(monthTotal)}</strong></div>
    <div class="compare-row"><span>${esc(monthLabel(previousDate))}</span><div class="compare-track"><i style="width:${previousMonthTotal ? Math.max(2, previousMonthTotal / comparisonMax * 100) : 0}%"></i></div><strong>${fmt(previousMonthTotal)}</strong></div>
    <p class="compare-note">Comparação até o mesmo dia do mês anterior, considerando apenas vendas concluídas.</p>`;

  /* --- últimos 7 dias --- */
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const list = ok.filter(s => sameDay(new Date(s.date), d));
    days.push({
      label: `${i === 0 ? 'hoje' : dayLabel(d)} ${dateShort(d)}`,
      value: sumSales(list),
      display: fmt(sumSales(list)),
      count: list.length,
      title: `${list.length} vendas`,
    });
  }
  barList('chart-days', days.some(d => d.value > 0) ? days : [], 'Sem vendas nos últimos 7 dias.');

  /* --- formas de pagamento (mês) --- */
  const payRows = PAYMENT_ORDER.map(m => {
    const list = month.filter(s => s.payment === m);
    return {
      label: PAYMENTS[m].label,
      value: sumSales(list),
      display: fmt(sumSales(list)),
      count: list.length,
    };
  }).filter(r => r.count > 0).sort((a, b) => b.value - a.value);
  const payColors = { Dinheiro: 'green', Pix: '', Débito: 'blue', Crédito: 'orange' };
  barList('chart-payments', payRows, 'Nenhuma venda neste mês ainda.', r => payColors[r.label] || '');

  /* --- mais vendidos (mês) --- */
  const productMap = new Map();
  const productProfitMap = new Map();
  month.forEach(s => s.items.forEach(it => {
    const cur = productMap.get(it.productId || it.name) || { name: it.name, qty: 0, revenue: 0 };
    cur.qty += it.qty;
    cur.revenue = round2(cur.revenue + it.price * it.qty);
    productMap.set(it.productId || it.name, cur);
  }));
  month.forEach(sale => {
    const itemSubtotal = sale.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountRatio = itemSubtotal ? (sale.discount || 0) / itemSubtotal : 0;
    sale.items.forEach(item => {
      const key = item.productId || item.name;
      const lineProfit = (item.price - (item.cost || 0)) * item.qty - item.price * item.qty * discountRatio;
      const current = productProfitMap.get(key) || { name: item.name, profit: 0 };
      current.profit = round2(current.profit + lineProfit);
      productProfitMap.set(key, current);
    });
  });
  const top = [...productMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  barList('top-products', top.map((p, i) => ({
    label: `${i + 1}. ${p.name}`,
    value: p.qty,
    display: `${p.qty} un.`,
    title: `${p.name} — ${p.qty} un. vendidas · ${fmt(p.revenue)}`,
  })), 'Nenhum produto vendido neste mês ainda.');
  const profitProducts = [...productProfitMap.values()].sort((a, b) => b.profit - a.profit).slice(0, 5);
  barList('profit-products', profitProducts.map((p, i) => ({
    label: p.name,
    value: p.profit,
    display: fmt(p.profit),
    title: `${p.name} · lucro estimado ${fmt(p.profit)}`,
  })), 'Ainda sem lucro por produto para mostrar.', r => r.value < 0 ? 'red' : 'green');

  /* --- entradas por mês --- */
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const list = ok.filter(s => sameMonth(new Date(s.date), d));
    const monthProfit = round2(list.reduce((sum, sale) => sum + saleProfit(sale), 0));
    months.push({
      label: monthLabel(d),
      value: sumSales(list),
      display: fmt(sumSales(list)),
      count: list.length,
      title: `${list.length} vendas`,
      profit: monthProfit,
    });
  }
  barList('chart-months', months.some(m => m.value > 0) ? months : [], 'Nenhuma venda registrada ainda.');
  barList('chart-profit-months', months.some(m => m.profit !== 0) ? months.map(m => ({
    label: m.label, value: m.profit, display: fmt(m.profit), title: `Lucro bruto estimado: ${fmt(m.profit)}`,
  })) : [], 'Ainda sem lucro calculado para mostrar.', r => r.value < 0 ? 'red' : 'green');

  renderSalesTable();
}

function renderSalesTable() {
  const wrap = document.getElementById('sales-table');
  const now = new Date();
  let list = db.sales.slice();
  if (uiState.salesFilter === 'hoje') list = list.filter(s => sameDay(new Date(s.date), now));
  if (uiState.salesFilter === 'mes') list = list.filter(s => sameMonth(new Date(s.date), now));
  list.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!list.length) {
    wrap.innerHTML = `<div class="list-empty" style="padding:24px 0">${
      uiState.salesFilter === 'hoje' ? 'Nenhuma venda hoje ainda.'
      : uiState.salesFilter === 'mes' ? 'Nenhuma venda neste mês ainda.'
      : 'Nenhuma venda registrada ainda.'
    }</div>`;
    return;
  }

  const rows = list.map(s => {
    const cancelled = s.status !== 'ok';
    return `
      <div class="table-row sales-grid" data-sale="${s.id}" style="cursor:pointer">
        <div><strong>#${s.number}</strong></div>
        <div>${dateShort(new Date(s.date))}<span class="sub">${timeShort(new Date(s.date))}</span></div>
        <div>${paymentLabel(s.payment)}${s.customerName ? `<span class="sub">${esc(s.customerName)}</span>` : ''}</div>
        <div class="ta-c">${saleItemsCount(s)}</div>
        <div class="ta-r money strong">${fmt(s.total)}</div>
        <div><span class="pill ${cancelled ? 'red' : 'green'}">${cancelled ? 'Cancelada' : 'Concluída'}</span></div>
      </div>`;
  }).join('');

  wrap.innerHTML = `
    <div class="table-inner">
      <div class="table-head sales-grid">
        <span>Venda</span><span>Data</span><span>Pagamento</span><span class="ta-c">Itens</span><span class="ta-r">Total</span><span>Situação</span>
      </div>
      ${rows}
    </div>`;
}

function salesTechnicianSnapshot() {
  const now = new Date();
  const previousDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const comparisonDay = Math.min(now.getDate(), new Date(previousDate.getFullYear(), previousDate.getMonth() + 1, 0).getDate());
  const comparisonCutoff = new Date(previousDate.getFullYear(), previousDate.getMonth(), comparisonDay, 23, 59, 59, 999);
  const completed = okSales().filter(s => sameMonth(new Date(s.date), now));
  const previousMonth = okSales().filter(s => {
    const date = new Date(s.date);
    return sameMonth(date, previousDate) && date <= comparisonCutoff;
  });
  const cancelled = db.sales.filter(s => s.status !== 'ok' && sameMonth(new Date(s.cancelledAt || s.date), now));
  const revenue = sumSales(completed);
  const previousRevenue = sumSales(previousMonth);
  const costOfGoods = round2(completed.reduce((sum, sale) => sum + sale.items.reduce((n, item) => n + (item.cost || 0) * item.qty, 0), 0));
  const grossProfit = round2(completed.reduce((sum, sale) => sum + saleProfit(sale), 0));
  const discounts = round2(completed.reduce((sum, sale) => sum + (sale.discount || 0), 0));
  const unitsSold = completed.reduce((sum, sale) => sum + saleItemsCount(sale), 0);
  const ticket = completed.length ? round2(revenue / completed.length) : 0;
  const itemsWithoutCost = completed.reduce((sum, sale) => sum + sale.items.filter(item => !(item.cost > 0)).length, 0);
  const productTotals = new Map();
  const paymentTotals = new Map();

  completed.forEach(sale => {
    const payment = paymentTotals.get(sale.payment) || { amount: 0, count: 0 };
    payment.amount = round2(payment.amount + sale.total);
    payment.count++;
    paymentTotals.set(sale.payment, payment);
    sale.items.forEach(item => {
      const key = item.productId || item.name;
      const product = productTotals.get(key) || { name: item.name, qty: 0, revenue: 0 };
      product.qty += item.qty;
      product.revenue = round2(product.revenue + item.price * item.qty);
      productTotals.set(key, product);
    });
  });

  const topProduct = [...productTotals.values()].sort((a, b) => b.qty - a.qty)[0] || null;
  const topPayment = [...paymentTotals.entries()].sort((a, b) => b[1].amount - a[1].amount)[0] || null;
  const products = db.products || [];
  const movements = (db.movements || []).filter(m => sameMonth(new Date(m.date), now));
  const lowStock = products.filter(p => p.stock > 0 && p.stock <= p.min);
  const outOfStock = products.filter(p => p.stock <= 0);
  const manualEntries = movements.filter(m => m.type === 'entrada').reduce((sum, m) => sum + m.qty, 0);
  const manualExits = movements.filter(m => m.type === 'saida').reduce((sum, m) => sum + m.qty, 0);
  const customersWithSales = new Set(completed.map(s => s.customerId).filter(Boolean)).size;
  const margin = revenue ? grossProfit / revenue * 100 : 0;
  const trend = previousRevenue
    ? revenue === previousRevenue
      ? 'As entradas ficaram no mesmo nível do mês anterior.'
      : `As entradas ${revenue > previousRevenue ? 'subiram' : 'caíram'} ${Math.abs((revenue - previousRevenue) / previousRevenue * 100).toFixed(1).replace('.', ',')}% em relação ao mesmo período do mês anterior.`
    : revenue
      ? 'Há entradas neste mês; o mês anterior não tem vendas concluídas para comparar.'
      : 'Não há entradas neste mês nem no mês anterior para comparar.';
  const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return {
    completed, previousMonth, cancelled, revenue, previousRevenue, costOfGoods, grossProfit, discounts, unitsSold, ticket,
    itemsWithoutCost, topProduct, topPayment, products, movements, lowStock, outOfStock,
    manualEntries, manualExits, customersWithSales, margin, trend, monthName,
  };
}

function renderSalesTechnicianReport() {
  const s = salesTechnicianSnapshot();
  const observations = [];
  let narrative;
  if (!s.completed.length) {
    narrative = `Olhando para ${s.monthName}, ainda não há vendas concluídas registradas. Então, por enquanto, não dá para avaliar o lucro, o ticket médio ou o produto mais procurado. ${s.trend} Assim que as vendas forem registradas, consigo montar uma comparação mais completa.`;
    observations.push('Registre as vendas no atendimento para formar uma base mensal de entradas, custos e margem.');
  } else {
    const opening = `Neste mês, a loja concluiu ${s.completed.length} ${s.completed.length === 1 ? 'venda' : 'vendas'} e recebeu ${fmt(s.revenue)} após os descontos.`;
    const profitLine = `O lucro bruto estimado foi de ${fmt(s.grossProfit)}, com margem de ${s.margin.toFixed(1).replace('.', ',')}% sobre as entradas.`;
    const demandLine = s.topProduct
      ? `O produto que mais saiu foi ${esc(s.topProduct.name)}, com ${s.topProduct.qty} ${s.topProduct.qty === 1 ? 'unidade' : 'unidades'}.`
      : '';
    const paymentLine = s.topPayment
      ? `A forma de pagamento que mais movimentou foi ${esc(PAYMENTS[s.topPayment[0]]?.label || s.topPayment[0])}, somando ${fmt(s.topPayment[1].amount)}.`
      : '';
    narrative = [opening, profitLine, demandLine, paymentLine, s.trend].filter(Boolean).join(' ');
    observations.push(s.margin >= 30
      ? 'A margem bruta está acima de 30% com os custos cadastrados; acompanhe se esse nível se mantém nos próximos meses.'
      : s.margin >= 0
        ? 'A margem pode melhorar: confira preços, custos dos produtos e descontos concedidos.'
        : 'O resultado bruto está negativo; revise preços, custos cadastrados e descontos das vendas.');
    if (s.topProduct) observations.push(`Vale acompanhar a reposição de ${esc(s.topProduct.name)}, que liderou as vendas do mês.`);
  }
  if (s.lowStock.length || s.outOfStock.length) {
    observations.push(`${s.lowStock.length} produto(s) estão no mínimo e ${s.outOfStock.length} estão sem estoque; confira a reposição.`);
  } else if (s.products.length) {
    observations.push('Nenhum produto está abaixo do estoque mínimo cadastrado.');
  }
  if (s.cancelled.length) observations.push(`${s.cancelled.length} venda(s) foram canceladas neste mês; acompanhe se esse número crescer.`);
  if (s.itemsWithoutCost) observations.push(`${s.itemsWithoutCost} item(ns) vendido(s) estão sem custo cadastrado; completar os custos deixa o lucro mais confiável.`);
  if (s.completed.length && s.customersWithSales === 0) observations.push('Nenhuma venda do mês foi vinculada a um cliente; identificar clientes ajuda a acompanhar recorrência.');

  const paymentText = s.topPayment
    ? `${esc(PAYMENTS[s.topPayment[0]]?.label || s.topPayment[0])} · ${s.topPayment[1].count} venda(s) · ${fmt(s.topPayment[1].amount)}`
    : 'Sem pagamentos registrados neste mês.';
  const productText = s.topProduct
    ? `${esc(s.topProduct.name)} · ${s.topProduct.qty} unidade(s) · ${fmt(s.topProduct.revenue)}`
    : 'Sem produtos vendidos neste mês.';
  const marginText = s.revenue ? `${s.margin.toFixed(1).replace('.', ',')}%` : 'Sem base';
  const body = `
    <div class="sales-tech-narrative"><small>RESUMO DE ${esc(s.monthName.toLocaleUpperCase('pt-BR'))}</small><p>${narrative}</p></div>
    <div class="sales-tech-kpis">
      <div class="sales-tech-kpi"><small>Entradas em vendas</small><strong>${fmt(s.revenue)}</strong></div>
      <div class="sales-tech-kpi"><small>Lucro bruto estimado</small><strong>${fmt(s.grossProfit)}</strong></div>
      <div class="sales-tech-kpi"><small>Vendas concluídas</small><strong>${s.completed.length}</strong></div>
      <div class="sales-tech-kpi"><small>Comparação mensal</small><strong>${s.previousRevenue ? `${s.revenue >= s.previousRevenue ? '+' : ''}${((s.revenue - s.previousRevenue) / s.previousRevenue * 100).toFixed(1).replace('.', ',')}%` : 'Sem base'}</strong></div>
    </div>
    <div class="sales-tech-grid">
      <section class="sales-tech-panel"><h3>Entradas e custos do mês</h3><p>Entradas após descontos: <strong>${fmt(s.revenue)}</strong><br>Custo das mercadorias: <strong>${fmt(s.costOfGoods)}</strong><br>Descontos concedidos: <strong>${fmt(s.discounts)}</strong><br>Lucro bruto estimado: <strong>${fmt(s.grossProfit)}</strong><br>Ticket médio: <strong>${fmt(s.ticket)}</strong></p></section>
      <section class="sales-tech-panel"><h3>O que teve mais saída</h3><p>Produto mais vendido: <strong>${productText}</strong><br>Pagamento com maior entrada: <strong>${paymentText}</strong><br>Unidades vendidas: <strong>${s.unitsSold}</strong></p></section>
      <section class="sales-tech-panel"><h3>Estoque e atividade</h3><p>Produtos cadastrados: <strong>${s.products.length}</strong><br>Clientes com venda vinculada: <strong>${s.customersWithSales}</strong><br>Movimentação manual: <strong>${s.manualEntries}</strong> entrada(s) e <strong>${s.manualExits}</strong> saída(s)<br>Vendas canceladas: <strong>${s.cancelled.length}</strong></p></section>
      <section class="sales-tech-panel"><h3>O que eu acompanharia</h3><ul>${observations.map(item => `<li>${item}</li>`).join('')}</ul></section>
    </div>
    <p class="sales-tech-note">O lucro é bruto e estimado com os custos cadastrados e os descontos. Despesas como aluguel, frete e contas não são registradas aqui e não entram no cálculo.</p>`;

  openModal({
    title: 'Técnico de Venda · resumo do mês',
    body,
    wide: true,
    footer: '<button class="btn primary" data-close>Concluir</button>',
  });
}

async function openSalesTechnician() {
  const accepted = await confirmDialog({
    title: 'Técnico de Venda',
    message: 'Quer que eu analise como a loja se saiu neste mês? Vou comparar as vendas e entradas com o mês anterior e conferir custos, descontos, produtos, estoque e cancelamentos registrados.',
    confirmText: 'Analisar este mês',
    cancelText: 'Agora não',
  });
  if (accepted) renderSalesTechnicianReport();
}

function initFinance() {
  document.getElementById('sales-tech-open')?.addEventListener('click', openSalesTechnician);
  document.getElementById('sales-filters').addEventListener('click', e => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    uiState.salesFilter = chip.dataset.filter;
    document.querySelectorAll('#sales-filters .chip').forEach(c => c.classList.toggle('active', c === chip));
    renderSalesTable();
  });
  document.getElementById('sales-table').addEventListener('click', e => {
    const row = e.target.closest('[data-sale]');
    if (row) openSaleDetail(row.dataset.sale);
  });
}
