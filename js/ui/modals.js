// Reusable Bottom-Sheet Modals: Solo Safety Setup, Custom Plate Calculator, Program Reference

import { SAFETY_SETUP, WARMUP_PROTOCOL, DOUBLE_PROGRESSION_RULES } from '../program.js';
import { calculatePlates, formatKg, getSortedPlates } from '../engine.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openModal(modalRoot, title, subtitle, bodyHtml, onMount) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" data-close-modal="true"></div>
    <div class="modal-sheet">
      <div class="modal-handle"></div>
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${escapeHtml(title)}</h2>
          ${subtitle ? `<p class="modal-subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn" data-close-modal="true" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `;

  modalRoot.classList.remove('hidden');
  document.body.classList.add('modal-open');

  const close = () => {
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
    document.body.classList.remove('modal-open');
  };

  modalRoot.querySelectorAll('[data-close-modal="true"]').forEach((el) => {
    el.addEventListener('click', close);
  });

  if (typeof onMount === 'function') {
    onMount(modalRoot, close);
  }
}

export function openSafetyModal(modalRoot, focusGroup = null) {
  const sorted = [...SAFETY_SETUP].sort((a, b) => {
    if (!focusGroup) return 0;
    const aMatch = a.group === focusGroup ? -1 : a.group === 'general' ? 0 : 1;
    const bMatch = b.group === focusGroup ? -1 : b.group === 'general' ? 0 : 1;
    return aMatch - bMatch;
  });

  const bodyHtml = `
    <div class="stack-sm">
      ${sorted
        .map((item) => {
          const highlighted = focusGroup && (item.group === focusGroup || item.group === 'general');
          return `
            <div class="info-card ${highlighted ? 'highlighted' : ''}">
              <div class="info-card-top">
                <span class="pill ${highlighted ? 'pill-accent' : 'pill-muted'}">${escapeHtml(item.lift)}</span>
                <strong class="info-card-label">${escapeHtml(item.component)}</strong>
              </div>
              <p class="info-card-text">${escapeHtml(item.guideline)}</p>
            </div>
          `;
        })
        .join('')}
    </div>
  `;

  openModal(
    modalRoot,
    'Solo Lifting Safety Setup',
    'Squat rack, bench safeties & collar standards',
    bodyHtml
  );
}

function getPlateColorClass(weight) {
  if (weight >= 15) return 'plate-heavy';
  if (weight >= 5) return 'plate-mid';
  if (weight >= 3) return 'plate-3';
  if (weight >= 2) return 'plate-2';
  return 'plate-1';
}

function renderPlateResult(targetKg, settings) {
  const bar = Number(settings?.barWeight ?? 0);
  const plates = getSortedPlates(settings?.plates ?? [3, 2, 1]);
  const res = calculatePlates(targetKg, bar, plates);

  const platesHtml =
    res.platesPerSide.length > 0
      ? res.platesPerSide
          .map(
            (p) =>
              `<div class="plate-bar-disc ${getPlateColorClass(p)}" title="${formatKg(p)} kg">${formatKg(p)}</div>`
          )
          .join('')
      : `<span class="plate-empty-label">Bar only</span>`;

  const perSideCounts = {};
  for (const p of res.platesPerSide) {
    perSideCounts[p] = (perSideCounts[p] || 0) + 1;
  }
  const summaryChips = Object.entries(perSideCounts)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([kg, count]) => `<span class="pill pill-accent">${count} × ${formatKg(kg)} kg</span>`)
    .join('');

  const step = plates.length > 0 ? plates[plates.length - 1] * 2 : 2;
  const lowerNearest = res.loadedTotalKg;
  const higherNearest = Number((res.loadedTotalKg + step).toFixed(2));

  return `
    <div class="plate-visual-box">
      <div class="barbell-diagram">
        <div class="barbell-side left">${platesHtml}</div>
        <div class="barbell-shaft"><span>${bar > 0 ? `${formatKg(bar)} kg bar` : '0 kg custom bar'}</span></div>
        <div class="barbell-side right">${platesHtml}</div>
      </div>
      <div class="plate-readout">
        <div>
          <span class="micro-label">PER SIDE</span>
          <strong class="num-lg">${formatKg(res.perSideTarget)} kg</strong>
        </div>
        <div>
          <span class="micro-label">LOADED TOTAL</span>
          <strong class="num-lg accent-text">${formatKg(res.loadedTotalKg)} kg</strong>
        </div>
      </div>
      <div class="plate-chip-row">
        ${summaryChips || '<span class="muted-text">No plates needed</span>'}
      </div>
      ${
        !res.exact && res.targetKg > bar
          ? `<div class="plate-notice">
              Exact ${formatKg(res.targetKg)} kg isn't symmetric with [${plates.map(formatKg).join(', ')}] kg plates.
              Closest symmetric loads: <strong>${formatKg(lowerNearest)} kg</strong> or <strong>${formatKg(higherNearest)} kg</strong>.
            </div>`
          : ''
      }
    </div>
  `;
}

