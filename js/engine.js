// Pure workout domain calculations:
// Double Progression, Plate Calculator (custom 0 kg bar + 1/2/3 kg plates),
// Warm-Up Ramp Calculator, Volume & E1RM math, Weekly Fractional Volume

import { WORKOUTS, ALL_EXERCISES, MUSCLE_VOLUME_MAP, getExerciseById } from './program.js';

export function roundWeight(val, step = 1) {
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.round(val / step) * step;
}

export function formatKg(val) {
  if (val === '' || val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  const num = Number(val);
  return Number.isInteger(num) ? `${num}` : `${Number(num.toFixed(2))}`;
}

export function getSortedPlates(plates) {
  return [...(plates || [3, 2, 1])]
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => b - a);
}

/**
 * Computes the symmetric plates per side for a target total weight.
 * Defaults to Crystal's 0 kg custom bar + [3, 2, 1] kg plates per side.
 */
export function calculatePlates(targetTotalKg, barWeightKg = 0, availablePlates = [3, 2, 1]) {
  const target = Number(targetTotalKg);
  const bar = Number(barWeightKg) || 0;
  const sorted = getSortedPlates(availablePlates);

  if (!Number.isFinite(target) || target <= bar) {
    return {
      targetKg: Math.max(0, target || 0),
      barWeightKg: bar,
      perSideTarget: 0,
      platesPerSide: [],
      loadedTotalKg: bar,
      remainderKg: 0,
      exact: target === bar
    };
  }

  const perSideTarget = (target - bar) / 2;
  let remaining = perSideTarget;
  const platesPerSide = [];
  const EPS = 0.001;

  // Greedy loading (supports multiple pairs of each plate size)
  let safetyGuard = 0;
  while (remaining >= sorted[sorted.length - 1] - EPS && safetyGuard < 40) {
    safetyGuard++;
    let picked = false;
    for (const p of sorted) {
      if (p <= remaining + EPS) {
        platesPerSide.push(p);
        remaining = Math.max(0, remaining - p);
        picked = true;
        break;
      }
    }
    if (!picked) break;
  }

  const perSideActual = platesPerSide.reduce((sum, p) => sum + p, 0);
  const loadedTotalKg = Number((bar + perSideActual * 2).toFixed(2));
  const remainderKg = Number((target - loadedTotalKg).toFixed(2));

  return {
    targetKg: target,
    barWeightKg: bar,
    perSideTarget: Number(perSideTarget.toFixed(2)),
    platesPerSide,
    loadedTotalKg,
    remainderKg,
    exact: Math.abs(remainderKg) < 0.01
  };
}

/**
 * Generates warm-up ramp-up or feeler sets based on working weight and Crystal's bar/plate config.
 */
export function buildWarmupSets(exercise, workingWeightKg, settings) {
  const bar = Number(settings?.barWeight ?? 0);
  const plates = getSortedPlates(settings?.plates ?? [3, 2, 1]);
  const smallestPairStep = plates.length > 0 ? plates[plates.length - 1] * 2 : 2;
  const work = Number(workingWeightKg);
  const hasWeight = Number.isFinite(work) && work > bar;

  const snapLoad = (raw) => {
    if (!hasWeight) return null;
    if (raw <= bar) return bar;
    const snapped = bar + Math.round((raw - bar) / smallestPairStep) * smallestPairStep;
    return Math.max(bar, Math.min(work, Number(snapped.toFixed(2))));
  };

  if (exercise.warmUpType === 'ramp') {
    const w50 = hasWeight ? snapLoad(work * 0.5) : null;
    const w75 = hasWeight ? snapLoad(work * 0.75) : null;
    const sets = [
      {
        id: 'wu-1',
        label: bar > 0 ? `Empty bar (${formatKg(bar)} kg)` : 'Empty bar (0 kg)',
        weightKg: bar,
        reps: '8–10 reps',
        note: 'Groove pattern & rack height'
      },
      {
        id: 'wu-2',
        label: w50 !== null ? `${formatKg(w50)} kg (~50%)` : '~50% working weight',
        weightKg: w50,
        reps: '5 reps',
        note: 'Controlled tempo'
      },
      {
        id: 'wu-3',
        label: w75 !== null ? `${formatKg(w75)} kg (~75%)` : '~75% working weight',
        weightKg: w75,
        reps: '2–3 reps',
        note: 'Prime CNS, no fatigue'
      }
    ];
    return sets;
  }

  const wFeeler = hasWeight ? snapLoad(work * 0.5) : null;
  return [
    {
      id: 'wu-1',
      label: wFeeler !== null ? `${formatKg(wFeeler)} kg (~50% feeler)` : 'Light feeler set (~50%)',
      weightKg: wFeeler,
      reps: '6–8 reps',
      note: 'Check grip & joint feel'
    }
  ];
}

