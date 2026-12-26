// Crystal's 2-Day Compound Workout Routine — Domain Program Definition
// Derived directly from Crystal's 2-Day Compound Workout Routine spreadsheet

export const PROGRAM_META = {
  title: "Crystal's 2-Day Compound Routine",
  shortTitle: 'Crystal Lift',
  subtitle: 'Alternating Full-Body • Spaced 48–72 Hours Apart • Metric (kg)',
  frequency: '2 Days / Week',
  estimatedMinutes: '40–45 min',
  workingSetsPerSession: 12,
  equipment: 'Rack, Bench & Barbell',
  spacingHoursMin: 48,
  spacingHoursMax: 72,
  spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/1_cF5G6xL82ORyh1Xb0dxlfWu0j7YJj-9uQhCDhbeqWU/edit'
};

export const WORKOUTS = {
  A: {
    id: 'A',
    name: 'Workout A',
    suggestedDay: 'Mon',
    sheetDayLabel: 'Workout A (Mon)',
    headline: 'Squat, Horizontal Push & Horizontal Pull',
    shortTag: 'Squat • Bench • Wide Row',
    exercises: [
      {
        id: 'back-squat',
        order: 1,
        workoutId: 'A',
        name: 'Barbell Back Squat',
        shortName: 'Back Squat',
        sheetAliases: ['Barbell Back Squat'],
        movementPattern: 'Lower Body (Squat)',
        bodyRegion: 'lower',
        muscleFocus: 'Quads, Glutes',
        workingSets: 4,
        repMin: 6,
        repMax: 10,
        targetRir: '1–2 RIR',
        restMinSec: 120,
        restMaxSec: 180,
        restLabel: '2–3 min',
        warmUpType: 'ramp',
        warmUpNotes: '2–3 ramp-up sets: empty bar × 8–10, ~50% × 5, ~75% × 2–3',
        safetyGroup: 'squat'
      },
      {
        id: 'bench-press',
        order: 2,
        workoutId: 'A',
        name: 'Barbell Bench Press',
        shortName: 'Bench Press',
        sheetAliases: ['Barbell Bench Press'],
        movementPattern: 'Upper Push (Horizontal)',
        bodyRegion: 'upper',
        muscleFocus: 'Chest, Front Delts, Triceps',
        workingSets: 4,
        repMin: 6,
        repMax: 12,
        targetRir: '1–2 RIR',
        restMinSec: 120,
        restMaxSec: 180,
        restLabel: '2–3 min',
        warmUpType: 'feeler',
        warmUpNotes: '1 light feeler set before working sets',
        safetyGroup: 'bench'
      },
      {
        id: 'wide-row',
        order: 3,
        workoutId: 'A',
        name: 'Wide-Grip Barbell Bent-Over Row',
        shortName: 'Wide-Grip Row',
        sheetAliases: ['Wide-Grip Barbell Bent-Over Row', 'Barbell Inverted Row / Bent-Over Row'],
        movementPattern: 'Upper Pull (Horizontal Pull)',
        bodyRegion: 'upper',
        muscleFocus: 'Mid-traps, rhomboids, rear delts, upper back thickness',
        workingSets: 4,
        repMin: 8,
        repMax: 12,
        targetRir: '1 RIR',
        restMinSec: 120,
        restMaxSec: 120,
        restLabel: '2 min',
        warmUpType: 'feeler',
        warmUpNotes: '1 light feeler set before working sets',
        safetyGroup: 'general'
      }
    ]
  },
  B: {
    id: 'B',
    name: 'Workout B',
    suggestedDay: 'Thu',
    sheetDayLabel: 'Workout B (Thu)',
    headline: 'Hip Hinge, Vertical Push & Vertical Pull',
    shortTag: 'RDL • OHP • Yates Row',
    exercises: [
      {
        id: 'rdl',
        order: 1,
        workoutId: 'B',
        name: 'Barbell Romanian Deadlift (RDL)',
        shortName: 'Barbell RDL',
        sheetAliases: ['Barbell Romanian Deadlift (RDL)'],
        movementPattern: 'Lower Body (Hip Hinge)',
        bodyRegion: 'lower',
        muscleFocus: 'Hamstrings, Glutes',
        workingSets: 4,
        repMin: 6,
        repMax: 10,
        targetRir: '1–2 RIR',
        restMinSec: 120,
        restMaxSec: 180,
        restLabel: '2–3 min',
        warmUpType: 'ramp',
        warmUpNotes: '2–3 ramp-up sets: empty bar × 8–10, ~50% × 5, ~75% × 2–3',
        safetyGroup: 'general'
      },
      {
        id: 'ohp',
        order: 2,
        workoutId: 'B',
        name: 'Standing Barbell Overhead Press',
        shortName: 'Overhead Press',
        sheetAliases: ['Standing Barbell Overhead Press'],
        movementPattern: 'Upper Push (Vertical)',
        bodyRegion: 'upper',
        muscleFocus: 'Front Delts, Triceps',
        workingSets: 4,
        repMin: 8,
        repMax: 12,
        targetRir: '1–2 RIR',
        restMinSec: 120,
        restMaxSec: 180,
        restLabel: '2–3 min',
        warmUpType: 'feeler',
        warmUpNotes: '1 light feeler set before working sets',
        safetyGroup: 'general'
      },
      {
        id: 'yates-row',
        order: 3,
        workoutId: 'B',
        name: 'Underhand Barbell Row (Yates Row)',
        shortName: 'Yates Row',
        sheetAliases: ['Underhand Barbell Row (Yates Row)', 'Underhand Barbell Row (Yates Row, to Hips)'],
        movementPattern: 'Upper Pull (Lat-Biased Row)',
        bodyRegion: 'upper',
        muscleFocus: 'Lats & biceps — narrow underhand grip, tucked elbows, pull to hips',
        workingSets: 4,
        repMin: 8,
        repMax: 12,
        targetRir: '1 RIR',
        restMinSec: 120,
        restMaxSec: 120,
        restLabel: '2 min',
        warmUpType: 'feeler',
        warmUpNotes: '1 light feeler set before working sets',
        safetyGroup: 'general'
      }
    ]
  }
};

