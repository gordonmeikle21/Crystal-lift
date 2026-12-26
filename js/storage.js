// Local-first offline persistence, CSV/JSON export & import

import { WORKOUTS, getExerciseById } from './program.js';
import { computeExerciseMetrics, formatExerciseRirSummary } from './engine.js';

const KEYS = {
  SETTINGS: 'crystal_lift_settings_v1',
  SESSIONS: 'crystal_lift_sessions_v1',
  ACTIVE: 'crystal_lift_active_workout_v1'
};

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  barWeight: 0, // Crystal's custom lightweight bar (~0 kg)
  plates: [3, 2, 1], // Available plates (kg)
  soundEnabled: true,
  vibrationEnabled: true,
  autoAdvanceSec: 5, // Seconds before auto-advancing after Set 4 summary (0 = manual)
  sheetsWebhookUrl: '',
  sheetsSecretToken: ''
};

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function loadSettings() {
  const saved = safeParse(localStorage.getItem(KEYS.SETTINGS), {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    barWeight: Number.isFinite(Number(saved.barWeight)) ? Number(saved.barWeight) : DEFAULT_SETTINGS.barWeight,
    plates: Array.isArray(saved.plates) && saved.plates.length > 0 ? saved.plates : DEFAULT_SETTINGS.plates
  };
}

export function saveSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(merged));
  return merged;
}

export function loadSessions() {
  const list = safeParse(localStorage.getItem(KEYS.SESSIONS), []);
  return Array.isArray(list) ? list : [];
}

export function saveSessions(sessions) {
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
  return sessions;
}

export function addOrUpdateSession(session) {
  const sessions = loadSessions();
  const idx = sessions.findIndex((s) => s.id === session.id);
  if (idx >= 0) {
    sessions[idx] = session;
  } else {
    sessions.unshift(session);
  }
  saveSessions(sessions);
  return sessions;
}

export function deleteSessionById(sessionId) {
  const sessions = loadSessions().filter((s) => s.id !== sessionId);
  saveSessions(sessions);
  return sessions;
}

export function loadActiveWorkout() {
  return safeParse(localStorage.getItem(KEYS.ACTIVE), null);
}

export function saveActiveWorkout(draft) {
  if (!draft) {
    localStorage.removeItem(KEYS.ACTIVE);
    return null;
  }
  localStorage.setItem(KEYS.ACTIVE, JSON.stringify(draft));
  return draft;
}

export function clearActiveWorkout() {
  localStorage.removeItem(KEYS.ACTIVE);
}

/**
 * Exports all sessions as a CSV matching Crystal's "Weekly Workout Log" sheet columns.
 */
export function exportSessionsToCsv(sessions) {
  const headers = [
    'Week',
    'Day / Workout',
    'Date',
    'Exercise',
    'Set 1 (kg)',
    'Set 1 Reps',
    'Set 2 (kg)',
    'Set 2 Reps',
    'Set 3 (kg)',
    'Set 3 Reps',
    'Set 4 (kg)',
    'Set 4 Reps',
    'Total Working Reps',
    'Est. Volume (kg)',
    'Notes / RIR'
  ];

  const escapeCsv = (v) => {
    const str = v === null || v === undefined ? '' : String(v);
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const rows = [headers.map(escapeCsv).join(',')];
  const chronological = [...(sessions || [])].sort(
    (a, b) => new Date(a.completedAt || a.date).getTime() - new Date(b.completedAt || b.date).getTime()
  );

  for (const session of chronological) {
    const workoutDef = WORKOUTS[session.workoutId];
    const dayLabel = workoutDef ? workoutDef.sheetDayLabel : `Workout ${session.workoutId}`;
    for (const exLog of session.exercises || []) {
      const def = getExerciseById(exLog.exerciseId);
      const metrics = computeExerciseMetrics(exLog);
      const sets = exLog.sets || [];
      const sVal = (i, key) => {
        const st = sets[i];
        return st && st.completed ? st[key] : '';
      };
      const rirSummary = formatExerciseRirSummary(exLog);
      const notesJoined = [rirSummary ? `RIR: ${rirSummary}` : '', exLog.notes || '']
        .filter(Boolean)
        .join(' • ');

      const row = [
        `Week ${session.week || 1}`,
        dayLabel,
        session.date || '',
        def ? def.name : exLog.name,
        sVal(0, 'weightKg'),
        sVal(0, 'reps'),
        sVal(1, 'weightKg'),
        sVal(1, 'reps'),
        sVal(2, 'weightKg'),
        sVal(2, 'reps'),
        sVal(3, 'weightKg'),
        sVal(3, 'reps'),
        metrics.totalReps || '',
        metrics.totalVolume || '',
        notesJoined
      ];
      rows.push(row.map(escapeCsv).join(','));
    }
  }

  return rows.join('\n');
}

export function triggerFileDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