export function openPlateCalculatorModal(modalRoot, initialKg, settings, onOpenSettings) {
  const startVal = initialKg && Number(initialKg) > 0 ? String(initialKg) : '12';
  const platesLabel = getSortedPlates(settings?.plates ?? [3, 2, 1])
    .map((p) => `${formatKg(p)} kg`)
    .join(', ');

  const bodyHtml = `
    <div class="stack-md">
      <div class="calc-input-wrap">
        <label class="field-label" for="plate-calc-input">Target Total Weight (kg)</label>
        <input
          id="plate-calc-input"
          class="big-num-input"
          type="text"
          inputmode="decimal"
          value="${escapeHtml(startVal)}"
          placeholder="e.g. 12"
          autocomplete="off"
        />
        <div class="calc-meta-row">
          <span class="muted-text">Bar: ${formatKg(settings?.barWeight ?? 0)} kg • Plates: ${escapeHtml(platesLabel)}</span>
          <button type="button" class="text-link-btn" id="plate-calc-config-btn">Configure</button>
        </div>
      </div>
      <div id="plate-calc-output">${renderPlateResult(Number(startVal), settings)}</div>
    </div>
  `;

  openModal(
    modalRoot,
    'Barbell Plate Calculator',
    'Plates to load on each side of the bar',
    bodyHtml,
    (root, close) => {
      const input = root.querySelector('#plate-calc-input');
      const output = root.querySelector('#plate-calc-output');
      const cfgBtn = root.querySelector('#plate-calc-config-btn');

      if (input) {
        input.addEventListener('focus', () => input.select());
        input.addEventListener('input', () => {
          const parsed = parseFloat(input.value.replace(',', '.'));
          output.innerHTML = renderPlateResult(Number.isFinite(parsed) ? parsed : 0, settings);
        });
      }

      if (cfgBtn) {
        cfgBtn.addEventListener('click', () => {
          close();
          if (typeof onOpenSettings === 'function') onOpenSettings();
        });
      }
    }
  );
}

export function openReferenceModal(modalRoot) {
  const bodyHtml = `
    <div class="stack-md">
      <section>
        <h3 class="section-subhead">Warm-Up Protocol</h3>
        <div class="stack-sm">
          ${WARMUP_PROTOCOL.map(
            (w) => `
              <div class="info-card">
                <strong class="info-card-label">${escapeHtml(w.phase)}</strong>
                <p class="info-card-text">${escapeHtml(w.protocol)}</p>
              </div>
            `
          ).join('')}
        </div>
      </section>
      <section>
        <h3 class="section-subhead">Double Progression Rules</h3>
        <div class="stack-sm">
          ${DOUBLE_PROGRESSION_RULES.map(
            (r) => `
              <div class="info-card">
                <strong class="info-card-label">${escapeHtml(r.title)}</strong>
                <p class="info-card-text">${escapeHtml(r.text)}</p>
              </div>
            `
          ).join('')}
        </div>
      </section>
    </div>
  `;

  openModal(
    modalRoot,
    'Program Guidelines',
    'Warm-up protocol & metric double progression rules',
    bodyHtml
  );
}
