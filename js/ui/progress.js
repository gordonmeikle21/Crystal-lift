// Progress & Analytics Screen: Strength Trends + Double Progression,
// Weekly Fractional Volume (8 Muscle Groups), and Chronological Session History

import { ALL_EXERCISES, WORKOUTS, getExerciseById } from '../program.js';
import {
  getExerciseTrendSeries,
  getLatestExerciseLog,
  evaluateDoubleProgression,
  computeWeeklyFractionalVolume,
  computeSessionMetrics,
  formatExerciseRirSummary,
  formatKg
} from '../engine.js';
import { renderTrendChartSvg } from '../charts.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderProgressView(container, ctx) {
  const { sessions, settings, uiState, actions } = ctx;
  const subTab = uiState.progressSubTab || 'strength';
  const selectedExId = uiState.selectedExerciseId || ALL_EXERCISES[0].id;
  const chartMetric = uiState.chartMetric || 'topWeight';
  const volumeMode = uiState.volumeMode || 'actual'; // 'actual' (last 7d) | 'planned'

  container.innerHTML = `
    <div class="view-pad stack-md">
      <header class="top-header">
        <div>
          <span class="eyebrow">ANALYTICS & PROGRESSION</span>
          <h1 class="page-title">Progress</h1>
        </div>
      </header>

      <div class="segmented-control" role="tablist">
        <button type="button" class="seg-btn ${subTab === 'strength' ? 'active' : ''}" data-subtab="strength">Strength</button>
        <button type="button" class="seg-btn ${subTab === 'volume' ? 'active' : ''}" data-subtab="volume">Volume</button>
        <button type="button" class="seg-btn ${subTab === 'history' ? 'active' : ''}" data-subtab="history">History (${sessions.length})</button>
      </div>

      <div id="progress-subview"></div>
    </div>
  `;

  container.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => actions.setProgressSubTab(btn.getAttribute('data-subtab')));
  });

  const subView = container.querySelector('#progress-subview');
  if (subTab === 'strength') {
    renderStrengthSubView(subView, sessions, settings, selectedExId, chartMetric, actions);
  } else if (subTab === 'volume') {
    renderVolumeSubView(subView, sessions, volumeMode, actions);
  } else {
    renderHistorySubView(subView, sessions, actions);
  }
}