/**
 * Computes set & exercise metrics (working reps, volume, top weight, estimated 1RM via Epley)
 */
export function computeExerciseMetrics(exerciseLog) {
  const validSets = (exerciseLog?.sets || []).filter(
    (s) => s.completed && Number(s.reps) > 0
  );
  const totalReps = validSets.reduce((sum, s) => sum + Number(s.reps || 0), 0);
  const totalVolume = validSets.reduce(
    (sum, s) => sum + Number(s.weightKg || 0) * Number(s.reps || 0),
    0
  );
  const topWeight = validSets.reduce(
    (max, s) => Math.max(max, Number(s.weightKg || 0)),
    0
  );
  const bestE1RM = validSets.reduce((max, s) => {
    const w = Number(s.weightKg || 0);
    const r = Number(s.reps || 0);
    if (w <= 0 || r <= 0) return max;
    const e1rm = r === 1 ? w : w * (1 + r / 30);
    return Math.max(max, e1rm);
  }, 0);

  return {
    completedSets: validSets.length,
    totalReps,
    totalVolume: Number(totalVolume.toFixed(1)),
    topWeight: Number(topWeight.toFixed(2)),
    bestE1RM: Number(bestE1RM.toFixed(1))
  };
}

export function computeSessionMetrics(session) {
  let totalReps = 0;
  let totalVolume = 0;
  let totalCompletedSets = 0;

  for (const ex of session?.exercises || []) {
    const m = computeExerciseMetrics(ex);
    totalReps += m.totalReps;
    totalVolume += m.totalVolume;
    totalCompletedSets += m.completedSets;
  }

  return {
    totalReps,
    totalVolume: Number(totalVolume.toFixed(1)),
    totalCompletedSets
  };
}

/**
 * Evaluates Double Progression for a single completed exercise log.
 * Rule: Hit repMax across all 4 working sets -> suggest adding load next session & rebuilding from repMin.
 */
