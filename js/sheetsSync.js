// Google Sheets Sync via Google Apps Script Web App webhook
// Uses text/plain JSON payloads to avoid CORS preflight failures on script.google.com

import { WORKOUTS, getExerciseById, getExerciseByName } from './program.js';
import { computeExerciseMetrics, formatExerciseRirSummary } from './engine.js';

function formatNotesForSheet(exLog) {
  const parts = [];
  const rirSummary = formatExerciseRirSummary(exLog);
  if (rirSummary) parts.push(`RIR: ${rirSummary}`);
  if (exLog.notes && exLog.notes.trim()) parts.push(exLog.notes.trim());
  return parts.join(' — ');
}

function buildSessionPayload(session) {
  const workoutDef = WORKOUTS[session.workoutId];
  return {
    id: session.id,
    week: session.week || 1,
    workoutId: session.workoutId,
    dayLabel: workoutDef ? workoutDef.sheetDayLabel : `Workout ${session.workoutId}`,
    date: session.date,
    completedAt: session.completedAt,
    exercises: (session.exercises || []).map((exLog, idx) => {
      const def = getExerciseById(exLog.exerciseId);
      const metrics = computeExerciseMetrics(exLog);
      return {
        order: def ? def.order : idx + 1,
        exerciseId: exLog.exerciseId,
        name: def ? def.name : exLog.name,
        sheetAliases: def ? def.sheetAliases : [exLog.name],
        sets: (exLog.sets || []).slice(0, 4).map((st) => ({
          weightKg: st.completed && st.weightKg !== '' ? Number(st.weightKg) : '',
          reps: st.completed && st.reps !== '' ? Number(st.reps) : ''
        })),
        totalReps: metrics.totalReps,
        estVolume: metrics.totalVolume,
        notes: formatNotesForSheet(exLog)
      };
    })
  };
}

export async function pushSessionToSheet(session, settings) {
  const url = (settings?.sheetsWebhookUrl || '').trim();
  if (!url) {
    return { ok: false, skipped: true, reason: 'No Google Apps Script URL configured.' };
  }

  try {
    const body = JSON.stringify({
      action: 'logSession',
      token: (settings?.sheetsSecretToken || '').trim(),
      session: buildSessionPayload(session)
    });

    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body
    });

    const text = await response.text();
    let data = {};
    try {
      data = JSON.parse(text);
    } catch {
      return {
        ok: false,
        reason: `Unexpected response from Apps Script (HTTP ${response.status}). Make sure Web App access is set to "Anyone".`
      };
    }

    if (!response.ok || data.ok === false) {
      return { ok: false, reason: data.error || `HTTP ${response.status}` };
    }

    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      offline: !navigator.onLine,
      reason: navigator.onLine ? (err?.message || 'Network error while syncing.') : 'Offline — saved locally in sync queue.'
    };
  }
}

export async function testSheetConnection(settings) {
  const url = (settings?.sheetsWebhookUrl || '').trim();
  if (!url) return { ok: false, reason: 'Enter your Apps Script Web App URL first.' };

  try {
    const sep = url.includes('?') ? '&' : '?';
    const token = encodeURIComponent((settings?.sheetsSecretToken || '').trim());
    const res = await fetch(`${url}${sep}action=ping&token=${token}`, {
      method: 'GET',
      redirect: 'follow'
    });
    const text = await res.text();
    const data = JSON.parse(text);
    if (!data.ok) return { ok: false, reason: data.error || 'Connection rejected.' };
    return { ok: true, spreadsheetTitle: data.spreadsheetTitle || 'Connected Spreadsheet' };
  } catch (err) {
    return { ok: false, reason: err?.message || 'Could not reach Apps Script URL.' };
  }
}

export async function pullHistoryFromSheet(settings) {
  const url = (settings?.sheetsWebhookUrl || '').trim();
  if (!url) return { ok: false, reason: 'Enter your Apps Script Web App URL first.' };

  try {
    const sep = url.includes('?') ? '&' : '?';
    const token = encodeURIComponent((settings?.sheetsSecretToken || '').trim());
    const res = await fetch(`${url}${sep}action=history&token=${token}`, {
      method: 'GET',
      redirect: 'follow'
    });
    const text = await res.text();
    const data = JSON.parse(text);
    if (!data.ok) return { ok: false, reason: data.error || 'Could not pull history.' };

    // Convert flat sheet rows into grouped app sessions
    const groups = new Map();
    for (const row of data.rows || []) {
      const hasAnyReps = (row.sets || []).some((st) => Number(st.reps) > 0);
      if (!hasAnyReps) continue;

      const workoutId = String(row.dayLabel || '').toUpperCase().includes('WORKOUT B') ? 'B' : 'A';
      const weekNum = Number(String(row.week || '1').replace(/[^0-9]/g, '')) || 1;
      const dateStr = row.date || new Date().toISOString().slice(0, 10);
      const groupKey = `w${weekNum}_${workoutId}_${dateStr}`;

      if (!groups.has(groupKey)) {
        groups.set(groupKey, {
          id: `sheet_${groupKey}`,
          workoutId,
          week: weekNum,
          date: dateStr,
          startedAt: `${dateStr}T09:00:00.000Z`,
          completedAt: `${dateStr}T09:45:00.000Z`,
          synced: true,
          exercises: WORKOUTS[workoutId].exercises.map((def) => ({
            exerciseId: def.id,
            name: def.name,
            rir: '',
            notes: '',
            sets: Array.from({ length: def.workingSets }, (_, i) => ({
              setNumber: i + 1,
              weightKg: '',
              reps: '',
              completed: false
            }))
          }))
        });
      }

      const session = groups.get(groupKey);
      const matchedDef = getExerciseByName(row.exercise);
      if (!matchedDef) continue;
      const exObj = session.exercises.find((e) => e.exerciseId === matchedDef.id);
      if (!exObj) continue;

      // Parse per-set or exercise RIR if embedded in notes (e.g. "RIR: 2/2/1/1 — felt strong" or "1–2 RIR — felt strong")
      const rawNotes = String(row.notes || '').trim();
      let perSetRirs = [];
      const setRirMatch = rawNotes.match(/^RIR:\s*([0-9.+\-–/—]+)(?:\s*[—\-•]\s*(.*))?$/i);
      const legacyRirMatch = rawNotes.match(/^([0-3]\+?(?:–[0-3])?)\s*RIR(?:\s*[—\-•]\s*(.*))?$/i);
      if (setRirMatch) {
        const token = setRirMatch[1];
        if (token.includes('/')) {
          perSetRirs = token.split('/').map((x) => (x === '—' ? '' : x.trim()));
        } else {
          exObj.rir = token;
        }
        exObj.notes = setRirMatch[2] || '';
      } else if (legacyRirMatch) {
        exObj.rir = legacyRirMatch[1];
        exObj.notes = legacyRirMatch[2] || '';
      } else {
        exObj.notes = rawNotes;
      }

      exObj.sets = exObj.sets.map((st, idx) => {
        const incoming = (row.sets || [])[idx];
        if (incoming && Number(incoming.reps) > 0) {
          return {
            ...st,
            weightKg: incoming.weightKg !== '' && incoming.weightKg !== null ? String(incoming.weightKg) : '0',
            reps: String(incoming.reps),
            rir: perSetRirs[idx] || '',
            completed: true
          };
        }
        return st;
      });
    }

    return { ok: true, sessions: Array.from(groups.values()) };
  } catch (err) {
    return { ok: false, reason: err?.message || 'Failed to read history from Sheet.' };
  }
}
