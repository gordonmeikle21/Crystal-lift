// Main SPA Application Controller for Crystal Lift PWA

import { WORKOUTS, getExerciseById } from './program.js';
import { createNewWorkoutDraft } from './engine.js';
import {
  loadSettings,
  saveSettings,
  loadSessions,
  saveSessions,
  addOrUpdateSession,
  deleteSessionById,
  loadActiveWorkout,
  saveActiveWorkout,
  clearActiveWorkout,
  exportSessionsToCsv,
  triggerFileDownload
} from './storage.js';
import {
  pushSessionToSheet,
  testSheetConnection,
  pullHistoryFromSheet
} from './sheetsSync.js';
import { restTimer, formatTimeMMSS } from './timer.js';
import { renderHomeView } from './ui/home.js';
import { renderWorkoutView, clearTransitionTimer } from './ui/workout.js';
import { renderProgressView } from './ui/progress.js';
import { renderSettingsView } from './ui/settings.js';
import {
  openSafetyModal,
  openPlateCalculatorModal,
  openReferenceModal,
  openInstallGuideModal
} from './ui/modals.js';

const mainEl = document.getElementById('main-content');
const restDockEl = document.getElementById('rest-dock-root');
const modalRootEl = document.getElementById('modal-root');
const toastRootEl = document.getElementById('toast-root');
const navWorkoutDot = document.getElementById('nav-workout-dot');
const navSyncBadge = document.getElementById('nav-sync-badge');

const state = {
  tab: 'home',
  settings: loadSettings(),
  sessions: loadSessions(),
  activeWorkout: loadActiveWorkout(),
  lastCompletedSummary: null,
  installPromptEvent: null,
  swActive: false,
  uiState: {
    progressSubTab: 'strength',
    selectedExerciseId: 'back-squat',
    chartMetric: 'topWeight',
    volumeMode: 'actual'
  }
};

function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

restTimer.configure(() => state.settings);

function applyTheme(theme) {
  const mode = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', mode);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', mode === 'dark' ? '#080D12' : '#F3F8FA');
}

let toastTimeout = null;
function showToast(message, variant = 'info') {
  if (!toastRootEl) return;
  clearTimeout(toastTimeout);
  toastRootEl.innerHTML = `<div class="toast toast-${variant}">${message}</div>`;
  toastTimeout = setTimeout(() => {
    toastRootEl.innerHTML = '';
  }, 3200);
}

function updateNavIndicators() {
  document.querySelectorAll('#bottom-nav .nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === state.tab);
  });

  if (navWorkoutDot) {
    navWorkoutDot.classList.toggle('hidden', !state.activeWorkout);
  }

  const pending = state.sessions.filter((s) => !s.synced).length;
  if (navSyncBadge) {
    const showBadge = Boolean(state.settings.sheetsWebhookUrl && pending > 0);
    navSyncBadge.classList.toggle('hidden', !showBadge);
    navSyncBadge.textContent = String(pending);
  }
}

