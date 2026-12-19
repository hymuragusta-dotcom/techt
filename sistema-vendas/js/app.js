'use strict';

/* ============================================================
   CONFIGURAÇÕES, AJUDA E INICIALIZAÇÃO
   ============================================================ */

function downloadBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pdv-facil-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('Backup baixado!', 'ok');
}

function generateDemoSales() {
  const products = db.products.filter(p => p.price > 0);
  if (!products.length) {
    toast('Cadastre produtos antes de gerar vendas de exemplo.', 'warn');
    return 0;
  }
  const now = new Date();
  let created = 0;
  for (let d = 29; d >= 0; d--) {
    const count = Math.random() < 0.2 ? 0 : 1 + Math.floor(Math.random() * 4);
    for (let k = 0; k < count; k++) {
      const date = new Date(
        now.getFullYear(), now.getMonth(), now.getDate() - d,
        9 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60), 0
      );
      if (date > now) continue;
      const wanted = 1 + Math.floor(Math.random() * 3);
      const picked = [];
      const used = new Set();
      for (let j = 0; j < wanted; j++) {
        const p = products[Math.floor(Math.random() * products.length)];
        if (used.has(p.id)) continue;
        used.add(p.id);
        const qty = 1 + (Math.random() < 0.2 ? 1 : 0);
        picked.push({
          productId: p.id, code: p.code, name: p.name,
          qty, price: p.price, cost: p.cost, total: round2(p.price * qty),
        });
      }
      if (!picked.length) continue;
      const subtotal = round2(picked.reduce((sum, it) => sum + it.total, 0));
      const discount = Math.random() < 0.12 ? round2(subtotal * 0.05) : 0;
      const total = round2(subtotal - discount);
      const payment = PAYMENT_ORDER[Math.floor(Math.random() * PAYMENT_ORDER.length)];
      const customer = db.customers.length && Math.random() < 0.4
        ? db.customers[Math.floor(Math.random() * db.customers.length)] : null;
      db.sales.push({
        id: uid('sale'),
        number: db.nextSale++,
        date: date.toISOString(),
        items: picked,
        subtotal,
        discount,
        total,
        payment,
        paid: total,
        change: 0,
        customerId: customer ? customer.id : '',
        customerName: customer ? customer.name : 'Cliente avulso',
        status: 'ok',
        demo: true,
      });
      created++;
    }
  }
  save();
  renderAll();
  toast(`${created} vendas de exemplo criadas!`, 'ok');
  return created;
}