export const ALL_EXERCISES = [
  ...WORKOUTS.A.exercises,
  ...WORKOUTS.B.exercises
];

export function getExerciseById(exerciseId) {
  return ALL_EXERCISES.find((e) => e.id === exerciseId) || null;
}

export function getExerciseByName(name) {
  if (!name) return null;
  const norm = name.trim().toLowerCase();
  return ALL_EXERCISES.find(
    (e) =>
      e.name.toLowerCase() === norm ||
      e.shortName.toLowerCase() === norm ||
      e.sheetAliases.some((a) => a.toLowerCase() === norm)
  ) || null;
}

export const SAFETY_SETUP = [
  {
    group: 'squat',
    lift: 'Barbell Back Squat',
    component: 'J-Cups Height',
    guideline: 'Set 5–8 cm below standing shoulder height (use a slight knee bend to unrack, never tiptoe).'
  },
  {
    group: 'squat',
    lift: 'Barbell Back Squat',
    component: 'Safety Pins / Arms',
    guideline: 'Set 2.5–5 cm below the lowest bar point at full squat depth.'
  },
  {
    group: 'bench',
    lift: 'Barbell Bench Press',
    component: 'Alignment & J-Cups',
    guideline: 'Position eyes directly under the racked bar; set J-cups low enough to unrack with nearly straight arms without losing upper-back tightness.'
  },
  {
    group: 'bench',
    lift: 'Barbell Bench Press',
    component: 'Safety Pins (Arch Test)',
    guideline: 'Set just below arched chest height so the bar touches the chest normally on reps, but rests 2.5–5 cm above a relaxed, flattened chest.'
  },
  {
    group: 'general',
    lift: 'All Barbell Lifts',
    component: 'Barbell Collars',
    guideline: 'Use collars inside the rack with verified safeties. If ever benching outside the rack without safeties, never use collars.'
  }
];

export const WARMUP_PROTOCOL = [
  {
    phase: 'First Lift of the Day (Squat / RDL)',
    protocol: '2–3 quick ramp-up sets: empty bar × 8–10 reps, ~50% working weight × 5 reps, ~75% working weight × 2–3 reps.'
  },
  {
    phase: 'Remaining Two Lifts',
    protocol: '1 light feeler set (~50% working weight × 6–8 reps) before starting working sets.'
  },
  {
    phase: 'General Mobility / Cardio',
    protocol: 'Skip long cardio warm-ups and static stretching unless flexibility is a specific goal.'
  }
];