function renderRestDock(snap) {
  if (!restDockEl) return;
  if (!snap.active) {
    restDockEl.innerHTML = '';
    restDockEl.classList.remove('active');
    return;
  }

  restDockEl.classList.add('active');

  let statusLabel = 'RESTING';
  let subLabel = snap.isWindow
    ? `Target ${formatTimeMMSS(snap.minRestSec)}–${formatTimeMMSS(snap.maxRestSec)}`
    : `Target ${formatTimeMMSS(snap.minRestSec)}`;
  let phaseClass = 'phase-resting';

  if (snap.phase === 'ready') {
    statusLabel = 'READY WHEN YOU ARE';
    subLabel = `Soft cap in ${formatTimeMMSS(snap.remainingToMax)}`;
    phaseClass = 'phase-ready';
  } else if (snap.phase === 'done') {
    statusLabel = 'START NEXT SET!';
    subLabel = `${formatTimeMMSS(snap.elapsedSec)} elapsed`;
    phaseClass = 'phase-done';
  }

  const timeDisplay =
    snap.phase === 'done'
      ? formatTimeMMSS(snap.elapsedSec)
      : formatTimeMMSS(snap.displaySec);

  restDockEl.innerHTML = `
    <div class="rest-dock ${phaseClass}">
      <div class="rest-progress-bar">
        <div class="rest-progress-fill" style="width: ${Math.min(100, snap.progress * 100).toFixed(1)}%"></div>
      </div>
      <div class="rest-dock-content">
        <div class="rest-dock-left">
          <span class="rest-phase-label">${statusLabel}</span>
          <div class="rest-time-row">
            <strong class="rest-clock tabular-num">${timeDisplay}</strong>
            <span class="rest-sub">${subLabel}</span>
          </div>
        </div>
        <div class="rest-dock-controls">
          <button type="button" class="rest-ctrl-btn" data-rest-adj="-30">-30s</button>
          <button type="button" class="rest-ctrl-btn" data-rest-adj="30">+30s</button>
          <button type="button" class="rest-ctrl-btn skip" data-rest-skip="true">Skip</button>
        </div>
      </div>
    </div>
  `;

  restDockEl.querySelectorAll('[data-rest-adj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      restTimer.adjust(Number(btn.getAttribute('data-rest-adj')));
    });
  });
  restDockEl.querySelector('[data-rest-skip]')?.addEventListener('click', () => {
    restTimer.stop();
  });
}