function renderStrengthSubView(root, sessions, settings, selectedExId, chartMetric, actions) {
  const exDef = getExerciseById(selectedExId) || ALL_EXERCISES[0];
  const series = getExerciseTrendSeries(sessions, exDef.id);
  const latest = getLatestExerciseLog(sessions, exDef.id);
  const prog = evaluateDoubleProgression(exDef, latest?.exerciseLog, settings);

  const prWeight = series.reduce((m, p) => Math.max(m, p.topWeight), 0);
  const prVol = series.reduce((m, p) => Math.max(m, p.totalVolume), 0);
  const prE1RM = series.reduce((m, p) => Math.max(m, p.bestE1RM), 0);

  root.innerHTML = `
    <div class="stack-md">
      <div class="pill-scroller">
        ${ALL_EXERCISES.map(
          (ex) => `
            <button
              type="button"
              class="filter-pill ${ex.id === exDef.id ? 'active' : ''}"
              data-pick-ex="${ex.id}"
            >
              <span class="mini-workout-tag">${ex.workoutId}</span> ${escapeHtml(ex.shortName)}
            </button>
          `
        ).join('')}
      </div>

      ${
        prog
          ? `
            <section class="coach-banner ${prog.readyToIncrease ? 'level-up' : ''}">
              <div class="coach-badge">${escapeHtml(prog.badge)}</div>
              <p>${escapeHtml(prog.message)}</p>
            </section>
          `
          : ''
      }

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="micro-label">BEST LOAD</span>
          <strong class="kpi-val tabular-num">${series.length ? `${formatKg(prWeight)} <small>kg</small>` : '—'}</strong>
        </div>
        <div class="kpi-card">
          <span class="micro-label">BEST VOLUME</span>
          <strong class="kpi-val tabular-num">${series.length ? `${formatKg(prVol)} <small>kg</small>` : '—'}</strong>
        </div>
        <div class="kpi-card">
          <span class="micro-label">EST. 1RM</span>
          <strong class="kpi-val tabular-num">${series.length ? `${formatKg(prE1RM)} <small>kg</small>` : '—'}</strong>
        </div>
      </section>

      <section class="card stack-sm">
        <div class="card-head-row">
          <h3 class="section-subhead">${escapeHtml(exDef.name)}</h3>
          <div class="mini-seg">
            <button type="button" class="${chartMetric === 'topWeight' ? 'active' : ''}" data-metric="topWeight">Weight</button>
            <button type="button" class="${chartMetric === 'totalVolume' ? 'active' : ''}" data-metric="totalVolume">Volume</button>
            <button type="button" class="${chartMetric === 'bestE1RM' ? 'active' : ''}" data-metric="bestE1RM">e1RM</button>
          </div>
        </div>
        <div class="chart-wrap">
          ${renderTrendChartSvg(series, chartMetric)}
        </div>
      </section>

      ${
        series.length > 0
          ? `
            <section class="card stack-sm">
              <h3 class="section-subhead">Recent Logs</h3>
              <div class="stack-xs">
                ${[...series]
                  .reverse()
                  .slice(0, 8)
                  .map((pt) => {
                    const setsText = pt.sets
                      .filter((s) => s.completed)
                      .map((s) => `${formatKg(s.weightKg)}×${s.reps}${s.rir ? ` (${s.rir})` : ''}`)
                      .join(' • ');
                    return `
                      <div class="lift-log-row">
                        <div>
                          <div class="lift-log-date">Week ${pt.week || 1} • ${escapeHtml(pt.date)}</div>
                          <div class="muted-text tabular-num">${setsText}</div>
                        </div>
                        <div class="lift-log-right tabular-num">
                          <strong>${formatKg(pt.totalVolume)} kg</strong>
                          ${pt.rir ? `<span class="micro-pill">${escapeHtml(pt.rir)} RIR</span>` : ''}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </section>
          `
          : ''
      }
    </div>
  `;

  root.querySelectorAll('[data-pick-ex]').forEach((btn) => {
    btn.addEventListener('click', () => actions.setSelectedExercise(btn.getAttribute('data-pick-ex')));
  });
  root.querySelectorAll('[data-metric]').forEach((btn) => {
    btn.addEventListener('click', () => actions.setChartMetric(btn.getAttribute('data-metric')));
  });
}

function renderVolumeSubView(root, sessions, volumeMode, actions) {
  const actual = computeWeeklyFractionalVolume(sessions, 7);
  const showPlanned = volumeMode === 'planned';

  const totalDirect = showPlanned ? 32.0 : actual.totalDirect;
  const totalEffective = showPlanned ? 42.0 : actual.totalEffective;
  const sweetSpot = showPlanned ? 3 : actual.sweetSpotCount;
  const minDose = showPlanned ? 8 : actual.atMinDoseCount;

  root.innerHTML = `
    <div class="stack-md">
      <div class="card-head-row">
        <div>
          <h3 class="section-subhead">Weekly Fractional Volume</h3>
          <p class="muted-text">1.0 Direct / 0.5 Indirect sets per muscle group</p>
        </div>
        <div class="mini-seg">
          <button type="button" class="${!showPlanned ? 'active' : ''}" data-vol-mode="actual">Last 7d</button>
          <button type="button" class="${showPlanned ? 'active' : ''}" data-vol-mode="planned">Program Plan</button>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="micro-label">DIRECT SETS</span>
          <strong class="kpi-val tabular-num">${totalDirect.toFixed(1)}</strong>
          <span class="kpi-sub">Target 32.0</span>
        </div>
        <div class="kpi-card">
          <span class="micro-label">EFFECTIVE SETS</span>
          <strong class="kpi-val tabular-num">${totalEffective.toFixed(1)}</strong>
          <span class="kpi-sub">Target 42.0</span>
        </div>
        <div class="kpi-card">
          <span class="micro-label">AT MIN DOSE+</span>
          <strong class="kpi-val tabular-num">${minDose}/8</strong>
          <span class="kpi-sub">${sweetSpot} in sweet spot</span>
        </div>
      </section>

      <section class="card stack-sm">
        ${actual.muscles
          .map((m) => {
            const val = showPlanned ? m.plannedTotal : m.total;
            const dir = showPlanned ? m.plannedDirect : m.direct;
            const ind = showPlanned ? m.plannedIndirect : m.indirect;
            const tier = showPlanned ? m.plannedTier : m.tier;
            const pct = Math.min(100, (val / 10) * 100);
            const barClass = val >= 5 ? 'bar-sweet' : val >= 4 ? 'bar-min' : 'bar-progress';
            const pillClass = val >= 5 ? 'pill-success' : val >= 4 ? 'pill-accent' : 'pill-muted';

            return `
              <div class="muscle-row">
                <div class="muscle-row-top">
                  <div>
                    <strong class="muscle-name">${escapeHtml(m.name)}</strong>
                    <div class="muscle-sources">${escapeHtml(m.sourcesLabel)}</div>
                  </div>
                  <div class="muscle-score">
                    <strong class="tabular-num">${val.toFixed(1)}</strong>
                    <span class="pill ${pillClass}">${escapeHtml(tier)}</span>
                  </div>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${barClass}" style="width: ${pct}%"></div>
                  <span class="threshold-mark" style="left: 40%" title="4 sets min dose"></span>
                  <span class="threshold-mark" style="left: 50%" title="5 sets sweet spot"></span>
                </div>
                <div class="muscle-sub-row tabular-num">
                  <span>Direct: ${dir.toFixed(1)}</span>
                  <span>Indirect (×0.5): ${ind.toFixed(1)}</span>
                  <span>Plan: ${m.plannedTotal.toFixed(1)} sets</span>
                </div>
              </div>
            `;
          })
          .join('')}
      </section>
    </div>
  `;

  root.querySelectorAll('[data-vol-mode]').forEach((btn) => {
    btn.addEventListener('click', () => actions.setVolumeMode(btn.getAttribute('data-vol-mode')));
  });
}

function renderHistorySubView(root, sessions, actions) {
  if (!sessions || sessions.length === 0) {
    root.innerHTML = `
      <section class="card empty-state">
        <h3>No completed workouts yet</h3>
        <p class="muted-text">Finish Workout A or Workout B and your complete set-by-set history will appear here.</p>
      </section>
    `;
    return;
  }

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.completedAt || b.date).getTime() - new Date(a.completedAt || a.date).getTime()
  );

  root.innerHTML = `
    <div class="stack-sm">
      ${sorted
        .map((sess) => {
          const wDef = WORKOUTS[sess.workoutId] || { name: `Workout ${sess.workoutId}` };
          const m = computeSessionMetrics(sess);
          return `
            <details class="history-card">
              <summary class="history-summary">
                <div class="history-left">
                  <div class="workout-letter-badge sm">${escapeHtml(sess.workoutId)}</div>
                  <div>
                    <strong>${escapeHtml(wDef.name)} • Week ${sess.week || 1}</strong>
                    <div class="muted-text">${escapeHtml(sess.date)} • ${m.totalReps} reps • ${formatKg(m.totalVolume)} kg</div>
                  </div>
                </div>
                <span class="pill ${sess.synced ? 'pill-success' : 'pill-muted'}">
                  ${sess.synced ? 'Synced' : 'Local'}
                </span>
              </summary>
              <div class="history-detail stack-sm">
                ${(sess.exercises || [])
                  .map((ex) => {
                    const setsStr = (ex.sets || [])
                      .filter((s) => s.completed)
                      .map((s) => `${formatKg(s.weightKg)}×${s.reps}${s.rir ? ` (${s.rir} RIR)` : ''}`)
                      .join('  •  ');
                    const overallRir = formatExerciseRirSummary(ex);
                    return `
                      <div class="history-ex-line">
                        <strong>${escapeHtml(ex.name)}</strong>
                        <div class="tabular-num">${setsStr || 'No sets completed'}</div>
                        ${
                          overallRir || ex.notes
                            ? `<div class="muted-text">${[overallRir ? `RIR: ${overallRir}` : '', ex.notes].filter(Boolean).join(' — ')}</div>`
                            : ''
                        }
                      </div>
                    `;
                  })
                  .join('')}
                <div class="history-actions">
                  ${
                    !sess.synced
                      ? `<button type="button" class="btn btn-secondary btn-xs" data-sync-one="${sess.id}">Sync to Sheet</button>`
                      : ''
                  }
                  <button type="button" class="btn btn-ghost btn-xs danger-text" data-delete-session="${sess.id}">Delete</button>
                </div>
              </div>
            </details>
          `;
        })
        .join('')}
    </div>
  `;

  root.querySelectorAll('[data-sync-one]').forEach((btn) => {
    btn.addEventListener('click', () => actions.syncSingleSession(btn.getAttribute('data-sync-one')));
  });

  root.querySelectorAll('[data-delete-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (window.confirm('Delete this workout from local history?')) {
        actions.deleteSession(btn.getAttribute('data-delete-session'));
      }
    });
  });
}