export function evaluateDoubleProgression(exerciseDef, exerciseLog, settings) {
  if (!exerciseDef) return null;
  const plates = getSortedPlates(settings?.plates ?? [3, 2, 1]);
  const smallestSymmetricJump = plates.length > 0 ? plates[plates.length - 1] * 2 : 2;
  // Upper: smallest symmetric jump (e.g. 2 kg with 1 kg plates); Lower: 2 kg or 4 kg (spreadsheet: 2.5–5 kg)
  const suggestedIncrement =
    exerciseDef.bodyRegion === 'lower'
      ? Math.max(smallestSymmetricJump, smallestSymmetricJump <= 2 ? 2 : smallestSymmetricJump)
      : smallestSymmetricJump;

  const altLowerIncrement =
    exerciseDef.bodyRegion === 'lower' ? smallestSymmetricJump * 2 : null;

  if (!exerciseLog || !exerciseLog.sets || exerciseLog.sets.length === 0) {
    return {
      status: 'first-time',
      readyToIncrease: false,
      suggestedWeight: '',
      suggestedReps: exerciseDef.repMin,
      incrementKg: suggestedIncrement,
      badge: 'Establish baseline',
      message: `Start light and find a weight where ${exerciseDef.repMin}–${exerciseDef.repMax} reps feels like ${exerciseDef.targetRir}.`
    };
  }

  const completedSets = exerciseLog.sets.filter((s) => s.completed && Number(s.reps) > 0);
  if (completedSets.length === 0) {
    return {
      status: 'first-time',
      readyToIncrease: false,
      suggestedWeight: '',
      suggestedReps: exerciseDef.repMin,
      incrementKg: suggestedIncrement,
      badge: 'Establish baseline',
      message: `Log all ${exerciseDef.workingSets} working sets to unlock Double Progression coaching.`
    };
  }

  const lastWorkingWeight = Math.max(...completedSets.map((s) => Number(s.weightKg || 0)));
  const allSetsDone = completedSets.length >= exerciseDef.workingSets;
  const allAtCeiling =
    allSetsDone && completedSets.every((s) => Number(s.reps) >= exerciseDef.repMax);

  if (allAtCeiling) {
    const nextWeight = Number((lastWorkingWeight + suggestedIncrement).toFixed(2));
    const lowerRangeHint =
      altLowerIncrement && altLowerIncrement !== suggestedIncrement
        ? ` (or +${formatKg(altLowerIncrement)} kg)`
        : '';
    return {
      status: 'increase',
      readyToIncrease: true,
      lastWeight: lastWorkingWeight,
      suggestedWeight: nextWeight,
      suggestedReps: exerciseDef.repMin,
      incrementKg: suggestedIncrement,
      badge: `Level Up: +${formatKg(suggestedIncrement)} kg`,
      message: `Hit ${exerciseDef.workingSets}×${exerciseDef.repMax} at ${formatKg(lastWorkingWeight)} kg! Move up to ${formatKg(nextWeight)} kg${lowerRangeHint} and rebuild from ${exerciseDef.repMin} reps.`
    };
  }

  const minReps = Math.min(...completedSets.map((s) => Number(s.reps || 0)));
  const maxReps = Math.max(...completedSets.map((s) => Number(s.reps || 0)));
  const targetNextReps = Math.min(exerciseDef.repMax, minReps + 1);

  return {
    status: 'build-reps',
    readyToIncrease: false,
    lastWeight: lastWorkingWeight,
    suggestedWeight: lastWorkingWeight,
    suggestedReps: targetNextReps,
    incrementKg: suggestedIncrement,
    badge: `Build reps at ${formatKg(lastWorkingWeight)} kg`,
    message: `Last time: ${minReps === maxReps ? `${minReps}` : `${minReps}–${maxReps}`} reps @ ${formatKg(lastWorkingWeight)} kg. Aim to push all 4 sets to ${exerciseDef.repMax} reps before adding weight.`
  };
}

/**
 * Finds the most recent completed exercise log for a given exerciseId across session history.
 */