/* ---------- configurações ---------- */
function openSettings(initialTab = 'loja') {
  const s = db.settings;
  openModal({
    title: 'Configurações',
    wide: true,
    body: `
      <div class="settings-shell">
        <nav class="settings-tabs" role="tablist" aria-label="Categorias de configuração">
          <button class="settings-tab ${initialTab === 'loja' ? 'active' : ''}" data-tab="loja">${iconSvg('store')} Loja</button>
          <button class="settings-tab ${initialTab === 'pix' ? 'active' : ''}" data-tab="pix">${iconSvg('qr')} Pix</button>
          <button class="settings-tab ${initialTab === 'dados' ? 'active' : ''}" data-tab="dados">${iconSvg('download')} Dados</button>
        </nav>
        <div class="settings-panels">
          <section class="settings-panel ${initialTab === 'loja' ? 'active' : ''}" data-panel="loja">
            <form id="store-form" class="settings-group">
              <h3>Identificação da loja</h3>
              <label class="field">
                <span>Nome da loja</span>
                <input name="storeName" maxlength="40" placeholder="Ex.: Loja da Maria" value="${esc(s.storeName)}" autocomplete="off">
              </label>
              <p class="form-note" style="margin-top:8px">Esse nome aparece no topo do Menu e no título do sistema. Por enquanto ele fica só neste computador; quando o login chegar, virá da conta.</p>
              <div style="display:flex;justify-content:flex-end;margin-top:10px">
                <button class="btn primary" type="submit">Salvar nome</button>
              </div>
            </form>
            <div class="settings-group">
              <h3>Sobre o sistema</h3>
              <div class="settings-row">
                <div><strong>TStech · versão 2</strong><p>Vendas, produtos, estoque, financeiro e clientes em um só lugar. Funciona sem internet.</p></div>
              </div>
              <div class="settings-row">
                <div><strong>Conta local</strong><p>Os dados ficam salvos neste navegador, neste computador. O login com e-mail virá em uma próxima etapa.</p></div>
              </div>
            </div>
          </section>

          <section class="settings-panel ${initialTab === 'pix' ? 'active' : ''}" data-panel="pix">
            <form id="pix-form" class="settings-group">
              <h3>Chave Pix</h3>
              <label class="field">
                <span>Chave para receber</span>
                <input name="pixKey" maxlength="120" placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" value="${esc(s.pixKey)}" autocomplete="off">
              </label>
              <div style="display:flex;justify-content:flex-end;margin-top:10px">
                <button class="btn primary" type="submit">Salvar chave</button>
              </div>
            </form>
            <div class="settings-group">
              <h3>QR Code</h3>
              <div class="pix-grid">
                <div>
                  <p class="form-note" style="margin-top:0">Envie a imagem do QR Code da sua conta (PNG ou JPG). Na venda, o sistema calcula a cobrança pelos produtos e quantidades e mostra o total junto do QR Code. Se o QR for estático, o cliente pode precisar informar o valor no aplicativo do banco.</p>
                  <div class="pix-actions">
                    <button class="btn ghost" type="button" id="pix-upload">${iconSvg('upload')} Escolher imagem</button>
                    <button class="btn ghost-danger" type="button" id="pix-remove" ${s.pixQr ? '' : 'hidden'}>Remover</button>
                  </div>
                  <input type="file" id="pix-file" accept="image/png,image/jpeg,image/webp" hidden>
                  <p class="form-note">Dica: salve o QR Code pelo aplicativo do seu banco e envie aqui.</p>
                </div>
                <div class="pix-preview" id="pix-preview">
                  ${s.pixQr
                    ? `<img src="${s.pixQr}" alt="QR Code Pix cadastrado">`
                    : `<div class="pix-empty">${iconSvg('qr')}Nenhum QR Code cadastrado</div>`}
                </div>
              </div>
            </div>
          </section>

          <section class="settings-panel ${initialTab === 'dados' ? 'active' : ''}" data-panel="dados">
            <div class="settings-group">
              <h3>Backup e restauração</h3>
              <div class="settings-row">
                <div><strong>Baixar backup</strong><p>Guarde uma cópia de produtos, clientes, vendas e estoque.</p></div>
                <div class="row-actions"><button class="btn ghost sm" id="set-backup">${iconSvg('download')} Baixar</button></div>
              </div>
              <div class="settings-row">
                <div><strong>Restaurar backup</strong><p>Importe um arquivo de backup salvo antes.</p></div>
                <div class="row-actions"><button class="btn ghost sm" id="set-restore">${iconSvg('upload')} Escolher</button></div>
                <input type="file" id="restore-input" accept="application/json,.json" hidden>
              </div>
            </div>
            <div class="settings-group">
              <h3>Dados de exemplo</h3>
              <div class="settings-row">
                <div><strong>Gerar vendas de exemplo</strong><p>Preenche o financeiro com vendas fictícias dos últimos 30 dias.</p></div>
                <div class="row-actions"><button class="btn ghost sm" id="set-demo">Gerar</button></div>
              </div>
              <div class="settings-row">
                <div><strong>Remover vendas de exemplo</strong><p>Apaga só as vendas fictícias, sem tocar nas suas vendas.</p></div>
                <div class="row-actions"><button class="btn ghost sm" id="set-demo-remove">Remover</button></div>
              </div>
            </div>
            <div class="settings-group">
              <h3>Zona de risco</h3>
              <div class="settings-row danger">
                <div><strong>Apagar todos os dados</strong><p>Remove produtos, clientes, vendas e histórico deste computador.</p></div>
                <div class="row-actions"><button class="btn danger sm" id="set-reset">Apagar tudo</button></div>
              </div>
            </div>
          </section>
        </div>
      </div>`,
    footer: `<button class="btn ghost" data-close>Fechar</button>`,
    onMount: (el, close) => {
      /* abas */
      const tabs = el.querySelectorAll('.settings-tab');
      const panels = el.querySelectorAll('.settings-panel');
      tabs.forEach(tab => tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.toggle('active', t === tab));
        panels.forEach(p => p.classList.toggle('active', p.dataset.panel === tab.dataset.tab));
      }));

      /* loja */
      const storeForm = el.querySelector('#store-form');
      storeForm.addEventListener('submit', e => {
        e.preventDefault();
        const name = storeForm.elements.storeName.value.trim();
        if (name.length < 2) { toast('Digite o nome da loja.', 'warn'); storeForm.elements.storeName.focus(); return; }
        db.settings.storeName = name;
        save();
        applyStoreName();
        renderStart();
        toast('Nome da loja salvo.', 'ok');
      });

      /* pix */
      const pixForm = el.querySelector('#pix-form');
      pixForm.addEventListener('submit', e => {
        e.preventDefault();
        db.settings.pixKey = pixForm.elements.pixKey.value.trim();
        save();
        toast('Chave Pix salva.', 'ok');
      });

      const preview = el.querySelector('#pix-preview');
      const removeBtn = el.querySelector('#pix-remove');
      const fileInput = el.querySelector('#pix-file');
      const refreshPreview = () => {
        if (db.settings.pixQr) {
          preview.innerHTML = `<img src="${db.settings.pixQr}" alt="QR Code Pix cadastrado">`;
          removeBtn.hidden = false;
        } else {
          preview.innerHTML = `<div class="pix-empty">${iconSvg('qr')}Nenhum QR Code cadastrado</div>`;
          removeBtn.hidden = true;
        }
      };
      el.querySelector('#pix-upload').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast('Escolha um arquivo de imagem.', 'warn'); return; }
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const max = 520;
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            db.settings.pixQr = canvas.toDataURL('image/png');
            save();
            refreshPreview();
            toast('QR Code salvo.', 'ok');
          };
          img.onerror = () => toast('Não foi possível ler essa imagem.', 'err');
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
        fileInput.value = '';
      });
      removeBtn.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Remover o QR Code?',
          message: 'A imagem do QR Code será apagada das configurações. A chave Pix continua salva.',
          confirmText: 'Remover QR',
          danger: true,
        });
        if (!ok) return;
        db.settings.pixQr = '';
        save();
        refreshPreview();
        toast('QR Code removido.', 'ok');
      });

      /* dados */
      el.querySelector('#set-backup').addEventListener('click', downloadBackup);

      const restoreInput = el.querySelector('#restore-input');
      el.querySelector('#set-restore').addEventListener('click', () => restoreInput.click());
      restoreInput.addEventListener('change', () => {
        const file = restoreInput.files && restoreInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const data = JSON.parse(String(reader.result));
            if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales)) throw new Error('formato inválido');
            const ok = await confirmDialog({
              title: 'Restaurar este backup?',
              message: 'Os dados atuais serão substituídos pelos do arquivo. Essa ação não pode ser desfeita.',
              confirmText: 'Restaurar backup',
              danger: true,
            });
            if (!ok) return;
            db = normalizeData(data);
            cart = [];
            saleCustomer = null;
            save();
            saveCartState();
            applyStoreName();
            close();
            renderAll();
            const discountEl = document.getElementById('pdv-discount');
            if (discountEl) discountEl.value = '0,00';
            renderCart();
            renderCustomerBar();
            toast('Backup restaurado com sucesso!', 'ok');
          } catch (err) {
            toast('Arquivo inválido. Escolha um backup gerado por este sistema.', 'err');
          }
        };
        reader.readAsText(file);
        restoreInput.value = '';
      });

      el.querySelector('#set-demo').addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Gerar vendas de exemplo?',
          message: 'Serão criadas vendas fictícias dos últimos 30 dias para você ver o financeiro funcionando. Elas não alteram o estoque.',
          confirmText: 'Gerar exemplos',
        });
        if (!ok) return;
        generateDemoSales();
      });

      el.querySelector('#set-demo-remove').addEventListener('click', async () => {
        const count = db.sales.filter(s => s.demo).length;
        if (!count) { toast('Não há vendas de exemplo para remover.', 'warn'); return; }
        const ok = await confirmDialog({
          title: 'Remover vendas de exemplo?',
          message: `Serão apagadas <strong>${count}</strong> vendas fictícias. Suas vendas de verdade não serão afetadas.`,
          confirmText: 'Remover',
        });
        if (!ok) return;
        db.sales = db.sales.filter(s => !s.demo);
        save();
        renderAll();
        toast(`${count} vendas de exemplo removidas.`, 'ok');
      });

      el.querySelector('#set-reset').addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Apagar todos os dados?',
          message: 'Produtos, clientes, vendas e histórico serão apagados <strong>para sempre</strong>. Se precisar dos dados, baixe um backup antes.',
          confirmText: 'Apagar tudo',
          danger: true,
        });
        if (!ok) return;
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(CART_KEY);
        } catch (err) { /* ignora */ }
        db = emptyData(false);
        cart = [];
        saleCustomer = null;
        save();
        close();
        applyStoreName();
        renderAll();
        const discountEl = document.getElementById('pdv-discount');
        if (discountEl) discountEl.value = '0,00';
        renderCart();
        renderCustomerBar();
        toast('Todos os dados foram apagados.', 'ok');
      });
    },
  });
}

