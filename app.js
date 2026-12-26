// Crystal Lift v2 — Unified, Zero-Dependency Mobile PWA
// Tailored exclusively to Crystal's 2-Day Compound Workout Routine

/* ==========================================================================
   1. PROGRAM DEFINITION
   ========================================================================== */

const WORKOUTS = {
  A: {
    id: 'A',
    name: 'Workout A',
    day: 'Mon',
    headline: 'Squat, Horizontal Push & Horizontal Pull',
    tag: 'Squat • Bench • Wide Row',
    exercises: [
      {
        id: 'back-squat', order: 1, workoutId: 'A', region: 'lower',
        name: 'Barbell Back Squat', shortName: 'Back Squat',
        pattern: 'Lower Body · Squat', focus: 'Quads, Glutes',
        sets: 4, repMin: 6, repMax: 10, targetRir: '1–2 RIR',
        restMin: 120, restMax: 180, restLabel: '2–3 min',
        warmUp: 'ramp', safety: 'squat'
      },
      {
        id: 'bench-press', order: 2, workoutId: 'A', region: 'upper',
        name: 'Barbell Bench Press', shortName: 'Bench Press',
        pattern: 'Upper Push · Horizontal', focus: 'Chest, Front Delts, Triceps',
        sets: 4, repMin: 6, repMax: 12, targetRir: '1–2 RIR',
        restMin: 120, restMax: 180, restLabel: '2–3 min',
        warmUp: 'feeler', safety: 'bench'
      },
      {
        id: 'wide-row', order: 3, workoutId: 'A', region: 'upper',
        name: 'Wide-Grip Barbell Bent-Over Row', shortName: 'Wide Row',
        pattern: 'Upper Pull · Horizontal', focus: 'Mid-traps, rhomboids, rear delts, upper back',
        sets: 4, repMin: 8, repMax: 12, targetRir: '1 RIR',
        restMin: 120, restMax: 120, restLabel: '2 min',
        warmUp: 'feeler', safety: 'general'
      }
    ]
  },
  B: {
    id: 'B',
    name: 'Workout B',
    day: 'Thu',
    headline: 'Hip Hinge, Vertical Push & Vertical Pull',
    tag: 'RDL • OHP • Yates Row',
    exercises: [
      {
        id: 'rdl', order: 1, workoutId: 'B', region: 'lower',
        name: 'Barbell Romanian Deadlift (RDL)', shortName: 'Barbell RDL',
        pattern: 'Lower Body · Hip Hinge', focus: 'Hamstrings, Glutes',
        sets: 4, repMin: 6, repMax: 10, targetRir: '1–2 RIR',
        restMin: 120, restMax: 180, restLabel: '2–3 min',
        warmUp: 'ramp', safety: 'general'
      },
      {
        id: 'ohp', order: 2, workoutId: 'B', region: 'upper',
        name: 'Standing Barbell Overhead Press', shortName: 'Overhead Press',
        pattern: 'Upper Push · Vertical', focus: 'Front Delts, Triceps',
        sets: 4, repMin: 8, repMax: 12, targetRir: '1–2 RIR',
        restMin: 120, restMax: 180, restLabel: '2–3 min',
        warmUp: 'feeler', safety: 'general'
      },
      {
        id: 'yates-row', order: 3, workoutId: 'B', region: 'upper',
        name: 'Underhand Barbell Row (Yates Row)', shortName: 'Yates Row',
        pattern: 'Upper Pull · Lat-Biased', focus: 'Lats & biceps — underhand grip, tucked elbows to hips',
        sets: 4, repMin: 8, repMax: 12, targetRir: '1 RIR',
        restMin: 120, restMax: 120, restLabel: '2 min',
        warmUp: 'feeler', safety: 'general'
      }
    ]
  }
};

const ALL_EXERCISES = [...WORKOUTS.A.exercises, ...WORKOUTS.B.exercises];
const RIR_CHOICES = ['0', '1', '1–2', '2', '3+'];

const SAFETY_STANDARDS = [
  { group: 'squat', lift: 'Barbell Back Squat', part: 'J-Cups Height', text: 'Set 5–8 cm below standing shoulder height (use a slight knee bend to unrack, never tiptoe).' },
  { group: 'squat', lift: 'Barbell Back Squat', part: 'Safety Pins / Arms', text: 'Set 2.5–5 cm below the lowest bar point at full squat depth.' },
  { group: 'bench', lift: 'Barbell Bench Press', part: 'Alignment & J-Cups', text: 'Position eyes directly under the racked bar; set J-cups low enough to unrack with nearly straight arms without losing upper-back tightness.' },
  { group: 'bench', lift: 'Barbell Bench Press', part: 'Safety Pins (Arch Test)', text: 'Set just below arched chest height so the bar touches the chest normally on reps, but rests 2.5–5 cm above a relaxed, flattened chest.' },
  { group: 'general', lift: 'All Barbell Lifts', part: 'Barbell Collars', text: 'Use collars inside the rack with verified safeties. If ever benching outside the rack without safeties, never use collars.' }
];

const GUIDELINES = {
  warmUp: [
    { title: 'First Lift of the Day (Squat / RDL)', text: '2–3 quick ramp-up sets: empty bar × 8–10, ~50% working weight × 5, ~75% working weight × 2–3.' },
    { title: 'Remaining Two Lifts', text: '1 light feeler set (~50% working weight × 6–8 reps) before working sets.' },
    { title: 'Mobility / Cardio', text: 'Skip long cardio warm-ups and static stretching unless flexibility is a specific goal.' }
  ],
  progression: [
    { title: '1. Hit Rep Ceiling', text: 'Keep the same weight until hitting the top of the rep range across all 4 working sets cleanly (4×10 Squat/RDL, 4×12 Bench/OHP/Rows).' },
    { title: '2. Add Load & Rebuild', text: 'Next session, add the smallest symmetric jump (+2 kg with 1/2/3 kg plates; 1.25–2.5 kg upper / 2.5–5 kg lower) and rebuild from the bottom of the rep range.' },
    { title: '3. Rest Quality', text: 'Rest 2–3 minutes on heavy compounds (2 min on rows) to preserve rep quality.' }
  ]
};

const MUSCLE_MAP = [
  { id: 'back', name: 'Back (Lats, Traps, Rhomboids)', src: 'Wide Row (1.0) + Yates Row (1.0)', planD: 8, planI: 0, refs: [['wide-row', 1], ['yates-row', 1]] },
  { id: 'glutes', name: 'Glutes', src: 'Back Squat (1.0) + RDL (1.0)', planD: 8, planI: 0, refs: [['back-squat', 1], ['rdl', 1]] },
  { id: 'delts', name: 'Front Delts', src: 'OHP (1.0) + Bench Press (0.5)', planD: 4, planI: 2, refs: [['ohp', 1], ['bench-press', 0.5]] },
  { id: 'quads', name: 'Quads (Vasti)', src: 'Barbell Back Squat (1.0)', planD: 4, planI: 0, refs: [['back-squat', 1]] },
  { id: 'hams', name: 'Hamstrings', src: 'Barbell RDL (1.0)', planD: 4, planI: 0, refs: [['rdl', 1]] },
  { id: 'chest', name: 'Chest', src: 'Barbell Bench Press (1.0)', planD: 4, planI: 0, refs: [['bench-press', 1]] },
  { id: 'triceps', name: 'Triceps', src: 'Bench Press (0.5) + OHP (0.5)', planD: 0, planI: 4, refs: [['bench-press', 0.5], ['ohp', 0.5]] },
  { id: 'biceps', name: 'Biceps / Elbow Flexors', src: 'Wide Row (0.5) + Yates Row (0.5)', planD: 0, planI: 4, refs: [['wide-row', 0.5], ['yates-row', 0.5]] }
];

/* ==========================================================================
   2. PURE DOMAIN UTILITIES & CALCULATORS
   ========================================================================== */

const exById = (id) => ALL_EXERCISES.find((e) => e.id === id) || ALL_EXERCISES[0];
const ytUrl = (ex) => `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name)}`;
const ic = (name, cls = 'ic-sm') => `<svg class="${cls}" aria-hidden="true"><use href="#ic-${name}"/></svg>`;

function esc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtKg(v) {
  if (v === '' || v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  const n = Number(v);
  return Number.isInteger(n) ? `${n}` : `${Number(n.toFixed(2))}`;
}

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function sortedPlates(plates) {
  return [...(plates || [3, 2, 1])].map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => b - a);
}

function calcPlates(targetKg, barKg = 0, plates = [3, 2, 1]) {
  const target = Number(targetKg);
  const bar = Number(barKg) || 0;
  const list = sortedPlates(plates);
  if (!Number.isFinite(target) || target <= bar) {
    return { target: Math.max(0, target || 0), bar, perSideTarget: 0, perSide: [], loaded: bar, exact: target === bar };
  }
  const perSideTarget = (target - bar) / 2;
  let rem = perSideTarget;
  const perSide = [];
  for (let i = 0; i < 40 && rem >= list[list.length - 1] - 0.001; i++) {
    const pick = list.find((p) => p <= rem + 0.001);
    if (!pick) break;
    perSide.push(pick);
    rem = Math.max(0, rem - pick);
  }
  const loaded = Number((bar + perSide.reduce((a, b) => a + b, 0) * 2).toFixed(2));
  return {
    target, bar,
    perSideTarget: Number(perSideTarget.toFixed(2)),
    perSide,
    loaded,
    exact: Math.abs(target - loaded) < 0.01
  };
}

function buildWarmups(ex, workKg, settings) {
  const bar = Number(settings.barWeight ?? 0);
  const plates = sortedPlates(settings.plates);
  const step = plates.length ? plates[plates.length - 1] * 2 : 2;
  const w = Number(workKg);
  const hasW = Number.isFinite(w) && w > bar;
  const snap = (raw) => !hasW ? null : raw <= bar ? bar : Math.max(bar, Math.min(w, Number((bar + Math.round((raw - bar) / step) * step).toFixed(2))));

  if (ex.warmUp === 'ramp') {
    const w50 = snap(w * 0.5);
    const w75 = snap(w * 0.75);
    return [
      { id: 'w1', label: `Empty bar (${fmtKg(bar)} kg)`, reps: '8–10 reps', note: 'Groove pattern & check rack' },
      { id: 'w2', label: w50 !== null ? `${fmtKg(w50)} kg (~50%)` : '~50% working weight', reps: '5 reps', note: 'Controlled tempo' },
      { id: 'w3', label: w75 !== null ? `${fmtKg(w75)} kg (~75%)` : '~75% working weight', reps: '2–3 reps', note: 'Prime bar speed, zero fatigue' }
    ];
  }
  const wf = snap(w * 0.5);
  return [{ id: 'w1', label: wf !== null ? `${fmtKg(wf)} kg (~50% feeler)` : 'Light feeler set (~50%)', reps: '6–8 reps', note: 'Check grip & joint feel' }];
}