export function getLatestExerciseLog(sessions, exerciseId) {
  const sorted = [...(sessions || [])].sort(
    (a, b) => new Date(b.completedAt || b.date).getTime() - new Date(a.completedAt || a.date).getTime()
  );
  for (const session of sorted) {
    const found = (session.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (found && found.sets?.some((s) => s.completed && Number(s.reps) > 0)) {
      return { session, exerciseLog: found };
    }
  }
  return null;
}

/**
 * Recommends which workout (A or B) is up next and evaluates the 48–72 hour spacing.
 */
export function getNextWorkoutRecommendation(sessions) {
  if (!sessions || sessions.length === 0) {
    return {
      nextWorkoutId: 'A',
      lastSession: null,
      hoursSinceLast: null,
      spacingStatus: 'ready',
      spacingText: 'Ready for Session 1 (Workout A)'
    };
  }

  const sorted = [...sessions].sort(
    (a, b) => new Date(b.completedAt || b.date).getTime() - new Date(a.completedAt || a.date).getTime()
  );
  const last = sorted[0];
  const nextWorkoutId = last.workoutId === 'A' ? 'B' : 'A';
  const lastTime = new Date(last.completedAt || last.date).getTime();
  const hoursSinceLast = Math.max(0, (Date.now() - lastTime) / (1000 * 60 * 60));

  let spacingStatus = 'ready';
  let spacingText = '';
  if (hoursSinceLast < 48) {
    spacingStatus = 'recovering';
    const remainingHrs = Math.ceil(48 - hoursSinceLast);
    spacingText = `${Math.floor(hoursSinceLast)}h since Workout ${last.workoutId} • Ideal recovery in ~${remainingHrs}h (48–72h spacing)`;
  } else if (hoursSinceLast <= 84) {
    spacingStatus = 'optimal';
    spacingText = `${Math.floor(hoursSinceLast)}h since Workout ${last.workoutId} • Optimal 48–72h window!`;
  } else {
    spacingStatus = 'overdue';
    const days = Math.floor(hoursSinceLast / 24);
    spacingText = `${days} days since Workout ${last.workoutId} • Ready to lift!`;
  }

  return {
    nextWorkoutId,
    lastSession: last,
    hoursSinceLast,
    spacingStatus,
    spacingText
  };
}

/**
 * Computes Weekly Fractional Volume (1.0 Direct / 0.5 Indirect) across the last 7 days
 * (and also exposes the planned full-week baseline so Crystal can see progress vs plan).
 */
export function computeWeeklyFractionalVolume(sessions, windowDays = 7) {
  const cutoff = Date.now() - windowDays * 24 * 60 * 60 * 1000;
  const recentSessions = (sessions || []).filter((s) => {
    const t = new Date(s.completedAt || s.date).getTime();
    return Number.isFinite(t) && t >= cutoff;
  });

  const completedSetsByExercise = {};
  for (const ex of ALL_EXERCISES) completedSetsByExercise[ex.id] = 0;

  for (const session of recentSessions) {
    for (const exLog of session.exercises || []) {
      const done = (exLog.sets || []).filter((st) => st.completed && Number(st.reps) > 0).length;
      if (completedSetsByExercise[exLog.exerciseId] !== undefined) {
        completedSetsByExercise[exLog.exerciseId] += done;
      }
    }
  }

  const muscles = MUSCLE_VOLUME_MAP.map((m) => {
    let direct = 0;
    let indirect = 0;
    for (const c of m.contributions) {
      const sets = completedSetsByExercise[c.exerciseId] || 0;
      if (c.weight >= 1.0) direct += sets * c.weight;
      else indirect += sets * c.weight;
    }
    const total = Number((direct + indirect).toFixed(1));
    const plannedTotal = Number((m.plannedDirect + m.plannedIndirect).toFixed(1));
    const tier =
      total >= 5 ? 'Sweet Spot (5–10)' : total >= 4 ? 'Min Effective Dose (≥4)' : 'In Progress';
    const plannedTier =
      plannedTotal >= 5 ? 'Sweet Spot (5–10)' : 'Min Effective Dose (≥4)';

    return {
      ...m,
      direct: Number(direct.toFixed(1)),
      indirect: Number(indirect.toFixed(1)),
      total,
      plannedTotal,
      tier,
      plannedTier
    };
  });

  const totalDirect = Number(muscles.reduce((s, m) => s + m.direct, 0).toFixed(1));
  const totalIndirect = Number(muscles.reduce((s, m) => s + m.indirect, 0).toFixed(1));
  const totalEffective = Number(muscles.reduce((s, m) => s + m.total, 0).toFixed(1));
  const atMinDoseCount = muscles.filter((m) => m.total >= 4).length;
  const sweetSpotCount = muscles.filter((m) => m.total >= 5).length;

  return {
    recentSessionCount: recentSessions.length,
    muscles,
    totalDirect,
    totalIndirect,
    totalEffective,
    atMinDoseCount,
    sweetSpotCount
  };
}

/**
 * Computes the next program week number (Week 1, Week 2, ...) for a workoutId
 */
export function inferWeekNumber(sessions, workoutId) {
  const countSameWorkout = (sessions || []).filter((s) => s.workoutId === workoutId).length;
  return countSameWorkout + 1;
}

export function formatExerciseRirSummary(exLog) {
  const perSet = (exLog?.sets || [])
    .filter((s) => s.completed)
    .map((s) => String(s.rir ?? '').trim());
  const hasPerSet = perSet.some((v) => v !== '');
  if (hasPerSet) {
    const filled = perSet.map((v) => v || '—');
    const uniqueFilled = [...new Set(filled.filter((v) => v !== '—'))];
    if (uniqueFilled.length === 1 && !filled.includes('—')) {
      return uniqueFilled[0];
    }
    return filled.join('/');
  }
  return String(exLog?.rir ?? '').trim();
}

/**
 * Builds chronological trend points for a single exercise across all completed sessions.
 */
export function getExerciseTrendSeries(sessions, exerciseId) {
  const sorted = [...(sessions || [])].sort(
    (a, b) => new Date(a.completedAt || a.date).getTime() - new Date(b.completedAt || b.date).getTime()
  );

  const points = [];
  for (const session of sorted) {
    const exLog = (session.exercises || []).find((e) => e.exerciseId === exerciseId);
    if (!exLog) continue;
    const metrics = computeExerciseMetrics(exLog);
    if (metrics.completedSets === 0) continue;
    points.push({
      sessionId: session.id,
      date: session.date,
      week: session.week,
      topWeight: metrics.topWeight,
      totalVolume: metrics.totalVolume,
      totalReps: metrics.totalReps,
      bestE1RM: metrics.bestE1RM,
      rir: formatExerciseRirSummary(exLog),
      sets: exLog.sets
    });
  }
  return points;
}

export function getProgramTotals(sessions) {
  let totalReps = 0;
  let totalVolume = 0;
  for (const s of sessions || []) {
    const m = computeSessionMetrics(s);
    totalReps += m.totalReps;
    totalVolume += m.totalVolume;
  }
  return {
    sessionsCompleted: (sessions || []).length,
    totalReps,
    totalVolume: Number(totalVolume.toFixed(1))
  };
}

export function createNewWorkoutDraft(workoutId, sessions, settings) {
  const workout = WORKOUTS[workoutId];
  const week = inferWeekNumber(sessions, workoutId);
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);

  const exercises = workout.exercises.map((exDef) => {
    const latest = getLatestExerciseLog(sessions, exDef.id);
    const progression = evaluateDoubleProgression(exDef, latest?.exerciseLog, settings);
    const prefillWeight =
      progression && progression.suggestedWeight !== '' && progression.suggestedWeight !== undefined
        ? String(progression.suggestedWeight)
        : '';
    const prefillReps = progression?.suggestedReps ? String(progression.suggestedReps) : String(exDef.repMin);

    const sets = Array.from({ length: exDef.workingSets }, (_, idx) => ({
      setNumber: idx + 1,
      weightKg: prefillWeight,
      reps: prefillReps,
      rir: '',
      completed: false,
      completedAt: null
    }));

    return {
      exerciseId: exDef.id,
      name: exDef.name,
      warmUpOpen: false,
      warmUpChecks: {},
      rir: '',
      notes: '',
      sets
    };
  });

  return {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    workoutId,
    week,
    date: dateStr,
    startedAt: now.toISOString(),
    completedAt: null,
    activeExerciseIndex: 0,
    exercises,
    synced: false
  };
}

export function getExerciseDefForDraft(exDraft) {
  return getExerciseById(exDraft.exerciseId);
}