const actions = {
  goToTab(tab) {
    clearTransitionTimer();
    state.tab = tab;
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  },

  toggleTheme() {
    const next = state.settings.theme === 'dark' ? 'light' : 'dark';
    actions.updateSettings({ theme: next });
  },

  updateSettings(patch) {
    state.settings = saveSettings({ ...state.settings, ...patch });
    applyTheme(state.settings.theme);
    render();
  },

  toast(msg, variant = 'info') {
    showToast(msg, variant);
  },

  openSafety(focusGroup) {
    openSafetyModal(modalRootEl, focusGroup);
  },

  openPlateCalc(initialKg) {
    openPlateCalculatorModal(modalRootEl, initialKg, state.settings, () => {
      actions.goToTab('settings');
    });
  },

  openReference() {
    openReferenceModal(modalRootEl);
  },

  async triggerInstall() {
    if (state.installPromptEvent) {
      try {
        state.installPromptEvent.prompt();
        const choice = await state.installPromptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          showToast('Installing Crystal Lift...', 'success');
        }
        state.installPromptEvent = null;
        render();
        return;
      } catch {
        // Fall through to guide modal
      }
    }
    openInstallGuideModal(modalRootEl, {
      canPrompt: Boolean(state.installPromptEvent),
      isStandalone: isStandaloneMode(),
      swActive: state.swActive,
      promptInstall: () => actions.triggerInstall()
    });
  },

  startOrResumeWorkout(workoutId) {
    restTimer.unlockAudio();
    if (state.activeWorkout && state.activeWorkout.workoutId === workoutId) {
      state.lastCompletedSummary = null;
      actions.goToTab('workout');
      return;
    }
    if (state.activeWorkout && state.activeWorkout.workoutId !== workoutId) {
      const ok = window.confirm(
        `You already have Workout ${state.activeWorkout.workoutId} in progress. Discard it and start Workout ${workoutId}?`
      );
      if (!ok) return;
      restTimer.stop();
    }

    state.lastCompletedSummary = null;
    state.activeWorkout = createNewWorkoutDraft(workoutId, state.sessions, state.settings);
    saveActiveWorkout(state.activeWorkout);
    restTimer.acquireWakeLock();
    actions.goToTab('workout');
  },

  selectExercise(index) {
    if (!state.activeWorkout) return;
    state.activeWorkout.activeExerciseIndex = index;
    delete state.activeWorkout._justCompletedExIndex;
    saveActiveWorkout(state.activeWorkout);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  clearAutoAdvanceFlag() {
    if (!state.activeWorkout) return;
    delete state.activeWorkout._justCompletedExIndex;
    saveActiveWorkout(state.activeWorkout);
  },

  toggleWarmupOpen(exIdx) {
    if (!state.activeWorkout) return;
    const ex = state.activeWorkout.exercises[exIdx];
    ex.warmUpOpen = !ex.warmUpOpen;
    saveActiveWorkout(state.activeWorkout);
    render();
  },

  toggleWarmupCheck(exIdx, wuId) {
    if (!state.activeWorkout) return;
    const ex = state.activeWorkout.exercises[exIdx];
    ex.warmUpChecks = ex.warmUpChecks || {};
    ex.warmUpChecks[wuId] = !ex.warmUpChecks[wuId];
    saveActiveWorkout(state.activeWorkout);
    render();
  },

  updateSetField(exIdx, setIdx, field, value, onPropagated) {
    if (!state.activeWorkout) return;
    const ex = state.activeWorkout.exercises[exIdx];
    const st = ex.sets[setIdx];
    if (!st) return;

    const prevWeight = st.weightKg;
    st[field] = value;

    const propagatedIndices = [];
    // If Crystal enters/updates Set 1's weight, carry it forward to uncompleted Sets 2–4
    if (field === 'weightKg' && setIdx === 0) {
      for (let i = 1; i < ex.sets.length; i++) {
        if (!ex.sets[i].completed && (ex.sets[i].weightKg === '' || ex.sets[i].weightKg === prevWeight)) {
          ex.sets[i].weightKg = value;
          propagatedIndices.push(i);
        }
      }
    }

    saveActiveWorkout(state.activeWorkout);
    if (typeof onPropagated === 'function') onPropagated(propagatedIndices);
  },

  toggleSetComplete(exIdx, setIdx) {
    if (!state.activeWorkout) return;
    restTimer.unlockAudio();
    const ex = state.activeWorkout.exercises[exIdx];
    const exDef = getExerciseById(ex.exerciseId);
    const st = ex.sets[setIdx];
    if (!st) return;

    const willComplete = !st.completed;
    if (willComplete) {
      // If reps is blank, default to repMin so tapping done works effortlessly
      if (!st.reps || Number(st.reps) <= 0) {
        st.reps = String(exDef.repMin);
      }
      // If weight is blank, default to 0 (empty lightweight bar)
      if (st.weightKg === '' || st.weightKg === null || st.weightKg === undefined) {
        st.weightKg = String(state.settings.barWeight ?? 0);
      }
      st.completed = true;
      st.completedAt = new Date().toISOString();

      const allDone = ex.sets.every((s) => s.completed);
      if (allDone) {
        state.activeWorkout._justCompletedExIndex = exIdx;
        // Stop rest timer when finishing the final set of the last lift; otherwise keep a fresh rest timer if moving between lifts
        if (exIdx === state.activeWorkout.exercises.length - 1) {
          restTimer.stop();
        } else {
          restTimer.start({
            exerciseName: exDef.shortName,
            setLabel: 'Transition Rest',
            minRestSec: exDef.restMinSec,
            maxRestSec: exDef.restMaxSec
          });
        }
      } else {
        delete state.activeWorkout._justCompletedExIndex;
        restTimer.start({
          exerciseName: exDef.shortName,
          setLabel: `After Set ${st.setNumber}`,
          minRestSec: exDef.restMinSec,
          maxRestSec: exDef.restMaxSec
        });
      }
    } else {
      st.completed = false;
      st.completedAt = null;
      delete state.activeWorkout._justCompletedExIndex;
    }

    saveActiveWorkout(state.activeWorkout);
    render();
  },

  startRestTimer(exDef, setLabel) {
    restTimer.start({
      exerciseName: exDef.shortName,
      setLabel,
      minRestSec: exDef.restMinSec,
      maxRestSec: exDef.restMaxSec
    });
  },

  setExerciseRir(exIdx, rir) {
    if (!state.activeWorkout) return;
    state.activeWorkout.exercises[exIdx].rir = rir;
    saveActiveWorkout(state.activeWorkout);
    render();
  },

  setExerciseNotes(exIdx, notes) {
    if (!state.activeWorkout) return;
    state.activeWorkout.exercises[exIdx].notes = notes;
    saveActiveWorkout(state.activeWorkout);
  },

  discardWorkout() {
    restTimer.stop();
    restTimer.releaseWakeLock();
    state.activeWorkout = null;
    clearActiveWorkout();
    showToast('Workout discarded.');
    actions.goToTab('home');
  },

  async completeWorkout() {
    if (!state.activeWorkout) return;
    const anyCompleted = state.activeWorkout.exercises.some((e) =>
      e.sets.some((s) => s.completed && Number(s.reps) > 0)
    );
    if (!anyCompleted) {
      showToast('Complete at least one working set before finishing.', 'warn');
      return;
    }

    restTimer.stop();
    restTimer.releaseWakeLock();

    const finished = {
      ...state.activeWorkout,
      completedAt: new Date().toISOString(),
      synced: false
    };
    delete finished.activeExerciseIndex;
    delete finished._justCompletedExIndex;

    state.sessions = addOrUpdateSession(finished);
    state.activeWorkout = null;
    clearActiveWorkout();

    let syncResult = { ok: false, skipped: true };
    if (state.settings.sheetsWebhookUrl) {
      showToast('Saving & syncing to Google Sheet...');
      syncResult = await pushSessionToSheet(finished, state.settings);
      if (syncResult.ok) {
        finished.synced = true;
        state.sessions = addOrUpdateSession(finished);
      }
    }

    state.lastCompletedSummary = { session: finished, syncResult };
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  dismissSummaryAndGo(tab) {
    state.lastCompletedSummary = null;
    actions.goToTab(tab);
  },

  // Progress view controls
  setProgressSubTab(subTab) {
    state.uiState.progressSubTab = subTab;
    render();
  },
  setSelectedExercise(exId) {
    state.uiState.selectedExerciseId = exId;
    render();
  },
  setChartMetric(metric) {
    state.uiState.chartMetric = metric;
    render();
  },
  setVolumeMode(mode) {
    state.uiState.volumeMode = mode;
    render();
  },

  deleteSession(sessionId) {
    state.sessions = deleteSessionById(sessionId);
    showToast('Session removed from local history.');
    render();
  },

  async syncSingleSession(sessionId) {
    const target = state.sessions.find((s) => s.id === sessionId);
    if (!target) return;
    if (!state.settings.sheetsWebhookUrl) {
      showToast('Configure your Google Apps Script URL in Settings first.', 'warn');
      return;
    }
    showToast('Syncing session to Google Sheet...');
    const res = await pushSessionToSheet(target, state.settings);
    if (res.ok) {
      target.synced = true;
      state.sessions = addOrUpdateSession(target);
      showToast('Synced to Google Sheet!', 'success');
    } else {
      showToast(res.reason || 'Sync failed.', 'warn');
    }
    render();
  },

  async syncAllPending() {
    if (!state.settings.sheetsWebhookUrl) {
      showToast('Add your Apps Script Web App URL first.', 'warn');
      return;
    }
    const pending = state.sessions
      .filter((s) => !s.synced)
      .sort((a, b) => new Date(a.completedAt || a.date) - new Date(b.completedAt || b.date));

    if (pending.length === 0) {
      showToast('Everything is already synced!');
      return;
    }

    showToast(`Syncing ${pending.length} session(s)...`);
    let syncedCount = 0;
    for (const sess of pending) {
      const res = await pushSessionToSheet(sess, state.settings);
      if (res.ok) {
        sess.synced = true;
        state.sessions = addOrUpdateSession(sess);
        syncedCount++;
      }
    }
    render();
    if (syncedCount === pending.length) {
      showToast(`Synced all ${syncedCount} session(s) to Google Sheet!`, 'success');
    } else {
      showToast(`Synced ${syncedCount}/${pending.length}. Remaining will retry when online.`, 'warn');
    }
  },

  async saveAndTestSheet(url, token) {
    state.settings = saveSettings({
      ...state.settings,
      sheetsWebhookUrl: url,
      sheetsSecretToken: token
    });
    if (!url) {
      showToast('Cleared Google Sheets URL.');
      render();
      return;
    }
    showToast('Testing Apps Script connection...');
    const res = await testSheetConnection(state.settings);
    if (res.ok) {
      showToast(`Connected to "${res.spreadsheetTitle}"!`, 'success');
    } else {
      showToast(res.reason || 'Connection test failed.', 'warn');
    }
    render();
  },

  async pullFromSheet(url, token) {
    if (url) {
      state.settings = saveSettings({
        ...state.settings,
        sheetsWebhookUrl: url,
        sheetsSecretToken: token
      });
    }
    if (!state.settings.sheetsWebhookUrl) {
      showToast('Enter your Apps Script Web App URL first.', 'warn');
      return;
    }
    showToast('Pulling history from Google Sheet...');
    const res = await pullHistoryFromSheet(state.settings);
    if (!res.ok) {
      showToast(res.reason || 'Pull failed.', 'warn');
      return;
    }
    if (!res.sessions.length) {
      showToast('No logged sessions found in the Sheet yet.');
      return;
    }

    // Merge pulled sessions without duplicating matching week+workout+date
    const existingKeys = new Set(
      state.sessions.map((s) => `${s.week}_${s.workoutId}_${s.date}`)
    );
    let added = 0;
    for (const incoming of res.sessions) {
      const key = `${incoming.week}_${incoming.workoutId}_${incoming.date}`;
      if (!existingKeys.has(key)) {
        state.sessions.push(incoming);
        existingKeys.add(key);
        added++;
      }
    }
    saveSessions(state.sessions);
    render();
    showToast(`Imported ${added} session(s) from Google Sheet!`, 'success');
  },

  testChime() {
    restTimer.unlockAudio();
    restTimer.playTone('gentle');
    setTimeout(() => restTimer.playTone('firm'), 900);
    showToast('Played gentle (2:00) & firm (3:00) chimes.');
  },

  exportCsv() {
    const csv = exportSessionsToCsv(state.sessions);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(`crystal-workout-log-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('Exported CSV workout log!', 'success');
  },

  exportJson() {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        settings: state.settings,
        sessions: state.sessions
      },
      null,
      2
    );
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(`crystal-lift-backup-${stamp}.json`, payload, 'application/json');
    showToast('Exported JSON backup!', 'success');
  },

  importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incomingSessions = Array.isArray(parsed) ? parsed : parsed.sessions;
        if (!Array.isArray(incomingSessions)) {
          showToast('Invalid backup file format.', 'warn');
          return;
        }
        state.sessions = saveSessions(incomingSessions);
        if (parsed.settings) {
          state.settings = saveSettings({ ...state.settings, ...parsed.settings });
          applyTheme(state.settings.theme);
        }
        render();
        showToast(`Restored ${incomingSessions.length} workout session(s)!`, 'success');
      } catch {
        showToast('Could not parse JSON backup file.', 'warn');
      }
    };
    reader.readAsText(file);
  },

  loadSampleData() {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const mkDate = (daysAgo) => new Date(now - daysAgo * dayMs);

    const makeSets = (weight, repsArr, rirsArr = []) =>
      repsArr.map((r, i) => ({
        setNumber: i + 1,
        weightKg: String(weight),
        reps: String(r),
        rir: rirsArr[i] !== undefined ? String(rirsArr[i]) : '',
        completed: true
      }));

    const sample = [
      {
        id: 'demo_w1_a',
        workoutId: 'A',
        week: 1,
        date: mkDate(8).toISOString().slice(0, 10),
        startedAt: mkDate(8).toISOString(),
        completedAt: mkDate(8).toISOString(),
        synced: false,
        exercises: [
          { exerciseId: 'back-squat', name: WORKOUTS.A.exercises[0].name, rir: '2', notes: 'Smooth depth', sets: makeSets(10, [8, 8, 8, 8], ['2', '2', '2', '1.5']) },
          { exerciseId: 'bench-press', name: WORKOUTS.A.exercises[1].name, rir: '1–2', notes: 'Controlled pause', sets: makeSets(8, [10, 10, 9, 9], ['2', '2', '1', '1']) },
          { exerciseId: 'wide-row', name: WORKOUTS.A.exercises[2].name, rir: '1', notes: 'Strong upper back squeeze', sets: makeSets(8, [10, 10, 10, 9], ['2', '1.5', '1', '1']) }
        ]
      },
      {
        id: 'demo_w1_b',
        workoutId: 'B',
        week: 1,
        date: mkDate(5).toISOString().slice(0, 10),
        startedAt: mkDate(5).toISOString(),
        completedAt: mkDate(5).toISOString(),
        synced: false,
        exercises: [
          { exerciseId: 'rdl', name: WORKOUTS.B.exercises[0].name, rir: '1–2', notes: 'Great hamstring stretch', sets: makeSets(10, [10, 10, 10, 10], ['2', '2', '1.5', '1']) },
          { exerciseId: 'ohp', name: WORKOUTS.B.exercises[1].name, rir: '2', notes: 'Tight core', sets: makeSets(6, [10, 10, 9, 9], ['2', '2', '2', '1.5']) },
          { exerciseId: 'yates-row', name: WORKOUTS.B.exercises[2].name, rir: '1', notes: 'Pulling to hips felt crisp', sets: makeSets(8, [12, 12, 12, 12], ['2', '1.5', '1', '1']) }
        ]
      },
      {
        id: 'demo_w2_a',
        workoutId: 'A',
        week: 2,
        date: mkDate(2).toISOString().slice(0, 10),
        startedAt: mkDate(2).toISOString(),
        completedAt: mkDate(2).toISOString(),
        synced: false,
        exercises: [
          { exerciseId: 'back-squat', name: WORKOUTS.A.exercises[0].name, rir: '1–2', notes: 'Hit 4x10 ceiling!', sets: makeSets(10, [10, 10, 10, 10], ['2', '2', '1.5', '1']) },
          { exerciseId: 'bench-press', name: WORKOUTS.A.exercises[1].name, rir: '1', notes: 'Almost at 4x12', sets: makeSets(8, [12, 12, 11, 11], ['2', '1.5', '1', '1']) },
          { exerciseId: 'wide-row', name: WORKOUTS.A.exercises[2].name, rir: '1', notes: 'Clean reps', sets: makeSets(8, [12, 12, 11, 10], ['2', '1', '1', '0.5']) }
        ]
      }
    ];

    state.sessions = saveSessions(sample);
    render();
    showToast('Loaded 3 sample sessions to preview charts & volume!', 'success');
  },

  clearAllLocalData() {
    restTimer.stop();
    state.sessions = saveSessions([]);
    state.activeWorkout = null;
    state.lastCompletedSummary = null;
    clearActiveWorkout();
    render();
    showToast('Cleared all local workout data.');
  }
};

function render() {
  updateNavIndicators();
  const ctx = {
    settings: state.settings,
    sessions: state.sessions,
    activeWorkout: state.activeWorkout,
    lastCompletedSummary: state.lastCompletedSummary,
    installInfo: {
      canPrompt: Boolean(state.installPromptEvent),
      isStandalone: isStandaloneMode(),
      swActive: state.swActive
    },
    uiState: state.uiState,
    actions
  };

  if (state.tab === 'home') renderHomeView(mainEl, ctx);
  else if (state.tab === 'workout') renderWorkoutView(mainEl, ctx);
  else if (state.tab === 'progress') renderProgressView(mainEl, ctx);
  else if (state.tab === 'settings') renderSettingsView(mainEl, ctx);
}

// Bottom navigation listeners
document.querySelectorAll('#bottom-nav .nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    actions.goToTab(btn.getAttribute('data-tab'));
  });
});

// Subscribe rest timer UI dock
restTimer.subscribe((snap) => renderRestDock(snap));

// Auto-retry offline sync queue when connection returns
window.addEventListener('online', () => {
  const pending = state.sessions.filter((s) => !s.synced).length;
  if (state.settings.sheetsWebhookUrl && pending > 0) {
    actions.syncAllPending();
  }
});

// Capture native Android/Chrome PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.installPromptEvent = e;
  render();
});

window.addEventListener('appinstalled', () => {
  state.installPromptEvent = null;
  showToast('Crystal Lift installed on your Home Screen!', 'success');
  render();
});

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        state.swActive = Boolean(reg.active || reg.installing || reg.waiting);
        render();
      })
      .catch(() => {});
  });
}

// Initialize app
applyTheme(state.settings.theme);
render();