function exMetrics(exLog) {
  const done = (exLog?.sets || []).filter((s) => s.completed && Number(s.reps) > 0);
  let reps = 0, vol = 0, top = 0, e1rm = 0;
  for (const s of done) {
    const w = Number(s.weightKg || 0), r = Number(s.reps || 0);
    reps += r;
    vol += w * r;
    if (w > top) top = w;
    if (w > 0 && r > 0) e1rm = Math.max(e1rm, r === 1 ? w : w * (1 + r / 30));
  }
  return { done: done.length, reps, vol: Number(vol.toFixed(1)), top: Number(top.toFixed(2)), e1rm: Number(e1rm.toFixed(1)) };
}

function sessMetrics(sess) {
  let done = 0, reps = 0, vol = 0;
  for (const ex of sess?.exercises || []) {
    const m = exMetrics(ex);
    done += m.done; reps += m.reps; vol += m.vol;
  }
  return { done, reps, vol: Number(vol.toFixed(1)) };
}

function latestLiftLog(sessions, exId) {
  const sorted = [...sessions].sort((a, b) => new Date(b.completedAt || b.date) - new Date(a.completedAt || a.date));
  for (const s of sorted) {
    const found = (s.exercises || []).find((e) => e.exerciseId === exId);
    if (found?.sets?.some((st) => st.completed && Number(st.reps) > 0)) return { session: s, log: found };
  }
  return null;
}

function evalProgression(ex, exLog, settings) {
  const plates = sortedPlates(settings.plates);
  const jump = plates.length ? plates[plates.length - 1] * 2 : 2;
  const altLower = ex.region === 'lower' ? jump * 2 : null;
  const done = (exLog?.sets || []).filter((s) => s.completed && Number(s.reps) > 0);

  if (!done.length) {
    return {
      ready: false, status: 'new', weight: '', reps: ex.repMin, jump,
      badge: 'Establish baseline',
      msg: `Choose a weight where ${ex.repMin}–${ex.repMax} reps feels like ${ex.targetRir}.`
    };
  }
  const topW = Math.max(...done.map((s) => Number(s.weightKg || 0)));
  const hitCeiling = done.length >= ex.sets && done.every((s) => Number(s.reps) >= ex.repMax);

  if (hitCeiling) {
    const nextW = Number((topW + jump).toFixed(2));
    return {
      ready: true, status: 'up', weight: nextW, reps: ex.repMin, jump,
      badge: `Level Up: +${fmtKg(jump)} kg`,
      msg: `Hit ${ex.sets}×${ex.repMax} at ${fmtKg(topW)} kg! Move to ${fmtKg(nextW)} kg${altLower ? ` (or +${fmtKg(altLower)} kg)` : ''} and rebuild from ${ex.repMin} reps.`
    };
  }
  const minR = Math.min(...done.map((s) => Number(s.reps || 0)));
  const maxR = Math.max(...done.map((s) => Number(s.reps || 0)));
  return {
    ready: false, status: 'build', weight: topW, reps: Math.min(ex.repMax, minR + 1), jump,
    badge: `Build reps @ ${fmtKg(topW)} kg`,
    msg: `Last time: ${minR === maxR ? minR : `${minR}–${maxR}`} reps @ ${fmtKg(topW)} kg. Push all ${ex.sets} sets to ${ex.repMax} reps before adding weight.`
  };
}

function nextWorkoutInfo(sessions) {
  if (!sessions.length) return { nextId: 'A', status: 'ready', text: 'Ready for Session 1 (Workout A)' };
  const last = [...sessions].sort((a, b) => new Date(b.completedAt || b.date) - new Date(a.completedAt || a.date))[0];
  const nextId = last.workoutId === 'A' ? 'B' : 'A';
  const hrs = Math.max(0, (Date.now() - new Date(last.completedAt || last.date).getTime()) / 36e5);
  if (hrs < 48) return { nextId, status: 'recover', text: `${Math.floor(hrs)}h since Workout ${last.workoutId} · Ideal window in ~${Math.ceil(48 - hrs)}h` };
  if (hrs <= 84) return { nextId, status: 'optimal', text: `${Math.floor(hrs)}h since Workout ${last.workoutId} · Optimal 48–72h window` };
  return { nextId, status: 'ready', text: `${Math.floor(hrs / 24)}d since Workout ${last.workoutId} · Ready to lift` };
}

function weeklyVolume(sessions) {
  const cutoff = Date.now() - 7 * 864e5;
  const counts = Object.fromEntries(ALL_EXERCISES.map((e) => [e.id, 0]));
  for (const s of sessions) {
    if (new Date(s.completedAt || s.date).getTime() < cutoff) continue;
    for (const ex of s.exercises || []) {
      if (counts[ex.exerciseId] !== undefined) counts[ex.exerciseId] += (ex.sets || []).filter((st) => st.completed && Number(st.reps) > 0).length;
    }
  }
  const muscles = MUSCLE_MAP.map((m) => {
    let direct = 0, indirect = 0;
    for (const [id, mult] of m.refs) {
      if (mult >= 1) direct += (counts[id] || 0) * mult;
      else indirect += (counts[id] || 0) * mult;
    }
    const total = Number((direct + indirect).toFixed(1));
    const planTotal = Number((m.planD + m.planI).toFixed(1));
    return { ...m, direct, indirect, total, planTotal };
  });
  return {
    muscles,
    direct: Number(muscles.reduce((a, m) => a + m.direct, 0).toFixed(1)),
    effective: Number(muscles.reduce((a, m) => a + m.total, 0).toFixed(1)),
    atMin: muscles.filter((m) => m.total >= 4).length,
    sweet: muscles.filter((m) => m.total >= 5).length
  };
}

function liftSeries(sessions, exId) {
  return [...sessions]
    .sort((a, b) => new Date(a.completedAt || a.date) - new Date(b.completedAt || b.date))
    .map((s) => {
      const ex = (s.exercises || []).find((e) => e.exerciseId === exId);
      if (!ex) return null;
      const m = exMetrics(ex);
      if (!m.done) return null;
      return { date: s.date, week: s.week || 1, rir: s.overallRir || ex.rir || '', top: m.top, vol: m.vol, e1rm: m.e1rm, sets: ex.sets };
    })
    .filter(Boolean);
}

/* ==========================================================================
   3. PERSISTENCE & CSV/JSON BACKUP (Compatible with v1 local keys)
   ========================================================================== */

const STORE_KEYS = {
  settings: 'crystal_lift_settings_v1',
  sessions: 'crystal_lift_sessions_v1',
  active: 'crystal_lift_active_workout_v1'
};

const DEFAULT_SETTINGS = { theme: 'dark', barWeight: 0, plates: [3, 2, 1], soundEnabled: true, vibrationEnabled: true, autoAdvanceSec: 5 };

const readLS = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const writeLS = (k, v) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));

function downloadFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildCsv(sessions) {
  const head = ['Week', 'Workout', 'Date', 'Exercise', 'Set 1 (kg)', 'Set 1 Reps', 'Set 2 (kg)', 'Set 2 Reps', 'Set 3 (kg)', 'Set 3 Reps', 'Set 4 (kg)', 'Set 4 Reps', 'Total Reps', 'Est. Volume (kg)', 'Overall RIR / Notes'];
  const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [head.join(',')];
  const sorted = [...sessions].sort((a, b) => new Date(a.completedAt || a.date) - new Date(b.completedAt || b.date));
  for (const s of sorted) {
    const w = WORKOUTS[s.workoutId];
    for (const ex of s.exercises || []) {
      const m = exMetrics(ex);
      const sv = (i, k) => ex.sets?.[i]?.completed ? ex.sets[i][k] : '';
      const notes = [s.overallRir ? `Workout RIR: ${s.overallRir}` : '', ex.notes || ''].filter(Boolean).join(' • ');
      rows.push([`Week ${s.week || 1}`, w ? `${w.name} (${w.day})` : s.workoutId, s.date || '', ex.name, sv(0, 'weightKg'), sv(0, 'reps'), sv(1, 'weightKg'), sv(1, 'reps'), sv(2, 'weightKg'), sv(2, 'reps'), sv(3, 'weightKg'), sv(3, 'reps'), m.reps || '', m.vol || '', notes].map(q).join(','));
    }
  }
  return rows.join('\n');
}

/* ==========================================================================
   4. SMART 2–3 MIN REST TIMER + WEB AUDIO CHIMES + WAKE LOCK
   ========================================================================== */

const timer = {
  active: false, minSec: 120, maxSec: 180, startedAt: 0, elapsed: 0,
  phase: 'resting', minFired: false, maxFired: false, id: null, audioCtx: null, wakeLock: null,

  unlock() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx?.state === 'suspended') this.audioCtx.resume().catch(() => {});
    } catch {}
  },

  chime(kind) {
    if (state.settings.vibrationEnabled && navigator.vibrate) {
      try { navigator.vibrate(kind === 'gentle' ? [120, 80, 120] : [220, 90, 220, 90, 260]); } catch {}
    }
    if (!state.settings.soundEnabled) return;
    try {
      this.unlock();
      if (!this.audioCtx) return;
      const t0 = this.audioCtx.currentTime;
      const tone = (freq, off, dur, peak) => {
        const o = this.audioCtx.createOscillator(), g = this.audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(freq, t0 + off);
        g.gain.setValueAtTime(0.001, t0 + off);
        g.gain.exponentialRampToValueAtTime(peak, t0 + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + dur);
        o.connect(g); g.connect(this.audioCtx.destination);
        o.start(t0 + off); o.stop(t0 + off + dur + 0.02);
      };
      if (kind === 'gentle') { tone(523.25, 0, 0.22, 0.14); tone(783.99, 0.2, 0.3, 0.16); }
      else { tone(659.25, 0, 0.18, 0.18); tone(783.99, 0.18, 0.18, 0.18); tone(1046.5, 0.36, 0.38, 0.22); }
    } catch {}
  },

  async holdScreen() {
    try {
      if ('wakeLock' in navigator && !this.wakeLock) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => { this.wakeLock = null; });
      }
    } catch {}
  },

  async releaseScreen() {
    try { if (this.wakeLock) { await this.wakeLock.release(); this.wakeLock = null; } } catch { this.wakeLock = null; }
  },

  start(minSec, maxSec) {
    this.unlock();
    this.stop(false);
    Object.assign(this, { active: true, minSec, maxSec: Math.max(minSec, maxSec), startedAt: Date.now(), elapsed: 0, phase: 'resting', minFired: false, maxFired: false });
    this.holdScreen();
    this.id = setInterval(() => this.tick(), 250);
    renderRestDock();
  },

  adjust(delta) {
    if (!this.active) return;
    const diff = this.maxSec - this.minSec;
    this.minSec = Math.max(15, this.minSec + delta);
    this.maxSec = Math.max(this.minSec, this.minSec + diff);
    if (this.elapsed < this.minSec) { this.minFired = this.maxFired = false; this.phase = 'resting'; }
    else if (this.elapsed < this.maxSec) { this.maxFired = false; this.phase = 'ready'; }
    this.tick();
  },

  tick() {
    if (!this.active) return;
    this.elapsed = Math.max(0, (Date.now() - this.startedAt) / 1000);
    const hasWindow = this.maxSec > this.minSec;
    if (hasWindow) {
      if (this.elapsed >= this.maxSec) {
        this.phase = 'done';
        if (!this.maxFired) { this.maxFired = this.minFired = true; this.chime('firm'); }
      } else if (this.elapsed >= this.minSec) {
        this.phase = 'ready';
        if (!this.minFired) { this.minFired = true; this.chime('gentle'); }
      } else this.phase = 'resting';
    } else if (this.elapsed >= this.minSec) {
      this.phase = 'done';
      if (!this.maxFired) { this.maxFired = this.minFired = true; this.chime('firm'); }
    } else this.phase = 'resting';
    renderRestDock();
  },

  stop(draw = true) {
    if (this.id) { clearInterval(this.id); this.id = null; }
    this.active = false;
    if (draw) renderRestDock();
  }
};

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (timer.active) { timer.tick(); timer.holdScreen(); }
    else if (state.active) timer.holdScreen();
  }
});

