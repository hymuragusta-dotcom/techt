'use strict';

/* Guia interativo: cada passo leva à tela certa e destaca o controle explicado. */
const TUTORIAL_STEPS = [
  {
    view: 'inicio', selector: '#menu', title: 'Seu painel principal',
    text: 'Aqui estão as áreas do TStech. Os cartões resumem o movimento do dia e levam direto para Vendas, Financeiro, Produtos, Estoque e Clientes.',
    tip: 'Tudo é salvo automaticamente neste navegador.'
  },
  {
    view: 'inicio', selector: '.tile.hero[data-target="vendas"]', title: 'Comece uma venda',
    text: 'O cartão verde abre o caixa. A busca fica pronta para você digitar o nome ou o código de barras do produto.',
    tip: 'Atalho: F2 abre o caixa de qualquer tela.'
  },
  {
    view: 'vendas', selector: '#pdv-search', title: 'Encontre o produto',
    text: 'Digite algumas letras do nome ou o código. Use as setas para escolher um resultado e pressione Enter para colocar o produto no carrinho.',
    tip: 'O sistema mostra preço e quantidade disponível antes de adicionar.'
  },
  {
    view: 'vendas', selector: '#cart-list', title: 'Confira os itens',
    text: 'Veja nome, preço e total por item. Os botões + e − ajustam a quantidade; a lixeira remove uma linha. O estoque impede vender mais unidades do que existem.',
    tip: 'O total acompanha as alterações na hora.'
  },
  {
    view: 'vendas', selector: '.discount-box', title: 'Aplique um desconto',
    text: 'Digite o desconto para esta venda. O botão R$ alterna entre valor em reais e porcentagem; o sistema limita o desconto ao subtotal para o total não ficar negativo.',
    tip: 'Confira o total atualizado antes de receber.'
  },
  {
    view: 'vendas', selector: '#sale-customer-pick', title: 'Identifique o cliente',
    text: 'Se quiser guardar a compra no histórico da pessoa, escolha um cliente aqui. Também dá para cadastrar alguém sem sair da venda.',
    tip: 'Se não escolher, a venda fica como consumidor final.'
  },
  {
    view: 'vendas', selector: '#pdv-hold', title: 'Atenda mais de uma pessoa',
    text: 'Use Em espera para guardar o carrinho atual e começar outro atendimento. Depois, abra a lista Em espera para retomar a venda.',
    tip: 'O carrinho guardado continua salvo se você trocar de tela.'
  },
  {
    view: 'vendas', selector: '#pay-grid', title: 'Receba e finalize',
    text: 'Aplique um desconto se precisar e escolha Dinheiro, Pix, Débito ou Crédito. Em dinheiro, informe o valor recebido para calcular o troco. No Pix, confira o pagamento antes de confirmar.',
    tip: 'Ao finalizar, o sistema registra a venda e baixa o estoque automaticamente.'
  },
  {
    view: 'produtos', selector: '#prod-new', title: 'Cadastre seu catálogo',
    text: 'Em Produtos, cadastre nome, categoria, custo, preço de venda e estoque inicial. O código é criado automaticamente e a margem é calculada para ajudar na conferência.',
    tip: 'Mantenha o preço e o estoque atualizados para o caixa trabalhar certo.'
  },
  {
    view: 'estoque', selector: '#stock-table', title: 'Mantenha o estoque em dia',
    text: 'Use + Entrada para mercadoria que chegou e − Saída para perdas ou uso interno. O histórico registra o motivo, e os filtros mostram itens baixos ou esgotados.',
    tip: 'Vendas e cancelamentos atualizam o estoque sem precisar fazer ajuste manual.'
  },
  {
    view: 'financeiro', selector: '#fin-cards', title: 'Acompanhe os resultados',
    text: 'Veja entradas, ticket médio e lucro estimado. Os gráficos resumem os últimos dias, as formas de pagamento, os produtos mais vendidos e a evolução por mês.',
    tip: 'Os números consideram vendas concluídas; vendas canceladas aparecem identificadas no histórico.'
  },
  {
    view: 'financeiro', selector: '#chart-payments', title: 'Compare os relatórios',
    text: 'Os gráficos ajudam a identificar como os clientes pagam, o que vende mais e em quais dias ou meses houve mais entrada.',
    tip: 'As formas de pagamento e os produtos mais vendidos consideram o mês atual.'
  },
  {
    view: 'financeiro', selector: '#sales-table', title: 'Consulte uma venda',
    text: 'Filtre o histórico por hoje, mês ou período completo. Clique em uma venda para ver itens, cliente, forma de pagamento e valores. Também dá para imprimir um comprovante ou cancelar uma venda concluída.',
    tip: 'Ao cancelar, os produtos voltam ao estoque e o registro fica marcado como cancelado.'
  },
  {
    view: 'clientes', selector: '#cust-new', title: 'Cuide dos seus clientes',
    text: 'Cadastre nome, telefone, e-mail e observações. A tela reúne compras e total gasto; na próxima venda, basta selecionar a pessoa para associar o atendimento.',
    tip: 'Use a busca para encontrar clientes por nome, telefone ou e-mail.'
  },
  {
    view: 'clientes', selector: '#btn-settings', title: 'Proteja e configure seus dados',
    text: 'Nas configurações você altera o nome da loja e a chave ou QR Code Pix. Em Dados, baixe um backup de tempos em tempos para guardar seus produtos, clientes, vendas e estoque.',
    tip: 'O backup é um arquivo JSON que pode ser restaurado neste sistema.'
  },
];

let tutorialLayer = null;
let tutorialIndex = 0;
let tutorialResizeHandler = null;
let tutorialKeyHandler = null;

