// Home / Today Screen

import { PROGRAM_META, WORKOUTS } from '../program.js';
import {
  getNextWorkoutRecommendation,
  getLatestExerciseLog,
  evaluateDoubleProgression,
  getProgramTotals,
  computeSessionMetrics,
  formatKg
} from '../engine.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderHomeView(container, ctx) {
  const { sessions, activeWorkout, settings, installInfo, actions } = ctx;
  const rec = getNextWorkoutRecommendation(sessions);
  const nextWorkout = WORKOUTS[rec.nextWorkoutId];
  const altWorkout = WORKOUTS[rec.nextWorkoutId === 'A' ? 'B' : 'A'];
  const totals = getProgramTotals(sessions);

  const activeMetrics = activeWorkout ? computeSessionMetrics(activeWorkout) : null;

  const spacingBadgeClass =
    rec.spacingStatus === 'optimal'
      ? 'pill-success'
      : rec.spacingStatus === 'recovering'
      ? 'pill-warn'
      : 'pill-accent';

  const exercisePreviewRows = nextWorkout.exercises
    .map((ex) => {
      const latest = getLatestExerciseLog(sessions, ex.id);
      const prog = evaluateDoubleProgression(ex, latest?.exerciseLog, settings);
      const targetTag =
        prog?.status === 'increase'
          ? `<span class="pill pill-success">↑ ${formatKg(prog.suggestedWeight)} kg × ${ex.repMin}–${ex.repMax}</span>`
          : prog?.status === 'build-reps'
          ? `<span class="pill pill-muted">${formatKg(prog.suggestedWeight)} kg × ${ex.repMin}–${ex.repMax}</span>`
          : `<span class="pill pill-muted">${ex.workingSets}×${ex.repMin}–${ex.repMax}</span>`;

      return `
        <div class="preview-lift-row">
          <div class="preview-lift-num">${ex.order}</div>
          <div class="preview-lift-info">
            <div class="preview-lift-name">${escapeHtml(ex.name)}</div>
            <div class="preview-lift-meta">${escapeHtml(ex.muscleFocus)} • Rest ${escapeHtml(ex.restLabel)}</div>
          </div>
          <div class="preview-lift-target">${targetTag}</div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="view-pad stack-lg">
      <header class="top-header">
        <div>
          <span class="eyebrow">2-DAY COMPOUND COMPANION</span>
          <h1 class="page-title">Crystal Lift</h1>
        </div>
        <div class="header-actions">
          ${
            !installInfo?.isStandalone
              ? `
                <button type="button" class="btn btn-secondary btn-xs" id="home-install-btn" title="Install on Phone">
                  ${installInfo?.canPrompt ? 'Install App' : 'Install'}
                </button>
              `
              : ''
          }
          <button type="button" class="icon-btn" id="home-ref-btn" title="Program Guidelines" aria-label="Program Guidelines">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
          </button>
          <button type="button" class="icon-btn" id="home-theme-btn" title="Toggle Theme" aria-label="Toggle Theme">
            ${
              settings.theme === 'dark'
                ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
                : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
            }
          </button>
        </div>
      </header>

      ${
        activeWorkout
          ? `
            <section class="resume-banner" id="resume-workout-card">
              <div class="resume-banner-top">
                <span class="live-badge"><span class="live-pulse"></span> WORKOUT IN PROGRESS</span>
                <span class="tabular-num">${activeMetrics.totalCompletedSets}/12 sets</span>
              </div>
              <div class="resume-banner-body">
                <div>
                  <h2>${escapeHtml(WORKOUTS[activeWorkout.workoutId].name)} • Week ${activeWorkout.week}</h2>
                  <p class="muted-text">${escapeHtml(WORKOUTS[activeWorkout.workoutId].shortTag)}</p>
                </div>
                <button type="button" class="btn btn-primary" id="btn-resume-workout">Resume →</button>
              </div>
            </section>
          `
          : ''
      }

      <section class="hero-card">
        <div class="hero-card-top">
          <span class="pill ${spacingBadgeClass}">${escapeHtml(rec.spacingText)}</span>
        </div>
        <div class="hero-card-head">
          <div>
            <span class="micro-label">UP NEXT • ${escapeHtml(nextWorkout.suggestedDay.toUpperCase())}</span>
            <h2 class="hero-title">${escapeHtml(nextWorkout.name)}</h2>
            <p class="hero-sub">${escapeHtml(nextWorkout.headline)}</p>
          </div>
          <div class="workout-letter-badge">${nextWorkout.id}</div>
        </div>

        <div class="preview-lift-list">
          ${exercisePreviewRows}
        </div>

        <div class="hero-cta-row">
          <button type="button" class="btn btn-primary btn-lg btn-full" data-start-workout="${nextWorkout.id}">
            ${activeWorkout && activeWorkout.workoutId === nextWorkout.id ? `Continue ${nextWorkout.name}` : `Start ${nextWorkout.name}`}
          </button>
          <button type="button" class="btn btn-ghost btn-sm btn-full" data-start-workout="${altWorkout.id}">
            Or do ${altWorkout.name} (${altWorkout.shortTag}) instead
          </button>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="micro-label">SESSIONS</span>
          <strong class="kpi-val tabular-num">${totals.sessionsCompleted}</strong>
          <span class="kpi-sub">2 days / wk</span>
        </div>
        <div class="kpi-card">
          <span class="micro-label">WORKING REPS</span>
          <strong class="kpi-val tabular-num">${totals.totalReps.toLocaleString()}</strong>
          <span class="kpi-sub">12 sets / session</span>
        </div>
        <div class="kpi-card">
          <span class="micro-label">TOTAL VOLUME</span>
          <strong class="kpi-val tabular-num">${formatKg(Math.round(totals.totalVolume))} <small>kg</small></strong>
          <span class="kpi-sub">${escapeHtml(PROGRAM_META.estimatedMinutes)}</span>
        </div>
      </section>

      <section class="quick-tools-grid">
        <button type="button" class="tool-tile" id="home-safety-btn">
          <div class="tool-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          </div>
          <div class="tool-tile-copy">
            <strong>Solo Safety Setup</strong>
            <span>Rack J-cups, pins & collars</span>
          </div>
        </button>

        <button type="button" class="tool-tile" id="home-plate-btn">
          <div class="tool-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <div class="tool-tile-copy">
            <strong>Plate Calculator</strong>
            <span>${formatKg(settings.barWeight)} kg bar • ${settings.plates.join('/')} kg</span>
          </div>
        </button>
      </section>
    </div>
  `;

  container.querySelector('#home-install-btn')?.addEventListener('click', () => actions.triggerInstall());
  container.querySelector('#home-theme-btn')?.addEventListener('click', () => actions.toggleTheme());
  container.querySelector('#home-ref-btn')?.addEventListener('click', () => actions.openReference());
  container.querySelector('#home-safety-btn')?.addEventListener('click', () => actions.openSafety(null));
  container.querySelector('#home-plate-btn')?.addEventListener('click', () => actions.openPlateCalc('12'));
  container.querySelector('#btn-resume-workout')?.addEventListener('click', () => actions.goToTab('workout'));

  container.querySelectorAll('[data-start-workout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wid = btn.getAttribute('data-start-workout');
      actions.startOrResumeWorkout(wid);
    });
  });
}