/* ==========================================================================
   5. APPLICATION STATE & ACTIONS
   ========================================================================== */

const savedSettings = readLS(STORE_KEYS.settings, {});
const state = {
  tab: 'home',
  settings: { ...DEFAULT_SETTINGS, ...savedSettings, plates: sortedPlates(savedSettings.plates || DEFAULT_SETTINGS.plates) },
  sessions: readLS(STORE_KEYS.sessions, []),
  active: readLS(STORE_KEYS.active, null),
  summary: null,
  installEvent: null,
  swActive: false,
  ui: { altOpen: false, progTab: 'strength', liftId: 'back-squat', metric: 'top', volMode: 'actual' }
};

let autoAdvId = null;
let sessionClockId = null;
let toastId = null;

const $main = document.getElementById('main');
const $dock = document.getElementById('rest-dock');
const $modal = document.getElementById('modal-root');
const $toast = document.getElementById('toast-root');
const $liveDot = document.getElementById('nav-live-dot');

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

function applyTheme() {
  const mode = state.settings.theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', mode);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#070C11' : '#F2F7F9');
}

function toast(msg, kind = '') {
  clearTimeout(toastId);
  $toast.innerHTML = `<div class="toast ${kind}">${esc(msg)}</div>`;
  toastId = setTimeout(() => { $toast.innerHTML = ''; }, 3000);
}

function clearTimers() {
  if (autoAdvId) { clearInterval(autoAdvId); autoAdvId = null; }
  if (sessionClockId) { clearInterval(sessionClockId); sessionClockId = null; }
}

function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  writeLS(STORE_KEYS.settings, state.settings);
  applyTheme();
  render();
}

function startWorkout(wid) {
  timer.unlock();
  if (state.active && state.active.workoutId === wid) {
    state.summary = null;
    goTab('workout');
    return;
  }
  if (state.active && state.active.workoutId !== wid) {
    if (!window.confirm(`Workout ${state.active.workoutId} is in progress. Discard it and start Workout ${wid}?`)) return;
    timer.stop();
  }
  const w = WORKOUTS[wid];
  const week = state.sessions.filter((s) => s.workoutId === wid).length + 1;
  const now = new Date();
  state.active = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    workoutId: wid,
    week,
    date: now.toISOString().slice(0, 10),
    startedAt: now.toISOString(),
    overallRir: '',
    activeIdx: 0,
    exercises: w.exercises.map((ex) => {
      const latest = latestLiftLog(state.sessions, ex.id);
      const prog = evalProgression(ex, latest?.log, state.settings);
      const preW = prog.weight !== '' ? String(prog.weight) : '';
      const preR = String(prog.reps || ex.repMin);
      return {
        exerciseId: ex.id, name: ex.name, warmUpOpen: false, wuChecks: {}, notes: '',
        sets: Array.from({ length: ex.sets }, (_, i) => ({ setNumber: i + 1, weightKg: preW, reps: preR, completed: false }))
      };
    })
  };
  state.summary = null;
  writeLS(STORE_KEYS.active, state.active);
  timer.holdScreen();
  goTab('workout');
}