function tutorialClose() {
  if (!tutorialLayer) return;
  tutorialLayer.classList.add('tour-out');
  const layer = tutorialLayer;
  tutorialLayer = null;
  if (tutorialResizeHandler) window.removeEventListener('resize', tutorialResizeHandler);
  tutorialResizeHandler = null;
  if (tutorialKeyHandler) document.removeEventListener('keydown', tutorialKeyHandler, true);
  tutorialKeyHandler = null;
  setTimeout(() => layer.remove(), 210);
}

function tutorialMoveCard(target) {
  if (!tutorialLayer) return;
  const spot = tutorialLayer.querySelector('.tour-spot');
  const card = tutorialLayer.querySelector('.tour-card');
  if (!spot || !card) return;
  const rect = target ? target.getBoundingClientRect() : null;
  if (rect) {
    const pad = 7;
    const left = Math.max(4, Math.min(rect.left - pad, window.innerWidth - 4));
    const top = Math.max(4, Math.min(rect.top - pad, window.innerHeight - 4));
    spot.style.left = `${left}px`;
    spot.style.top = `${top}px`;
    spot.style.width = `${Math.min(rect.width + pad * 2, window.innerWidth - left - 4)}px`;
    spot.style.height = `${Math.min(rect.height + pad * 2, window.innerHeight - top - 4)}px`;
  } else {
    spot.style.left = '50%';
    spot.style.top = '50%';
    spot.style.width = '1px';
    spot.style.height = '1px';
    spot.style.transform = 'translate(-50%, -50%)';
  }
  card.style.left = '12px';
  card.style.top = '12px';
  const cardRect = card.getBoundingClientRect();
  const maxLeft = Math.max(12, window.innerWidth - cardRect.width - 12);
  const left = rect ? Math.max(12, Math.min(maxLeft, rect.left + rect.width / 2 - cardRect.width / 2))
    : Math.max(12, (window.innerWidth - cardRect.width) / 2);
  const below = rect && rect.bottom + cardRect.height + 22 < window.innerHeight;
  const top = rect
    ? (below ? rect.bottom + 17 : Math.max(12, rect.top - cardRect.height - 17))
    : Math.max(12, (window.innerHeight - cardRect.height) / 2);
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

async function tutorialShowStep(index) {
  if (!tutorialLayer) return;
  tutorialIndex = Math.max(0, Math.min(index, TUTORIAL_STEPS.length - 1));
  const step = TUTORIAL_STEPS[tutorialIndex];
  if (step.view === 'inicio') {
    showStart();
  } else if (currentView !== step.view || document.getElementById('app-shell').hidden) {
    go(step.view, { instant: true });
  }
  await new Promise(resolve => setTimeout(resolve, 370));
  if (!tutorialLayer) return;

  let target = document.querySelector(step.selector);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  await new Promise(resolve => setTimeout(resolve, target ? 180 : 0));
  if (!tutorialLayer) return;
  target = document.querySelector(step.selector) || null;

  const card = tutorialLayer.querySelector('.tour-card');
  card.innerHTML = `
    <div class="tour-top">
      <span class="tour-guide"><span class="tour-bot" aria-hidden="true"><i></i><b></b></span><span><strong>TStech guia</strong><small>passo ${tutorialIndex + 1} de ${TUTORIAL_STEPS.length}</small></span></span>
      <button class="tour-close" type="button" data-tour-close aria-label="Fechar tutorial">${iconSvg('x')}</button>
    </div>
    <h3>${step.title}</h3>
    <p>${step.text}</p>
    <div class="tour-tip">${step.tip}</div>
    <div class="tour-actions">
      <button class="btn ghost" type="button" data-tour-back ${tutorialIndex === 0 ? 'disabled' : ''}>Voltar</button>
      <button class="btn ghost" type="button" data-tour-skip>Encerrar</button>
      <button class="btn primary" type="button" data-tour-next>${tutorialIndex === TUTORIAL_STEPS.length - 1 ? 'Concluir' : 'Próximo'}</button>
    </div>
    <div class="tour-dots" aria-hidden="true">${TUTORIAL_STEPS.map((_, i) => `<span class="${i === tutorialIndex ? 'active' : ''}"></span>`).join('')}</div>`;
  tutorialMoveCard(target);
  card.querySelector('[data-tour-close]').addEventListener('click', tutorialClose);
  card.querySelector('[data-tour-skip]').addEventListener('click', tutorialClose);
  card.querySelector('[data-tour-back]').addEventListener('click', () => tutorialShowStep(tutorialIndex - 1));
  card.querySelector('[data-tour-next]').addEventListener('click', () => {
    if (tutorialIndex === TUTORIAL_STEPS.length - 1) tutorialClose();
    else tutorialShowStep(tutorialIndex + 1);
  });
}

function startTutorial() {
  if (tutorialLayer) return;
  tutorialLayer = document.createElement('div');
  tutorialLayer.className = 'tour-layer';
  tutorialLayer.innerHTML = '<div class="tour-spot"></div><section class="tour-card" role="dialog" aria-live="polite" aria-label="Tutorial do TStech"></section>';
  document.body.appendChild(tutorialLayer);
  tutorialResizeHandler = () => tutorialMoveCard(document.querySelector(TUTORIAL_STEPS[tutorialIndex].selector));
  window.addEventListener('resize', tutorialResizeHandler);
  tutorialKeyHandler = e => {
    if (!tutorialLayer) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); tutorialClose(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); tutorialShowStep(tutorialIndex + 1); }
    if (e.key === 'ArrowLeft' && tutorialIndex > 0) { e.preventDefault(); tutorialShowStep(tutorialIndex - 1); }
  };
  document.addEventListener('keydown', tutorialKeyHandler, true);
  tutorialShowStep(0);
}