function openHelp() {
  if (typeof startTutorial === 'function') startTutorial();
}

function dismissStartupSplash() {
  const splash = document.getElementById('startup-splash');
  if (!splash) return;
  let revealed = false;
  const revealMenu = () => {
    if (revealed) return;
    revealed = true;
    splash.remove();
    document.getElementById('start-screen')?.classList.add('menu-entering');
  };
  splash.classList.add('is-exiting');
  setTimeout(revealMenu, 320);
}

/* ---------- inicialização ---------- */
function init() {
  db = loadDB();
  const discountRaw = loadCartState();
  save(true);
  hydrateIcons();
  startClock();
  applyStoreName();

  initPDV();
  initProducts();
  initStock();
  initFinance();
  initCustomers();

  const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  bind('home-brand', showStart);
  bind('store-chip', () => openSettings('loja'));
  bind('btn-settings', () => openSettings());
  bind('btn-help', openHelp);
  bind('start-settings', () => openSettings());
  bind('start-help', openHelp);
  document.getElementById('start-screen').addEventListener('click', e => {
    const tile = e.target.closest('.tile, [data-quick]');
    if (!tile) return;
    if (tile.dataset.target === 'estoque-baixo') {
      uiState.stockFilter = 'low';
      document.querySelectorAll('#stock-filters .chip').forEach(c => c.classList.toggle('active', c.dataset.filter === 'low'));
      go('estoque');
      return;
    }
    if (tile.dataset.target === 'vendas') { openSellView(); return; }
    if (tile.dataset.target) { go(tile.dataset.target); return; }
    const quick = tile.dataset.quick;
    if (quick === 'ajuda') openHelp();
    if (quick === 'vender') openSellView();
    if (quick === 'ajustes') openSettings();
    if (quick === 'backup') downloadBackup();
    if (quick === 'novo-produto') { go('produtos'); openProductModal(null); }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'F2') {
      e.preventDefault();
      go('vendas');
      const input = document.getElementById('pdv-search');
      if (input) setTimeout(() => input.focus(), 300);
    }
    if (e.key === 'Escape') {
      if (modalStack.length) { closeModal(); return; }
      if (currentView !== 'inicio') { showStart(); return; }
      hideSearchResults();
    }
  });

  renderAll();
  renderCustomerBar();
  const discountEl = document.getElementById('pdv-discount');
  if (discountEl) discountEl.value = cart.length ? (discountRaw || '0,00') : '0,00';
  renderCart();

  setTimeout(() => {
    const menu = document.getElementById('menu');
    if (menu) menu.classList.add('menu-settled');
  }, 1100);
  const startupDelay = typeof prefersReducedMotion === 'function' && prefersReducedMotion() ? 0 : 6020;
  setTimeout(dismissStartupSplash, startupDelay);

  if (!storageOK) {
    toast('Atenção: este navegador não está salvando os dados. Evite fechar a página.', 'warn', 8000);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