// Fractional Weekly Set Accounting (1.0 Direct / 0.5 Indirect)
export const MUSCLE_VOLUME_MAP = [
  {
    id: 'back',
    name: 'Back (Lats, Traps, Rhomboids)',
    sourcesLabel: 'Wide-Grip Row (1.0) + Yates Row (1.0)',
    plannedDirect: 8.0,
    plannedIndirect: 0.0,
    contributions: [
      { exerciseId: 'wide-row', weight: 1.0 },
      { exerciseId: 'yates-row', weight: 1.0 }
    ]
  },
  {
    id: 'glutes',
    name: 'Glutes',
    sourcesLabel: 'Back Squat (1.0) + Barbell RDL (1.0)',
    plannedDirect: 8.0,
    plannedIndirect: 0.0,
    contributions: [
      { exerciseId: 'back-squat', weight: 1.0 },
      { exerciseId: 'rdl', weight: 1.0 }
    ]
  },
  {
    id: 'front-delts',
    name: 'Front Delts',
    sourcesLabel: 'OHP (1.0) + Bench Press (0.5)',
    plannedDirect: 4.0,
    plannedIndirect: 2.0,
    contributions: [
      { exerciseId: 'ohp', weight: 1.0 },
      { exerciseId: 'bench-press', weight: 0.5 }
    ]
  },
  {
    id: 'quads',
    name: 'Quads (Vasti)',
    sourcesLabel: 'Barbell Back Squat (1.0)',
    plannedDirect: 4.0,
    plannedIndirect: 0.0,
    contributions: [
      { exerciseId: 'back-squat', weight: 1.0 }
    ]
  },
  {
    id: 'hamstrings',
    name: 'Hamstrings',
    sourcesLabel: 'Barbell RDL (1.0)',
    plannedDirect: 4.0,
    plannedIndirect: 0.0,
    contributions: [
      { exerciseId: 'rdl', weight: 1.0 }
    ]
  },
  {
    id: 'chest',
    name: 'Chest',
    sourcesLabel: 'Barbell Bench Press (1.0)',
    plannedDirect: 4.0,
    plannedIndirect: 0.0,
    contributions: [
      { exerciseId: 'bench-press', weight: 1.0 }
    ]
  },
  {
    id: 'triceps',
    name: 'Triceps',
    sourcesLabel: 'Bench Press (0.5) + OHP (0.5)',
    plannedDirect: 0.0,
    plannedIndirect: 4.0,
    contributions: [
      { exerciseId: 'bench-press', weight: 0.5 },
      { exerciseId: 'ohp', weight: 0.5 }
    ]
  },
  {
    id: 'biceps',
    name: 'Biceps / Elbow Flexors',
    sourcesLabel: 'Wide-Grip Row (0.5) + Yates Row (0.5)',
    plannedDirect: 0.0,
    plannedIndirect: 4.0,
    contributions: [
      { exerciseId: 'wide-row', weight: 0.5 },
      { exerciseId: 'yates-row', weight: 0.5 }
    ]
  }
];

export const DOUBLE_PROGRESSION_RULES = [
  {
    title: '1. Target Rep Ceiling',
    text: 'Keep the same weight until hitting the top of the rep range across all 4 working sets with clean form (e.g., 4×10 on squats/RDL, 4×12 on bench/OHP/rows).'
  },
  {
    title: '2. Upper-Body Increment',
    text: 'Next session, add 1.25–2.5 kg total to the bar (with 1/2/3 kg plates, +2 kg = +1 kg per side) and rebuild from the bottom of the rep range.'
  },
  {
    title: '3. Lower-Body Increment',
    text: 'Next session, add 2.5–5 kg total to the bar (with 1/2/3 kg plates, +2 to +4 kg total) and rebuild from the bottom of the rep range.'
  },
  {
    title: '4. Rest Intervals',
    text: 'Rest 2–3 minutes between working sets on heavy compound lifts (2 min on rows) to maintain rep quality.'
  }
];