function goTab(tab) {
  clearTimers();
  state.tab = tab;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ==========================================================================
   6. SVG CHART & FLOATING REST DOCK
   ========================================================================== */

function renderChartSvg(points, metric) {
  if (!points.length) return `<p class="muted" style="text-align:center;padding:24px 8px">Log a session for this lift to unlock trend charts.</p>`;
  const W = 340, H = 166, pad = { t: 22, r: 18, b: 26, l: 40 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const vals = points.map((p) => Number(p[metric] || 0));
  const lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo;
  const minV = sp === 0 ? Math.max(0, lo - Math.max(2, lo * 0.2)) : Math.max(0, lo - sp * 0.18);
  const maxV = sp === 0 ? hi + Math.max(2, hi * 0.2) : hi + sp * 0.18;
  const rng = Math.max(1, maxV - minV);

  const pts = points.map((p, i) => ({
    x: points.length === 1 ? pad.l + pw / 2 : pad.l + (i / (points.length - 1)) * pw,
    y: pad.t + ph - ((Number(p[metric] || 0) - minV) / rng) * ph,
    v: Number(p[metric] || 0),
    d: p.date ? p.date.slice(5).split('-').reverse().join('/') : ''
  }));

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `${line} L${pts[pts.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)} L${pts[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)} Z` : '';

  return `
    <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Strength progression chart">
      <defs>
        <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--cyan)" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="var(--cyan)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${[0, 0.5, 1].map((t) => {
        const y = pad.t + ph - t * ph;
        return `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" class="chart-grid"/>
                <text x="${pad.l - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" class="chart-axis">${fmtKg(Math.round(minV + t * rng))}</text>`;
      }).join('')}
      ${area ? `<path d="${area}" fill="url(#areaG)"/>` : ''}
      ${pts.length > 1 ? `<path d="${line}" fill="none" stroke="var(--cyan)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${pts.map((p, i) => {
        const last = i === pts.length - 1;
        const show = pts.length <= 6 || i === 0 || last || i % Math.ceil(pts.length / 4) === 0;
        return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${last ? 5 : 3.8}" class="chart-dot ${last ? 'last' : ''}"/>
                ${show ? `<text x="${p.x.toFixed(1)}" y="${(p.y - 9).toFixed(1)}" text-anchor="middle" class="chart-val">${fmtKg(p.v)}${last ? ' kg' : ''}</text>` : ''}
                ${show ? `<text x="${p.x.toFixed(1)}" y="${H - 5}" text-anchor="middle" class="chart-axis">${p.d}</text>` : ''}`;
      }).join('')}
    </svg>
  `;
}

function renderRestDock() {
  if (!timer.active) {
    $dock.classList.remove('active');
    $dock.innerHTML = '';
    return;
  }
  $dock.classList.add('active');
  const hasWin = timer.maxSec > timer.minSec;
  const remMin = Math.max(0, Math.ceil(timer.minSec - timer.elapsed));
  const remMax = Math.max(0, Math.ceil(timer.maxSec - timer.elapsed));
  let prog = Math.min(1, timer.elapsed / Math.max(1, timer.minSec));
  let clock = fmtClock(remMin);
  let label = 'RESTING', sub = hasWin ? `${fmtClock(timer.minSec)}–${fmtClock(timer.maxSec)}` : fmtClock(timer.minSec);

  if (timer.phase === 'ready') {
    prog = Math.min(1, (timer.elapsed - timer.minSec) / Math.max(1, timer.maxSec - timer.minSec));
    clock = fmtClock(remMax);
    label = 'READY WHEN YOU ARE';
    sub = `cap ${fmtClock(remMax)}`;
  } else if (timer.phase === 'done') {
    prog = 1;
    clock = fmtClock(timer.elapsed);
    label = 'START NEXT SET!';
    sub = 'elapsed';
  }

  const circ = 2 * Math.PI * 18;
  const offset = circ * (1 - prog);

  $dock.innerHTML = `
    <div class="rest-dock ${timer.phase}">
      <div class="rest-ring-wrap">
        <svg viewBox="0 0 44 44">
          <circle cx="22" cy="22" r="18" class="ring-bg"/>
          <circle cx="22" cy="22" r="18" class="ring-fg" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
        </svg>
      </div>
      <div class="rest-meta">
        <span class="rest-phase">${label}</span>
        <div><strong class="rest-clock num">${clock}</strong><span class="rest-sub">${sub}</span></div>
      </div>
      <div class="rest-btns">
        <button type="button" class="rest-btn" data-adj="-30">-30s</button>
        <button type="button" class="rest-btn" data-adj="30">+30s</button>
        <button type="button" class="rest-btn skip" data-skip="1">Skip</button>
      </div>
    </div>
  `;
  $dock.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', () => timer.adjust(Number(b.dataset.adj))));
  $dock.querySelector('[data-skip]')?.addEventListener('click', () => timer.stop());
}

/* ==========================================================================
   7. BOTTOM-SHEET MODALS
   ========================================================================== */

function openSheet(title, subtitle, bodyHtml, onMount) {
  $modal.innerHTML = `
    <div class="modal-bg" data-x="1"></div>
    <div class="modal-sheet">
      <div class="modal-handle"></div>
      <div class="modal-head">
        <div><h2 class="h2">${esc(title)}</h2>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}</div>
        <button type="button" class="icon-btn" data-x="1" aria-label="Close">${ic('close', 'ic')}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `;
  $modal.classList.remove('hidden');
  document.body.classList.add('modal-open');
  const close = () => { $modal.classList.add('hidden'); $modal.innerHTML = ''; document.body.classList.remove('modal-open'); };
  $modal.querySelectorAll('[data-x]').forEach((el) => el.addEventListener('click', close));
  if (onMount) onMount($modal, close);
}

function openSafety(focusGroup = null) {
  const sorted = [...SAFETY_STANDARDS].sort((a, b) => !focusGroup ? 0 : (a.group === focusGroup ? -1 : a.group === 'general' ? 0 : 1) - (b.group === focusGroup ? -1 : b.group === 'general' ? 0 : 1));
  openSheet('Solo Lifting Safety Setup', 'Rack J-cups, safety pins & collars', `
    <div class="stack-sm">
      ${sorted.map((s) => {
        const hi = focusGroup && (s.group === focusGroup || s.group === 'general');
        return `<div class="info-box ${hi ? 'hi' : ''}">
          <div class="row-between"><span class="pill ${hi ? 'pill-cyan' : 'pill-muted'}">${esc(s.lift)}</span><strong>${esc(s.part)}</strong></div>
          <p>${esc(s.text)}</p>
        </div>`;
      }).join('')}
    </div>
  `);
}

function renderPlatesGraphic(targetKg) {
  const { barWeight, plates } = state.settings;
  const r = calcPlates(targetKg, barWeight, plates);
  const discCls = (p) => p >= 15 ? 'd-heavy' : p >= 5 ? 'd-mid' : p >= 3 ? 'd-3' : p >= 2 ? 'd-2' : 'd-1';
  const discs = r.perSide.length
    ? r.perSide.map((p) => `<div class="disc ${discCls(p)}">${fmtKg(p)}</div>`).join('')
    : `<span class="muted" style="font-size:0.72rem;padding:0 6px">Bar only</span>`;
  const counts = {};
  r.perSide.forEach((p) => { counts[p] = (counts[p] || 0) + 1; });
  const chips = Object.entries(counts).sort((a, b) => Number(b[0]) - Number(a[0])).map(([kg, n]) => `<span class="pill pill-cyan">${n} × ${fmtKg(kg)} kg</span>`).join('');
  const step = sortedPlates(plates).slice(-1)[0] * 2 || 2;

  return `
    <div class="card stack-sm" style="box-shadow:none">
      <div class="barbell">
        <div class="bar-side left">${discs}</div>
        <div class="bar-shaft"><span>${r.bar > 0 ? `${fmtKg(r.bar)} kg bar` : '0 kg custom bar'}</span></div>
        <div class="bar-side right">${discs}</div>
      </div>
      <div class="grid-2" style="text-align:center">
        <div><span class="micro">PER SIDE</span><strong class="num" style="font-size:1.25rem">${fmtKg(r.perSideTarget)} kg</strong></div>
        <div><span class="micro">LOADED TOTAL</span><strong class="num accent" style="font-size:1.25rem">${fmtKg(r.loaded)} kg</strong></div>
      </div>
      <div class="row-gap" style="justify-content:center;flex-wrap:wrap">${chips || '<span class="muted">No plates needed</span>'}</div>
      ${!r.exact && r.target > r.bar ? `<div class="notice">Closest symmetric loads with [${sortedPlates(plates).map(fmtKg).join(', ')}] kg plates: <strong>${fmtKg(r.loaded)} kg</strong> or <strong>${fmtKg(r.loaded + step)} kg</strong>.</div>` : ''}
    </div>
  `;
}

function openPlateCalc(initialKg = '12') {
  const start = initialKg && Number(initialKg) > 0 ? String(initialKg) : '12';
  openSheet('Plate Calculator', 'Plates to load on each side of the bar', `
    <div class="stack-md">
      <div class="stack-xs">
        <label class="field-label" for="pc-in">Target Total Weight (kg)</label>
        <input id="pc-in" class="big-in" type="text" size="1" inputmode="decimal" value="${esc(start)}" autocomplete="off"/>
        <div class="row-between">
          <span class="muted">Bar: ${fmtKg(state.settings.barWeight)} kg · Plates: ${sortedPlates(state.settings.plates).join('/')} kg</span>
          <button type="button" class="btn btn-ghost btn-xs accent" id="pc-cfg">Configure</button>
        </div>
      </div>
      <div id="pc-out">${renderPlatesGraphic(Number(start))}</div>
    </div>
  `, (root, close) => {
    const inp = root.querySelector('#pc-in');
    const out = root.querySelector('#pc-out');
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('input', () => {
      const n = parseFloat(inp.value.replace(',', '.'));
      out.innerHTML = renderPlatesGraphic(Number.isFinite(n) ? n : 0);
    });
    root.querySelector('#pc-cfg').addEventListener('click', () => { close(); goTab('settings'); });
  });
}

function openGuidelines() {
  openSheet('Program Guidelines', 'Warm-up protocol & double progression rules', `
    <div class="stack-md">
      <div class="stack-xs">
        <h3 class="h3">Warm-Up Protocol</h3>
        ${GUIDELINES.warmUp.map((g) => `<div class="info-box"><strong>${esc(g.title)}</strong><p>${esc(g.text)}</p></div>`).join('')}
      </div>
      <div class="stack-xs">
        <h3 class="h3">Double Progression</h3>
        ${GUIDELINES.progression.map((g) => `<div class="info-box"><strong>${esc(g.title)}</strong><p>${esc(g.text)}</p></div>`).join('')}
      </div>
    </div>
  `);
}

function openInstallSheet() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isInApp = /FBAN|FBAV|Instagram|Line|MicroMessenger|Twitter|GSA/i.test(ua);

  openSheet('Install on Your Phone', 'Full-screen offline gym companion', `
    <div class="stack-sm">
      ${isInApp ? `<div class="notice">You're in an in-app browser. Tap the menu and choose <strong>Open in Safari</strong> (iPhone) or <strong>Open in Chrome</strong> (Android) first.</div>` : ''}
      ${state.installEvent ? `<button type="button" class="btn btn-primary btn-lg btn-full" id="m-inst-btn">Install Crystal Lift Now</button>` : ''}
      <div class="info-box ${isIOS ? 'hi' : ''}">
        <div class="row-between"><span class="pill ${isIOS ? 'pill-cyan' : 'pill-muted'}">iPhone / iPad</span><strong>Safari</strong></div>
        <ol>
          <li>Open this page in <strong>Safari</strong>.</li>
          <li>Tap the <strong>Share</strong> icon (square with <strong>↑</strong> arrow) at the bottom.</li>
          <li>Scroll down and tap <strong>Add to Home Screen → Add</strong>.</li>
        </ol>
      </div>
      <div class="info-box ${isAndroid ? 'hi' : ''}">
        <div class="row-between"><span class="pill ${isAndroid ? 'pill-cyan' : 'pill-muted'}">Android</span><strong>Google Chrome</strong></div>
        <ol>
          <li>Open this <code>https://</code> page in <strong>Chrome</strong>.</li>
          <li>Tap the <strong>⋮</strong> menu in the top-right corner.</li>
          <li>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>).</li>
        </ol>
      </div>
      <div class="info-box">
        <strong>PWA Check</strong>
        <p>HTTPS: <strong>${window.isSecureContext ? 'OK' : 'No'}</strong> · Offline: <strong>${state.swActive ? 'Ready' : 'Loading'}</strong> · Mode: <strong>${isStandalone() ? 'Installed' : 'Browser'}</strong></p>
      </div>
    </div>
  `, (root, close) => {
    root.querySelector('#m-inst-btn')?.addEventListener('click', async () => { await triggerInstall(); close(); });
  });
}

async function triggerInstall() {
  if (state.installEvent) {
    try {
      state.installEvent.prompt();
      const res = await state.installEvent.userChoice;
      if (res?.outcome === 'accepted') toast('Installing Crystal Lift...', 'ok');
      state.installEvent = null;
      render();
      return;
    } catch {}
  }
  openInstallSheet();
}

/* ==========================================================================
   8. VIEW RENDERERS (HOME · WORKOUT · PROGRESS · SETTINGS)
   ========================================================================== */

function renderLiftPreviewRow(ex) {
  const latest = latestLiftLog(state.sessions, ex.id);
  const prog = evalProgression(ex, latest?.log, state.settings);
  const badge = prog.status === 'up'
    ? `<span class="pill pill-green">↑ ${fmtKg(prog.weight)} kg</span>`
    : prog.status === 'build'
    ? `<span class="pill pill-muted">${fmtKg(prog.weight)} kg</span>`
    : `<span class="pill pill-muted">${ex.sets}×${ex.repMin}–${ex.repMax}</span>`;

  return `
    <div class="lift-row">
      <span class="lift-idx">${ex.order}</span>
      <div class="lift-info">
        <a href="${ytUrl(ex)}" target="_blank" rel="noopener noreferrer" class="yt-link" title="Watch ${esc(ex.name)} videos on YouTube">
          <span>${esc(ex.name)}</span>${ic('yt', 'ic-yt')}
        </a>
        <span class="lift-meta">${esc(ex.focus)} · Rest ${esc(ex.restLabel)}</span>
      </div>
      ${badge}
    </div>
  `;
}

function renderHome() {
  const next = nextWorkoutInfo(state.sessions);
  const mainW = WORKOUTS[next.nextId];
  const altW = WORKOUTS[next.nextId === 'A' ? 'B' : 'A'];
  const totReps = state.sessions.reduce((a, s) => a + sessMetrics(s).reps, 0);
  const totVol = state.sessions.reduce((a, s) => a + sessMetrics(s).vol, 0);
  const actM = state.active ? sessMetrics(state.active) : null;
  const pillCls = next.status === 'optimal' ? 'pill-green' : next.status === 'recover' ? 'pill-amber' : 'pill-cyan';

  $main.innerHTML = `
    <div class="view">
      <header class="row-between">
        <div>
          <span class="eyebrow">2-DAY COMPOUND COMPANION</span>
          <h1 class="h1">Crystal Lift</h1>
        </div>
        <div class="row-gap">
          ${!isStandalone() ? `<button type="button" class="btn btn-secondary btn-xs" id="h-inst">${state.installEvent ? 'Install App' : 'Install'}</button>` : ''}
          <button type="button" class="icon-btn" id="h-ref" aria-label="Program Guidelines">${ic('info', 'ic')}</button>
          <button type="button" class="icon-btn" id="h-theme" aria-label="Toggle Theme">${ic(state.settings.theme === 'dark' ? 'sun' : 'moon', 'ic')}</button>
        </div>
      </header>

      ${state.active ? `
        <section class="resume-card">
          <div class="row-between">
            <span class="live-tag"><span class="pulse-dot"></span>IN PROGRESS</span>
            <span class="num muted">${actM.done}/12 sets</span>
          </div>
          <div class="row-between">
            <div>
              <h2 class="h3">${esc(WORKOUTS[state.active.workoutId].name)} · Week ${state.active.week}</h2>
              <p class="muted">${esc(WORKOUTS[state.active.workoutId].tag)}</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="h-resume">Resume →</button>
          </div>
        </section>
      ` : ''}

      <section class="hero">
        <div><span class="pill ${pillCls}">${esc(next.text)}</span></div>
        <div class="row-between" style="align-items:flex-start">
          <div>
            <span class="micro">UP NEXT · ${mainW.day.toUpperCase()}</span>
            <h2 class="h2" style="margin:2px 0 3px">${esc(mainW.name)}</h2>
            <p class="muted">${esc(mainW.headline)}</p>
          </div>
          <div class="letter-badge">${mainW.id}</div>
        </div>
        <div class="stack-xs">${mainW.exercises.map(renderLiftPreviewRow).join('')}</div>
        <div class="stack-xs">
          <button type="button" class="btn btn-primary btn-lg btn-full" data-start="${mainW.id}">
            ${state.active?.workoutId === mainW.id ? `Continue ${mainW.name}` : `Start ${mainW.name}`}
          </button>
          <button type="button" class="btn btn-ghost btn-sm btn-full" id="h-toggle-alt">
            ${state.ui.altOpen ? `Hide ${altW.name}` : `View or start ${altW.name} (${altW.tag})`}
          </button>
        </div>
        ${state.ui.altOpen ? `
          <div class="stack-xs" style="padding-top:8px;border-top:1px solid var(--border)">
            ${altW.exercises.map(renderLiftPreviewRow).join('')}
            <button type="button" class="btn btn-secondary btn-full" data-start="${altW.id}">Start ${altW.name} Instead</button>
          </div>
        ` : ''}
      </section>

      <section class="grid-3">
        <div class="kpi"><span class="micro">SESSIONS</span><strong class="num">${state.sessions.length}</strong><span class="sub">2 days / wk</span></div>
        <div class="kpi"><span class="micro">WORKING REPS</span><strong class="num">${totReps.toLocaleString()}</strong><span class="sub">12 sets / day</span></div>
        <div class="kpi"><span class="micro">VOLUME</span><strong class="num">${fmtKg(Math.round(totVol))} <small>kg</small></strong><span class="sub">~40–45 min</span></div>
      </section>

      <section class="grid-2">
        <button type="button" class="tile" id="h-safety">
          <span class="tile-ic">${ic('shield', 'ic')}</span>
          <span class="tile-copy"><strong>Solo Safety</strong><span>J-cups, pins & collars</span></span>
        </button>
        <button type="button" class="tile" id="h-plates">
          <span class="tile-ic">${ic('disc', 'ic')}</span>
          <span class="tile-copy"><strong>Plate Calc</strong><span>${fmtKg(state.settings.barWeight)} kg bar · ${sortedPlates(state.settings.plates).join('/')} kg</span></span>
        </button>
      </section>
    </div>
  `;

  $main.querySelector('#h-inst')?.addEventListener('click', triggerInstall);
  $main.querySelector('#h-ref')?.addEventListener('click', openGuidelines);
  $main.querySelector('#h-theme')?.addEventListener('click', () => updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' }));
  $main.querySelector('#h-resume')?.addEventListener('click', () => goTab('workout'));
  $main.querySelector('#h-safety')?.addEventListener('click', () => openSafety(null));
  $main.querySelector('#h-plates')?.addEventListener('click', () => openPlateCalc('12'));
  $main.querySelector('#h-toggle-alt')?.addEventListener('click', () => { state.ui.altOpen = !state.ui.altOpen; render(); });
  $main.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => startWorkout(b.dataset.start)));
}

function renderWorkoutComplete(session) {
  const w = WORKOUTS[session.workoutId];
  const m = sessMetrics(session);
  $main.innerHTML = `
    <div class="view" style="text-align:center">
      <div class="stack-xs" style="align-items:center;padding-top:10px">
        <div class="complete-burst">${ic('check', 'ic')}</div>
        <span class="eyebrow">SESSION SAVED ON DEVICE</span>
        <h1 class="h1">${esc(w.name)} Complete!</h1>
        <p class="muted">Week ${session.week} · ${esc(session.date)}${session.overallRir ? ` · Overall ${esc(session.overallRir)} RIR` : ''}</p>
      </div>
      <section class="grid-3">
        <div class="kpi"><span class="micro">SETS</span><strong class="num">${m.done}/12</strong></div>
        <div class="kpi"><span class="micro">REPS</span><strong class="num">${m.reps}</strong></div>
        <div class="kpi"><span class="micro">VOLUME</span><strong class="num">${fmtKg(m.vol)} <small>kg</small></strong></div>
      </section>
      <section class="card stack-xs" style="text-align:left">
        <h3 class="h3">Breakdown</h3>
        ${session.exercises.map((ex) => {
          const em = exMetrics(ex);
          const line = ex.sets.filter((s) => s.completed).map((s) => `${fmtKg(s.weightKg)}×${s.reps}`).join(' · ');
          return `<div class="summary-row">
            <div><strong>${esc(ex.name)}</strong><div class="muted num">${line || 'No sets logged'}</div></div>
            <strong class="num accent">${fmtKg(em.vol)} kg</strong>
          </div>`;
        }).join('')}
      </section>
      <div class="stack-xs">
        <button type="button" class="btn btn-primary btn-lg btn-full" id="c-prog">View Progress & Volume</button>
        <button type="button" class="btn btn-ghost btn-full" id="c-home">Back to Today</button>
      </div>
    </div>
  `;
  $main.querySelector('#c-prog').addEventListener('click', () => { state.summary = null; goTab('progress'); });
  $main.querySelector('#c-home').addEventListener('click', () => { state.summary = null; goTab('home'); });
}

function renderWorkout() {
  clearTimers();
  if (!state.active && state.summary) { renderWorkoutComplete(state.summary); return; }

  // Workout Launcher (All 6 exercises linked to YouTube)
  if (!state.active) {
    $main.innerHTML = `
      <div class="view">
        <header><span class="eyebrow">CHOOSE SESSION</span><h1 class="h1">Start Workout</h1></header>
        ${['A', 'B'].map((wid) => {
          const w = WORKOUTS[wid];
          return `
            <section class="card stack-md">
              <div class="row-between" style="align-items:flex-start">
                <div>
                  <span class="micro">${w.day.toUpperCase()} · 12 WORKING SETS</span>
                  <h2 class="h2" style="margin:2px 0 3px">${esc(w.name)}</h2>
                  <p class="muted">${esc(w.headline)}</p>
                </div>
                <div class="letter-badge">${wid}</div>
              </div>
              <div class="stack-xs">${w.exercises.map(renderLiftPreviewRow).join('')}</div>
              <button type="button" class="btn btn-primary btn-full" data-start="${wid}">Start ${w.name}</button>
            </section>
          `;
        }).join('')}
      </div>
    `;
    $main.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', () => startWorkout(b.dataset.start)));
    return;
  }

  // Live Active Workout
  const act = state.active;
  const wDef = WORKOUTS[act.workoutId];
  const idx = Math.min(Math.max(0, act.activeIdx || 0), act.exercises.length - 1);
  const exDraft = act.exercises[idx];
  const exDef = exById(exDraft.exerciseId);
  const latest = latestLiftLog(state.sessions, exDef.id);
  const prog = evalProgression(exDef, latest?.log, state.settings);
  const em = exMetrics(exDraft);
  const sm = sessMetrics(act);

  const allExDone = exDraft.sets.every((s) => s.completed);
  const isLast = idx === act.exercises.length - 1;
  const allSessDone = act.exercises.every((e) => e.sets.every((s) => s.completed));
  const nextDef = !isLast ? exById(act.exercises[idx + 1].exerciseId) : null;
  const liveProg = allExDone ? evalProgression(exDef, exDraft, state.settings) : null;

  const w1 = parseFloat(String(exDraft.sets[0]?.weightKg || '').replace(',', '.'));
  const warmups = buildWarmups(exDef, Number.isFinite(w1) ? w1 : 0, state.settings);
  const elapsedSec = Math.max(0, Math.floor((Date.now() - new Date(act.startedAt).getTime()) / 1000));

  const renderWarmupRows = (list) => list.map((wu) => {
    const on = Boolean(exDraft.wuChecks?.[wu.id]);
    return `<button type="button" class="wu-item ${on ? 'checked' : ''}" data-wu="${wu.id}">
      <span class="wu-box">${on ? '✓' : ''}</span>
      <span><strong>${esc(wu.label)}</strong><small>${esc(wu.reps)} · ${esc(wu.note)}</small></span>
    </button>`;
  }).join('');

  $main.innerHTML = `
    <div class="view" style="gap:14px">
      <header class="row-between">
        <div>
          <span class="eyebrow">${esc(wDef.name.toUpperCase())} · WEEK ${act.week}</span>
          <div class="muted num"><span id="sess-clock">${fmtClock(elapsedSec)}</span> · ${sm.done}/12 sets · ${fmtKg(sm.vol)} kg</div>
        </div>
        <div class="row-gap">
          <button type="button" class="btn btn-ghost btn-xs danger" id="w-cancel">Cancel</button>
          <button type="button" class="btn btn-secondary btn-xs" id="w-finish">Finish</button>
        </div>
      </header>

      <div class="stepper" role="tablist">
        ${act.exercises.map((e, i) => {
          const d = exById(e.exerciseId);
          const c = e.sets.filter((s) => s.completed).length;
          const done = c === e.sets.length;
          return `<button type="button" class="step-btn ${i === idx ? 'active' : ''} ${done ? 'done' : ''}" data-ex="${i}">
            <span class="step-dot">${done ? '✓' : i + 1}</span>
            <span class="step-meta"><strong>${esc(d.shortName)}</strong><small class="num">${c}/${e.sets.length}</small></span>
          </button>`;
        }).join('')}
      </div>

      <section class="card stack-sm">
        <div class="row-between">
          <span class="pill pill-cyan">${esc(exDef.pattern)}</span>
          <a href="${ytUrl(exDef)}" target="_blank" rel="noopener noreferrer" class="yt-pill" title="Search ${esc(exDef.name)} on YouTube">
            ${ic('yt', 'ic-yt')} Form Video
          </a>
        </div>
        <div>
          <h1 class="h2">
            <a href="${ytUrl(exDef)}" target="_blank" rel="noopener noreferrer" class="yt-link" style="font-size:inherit;font-weight:inherit">
              <span>${esc(exDef.name)}</span>
            </a>
          </h1>
          <p class="muted" style="margin-top:2px">${esc(exDef.focus)}</p>
        </div>
        <div class="spec-line">
          <span><strong>${exDef.sets}</strong> sets</span>
          <span><strong>${exDef.repMin}–${exDef.repMax}</strong> reps</span>
          <span><strong>${esc(exDef.targetRir)}</strong></span>
          <span>Rest <strong>${esc(exDef.restLabel)}</strong></span>
        </div>
        <div class="coach-bar ${prog.ready ? 'level-up' : ''}">
          <span class="tag">${esc(prog.badge)}</span>
          <p>${esc(prog.msg)}</p>
        </div>
        <div class="tool-strip">
          <button type="button" class="tool-chip ${exDef.safety !== 'general' ? 'hi' : ''}" id="w-safety">${ic('shield')} Safety</button>
          <button type="button" class="tool-chip" id="w-plates">${ic('disc')} Plate Calc</button>
          <button type="button" class="tool-chip" id="w-rest">${ic('timer')} Rest</button>
        </div>
      </section>

      <section class="warmup-box ${exDraft.warmUpOpen ? 'open' : ''}">
        <button type="button" class="warmup-toggle" id="w-wu-btn" aria-expanded="${Boolean(exDraft.warmUpOpen)}">
          <span>
            <strong style="display:block;font-size:0.86rem">Warm-Up (${warmups.length} ${warmups.length === 1 ? 'feeler set' : 'ramp-up sets'})</strong>
            <small class="muted" style="font-size:0.73rem">Optional · auto-scaled from Set 1 weight</small>
          </span>
          ${ic('chevron', 'ic chev')}
        </button>
        <div class="warmup-list" id="w-wu-list">${renderWarmupRows(warmups)}</div>
      </section>

      <section class="card" style="padding:14px 12px">
        <div class="sets-head"><span>SET / PREV</span><span>WEIGHT (KG)</span><span>REPS</span><span>DONE</span></div>
        <div class="stack-xs">
          ${exDraft.sets.map((st, sIdx) => {
            const prev = latest?.log?.sets?.[sIdx];
            const prevTxt = prev?.completed ? `${fmtKg(prev.weightKg)}×${prev.reps}` : '—';
            return `<div class="set-row ${st.completed ? 'done' : ''}">
              <div class="set-id"><strong>${st.setNumber}</strong><small class="num">${prevTxt}</small></div>
              <input type="text" size="1" inputmode="decimal" class="num-in w-in" data-si="${sIdx}" data-f="weightKg" value="${esc(st.weightKg)}" placeholder="kg" aria-label="Set ${st.setNumber} weight kg" autocomplete="off"/>
              <input type="text" size="1" inputmode="numeric" class="num-in r-in" data-si="${sIdx}" data-f="reps" value="${esc(st.reps)}" placeholder="${exDef.repMin}–${exDef.repMax}" aria-label="Set ${st.setNumber} reps" autocomplete="off"/>
              <button type="button" class="check-btn ${st.completed ? 'done' : ''}" data-chk="${sIdx}" aria-label="Complete set ${st.setNumber}" aria-pressed="${st.completed}">${ic('check', 'ic')}</button>
            </div>`;
          }).join('')}
        </div>

        <div class="rir-footer">
          <div class="rir-bar">
            <span class="micro">OVERALL WORKOUT RIR</span>
            <div class="rir-chips">
              ${RIR_CHOICES.map((opt) => `<button type="button" class="rir-chip ${act.overallRir === opt ? 'on' : ''}" data-rir="${opt}">${opt}</button>`).join('')}
            </div>
          </div>
          <input type="text" id="w-note" class="text-in" value="${esc(exDraft.notes || '')}" placeholder="Note for ${esc(exDef.shortName)} (form cues, bar speed)..." autocomplete="off"/>
        </div>
      </section>

      ${allExDone && !isLast ? `
        <section class="transition-box">
          <div class="row-between">
            <span class="pill pill-green">✓ ${esc(exDef.shortName)} Complete</span>
            <span class="muted num">${em.reps} reps · ${fmtKg(em.vol)} kg</span>
          </div>
          <p style="margin:0;font-size:0.86rem">
            ${liveProg?.ready
              ? `<strong>Double Progression unlocked!</strong> All ${exDef.sets} sets hit ${exDef.repMax}+ reps — add +${fmtKg(liveProg.jump)} kg next session.`
              : `All ${exDef.sets} working sets logged. Up next: <strong>${esc(nextDef.name)}</strong>.`}
          </p>
          <button type="button" class="btn btn-primary btn-full" id="w-next">Next: ${esc(nextDef.shortName)} →</button>
          ${state.settings.autoAdvanceSec > 0 && act._justDone === idx ? `
            <div class="auto-bar"><div class="auto-bar-fill" id="auto-fill" style="width:100%"></div></div>
            <button type="button" class="btn btn-ghost btn-xs" id="w-stay">Auto-advancing in <span id="auto-s">${state.settings.autoAdvanceSec}</span>s (tap to stay)</button>
          ` : ''}
        </section>
      ` : ''}

      ${(allExDone && isLast) || allSessDone ? `
        <section class="transition-box">
          <div class="row-between">
            <span class="pill pill-green">★ All 3 Lifts Complete!</span>
            <span class="num">${sm.reps} reps · ${fmtKg(sm.vol)} kg</span>
          </div>
          <p style="margin:0;font-size:0.86rem">Awesome session, Crystal. Save your workout to update your progress & history.</p>
          <button type="button" class="btn btn-primary btn-lg btn-full" id="w-complete">Complete Workout & Save</button>
        </section>
      ` : ''}
    </div>
  `;

  // Live session elapsed timer (DOM-only update, never touches inputs)
  const $clock = $main.querySelector('#sess-clock');
  sessionClockId = setInterval(() => {
    if ($clock && state.active) {
      $clock.textContent = fmtClock(Math.max(0, Math.floor((Date.now() - new Date(state.active.startedAt).getTime()) / 1000)));
    }
  }, 1000);

  // Bind controls
  $main.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => {
    clearTimers();
    act.activeIdx = Number(b.dataset.ex);
    delete act._justDone;
    writeLS(STORE_KEYS.active, act);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  $main.querySelector('#w-cancel').addEventListener('click', () => {
    if (!window.confirm('Discard this in-progress workout?')) return;
    clearTimers(); timer.stop(); timer.releaseScreen();
    state.active = null; writeLS(STORE_KEYS.active, null);
    toast('Workout discarded.'); goTab('home');
  });

  const finishNow = () => {
    const anyDone = act.exercises.some((e) => e.sets.some((s) => s.completed && Number(s.reps) > 0));
    if (!anyDone) { toast('Complete at least one working set first.', 'warn'); return; }
    clearTimers(); timer.stop(); timer.releaseScreen();
    const doneSess = { ...act, completedAt: new Date().toISOString() };
    delete doneSess.activeIdx; delete doneSess._justDone;
    state.sessions.unshift(doneSess);
    writeLS(STORE_KEYS.sessions, state.sessions);
    state.active = null; writeLS(STORE_KEYS.active, null);
    state.summary = doneSess;
    toast('Workout saved!', 'ok');
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  $main.querySelector('#w-finish').addEventListener('click', finishNow);
  $main.querySelector('#w-complete')?.addEventListener('click', finishNow);
  $main.querySelector('#w-safety').addEventListener('click', () => openSafety(exDef.safety));
  $main.querySelector('#w-plates').addEventListener('click', () => openPlateCalc($main.querySelector('.w-in[data-si="0"]')?.value || '12'));
  $main.querySelector('#w-rest').addEventListener('click', () => timer.start(exDef.restMin, exDef.restMax));

  $main.querySelector('#w-wu-btn').addEventListener('click', () => {
    exDraft.warmUpOpen = !exDraft.warmUpOpen;
    writeLS(STORE_KEYS.active, act);
    render();
  });

  const bindWu = () => $main.querySelectorAll('[data-wu]').forEach((b) => b.addEventListener('click', () => {
    exDraft.wuChecks = exDraft.wuChecks || {};
    exDraft.wuChecks[b.dataset.wu] = !exDraft.wuChecks[b.dataset.wu];
    writeLS(STORE_KEYS.active, act);
    render();
  }));
  bindWu();

  // Direct numeric inputs (no re-render while typing so mobile keypad stays smooth)
  $main.querySelectorAll('.num-in').forEach((inp) => {
    inp.addEventListener('focus', () => {
      if (autoAdvId) { clearInterval(autoAdvId); autoAdvId = null; }
      setTimeout(() => { try { inp.select(); } catch {} }, 0);
    });
    inp.addEventListener('input', () => {
      const si = Number(inp.dataset.si), f = inp.dataset.f;
      const clean = f === 'weightKg' ? inp.value.replace(',', '.').replace(/[^0-9.]/g, '') : inp.value.replace(/[^0-9]/g, '');
      if (clean !== inp.value) inp.value = clean;
      const prevW = exDraft.sets[si].weightKg;
      exDraft.sets[si][f] = clean;

      // Carry Set 1 weight forward to uncompleted Sets 2–4
      if (f === 'weightKg' && si === 0) {
        for (let i = 1; i < exDraft.sets.length; i++) {
          if (!exDraft.sets[i].completed && (exDraft.sets[i].weightKg === '' || exDraft.sets[i].weightKg === prevW)) {
            exDraft.sets[i].weightKg = clean;
            const other = $main.querySelector(`.w-in[data-si="${i}"]`);
            if (other && document.activeElement !== other) other.value = clean;
          }
        }
        const n = parseFloat(clean);
        const wuList = $main.querySelector('#w-wu-list');
        if (wuList) { wuList.innerHTML = renderWarmupRows(buildWarmups(exDef, Number.isFinite(n) ? n : 0, state.settings)); bindWu(); }
      }
      writeLS(STORE_KEYS.active, act);
    });
  });

  // Set complete buttons
  $main.querySelectorAll('[data-chk]').forEach((b) => b.addEventListener('click', () => {
    if (autoAdvId) { clearInterval(autoAdvId); autoAdvId = null; }
    timer.unlock();
    const st = exDraft.sets[Number(b.dataset.chk)];
    if (!st.completed) {
      if (!st.reps || Number(st.reps) <= 0) st.reps = String(exDef.repMin);
      if (st.weightKg === '' || st.weightKg == null) st.weightKg = String(state.settings.barWeight ?? 0);
      st.completed = true;
      const allNow = exDraft.sets.every((s) => s.completed);
      if (allNow) {
        act._justDone = idx;
        if (isLast) timer.stop();
        else timer.start(exDef.restMin, exDef.restMax);
      } else {
        delete act._justDone;
        timer.start(exDef.restMin, exDef.restMax);
      }
    } else {
      st.completed = false;
      delete act._justDone;
    }
    writeLS(STORE_KEYS.active, act);
    render();
  }));

  // Overall Workout RIR chips
  $main.querySelectorAll('[data-rir]').forEach((b) => b.addEventListener('click', () => {
    if (autoAdvId) { clearInterval(autoAdvId); autoAdvId = null; }
    act.overallRir = act.overallRir === b.dataset.rir ? '' : b.dataset.rir;
    writeLS(STORE_KEYS.active, act);
    render();
  }));

  // Notes input
  const $note = $main.querySelector('#w-note');
  $note.addEventListener('focus', () => { if (autoAdvId) { clearInterval(autoAdvId); autoAdvId = null; } });
  $note.addEventListener('input', () => { exDraft.notes = $note.value; writeLS(STORE_KEYS.active, act); });

  // Smart transition auto-advance
  $main.querySelector('#w-next')?.addEventListener('click', () => {
    clearTimers(); act.activeIdx = idx + 1; delete act._justDone; writeLS(STORE_KEYS.active, act); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  if (allExDone && !isLast && state.settings.autoAdvanceSec > 0 && act._justDone === idx) {
    const total = state.settings.autoAdvanceSec;
    let rem = total;
    const $s = $main.querySelector('#auto-s'), $fill = $main.querySelector('#auto-fill'), $stay = $main.querySelector('#w-stay');
    $stay?.addEventListener('click', () => { clearInterval(autoAdvId); autoAdvId = null; delete act._justDone; writeLS(STORE_KEYS.active, act); $stay.remove(); $fill?.parentElement?.remove(); });
    autoAdvId = setInterval(() => {
      rem -= 1;
      if ($s) $s.textContent = String(Math.max(0, rem));
      if ($fill) $fill.style.width = `${Math.max(0, (rem / total) * 100)}%`;
      if (rem <= 0) {
        clearTimers(); act.activeIdx = idx + 1; delete act._justDone; writeLS(STORE_KEYS.active, act); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 1000);
  }
}

function renderProgress() {
  const { progTab, liftId, metric, volMode } = state.ui;

  let body = '';
  if (progTab === 'strength') {
    const ex = exById(liftId);
    const pts = liftSeries(state.sessions, ex.id);
    const latest = latestLiftLog(state.sessions, ex.id);
    const prog = evalProgression(ex, latest?.log, state.settings);
    const prW = pts.reduce((a, p) => Math.max(a, p.top), 0);
    const prV = pts.reduce((a, p) => Math.max(a, p.vol), 0);
    const prE = pts.reduce((a, p) => Math.max(a, p.e1rm), 0);

    body = `
      <div class="scroller">
        ${ALL_EXERCISES.map((e) => `<button type="button" class="chip-tab ${e.id === ex.id ? 'active' : ''}" data-lift="${e.id}"><b>${e.workoutId}</b>${esc(e.shortName)}</button>`).join('')}
      </div>
      <div class="coach-bar ${prog.ready ? 'level-up' : ''}">
        <span class="tag">${esc(prog.badge)}</span><p>${esc(prog.msg)}</p>
      </div>
      <section class="grid-3">
        <div class="kpi"><span class="micro">BEST LOAD</span><strong class="num">${pts.length ? `${fmtKg(prW)} <small>kg</small>` : '—'}</strong></div>
        <div class="kpi"><span class="micro">BEST VOL</span><strong class="num">${pts.length ? `${fmtKg(prV)} <small>kg</small>` : '—'}</strong></div>
        <div class="kpi"><span class="micro">EST. 1RM</span><strong class="num">${pts.length ? `${fmtKg(prE)} <small>kg</small>` : '—'}</strong></div>
      </section>
      <section class="card stack-sm">
        <div class="row-between">
          <h3 class="h3">${esc(ex.shortName)}</h3>
          <div class="mini-seg">
            <button type="button" class="${metric === 'top' ? 'active' : ''}" data-m="top">Weight</button>
            <button type="button" class="${metric === 'vol' ? 'active' : ''}" data-m="vol">Volume</button>
            <button type="button" class="${metric === 'e1rm' ? 'active' : ''}" data-m="e1rm">e1RM</button>
          </div>
        </div>
        ${renderChartSvg(pts, metric)}
      </section>
      ${pts.length ? `
        <section class="card stack-xs">
          <h3 class="h3">Recent Logs</h3>
          ${[...pts].reverse().slice(0, 8).map((p) => `
            <div class="summary-row">
              <div>
                <strong style="font-size:0.86rem">Week ${p.week} · ${esc(p.date)}</strong>
                <div class="muted num">${p.sets.filter((s) => s.completed).map((s) => `${fmtKg(s.weightKg)}×${s.reps}`).join(' · ')}</div>
              </div>
              <div style="text-align:right">
                <strong class="num">${fmtKg(p.vol)} kg</strong>
                ${p.rir ? `<div><span class="pill pill-muted">${esc(p.rir)} RIR</span></div>` : ''}
              </div>
            </div>
          `).join('')}
        </section>
      ` : ''}
    `;
  } else if (progTab === 'volume') {
    const v = weeklyVolume(state.sessions);
    const plan = volMode === 'plan';
    body = `
      <div class="row-between">
        <div><h3 class="h3">Weekly Fractional Volume</h3><p class="muted">1.0 Direct / 0.5 Indirect sets</p></div>
        <div class="mini-seg">
          <button type="button" class="${!plan ? 'active' : ''}" data-vm="actual">Last 7d</button>
          <button type="button" class="${plan ? 'active' : ''}" data-vm="plan">Plan</button>
        </div>
      </div>
      <section class="grid-3">
        <div class="kpi"><span class="micro">DIRECT</span><strong class="num">${(plan ? 32 : v.direct).toFixed(1)}</strong><span class="sub">Target 32.0</span></div>
        <div class="kpi"><span class="micro">EFFECTIVE</span><strong class="num">${(plan ? 42 : v.effective).toFixed(1)}</strong><span class="sub">Target 42.0</span></div>
        <div class="kpi"><span class="micro">MIN DOSE+</span><strong class="num">${plan ? 8 : v.atMin}/8</strong><span class="sub">${plan ? 3 : v.sweet} sweet spot</span></div>
      </section>
      <section class="card">
        ${v.muscles.map((m) => {
          const val = plan ? m.planTotal : m.total;
          const d = plan ? m.planD : m.direct;
          const ind = plan ? m.planI : m.indirect;
          const tier = val >= 5 ? ['Sweet Spot (5–10)', 'pill-green', 'bar-sweet'] : val >= 4 ? ['Min Dose (≥4)', 'pill-cyan', 'bar-min'] : ['In Progress', 'pill-muted', 'bar-prog'];
          return `<div class="muscle-item">
            <div class="row-between" style="align-items:flex-start">
              <div><strong style="font-size:0.88rem">${esc(m.name)}</strong><div class="lift-meta">${esc(m.src)}</div></div>
              <div style="text-align:right;flex-shrink:0"><strong class="num">${val.toFixed(1)}</strong><div><span class="pill ${tier[1]}">${tier[0]}</span></div></div>
            </div>
            <div class="bar-track">
              <div class="bar-fill ${tier[2]}" style="width:${Math.min(100, val * 10)}%"></div>
              <span class="bar-mark" style="left:40%"></span>
              <span class="bar-mark" style="left:50%"></span>
            </div>
            <div class="row-between num lift-meta"><span>Direct ${d.toFixed(1)}</span><span>Indirect ${ind.toFixed(1)}</span><span>Plan ${m.planTotal.toFixed(1)}</span></div>
          </div>`;
        }).join('')}
      </section>
    `;
  } else {
    const sorted = [...state.sessions].sort((a, b) => new Date(b.completedAt || b.date) - new Date(a.completedAt || a.date));
    body = sorted.length ? sorted.map((s) => {
      const w = WORKOUTS[s.workoutId];
      const m = sessMetrics(s);
      return `<details class="hist-card">
        <summary>
          <div class="row-gap">
            <span class="letter-badge sm">${esc(s.workoutId)}</span>
            <div>
              <strong>${esc(w?.name || s.workoutId)} · Week ${s.week || 1}</strong>
              <div class="muted num">${esc(s.date)} · ${m.reps} reps · ${fmtKg(m.vol)} kg</div>
            </div>
          </div>
          ${s.overallRir ? `<span class="pill pill-cyan">${esc(s.overallRir)} RIR</span>` : `<span class="pill pill-muted">${m.done}/12</span>`}
        </summary>
        <div class="hist-body">
          ${(s.exercises || []).map((ex) => `
            <div style="font-size:0.85rem">
              <strong>${esc(ex.name)}</strong>
              <div class="num">${(ex.sets || []).filter((st) => st.completed).map((st) => `${fmtKg(st.weightKg)}×${st.reps}`).join(' · ') || 'No sets'}</div>
              ${ex.notes ? `<div class="muted">${esc(ex.notes)}</div>` : ''}
            </div>
          `).join('')}
          <div style="display:flex;justify-content:flex-end">
            <button type="button" class="btn btn-ghost btn-xs danger" data-del="${s.id}">Delete</button>
          </div>
        </div>
      </details>`;
    }).join('') : `<section class="card" style="text-align:center;padding:28px 16px"><h3 class="h3">No workouts logged yet</h3><p class="muted" style="margin-top:6px">Finish Workout A or B to see your history here.</p></section>`;
  }

  $main.innerHTML = `
    <div class="view" style="gap:15px">
      <header><span class="eyebrow">ANALYTICS & PROGRESSION</span><h1 class="h1">Progress</h1></header>
      <div class="seg" role="tablist">
        <button type="button" class="${progTab === 'strength' ? 'active' : ''}" data-pt="strength">Strength</button>
        <button type="button" class="${progTab === 'volume' ? 'active' : ''}" data-pt="volume">Volume</button>
        <button type="button" class="${progTab === 'history' ? 'active' : ''}" data-pt="history">History (${state.sessions.length})</button>
      </div>
      ${body}
    </div>
  `;

  $main.querySelectorAll('[data-pt]').forEach((b) => b.addEventListener('click', () => { state.ui.progTab = b.dataset.pt; render(); }));
  $main.querySelectorAll('[data-lift]').forEach((b) => b.addEventListener('click', () => { state.ui.liftId = b.dataset.lift; render(); }));
  $main.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { state.ui.metric = b.dataset.m; render(); }));
  $main.querySelectorAll('[data-vm]').forEach((b) => b.addEventListener('click', () => { state.ui.volMode = b.dataset.vm; render(); }));
  $main.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    if (!window.confirm('Delete this workout from history?')) return;
    state.sessions = state.sessions.filter((s) => s.id !== b.dataset.del);
    writeLS(STORE_KEYS.sessions, state.sessions);
    toast('Session deleted.'); render();
  }));
}

function renderSettings() {
  const s = state.settings;
  $main.innerHTML = `
    <div class="view">
      <header><span class="eyebrow">CONFIGURATION & BACKUP</span><h1 class="h1">Settings</h1></header>

      ${!isStandalone() ? `
        <section class="card stack-sm">
          <div class="row-between">
            <div><h2 class="h3">Install on Phone</h2><p class="muted">Full-screen offline Home Screen app.</p></div>
            <span class="pill ${state.installEvent ? 'pill-green' : 'pill-cyan'}">${state.installEvent ? '1-Tap Ready' : 'Guide'}</span>
          </div>
          <button type="button" class="btn btn-primary btn-full" id="s-inst">${state.installEvent ? 'Install Crystal Lift App' : 'How to Install on iPhone / Android'}</button>
        </section>
      ` : ''}

      <section class="card stack-sm">
        <div><h2 class="h3">Barbell & Plates</h2><p class="muted">Powers Plate Calculator, Warm-Up ramp, and load jumps.</p></div>
        <div class="grid-2">
          <div><label class="field-label" for="s-bar">Bar Weight (kg)</label><input id="s-bar" type="text" size="1" inputmode="decimal" class="text-in" value="${esc(s.barWeight)}"/></div>
          <div><label class="field-label" for="s-plates">Plates Per Side (kg)</label><input id="s-plates" type="text" size="1" class="text-in" value="${esc(sortedPlates(s.plates).join(', '))}"/></div>
        </div>
        <div class="tool-strip">
          <button type="button" class="tool-chip" data-pre="custom">0 kg + 1/2/3</button>
          <button type="button" class="tool-chip" data-pre="15">15 kg Bar</button>
          <button type="button" class="tool-chip" data-pre="20">20 kg Bar</button>
        </div>
        <button type="button" class="btn btn-secondary btn-full" id="s-save-eq">Save Barbell Setup</button>
      </section>

      <section class="card stack-xs">
        <h2 class="h3" style="margin-bottom:4px">Gym Experience</h2>
        <label class="toggle-row"><span><strong>Dark Gym Theme</strong><div class="muted">Toggle off for light ocean-teal</div></span><input type="checkbox" id="t-theme" class="switch" ${s.theme === 'dark' ? 'checked' : ''}/></label>
        <label class="toggle-row"><span><strong>Rest Timer Chimes</strong><div class="muted">Gentle at 2:00, firm at 3:00</div></span><input type="checkbox" id="t-sound" class="switch" ${s.soundEnabled ? 'checked' : ''}/></label>
        <label class="toggle-row"><span><strong>Haptic Vibration</strong><div class="muted">Vibrate on rest alerts</div></span><input type="checkbox" id="t-vibe" class="switch" ${s.vibrationEnabled ? 'checked' : ''}/></label>
        <label class="toggle-row"><span><strong>Auto-Advance After Set 4 (5s)</strong><div class="muted">Smooth countdown to next lift</div></span><input type="checkbox" id="t-adv" class="switch" ${s.autoAdvanceSec > 0 ? 'checked' : ''}/></label>
        <button type="button" class="btn btn-ghost btn-sm" id="s-chime">Test Rest Chime</button>
      </section>

      <section class="card stack-sm">
        <div><h2 class="h3">Backup & Data</h2><p class="muted">All workouts save automatically on this device.</p></div>
        <div class="grid-2">
          <button type="button" class="btn btn-secondary" id="s-csv">Export CSV</button>
          <button type="button" class="btn btn-secondary" id="s-json">Export JSON</button>
        </div>
        <label class="btn btn-ghost btn-sm btn-full" style="cursor:pointer">Import JSON Backup<input type="file" id="s-imp" accept="application/json" hidden/></label>
        <div class="divider"></div>
        <div class="grid-2">
          <button type="button" class="btn btn-ghost btn-xs" id="s-demo">Load Sample History</button>
          <button type="button" class="btn btn-ghost btn-xs danger" id="s-clear">Clear Local Data</button>
        </div>
      </section>
    </div>
  `;

  $main.querySelector('#s-inst')?.addEventListener('click', triggerInstall);
  $main.querySelectorAll('[data-pre]').forEach((b) => b.addEventListener('click', () => {
    const p = b.dataset.pre;
    $main.querySelector('#s-bar').value = p === 'custom' ? '0' : p;
    $main.querySelector('#s-plates').value = p === 'custom' ? '3, 2, 1' : '20, 15, 10, 5, 2.5, 1.25';
  }));
  $main.querySelector('#s-save-eq').addEventListener('click', () => {
    const bw = parseFloat($main.querySelector('#s-bar').value.replace(',', '.'));
    const pl = $main.querySelector('#s-plates').value.split(/[,;\s]+/).map(parseFloat).filter((n) => Number.isFinite(n) && n > 0);
    updateSettings({ barWeight: Number.isFinite(bw) && bw >= 0 ? bw : 0, plates: pl.length ? sortedPlates(pl) : [3, 2, 1] });
    toast('Barbell setup saved!', 'ok');
  });

  $main.querySelector('#t-theme').addEventListener('change', (e) => updateSettings({ theme: e.target.checked ? 'dark' : 'light' }));
  $main.querySelector('#t-sound').addEventListener('change', (e) => updateSettings({ soundEnabled: e.target.checked }));
  $main.querySelector('#t-vibe').addEventListener('change', (e) => updateSettings({ vibrationEnabled: e.target.checked }));
  $main.querySelector('#t-adv').addEventListener('change', (e) => updateSettings({ autoAdvanceSec: e.target.checked ? 5 : 0 }));
  $main.querySelector('#s-chime').addEventListener('click', () => { timer.chime('gentle'); setTimeout(() => timer.chime('firm'), 850); toast('Played 2:00 & 3:00 chimes.'); });

  const stamp = new Date().toISOString().slice(0, 10);
  $main.querySelector('#s-csv').addEventListener('click', () => { downloadFile(`crystal-lift-${stamp}.csv`, buildCsv(state.sessions), 'text/csv;charset=utf-8'); toast('Exported CSV!', 'ok'); });
  $main.querySelector('#s-json').addEventListener('click', () => { downloadFile(`crystal-lift-${stamp}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), settings: state.settings, sessions: state.sessions }, null, 2), 'application/json'); toast('Exported JSON backup!', 'ok'); });
  $main.querySelector('#s-imp').addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result));
        const list = Array.isArray(parsed) ? parsed : parsed.sessions;
        if (!Array.isArray(list)) return toast('Invalid backup file.', 'warn');
        state.sessions = list;
        writeLS(STORE_KEYS.sessions, list);
        if (parsed.settings) updateSettings(parsed.settings);
        else render();
        toast(`Restored ${list.length} sessions!`, 'ok');
      } catch { toast('Could not parse JSON file.', 'warn'); }
    };
    r.readAsText(f);
  });

  $main.querySelector('#s-demo').addEventListener('click', () => {
    const mk = (d) => new Date(Date.now() - d * 864e5);
    const sets = (w, arr) => arr.map((r, i) => ({ setNumber: i + 1, weightKg: String(w), reps: String(r), completed: true }));
    state.sessions = [
      { id: 'demo_1', workoutId: 'A', week: 1, date: mk(8).toISOString().slice(0, 10), completedAt: mk(8).toISOString(), overallRir: '2', exercises: [
        { exerciseId: 'back-squat', name: WORKOUTS.A.exercises[0].name, notes: 'Smooth depth', sets: sets(10, [8, 8, 8, 8]) },
        { exerciseId: 'bench-press', name: WORKOUTS.A.exercises[1].name, notes: 'Controlled pause', sets: sets(8, [10, 10, 9, 9]) },
        { exerciseId: 'wide-row', name: WORKOUTS.A.exercises[2].name, notes: 'Strong squeeze', sets: sets(8, [10, 10, 10, 9]) }
      ] },
      { id: 'demo_2', workoutId: 'B', week: 1, date: mk(5).toISOString().slice(0, 10), completedAt: mk(5).toISOString(), overallRir: '1–2', exercises: [
        { exerciseId: 'rdl', name: WORKOUTS.B.exercises[0].name, notes: 'Great hamstring stretch', sets: sets(10, [10, 10, 10, 10]) },
        { exerciseId: 'ohp', name: WORKOUTS.B.exercises[1].name, notes: 'Tight core', sets: sets(6, [10, 10, 9, 9]) },
        { exerciseId: 'yates-row', name: WORKOUTS.B.exercises[2].name, notes: 'Crisp pull to hips', sets: sets(8, [12, 12, 12, 12]) }
      ] },
      { id: 'demo_3', workoutId: 'A', week: 2, date: mk(2).toISOString().slice(0, 10), completedAt: mk(2).toISOString(), overallRir: '1', exercises: [
        { exerciseId: 'back-squat', name: WORKOUTS.A.exercises[0].name, notes: 'Hit 4×10 ceiling!', sets: sets(10, [10, 10, 10, 10]) },
        { exerciseId: 'bench-press', name: WORKOUTS.A.exercises[1].name, notes: 'Almost at 4×12', sets: sets(8, [12, 12, 11, 11]) },
        { exerciseId: 'wide-row', name: WORKOUTS.A.exercises[2].name, notes: 'Clean reps', sets: sets(8, [12, 12, 11, 10]) }
      ] }
    ];
    writeLS(STORE_KEYS.sessions, state.sessions);
    render();
    toast('Loaded 3 sample sessions!', 'ok');
  });

  $main.querySelector('#s-clear').addEventListener('click', () => {
    if (!window.confirm('Clear all locally saved workouts?')) return;
    timer.stop();
    state.sessions = []; state.active = null; state.summary = null;
    writeLS(STORE_KEYS.sessions, []); writeLS(STORE_KEYS.active, null);
    render();
    toast('Cleared local data.');
  });
}

/* ==========================================================================
   9. MAIN RENDER & BOOTSTRAP
   ========================================================================== */

function render() {
  document.querySelectorAll('#nav .nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
  $liveDot.classList.toggle('hidden', !state.active);

  if (state.tab === 'home') renderHome();
  else if (state.tab === 'workout') renderWorkout();
  else if (state.tab === 'progress') renderProgress();
  else renderSettings();
}

document.querySelectorAll('#nav .nav-btn').forEach((b) => b.addEventListener('click', () => goTab(b.dataset.tab)));

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installEvent = e; render(); });
window.addEventListener('appinstalled', () => { state.installEvent = null; toast('Crystal Lift installed!', 'ok'); render(); });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then((r) => { state.swActive = Boolean(r.active || r.installing || r.waiting); render(); })
      .catch(() => {});
  });
}

applyTheme();
render();
