// Active Workout Screen — Pure Direct Numeric Inputs, Collapsible Warm-Ups,
// Safety & Plate Calc Chips, Smart Exercise Transition, & Workout Completion

import { WORKOUTS, getExerciseById } from '../program.js';
import {
  buildWarmupSets,
  computeExerciseMetrics,
  computeSessionMetrics,
  evaluateDoubleProgression,
  getLatestExerciseLog,
  formatKg
} from '../engine.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const RIR_OPTIONS = ['0', '1', '1–2', '2', '3+'];

let transitionTimerId = null;

export function clearTransitionTimer() {
  if (transitionTimerId) {
    clearInterval(transitionTimerId);
    transitionTimerId = null;
  }
}

export function renderWorkoutView(container, ctx) {
  clearTransitionTimer();
  const { activeWorkout, lastCompletedSummary, sessions, settings, actions } = ctx;

  // 1. Just-finished celebratory Workout Complete view
  if (!activeWorkout && lastCompletedSummary) {
    renderWorkoutCompleteView(container, lastCompletedSummary, actions);
    return;
  }

  // 2. No active workout — show clean selector for Workout A & Workout B
  if (!activeWorkout) {
    container.innerHTML = `
      <div class="view-pad stack-lg">
        <header class="top-header">
          <div>
            <span class="eyebrow">CHOOSE SESSION</span>
            <h1 class="page-title">Start Workout</h1>
          </div>
        </header>

        ${['A', 'B']
          .map((wid) => {
            const w = WORKOUTS[wid];
            return `
              <section class="card stack-md">
                <div class="hero-card-head">
                  <div>
                    <span class="micro-label">${escapeHtml(w.suggestedDay.toUpperCase())} • 12 WORKING SETS</span>
                    <h2 class="card-title">${escapeHtml(w.name)}</h2>
                    <p class="muted-text">${escapeHtml(w.headline)}</p>
                  </div>
                  <div class="workout-letter-badge">${wid}</div>
                </div>
                <div class="stack-xs">
                  ${w.exercises
                    .map(
                      (ex) => `
                        <div class="compact-lift-line">
                          <span class="compact-lift-idx">${ex.order}</span>
                          <span>${escapeHtml(ex.name)}</span>
                          <span class="muted-text tabular-num">${ex.workingSets}×${ex.repMin}–${ex.repMax}</span>
                        </div>
                      `
                    )
                    .join('')}
                </div>
                <button type="button" class="btn btn-primary btn-full" data-launch="${wid}">
                  Start ${w.name}
                </button>
              </section>
            `;
          })
          .join('')}
      </div>
    `;

    container.querySelectorAll('[data-launch]').forEach((btn) => {
      btn.addEventListener('click', () => actions.startOrResumeWorkout(btn.getAttribute('data-launch')));
    });
    return;
  }

  // 3. Active workout flow
  const workoutDef = WORKOUTS[activeWorkout.workoutId];
  const exIdx = Math.min(
    Math.max(0, activeWorkout.activeExerciseIndex || 0),
    activeWorkout.exercises.length - 1
  );
  const exDraft = activeWorkout.exercises[exIdx];
  const exDef = getExerciseById(exDraft.exerciseId);
  const latestHistory = getLatestExerciseLog(sessions, exDef.id);
  const progression = evaluateDoubleProgression(exDef, latestHistory?.exerciseLog, settings);
  const exMetrics = computeExerciseMetrics(exDraft);
  const sessionMetrics = computeSessionMetrics(activeWorkout);

  const allSetsThisExDone = exDraft.sets.every((s) => s.completed);
  const isLastExercise = exIdx === activeWorkout.exercises.length - 1;
  const allWorkoutSetsDone = activeWorkout.exercises.every((e) => e.sets.every((s) => s.completed));

  // Working weight used for live warm-up & plate calculator defaults
  const firstSetWeight = parseFloat(String(exDraft.sets[0]?.weightKg || '').replace(',', '.'));
  const workingKgForCalc = Number.isFinite(firstSetWeight) && firstSetWeight > 0 ? firstSetWeight : 0;
  const warmUpSets = buildWarmupSets(exDef, workingKgForCalc, settings);

  // Live Double Progression preview for THIS completed exercise
  const currentSessionProg = allSetsThisExDone
    ? evaluateDoubleProgression(exDef, exDraft, settings)
    : null;

  const nextExDef = !isLastExercise
    ? getExerciseById(activeWorkout.exercises[exIdx + 1].exerciseId)
    : null;

  const stepperHtml = activeWorkout.exercises
    .map((e, i) => {
      const def = getExerciseById(e.exerciseId);
      const doneCount = e.sets.filter((s) => s.completed).length;
      const isDone = doneCount === e.sets.length;
      const isCurrent = i === exIdx;
      return `
        <button
          type="button"
          class="stepper-pill ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''}"
          data-select-ex="${i}"
        >
          <span class="stepper-dot">${isDone ? '✓' : i + 1}</span>
          <span class="stepper-text">
            <strong>${escapeHtml(def.shortName)}</strong>
            <small class="tabular-num">${doneCount}/${e.sets.length}</small>
          </span>
        </button>
      `;
    })
    .join('');

  const warmUpRowsHtml = warmUpSets
    .map((wu) => {
      const checked = Boolean(exDraft.warmUpChecks?.[wu.id]);
      return `
        <button type="button" class="warmup-row ${checked ? 'checked' : ''}" data-toggle-wu="${wu.id}">
          <span class="warmup-check">${checked ? '✓' : ''}</span>
          <span class="warmup-info">
            <strong>${escapeHtml(wu.label)}</strong>
            <small>${escapeHtml(wu.reps)} • ${escapeHtml(wu.note)}</small>
          </span>
        </button>
      `;
    })
    .join('');

  const setsRowsHtml = exDraft.sets
    .map((st, setIdx) => {
      const prevSet = latestHistory?.exerciseLog?.sets?.[setIdx];
      const prevLabel =
        prevSet && prevSet.completed
          ? `${formatKg(prevSet.weightKg)}×${prevSet.reps}`
          : '—';

      return `
        <div class="set-row ${st.completed ? 'completed' : ''}" data-set-row="${setIdx}">
          <div class="set-num-col">
            <span class="set-num-badge">${st.setNumber}</span>
            <span class="set-prev-mini">${prevLabel}</span>
          </div>

          <div class="set-input-col">
            <input
              type="text"
              size="1"
              inputmode="decimal"
              class="num-box weight-input"
              data-field="weightKg"
              data-set-idx="${setIdx}"
              value="${escapeHtml(st.weightKg)}"
              placeholder="kg"
              aria-label="Set ${st.setNumber} weight in kg"
              autocomplete="off"
            />
          </div>

          <div class="set-input-col">
            <input
              type="text"
              size="1"
              inputmode="numeric"
              class="num-box reps-input"
              data-field="reps"
              data-set-idx="${setIdx}"
              value="${escapeHtml(st.reps)}"
              placeholder="${exDef.repMin}–${exDef.repMax}"
              aria-label="Set ${st.setNumber} reps"
              autocomplete="off"
            />
          </div>

          <div class="set-input-col">
            <input
              type="text"
              size="1"
              inputmode="decimal"
              class="num-box rir-input"
              data-field="rir"
              data-set-idx="${setIdx}"
              value="${escapeHtml(st.rir ?? '')}"
              placeholder="RIR"
              aria-label="Set ${st.setNumber} effort RIR"
              autocomplete="off"
            />
          </div>

          <div class="set-done-col">
            <button
              type="button"
              class="set-check-btn ${st.completed ? 'checked' : ''}"
              data-toggle-set="${setIdx}"
              aria-label="${st.completed ? 'Uncheck' : 'Complete'} set ${st.setNumber}"
              aria-pressed="${st.completed}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  const showTransitionCard = allSetsThisExDone && !isLastExercise;
  const showFinishBanner = allSetsThisExDone && isLastExercise;

  container.innerHTML = `
    <div class="view-pad stack-md workout-view">
      <!-- Top Session Header -->
      <header class="workout-topbar">
        <div>
          <span class="eyebrow">${escapeHtml(workoutDef.name.toUpperCase())} • WEEK ${activeWorkout.week}</span>
          <div class="workout-submeta tabular-num">${sessionMetrics.totalCompletedSets}/12 sets • ${formatKg(sessionMetrics.totalVolume)} kg vol</div>
        </div>
        <div class="topbar-actions">
          <button type="button" class="btn btn-ghost btn-xs danger-text" id="btn-discard-workout">Cancel</button>
          <button type="button" class="btn btn-secondary btn-xs" id="btn-finish-early">Finish</button>
        </div>
      </header>

      <!-- 3-Exercise Stepper -->
      <div class="exercise-stepper" role="tablist" aria-label="Workout exercises">
        ${stepperHtml}
      </div>

      <!-- Active Exercise Header Card -->
      <section class="exercise-hero-card">
        <div class="exercise-hero-top">
          <span class="pill pill-accent">${escapeHtml(exDef.movementPattern)}</span>
          <span class="muted-text tabular-num">Lift ${exIdx + 1} of ${activeWorkout.exercises.length}</span>
        </div>
        <h1 class="exercise-title">${escapeHtml(exDef.name)}</h1>
        <p class="exercise-focus">${escapeHtml(exDef.muscleFocus)}</p>

        <div class="target-strip">
          <div class="target-chip">
            <span class="micro-label">SETS</span>
            <strong>${exDef.workingSets}</strong>
          </div>
          <div class="target-chip">
            <span class="micro-label">REPS</span>
            <strong>${exDef.repMin}–${exDef.repMax}</strong>
          </div>
          <div class="target-chip">
            <span class="micro-label">EFFORT</span>
            <strong>${escapeHtml(exDef.targetRir)}</strong>
          </div>
          <div class="target-chip">
            <span class="micro-label">REST</span>
            <strong>${escapeHtml(exDef.restLabel)}</strong>
          </div>
        </div>

        ${
          progression
            ? `
              <div class="coach-banner ${progression.readyToIncrease ? 'level-up' : ''}">
                <div class="coach-badge">${escapeHtml(progression.badge)}</div>
                <p>${escapeHtml(progression.message)}</p>
              </div>
            `
            : ''
        }

        <div class="chip-action-row">
          <button type="button" class="chip-btn ${exDef.safetyGroup !== 'general' ? 'chip-highlight' : ''}" id="btn-open-safety">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Safety Setup
          </button>
          <button type="button" class="chip-btn" id="btn-open-plates">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>
            Plate Calc
          </button>
          <button type="button" class="chip-btn" id="btn-manual-rest">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>
            Rest (${escapeHtml(exDef.restLabel)})
          </button>
        </div>
      </section>

      <!-- Collapsible Warm-Up Card -->
      <section class="collapsible-card ${exDraft.warmUpOpen ? 'open' : ''}">
        <button type="button" class="collapsible-trigger" id="btn-toggle-warmup" aria-expanded="${Boolean(exDraft.warmUpOpen)}">
          <div>
            <span class="collapsible-title">Warm-Up (${warmUpSets.length} ${warmUpSets.length === 1 ? 'feeler set' : 'ramp-up sets'})</span>
            <span class="collapsible-sub">Optional • auto-scaled from Set 1 weight</span>
          </div>
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="collapsible-body" id="warmup-list-container">
          ${warmUpRowsHtml}
        </div>
      </section>

      <!-- Working Sets Table (Pure Direct Numeric Inputs) -->
      <section class="card sets-card">
        <div class="sets-table-head">
          <span>SET</span>
          <span>WEIGHT (KG)</span>
          <span>REPS</span>
          <span>RIR</span>
          <span>DONE</span>
        </div>
        <div class="sets-table-body">
          ${setsRowsHtml}
        </div>

        <!-- Exercise-Level Effort (RIR) & Notes -->
        <div class="rir-notes-block">
          <div class="rir-row">
            <span class="micro-label">OVERALL RIR</span>
            <div class="rir-chip-group">
              ${RIR_OPTIONS.map(
                (opt) => `
                  <button type="button" class="rir-chip ${exDraft.rir === opt ? 'selected' : ''}" data-rir="${opt}">
                    ${opt}
                  </button>
                `
              ).join('')}
            </div>
          </div>
          <input
            type="text"
            id="exercise-note-input"
            class="note-input"
            value="${escapeHtml(exDraft.notes || '')}"
            placeholder="Quick note (form cues, bar speed, feel)..."
            autocomplete="off"
          />
        </div>
      </section>

      <!-- Smart Exercise Complete Transition Card -->
      ${
        showTransitionCard
          ? `
            <section class="transition-card" id="exercise-transition-card">
              <div class="transition-header">
                <span class="pill pill-success">✓ ${escapeHtml(exDef.shortName)} Complete</span>
                <span class="tabular-num muted-text">${exMetrics.totalReps} reps • ${formatKg(exMetrics.totalVolume)} kg</span>
              </div>
              <p class="transition-msg">
                ${
                  currentSessionProg?.readyToIncrease
                    ? `<strong>Double Progression unlocked!</strong> All 4 sets hit ${exDef.repMax}+ reps — next session add +${formatKg(currentSessionProg.incrementKg)} kg.`
                    : `All 4 working sets logged cleanly. Ready to move on to <strong>${escapeHtml(nextExDef.name)}</strong>.`
                }
              </p>
              <div class="transition-actions">
                <button type="button" class="btn btn-primary btn-full" id="btn-next-exercise">
                  Next: ${escapeHtml(nextExDef.shortName)} →
                </button>
                ${
                  settings.autoAdvanceSec > 0 && activeWorkout._justCompletedExIndex === exIdx
                    ? `<button type="button" class="btn btn-ghost btn-xs" id="btn-pause-auto">
                        Auto-advancing in <span id="auto-advance-sec">${settings.autoAdvanceSec}</span>s (tap to stay)
                      </button>`
                    : ''
                }
              </div>
            </section>
          `
          : ''
      }

      <!-- Final Exercise / Workout Complete Card -->
      ${
        showFinishBanner || allWorkoutSetsDone
          ? `
            <section class="transition-card finish-ready">
              <div class="transition-header">
                <span class="pill pill-success">★ All 3 Lifts Complete!</span>
                <span class="tabular-num">${sessionMetrics.totalReps} reps • ${formatKg(sessionMetrics.totalVolume)} kg</span>
              </div>
              <p class="transition-msg">Great session, Crystal! Save your log locally and sync it to your Google Sheet.</p>
              <button type="button" class="btn btn-primary btn-lg btn-full" id="btn-complete-workout">
                Complete Workout & Save
              </button>
            </section>
          `
          : ''
      }
    </div>
  `;

  // Bind stepper clicks
  container.querySelectorAll('[data-select-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearTransitionTimer();
      actions.selectExercise(Number(btn.getAttribute('data-select-ex')));
    });
  });

  // Top bar buttons
  container.querySelector('#btn-discard-workout')?.addEventListener('click', () => {
    if (window.confirm('Discard this in-progress workout? Unsaved sets will be lost.')) {
      clearTransitionTimer();
      actions.discardWorkout();
    }
  });

  container.querySelector('#btn-finish-early')?.addEventListener('click', () => {
    clearTransitionTimer();
    actions.completeWorkout();
  });

  container.querySelector('#btn-complete-workout')?.addEventListener('click', () => {
    clearTransitionTimer();
    actions.completeWorkout();
  });

  // Safety, Plate Calc, Manual Rest chips
  container.querySelector('#btn-open-safety')?.addEventListener('click', () => {
    actions.openSafety(exDef.safetyGroup);
  });

  container.querySelector('#btn-open-plates')?.addEventListener('click', () => {
    const curVal = container.querySelector('.weight-input[data-set-idx="0"]')?.value || workingKgForCalc || '12';
    actions.openPlateCalc(curVal);
  });

  container.querySelector('#btn-manual-rest')?.addEventListener('click', () => {
    actions.startRestTimer(exDef, 'Manual Rest');
  });

  // Warm-up toggle & checkmarks
  container.querySelector('#btn-toggle-warmup')?.addEventListener('click', () => {
    actions.toggleWarmupOpen(exIdx);
  });

  container.querySelectorAll('[data-toggle-wu]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.toggleWarmupCheck(exIdx, btn.getAttribute('data-toggle-wu'));
    });
  });

  // Direct numeric inputs — mutate in place WITHOUT re-rendering so mobile keypad stays open!
  container.querySelectorAll('.num-box').forEach((input) => {
    input.addEventListener('focus', () => {
      clearTransitionTimer();
      setTimeout(() => {
        try {
          input.select();
        } catch {
          // ignore
        }
      }, 0);
    });

    input.addEventListener('input', () => {
      const setIdx = Number(input.getAttribute('data-set-idx'));
      const field = input.getAttribute('data-field');
      // Sanitize numeric string
      const cleaned =
        field === 'weightKg'
          ? input.value.replace(',', '.').replace(/[^0-9.]/g, '')
          : field === 'rir'
          ? input.value.replace(',', '.').replace(/[^0-9.+\-–]/g, '')
          : input.value.replace(/[^0-9]/g, '');
      if (cleaned !== input.value) input.value = cleaned;

      actions.updateSetField(exIdx, setIdx, field, cleaned, (propagatedIndices) => {
        // Carry Set 1 weight forward to uncompleted Sets 2–4 visually in DOM
        if (field === 'weightKg' && propagatedIndices && propagatedIndices.length > 0) {
          for (const idx of propagatedIndices) {
            const targetInput = container.querySelector(`.weight-input[data-set-idx="${idx}"]`);
            if (targetInput && document.activeElement !== targetInput) {
              targetInput.value = cleaned;
            }
          }
        }
        // Live update warm-up targets if Set 1 weight changed
        if (field === 'weightKg' && setIdx === 0) {
          const parsed = parseFloat(cleaned);
          const refreshedWarmups = buildWarmupSets(exDef, Number.isFinite(parsed) ? parsed : 0, settings);
          const wuWrap = container.querySelector('#warmup-list-container');
          if (wuWrap) {
            wuWrap.innerHTML = refreshedWarmups
              .map((wu) => {
                const checked = Boolean(exDraft.warmUpChecks?.[wu.id]);
                return `
                  <button type="button" class="warmup-row ${checked ? 'checked' : ''}" data-toggle-wu="${wu.id}">
                    <span class="warmup-check">${checked ? '✓' : ''}</span>
                    <span class="warmup-info">
                      <strong>${escapeHtml(wu.label)}</strong>
                      <small>${escapeHtml(wu.reps)} • ${escapeHtml(wu.note)}</small>
                    </span>
                  </button>
                `;
              })
              .join('');
            wuWrap.querySelectorAll('[data-toggle-wu]').forEach((b) => {
              b.addEventListener('click', () => actions.toggleWarmupCheck(exIdx, b.getAttribute('data-toggle-wu')));
            });
          }
        }
      });
    });
  });

  // Set completion toggle
  container.querySelectorAll('[data-toggle-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearTransitionTimer();
      const setIdx = Number(btn.getAttribute('data-toggle-set'));
      actions.toggleSetComplete(exIdx, setIdx);
    });
  });

  // RIR quick chips
  container.querySelectorAll('[data-rir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearTransitionTimer();
      const val = btn.getAttribute('data-rir');
      actions.setExerciseRir(exIdx, exDraft.rir === val ? '' : val);
    });
  });

  // Notes input (no full re-render on type!)
  const noteInput = container.querySelector('#exercise-note-input');
  if (noteInput) {
    noteInput.addEventListener('focus', () => clearTransitionTimer());
    noteInput.addEventListener('input', () => {
      actions.setExerciseNotes(exIdx, noteInput.value);
    });
  }

  // Smart transition next button & optional countdown
  container.querySelector('#btn-next-exercise')?.addEventListener('click', () => {
    clearTransitionTimer();
    actions.selectExercise(exIdx + 1);
  });

  if (showTransitionCard && settings.autoAdvanceSec > 0 && activeWorkout._justCompletedExIndex === exIdx) {
    let remaining = settings.autoAdvanceSec;
    const secSpan = container.querySelector('#auto-advance-sec');
    const pauseBtn = container.querySelector('#btn-pause-auto');

    pauseBtn?.addEventListener('click', () => {
      clearTransitionTimer();
      actions.clearAutoAdvanceFlag();
      pauseBtn.remove();
    });

    transitionTimerId = setInterval(() => {
      remaining -= 1;
      if (secSpan) secSpan.textContent = String(Math.max(0, remaining));
      if (remaining <= 0) {
        clearTransitionTimer();
        actions.selectExercise(exIdx + 1);
      }
    }, 1000);
  }
}

function renderWorkoutCompleteView(container, summary, actions) {
  const { session, syncResult } = summary;
  const workoutDef = WORKOUTS[session.workoutId];
  const metrics = computeSessionMetrics(session);

  const syncBanner = syncResult?.ok
    ? `<span class="pill pill-success">✓ Synced to Google Sheet</span>`
    : syncResult?.skipped
    ? `<span class="pill pill-muted">Saved locally • Connect Google Sheet in Settings to auto-sync</span>`
    : `<span class="pill pill-warn">Saved offline • Queued for Sheet sync</span>`;

  container.innerHTML = `
    <div class="view-pad stack-lg complete-screen">
      <div class="complete-hero">
        <div class="complete-burst">✓</div>
        <span class="eyebrow">SESSION LOGGED</span>
        <h1 class="page-title">${escapeHtml(workoutDef.name)} Complete!</h1>
        <p class="muted-text">Week ${session.week} • ${escapeHtml(session.date)}</p>
        <div class="sync-status-wrap">${syncBanner}</div>
      </div>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="micro-label">SETS</span>
          <strong class="kpi-val tabular-num">${metrics.totalCompletedSets}/12</strong>
        </div>
        <div class="kpi-card">
          <span class="micro-label">WORKING REPS</span>
          <strong class="kpi-val tabular-num">${metrics.totalReps}</strong>
        </div>
        <div class="kpi-card">
          <span class="micro-label">VOLUME</span>
          <strong class="kpi-val tabular-num">${formatKg(metrics.totalVolume)} <small>kg</small></strong>
        </div>
      </section>

      <section class="card stack-sm">
        <h3 class="section-subhead">Session Breakdown</h3>
        ${session.exercises
          .map((ex) => {
            const m = computeExerciseMetrics(ex);
            const setSummary = ex.sets
              .filter((s) => s.completed)
              .map((s) => `${formatKg(s.weightKg)}×${s.reps}${s.rir ? ` (${s.rir} RIR)` : ''}`)
              .join('  •  ');
            return `
              <div class="summary-lift-row">
                <div>
                  <strong>${escapeHtml(ex.name)}</strong>
                  <div class="muted-text tabular-num">${setSummary || 'No sets logged'}</div>
                </div>
                <div class="summary-lift-vol tabular-num">${formatKg(m.totalVolume)} kg</div>
              </div>
            `;
          })
          .join('')}
      </section>

      <div class="stack-sm">
        <button type="button" class="btn btn-primary btn-lg btn-full" id="btn-done-to-progress">
          View Progress & Volume
        </button>
        <button type="button" class="btn btn-ghost btn-full" id="btn-done-to-home">
          Back to Today
        </button>
      </div>
    </div>
  `;

  container.querySelector('#btn-done-to-progress')?.addEventListener('click', () => {
    actions.dismissSummaryAndGo('progress');
  });
  container.querySelector('#btn-done-to-home')?.addEventListener('click', () => {
    actions.dismissSummaryAndGo('home');
  });
}
