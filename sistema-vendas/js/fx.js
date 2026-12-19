'use strict';

/* Abertura minimalista do Financeiro: somente a marca e sua frase. */
function createFinanceIntro() {
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <div class="fx-core">
      <div class="fx-logo">
        <span class="fx-mark">
          <svg viewBox="0 0 48 48" fill="none"><ellipse cx="24" cy="24" rx="17" ry="10.5" transform="rotate(-27 24 24)" stroke="currentColor" stroke-width="7"/></svg>
        </span>
        <span class="fx-word" data-text="TStech">TStech</span>
      </div>
      <span class="fx-caption">inteligência para suas vendas</span>
    </div>`;
  document.body.appendChild(layer);
  return layer;
}

function playFinanceIntro(done) {
  if (window.__financeIntroActive) return;
  if (typeof prefersReducedMotion === 'function' && prefersReducedMotion()) { done(); return; }
  window.__financeIntroActive = true;
  const layer = createFinanceIntro();
  requestAnimationFrame(() => layer.classList.add('fx-on'));
  setTimeout(() => {
    window.__financeIntroActive = false;
    done();
    layer.classList.add('fx-out');
    setTimeout(() => layer.remove(), 320);
  }, 3000);
}
