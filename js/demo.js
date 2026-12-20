const files = {}; // demo storage: path -> local object URL
const DEMO_AI = `This is the demo, so here's a sample answer.

**Jess first.** Her pass ends this week and her health check is waiting for your review. Clear the knee question, then send a renewal nudge tied to her 10 km goal.

**Thandi is on a roll.** She's lifting heavier every week and her weight is trending down. A quick shout-out keeps that going:
- "14 kg squats for 12 reps. Three weeks ago that was 10 kg. Proud of you."

**For everyone:** a 7-day water challenge would suit this week, with 2 L a day as the target.`;
// Demo mode: an in-memory stand-in for Supabase with sample data, so the app can be
// tried without any setup. Nothing is saved — refreshing resets the demo.
// Only used when CONFIG.DEMO is true.

const TRAINER = "t0000000-0000-0000-0000-000000000001";
const CLIENT = "c0000000-0000-0000-0000-000000000001";
const CLIENT2 = "c0000000-0000-0000-0000-000000000002";
const PENDING = "c0000000-0000-0000-0000-000000000003";

let n = 0;
const uid = () => "d" + (++n).toString(16).padStart(7, "0") + "-0000-4000-8000-" + Date.now().toString(16).slice(-12).padStart(12, "0");
const localIso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const day = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return localIso(d); };
const at = (offset, hour = 7) => `${day(offset)}T${String(hour).padStart(2, "0")}:15:00`;

function seed() {
  const db = {
    profiles: [
      { id: TRAINER, full_name: "Your coach", email: "coach@demo", role: "trainer", trainer_id: null, equipment: [], tracks: [], library_free: false, plan: "free", referral_code: "COACH001", created_at: at(-90) },
      { id: CLIENT, full_name: "Thandi Mokoena", email: "thandi@demo", training_days: [1, 4, 5], role: "client", trainer_id: TRAINER, goal: "Lose 6 kg and deadlift my body weight", weights_note: "Dumbbells 5 kg and 8 kg, 12 kg kettlebell at home; gym on Saturdays",
        equipment: ["Dumbbells", "Resistance bands", "Yoga mat"], tracks: ["exercise", "nutrition"], daily_points: 32, goal_weight_kg: 78,
        plan: "library", access_until: day(11), popia_consent_at: at(-40), created_at: at(-40), referral_code: "THANDI01", nutrition_mode: "points", daily_kcal: 1600 },
      { id: CLIENT2, full_name: "Jess van Wyk", email: "jess@demo", role: "client", trainer_id: TRAINER, goal: "Run 10 km", equipment: ["Full gym"],
        tracks: ["exercise"], plan: "pt", access_until: day(4), popia_consent_at: at(-20), created_at: at(-20), referral_code: "JESS0001" },
      { id: PENDING, full_name: "Sipho Dlamini", email: "sipho@demo", role: "client", trainer_id: null, equipment: [], tracks: ["exercise"],
        plan: "free", popia_consent_at: at(-1), created_at: at(-1), referral_code: "SIPHO001", referred_by: CLIENT },
    ],
    exercises: [], workouts: [], workout_items: [], set_logs: [], workout_sessions: [], habits: [], habit_logs: [], workout_drafts: [], activities: [], body_metrics: [],
    food_logs: [], custom_foods: [], messages: [], challenge_completions: [], checkins: [], progress_photos: [],
    health_screens: [], coach_notes: [], workout_templates: [], water_logs: [], item_notes: [], workout_folders: [], exercise_groups: [], exercise_group_members: [], message_reactions: [],
  };
  const ex = (name, muscle_group, equipment, cues, instructions) => { const e = { id: uid(), trainer_id: TRAINER, name, muscle_group, equipment, cues, instructions, video_path: null, categories: [], created_at: at(-60) }; db.exercises.push(e); return e; };
  const squat = ex("Goblet squat", "Legs", ["Kettlebell"], ["Chest up, elbows inside knees", "Sit between your heels", "Drive through the middle of your foot", "Breathe out as you stand"], "Hold the bell at your chest. Feet just wider than hips, toes slightly out.");
  const rdl = ex("Dumbbell Romanian deadlift", "Glutes", ["Dumbbells"], ["Soft knees, push your hips back", "Keep the weights close to your legs", "Flat back, chest proud", "Squeeze your glutes to stand"], "Hinge at the hips until you feel your hamstrings stretch.");
  const lunge = ex("Reverse lunge", "Legs", [], ["Step back long enough for two right angles", "Front knee tracks over your toes", "Push through the front heel"], "Alternate legs, or finish one side first.");
  const bridge = ex("Banded glute bridge", "Glutes", ["Resistance bands", "Yoga mat"], ["Press knees out against the band", "Ribs down, squeeze at the top", "Pause for one second"], "Band just above the knees, heels close to your bum.");
  const row = ex("Single-arm dumbbell row", "Back", ["Dumbbells", "Bench"], ["Pull your elbow to your hip", "Keep your shoulders square", "Control the weight down"], "One hand and knee on the bench, back flat.");
  const press = ex("Dumbbell shoulder press", "Shoulders", ["Dumbbells"], ["Brace your core, don't arch", "Press up and slightly back", "Lower to ear height"], "Seated or standing.");
  const pushup = ex("Push-up", "Chest", [], ["Hands under shoulders", "Body in one straight line", "Lower your chest, not your hips"], "Drop to your knees to finish a set with good form.");
  const plank = ex("Plank shoulder taps", "Core", ["Yoga mat"], ["Feet wide for balance", "Hips stay still", "Tap slowly, breathe steadily"], "From a high plank, tap the opposite shoulder.");
  ex("Deadbug", "Core", ["Yoga mat"], ["Low back pressed into the floor", "Move slowly, breathe out as you extend"], "Opposite arm and leg lower together.");
  ex("Kettlebell swing", "Full body", ["Kettlebell"], ["Hinge, don't squat", "Snap the hips", "Bell floats to chest height"], "Power comes from your hips, not your arms.");
  ex("Skater hops", "Cardio", [], ["Land softly on the ball of your foot", "Swing your arms for rhythm"], "Bound side to side.");
  ex("World's greatest stretch", "Mobility", ["Yoga mat"], ["Long lunge, elbow to instep", "Rotate and reach to the ceiling", "Breathe into each position"], "Five slow reps a side.").reward_streak = 7;
  ex("Band pull-apart", "Shoulders", ["Resistance bands"], ["Arms straight, shoulders down", "Squeeze between your shoulder blades"], "Hold the band at shoulder height.");
  ex("Bulgarian split squat", "Legs", ["Bench", "Dumbbells"], ["Most weight on the front leg", "Drop straight down", "Tall torso"], "Back foot on a bench.").reward_streak = 30;

  const tag = (n, cats) => { const e = db.exercises.find((x) => x.name === n); if (e) e.categories = cats; };
  tag("World's greatest stretch", ["Warm-up", "Mobility"]); tag("Band pull-apart", ["Warm-up"]); tag("Deadbug", ["Warm-up", "Chill set"]);
  tag("Goblet squat", ["Main set"]); tag("Dumbbell Romanian deadlift", ["Main set"]); tag("Single-arm dumbbell row", ["Main set"]);
  tag("Kettlebell swing", ["Finisher"]); tag("Skater hops", ["Finisher"]); tag("Banded glute bridge", ["Chill set", "Glute focus"]);
  tag("Reverse lunge", ["Glute focus"]); tag("Plank shoulder taps", ["Chill set"]); tag("Bulgarian split squat", ["Glute focus"]);

  // Past sessions: progressive weights, so personal bests show up.
  const pastPlans = [
    [-27, "Lower body A", [[squat, 3, 10, 10], [rdl, 3, 10, 8], [bridge, 3, 15, null]]],
    [-24, "Upper body A", [[row, 3, 10, 8], [press, 3, 10, 5], [pushup, 3, 8, null]]],
    [-20, "Lower body A", [[squat, 3, 10, 12], [rdl, 3, 10, 10], [lunge, 3, 10, null]]],
    [-17, "Upper body A", [[row, 3, 10, 10], [press, 3, 10, 6], [pushup, 3, 10, null]]],
    [-13, "Lower body B", [[squat, 3, 10, 12], [rdl, 3, 10, 12], [bridge, 3, 15, null]]],
    [-9,  "Upper body A", [[row, 3, 12, 10], [press, 3, 10, 7], [plank, 3, 20, null]]],
    [-6,  "Lower body A", [[squat, 3, 10, 14], [rdl, 3, 10, 12], [lunge, 3, 12, null]]],
    [-2,  "Full body",    [[squat, 3, 12, 14], [row, 3, 12, 12], [pushup, 3, 12, null]]],
  ];
  for (const [off, name, items] of pastPlans) {
    const w = { id: uid(), trainer_id: TRAINER, client_id: CLIENT, name, scheduled_date: day(off), notes: null, completed_at: at(off, 8), created_at: at(off - 3) };
    db.workouts.push(w);
    items.forEach(([e, sets, reps, kg], i) => {
      const it = { id: uid(), workout_id: w.id, exercise_id: e.id, position: i, target_sets: sets, target_reps: reps, target_weight_kg: kg, target_seconds: null, rest_seconds: 60, notes: null };
      db.workout_items.push(it);
      for (let k = 1; k <= sets; k++) db.set_logs.push({ id: uid(), workout_item_id: it.id, client_id: CLIENT, set_number: k, reps: reps + (k === 1 ? 1 : 0), weight_kg: kg, seconds: null, logged_at: at(off, 7) });
    });
  }
  // Today's session
  const today = { id: uid(), trainer_id: TRAINER, client_id: CLIENT, name: "Lower body B", scheduled_date: day(0), notes: "Five minutes on the bike first. Go a little heavier on the deadlifts if last week felt easy.", completed_at: null, created_at: at(-1) };
  db.workouts.push(today);
  [[squat, 4, 10, 14, 60], [rdl, 3, 10, 14, 75], [lunge, 3, 12, null, 45], [bridge, 3, 15, null, 45], [plank, 3, null, null, 30]].forEach(([e, s, r, kg, rest], i) =>
    db.workout_items.push({ id: uid(), workout_id: today.id, exercise_id: e.id, position: i, section: i === 3 ? "Warm-up" : i === 4 ? "Cool-down" : "Main set", target_sets: s, target_reps: r, target_weight_kg: kg, target_seconds: r ? null : 40, rest_seconds: rest, notes: i === 1 ? "Slow on the way down" : null }));
  db.workouts.push({ id: uid(), trainer_id: TRAINER, client_id: CLIENT, name: "Upper body B", scheduled_date: day(2), notes: null, completed_at: null, created_at: at(-1) });
  // every dated workout is a day (session); "Full body" was also planned 4 days ago and missed
  db.workouts.forEach((w) => { if (w.scheduled_date) db.workout_sessions.push({ id: uid(), workout_id: w.id, client_id: w.client_id, trainer_id: w.trainer_id, scheduled_date: w.scheduled_date, completed_at: w.completed_at, created_at: w.created_at }); });
  db.set_logs.forEach((l) => { const it = db.workout_items.find((i) => i.id === l.workout_item_id); l.session_id = db.workout_sessions.find((x) => x.workout_id === it?.workout_id)?.id || null; });
  // two habits for the main demo client, ticked on most recent days
  [["Drink 2 L water", [1, 2, 3, 5, 6]], ["8 000 steps", [1, 3, 4]]].forEach(([name, offs]) => { const h = { id: uid(), trainer_id: TRAINER, client_id: CLIENT, name, active: true, created_at: at(-10) };
    db.habits.push(h); offs.forEach((o) => db.habit_logs.push({ habit_id: h.id, client_id: CLIENT, log_date: day(-o), created_at: at(-o) })); });
  const fb = db.workouts.find((w) => w.name === "Full body"); if (fb) db.workout_sessions.push({ id: uid(), workout_id: fb.id, client_id: CLIENT, trainer_id: TRAINER, scheduled_date: day(-4), completed_at: null, created_at: at(-6) });

  // Activities, including two roulette spins (one more earns a badge)
  [[-26, "Walk", 35, 3.2], [-22, "Class", 45], [-19, "Walk", 30, 2.8], [-15, "Run", 28, 4.1], [-11, "Hike", 95, 7.5], [-8, "Walk", 40, 3.6],
   [-5, "Roulette", 5], [-4, "Run", 32, 4.8], [-3, "Roulette", 5], [-1, "Walk", 45, 4.2]]
    .forEach(([off, type, minutes, km]) => db.activities.push({ id: uid(), client_id: CLIENT, activity_date: day(off), type, minutes, distance_km: km || null, notes: type === "Roulette" ? "Kettlebell swing" : null, created_at: at(off, 18) }));
  // Nine daily challenges done (today's earns a badge)
  [-14, -12, -10, -8, -7, -5, -4, -3, -1].forEach((off) => db.challenge_completions.push({ id: uid(), client_id: CLIENT, challenge_date: day(off), challenge: "Daily challenge", created_at: at(off, 12) }));
  // Check-ins (yesterday's was rough, so the coach view shows a flag)
  [[-6, 4, 4, 2], [-5, 3, 3, 3], [-4, 4, 4, 2], [-3, 5, 4, 1], [-2, 4, 3, 3], [-1, 2, 2, 4, "Bad night, legs heavy from Friday"]]
    .forEach(([off, energy, sleep, soreness, note]) => db.checkins.push({ id: uid(), client_id: CLIENT, checkin_date: day(off), energy, sleep, soreness, note: note || null, created_at: at(off, 6) }));
  // Weigh-ins
  [[-35, 85.6], [-28, 85.0], [-21, 84.3], [-14, 83.9], [-7, 83.4], [-1, 82.9]].forEach(([off, kg]) => db.body_metrics.push({ id: uid(), client_id: CLIENT, metric_date: day(off), weight_kg: kg, waist_cm: null, body_fat_pct: null, created_at: at(off) }));
  // Food
  for (let off = -8; off <= 0; off++) {
    if (off === -6) continue;
    const meals = off === 0 ? [["Breakfast", "Overnight oats with amasi and berries", 6]] : [["Breakfast", "Oats", 3], ["Lunch", "Chakalaka shakshuka", 5], ["Dinner", "Peri-peri chicken and butternut traybake", 5], ["Snack", "Biltong", 1]];
    meals.forEach(([meal, food_name, points]) => db.food_logs.push({ id: uid(), client_id: CLIENT, log_date: day(off), meal, food_name, servings: 1, points, created_at: at(off, 9) }));
  }
  // Chat
  [[CLIENT, -2, 9, "Finished the full body session. Squats felt strong today!"], [TRAINER, -2, 10, "Love that. 14 kg for 12 reps is a big jump from where you started. Let's push the deadlifts next."],
   [TRAINER, -1, 17, "New workout is ready for tomorrow: Lower body B."], [CLIENT, -1, 18, "Thanks coach, I'll do it before work."]]
    .forEach(([sender_id, off, h, body]) => db.messages.push({ id: uid(), client_id: CLIENT, sender_id, body, read_at: sender_id === CLIENT ? at(off, h + 1) : null, created_at: at(off, h) }));
  // A saved workout in the coach's workout library
  const pick = (n) => db.exercises.find((e) => e.name === n);
  db.workout_templates.push({ id: uid(), trainer_id: TRAINER, name: "Lower body A", notes: "Controlled tempo, 2 reps in reserve.", created_at: at(-30), items: [
    { exercise_id: pick("World's greatest stretch").id, section: "Warm-up", target_sets: 1, target_reps: 5, rest_seconds: 15 },
    { exercise_id: pick("Goblet squat").id, section: "Main set", target_sets: 3, target_reps: 10, target_weight_kg: 12, rest_seconds: 60 },
    { exercise_id: pick("Dumbbell Romanian deadlift").id, section: "Main set", target_sets: 3, target_reps: 10, target_weight_kg: 10, rest_seconds: 60 },
    { exercise_id: pick("Reverse lunge").id, section: "Main set", target_sets: 3, target_reps: 10, rest_seconds: 45 },
    { exercise_id: pick("Banded glute bridge").id, section: "Cool-down", target_sets: 1, target_seconds: 40 } ] });
  // Health checks: Thandi all clear, Jess flagged a knee and waits for clearance
  const hq = (yes) => Object.fromEntries(["heart", "chest", "dizzy", "chronic", "meds", "joint", "pregnant", "supervised"].map((k) => [k, yes.includes(k)]));
  db.health_screens.push({ client_id: CLIENT, answers: hq([]), flags: 0, details: null, emergency_name: "Sizwe Mokoena", emergency_phone: "082 555 0101", waiver_accepted_at: at(-40), health_consent_at: at(-40), cleared_at: null, updated_at: at(-40) });
  db.health_screens.push({ client_id: CLIENT2, answers: hq(["joint"]), flags: 1, details: "Left knee: meniscus repair in 2023, fine for running.", emergency_name: "Pieter van Wyk", emergency_phone: "083 555 0123", waiver_accepted_at: at(-20), health_consent_at: at(-20), cleared_at: null, updated_at: at(-20) });
  db.coach_notes.push({ id: uid(), trainer_id: TRAINER, client_id: CLIENT, body: "Prefers early sessions. Building up to a bodyweight deadlift by March.", created_at: at(-10) });
  [[-6, 1750], [-5, 2250], [-4, 2500], [-3, 3000], [-2, 2000], [-1, 2750], [0, 750]].forEach(([off, ml]) => db.water_logs.push({ client_id: CLIENT, log_date: day(off), ml, updated_at: at(off, 18) }));
  db.food_logs.forEach((f) => (f.kcal = f.points * 50));
  db.messages.push({ id: uid(), client_id: CLIENT2, sender_id: CLIENT2, body: "Can we move Thursday's session to 6pm?", read_at: null, created_at: at(0, 7) });
  return db;
}

const db = seed();
const DEFAULTS = {
  set_logs: () => ({ logged_at: new Date().toISOString() }),
  messages: () => ({ created_at: new Date().toISOString(), read_at: null }),
  activities: () => ({ activity_date: localIso(new Date()), created_at: new Date().toISOString() }),
  food_logs: () => ({ log_date: localIso(new Date()), created_at: new Date().toISOString() }),
  body_metrics: () => ({ metric_date: localIso(new Date()), created_at: new Date().toISOString() }),
  challenge_completions: () => ({ created_at: new Date().toISOString() }),
  workouts: () => ({ created_at: new Date().toISOString(), updated_at: new Date().toISOString(), completed_at: null }),
  exercises: () => ({ created_at: new Date().toISOString(), cues: [], equipment: [] }),
  workout_templates: () => ({ created_at: new Date().toISOString(), updated_at: new Date().toISOString(), items: [], folder_id: null }),
  workout_folders: () => ({ created_at: new Date().toISOString() }),
  habits: () => ({ created_at: new Date().toISOString(), active: true }),
  habit_logs: () => ({ created_at: new Date().toISOString() }),
};

// Attach related rows the way Supabase's nested selects do.
function syncWorkouts() {
  db.workouts.forEach((w) => { const ds = db.workout_sessions.filter((x) => x.workout_id === w.id); if (!ds.length) return;
    const open = ds.filter((x) => !x.completed_at).sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
    const done = ds.filter((x) => x.completed_at).sort((a, b) => b.completed_at.localeCompare(a.completed_at))[0];
    w.scheduled_date = open[0]?.scheduled_date || ds.map((x) => x.scheduled_date).sort().pop(); w.completed_at = open.length ? null : done?.completed_at || null;
    w.duration_seconds = done?.duration_seconds ?? null; w.difficulty = done?.difficulty ?? null; w.client_feedback = done?.client_feedback ?? null; });
}
function expand(table, row, sel) {
  const r = { ...row };
  if (table === "workout_sessions" && sel.includes("workouts(")) { const w = db.workouts.find((x) => x.id === row.workout_id); r.workouts = w ? { name: w.name, notes: w.notes } : null; }
  if (table === "workouts" && sel.includes("workout_items")) {
    const items = db.workout_items.filter((i) => i.workout_id === row.id);
    r.workout_items = sel.includes("workout_items(count)") ? [{ count: items.length }]
      : items.map((i) => ({ ...i, ...(sel.includes("exercises(") ? { exercises: db.exercises.find((e) => e.id === i.exercise_id) } : {}) }));
  }
  if (table === "item_notes" && sel.includes("workout_items")) {
    const it = db.workout_items.find((i) => i.id === row.workout_item_id);
    r.workout_items = it ? { workout_id: it.workout_id, exercises: { name: db.exercises.find((x) => x.id === it.exercise_id)?.name } } : null;
  }
  if (table === "set_logs" && sel.includes("workout_items")) {
    const it = db.workout_items.find((i) => i.id === row.workout_item_id);
    const e = it && db.exercises.find((x) => x.id === it.exercise_id);
    r.workout_items = it ? { exercise_id: it.exercise_id, target_reps: it.target_reps, target_weight_kg: it.target_weight_kg, target_seconds: it.target_seconds, exercises: { name: e?.name } } : null;
  }
  return r;
}

class Query {
  constructor(table) { this.t = table; this.f = []; this.op = "select"; this.sel = "*"; this.ret = false; }
  select(sel = "*", opts = {}) { if (this.op === "select") this.sel = sel; else this.ret = true; this.count = opts.count; this.head = opts.head; return this; }
  insert(rows) { this.op = "insert"; this.rows = [].concat(rows); return this; }
  upsert(rows, opts = {}) { this.op = "upsert"; this.rows = [].concat(rows); this.conflict = opts.onConflict; this.skipDup = opts.ignoreDuplicates; return this; }
  update(vals) { this.op = "update"; this.vals = vals; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c, v) { this.f.push((r) => r[c] === v); return this; }
  neq(c, v) { this.f.push((r) => r[c] !== v); return this; }
  is(c, v) { this.f.push((r) => (r[c] ?? null) === v); return this; }
  not(c, _op, v) { this.f.push((r) => (r[c] ?? null) !== v); return this; }
  lte(c, v) { this.f.push((r) => r[c] != null && r[c] <= v); return this; }
  gte(c, v) { this.f.push((r) => r[c] != null && String(r[c]) >= String(v)); return this; }
  in(c, arr) { this.f.push((r) => arr.includes(r[c])); return this; }
  order(c, o = {}) { this.ord = [c, o.ascending !== false, o.nullsFirst]; return this; }
  limit(k) { this.lim = k; return this; }
  single() { this.one = true; return this; }
  maybeSingle() { this.one = true; this.maybe = true; return this; }
  then(res, rej) { return Promise.resolve().then(() => { try { return this.run(); } catch (e) { return { data: null, error: e }; } }).then(res, rej); }
  run() {
    const T = db[this.t] || (db[this.t] = []);
    const match = (r) => this.f.every((fn) => fn(r));
    let out;
    if (this.op === "insert" || this.op === "upsert") {
      out = this.rows.map((row) => {
        const keys = this.conflict ? this.conflict.split(",") : ["id"];
        const existing = this.op === "upsert" && T.find((r) => keys.every((k) => row[k] !== undefined && r[k] === row[k]));
        if (existing) return this.skipDup ? existing : Object.assign(existing, row);
        if (this.t === "challenge_completions" && T.some((r) => r.client_id === row.client_id && r.challenge_date === (row.challenge_date || localIso(new Date()))))
          throw { message: "Already done today" };
        const full = { id: uid(), ...(DEFAULTS[this.t]?.() || {}), ...row }; T.push(full); return full;
      });
      if (this.t === "workouts") out.forEach((w) => { if (w.client_id && w.scheduled_date && !db.workout_sessions.some((x) => x.workout_id === w.id))
        db.workout_sessions.push({ id: uid(), workout_id: w.id, client_id: w.client_id, trainer_id: w.trainer_id, scheduled_date: w.scheduled_date, completed_at: null, created_at: new Date().toISOString() }); });
      if (this.t === "workout_sessions") out.forEach((x) => { const w = db.workouts.find((z) => z.id === x.workout_id); if (w) { x.client_id = w.client_id; x.trainer_id = w.trainer_id; } });
    } else if (this.op === "update") {
      out = T.filter(match); out.forEach((r) => Object.assign(r, this.vals, ["workouts", "workout_templates"].includes(this.t) ? { updated_at: new Date().toISOString() } : {}));
    } else if (this.op === "delete") {
      out = T.filter(match); db[this.t] = T.filter((r) => !match(r));
    } else {
      out = T.filter(match);
      if (this.ord) {
        const [c, asc, nf] = this.ord;
        out = [...out].sort((a, b) => {
          const x = a[c] ?? null, y = b[c] ?? null;
          if (x === y) return 0; if (x === null) return nf ? -1 : 1; if (y === null) return nf ? 1 : -1;
          return (x < y ? -1 : 1) * (asc ? 1 : -1);
        });
      }
      if (this.lim) out = out.slice(0, this.lim);
      if (this.head) return { data: null, count: out.length, error: null };
      out = out.map((r) => expand(this.t, r, this.sel));
    }
    if (this.t === "workout_sessions" && this.op !== "select") syncWorkouts();
    out = JSON.parse(JSON.stringify(out));
    if (this.one) return out[0] ? { data: out[0], error: null } : { data: null, error: { message: "Not found" } };
    return { data: out, error: null, count: out.length };
  }
}

export function createDemoClient() {
  let session = null; const listeners = [];
  const userFor = (id) => ({ id, email: db.profiles.find((p) => p.id === id)?.email });
  const emit = (ev) => listeners.forEach((cb) => cb(ev, session));
  return {
    from: (t) => new Query(t),
    rpc: async (name) => name === "reward_milestones"
      ? { data: [...new Set(db.exercises.filter((e) => e.reward_streak).map((e) => e.reward_streak))].sort((a, b) => a - b), error: null }
      : { data: null, error: { message: "Not available in the demo" } },
    auth: {
      onAuthStateChange(cb) { listeners.push(cb); setTimeout(() => cb("INITIAL_SESSION", session), 0); return { data: { subscription: { unsubscribe() {} } } }; },
      async getSession() { return { data: { session } }; },
      async signInWithPassword({ email }) {
        const id = email === "coach@demo" ? TRAINER : CLIENT;
        session = { user: userFor(id), access_token: "demo" }; emit("SIGNED_IN"); return { data: { session }, error: null };
      },
      async signUp() { return { data: {}, error: { message: "This is a demo. Use the buttons to look around." } }; },
      async signOut() { session = null; emit("SIGNED_OUT"); return { error: null }; },
      async resetPasswordForEmail() { return { error: { message: "Not available in the demo" } }; },
    },
    storage: { from: (bucket) => ({
      createSignedUrl: async (path) => ({ data: { signedUrl: files[path] || null } }),
      createSignedUrls: async (paths) => ({ data: paths.map((path) => ({ path, signedUrl: files[path] || null })) }),
      upload: async (path, blob) => {
        if (bucket === "videos") return { error: { message: "Video uploads are switched off in the demo" } };
        files[path] = URL.createObjectURL(blob); return { data: { path }, error: null };
      },
      remove: async (paths) => { paths.forEach((x) => delete files[x]); return {}; },
      download: async (path) => (files[path] ? { data: await (await fetch(files[path])).blob(), error: null } : { data: null, error: { message: "Not found" } }),
    }) },
    functions: { invoke: async (_n, { body }) => _n === "coach-ai" ? { data: { text: DEMO_AI } }
      : ({ data: { cues: [`Set up tall for the ${body.name.toLowerCase()}`, "Brace your core before you move", "Control the lowering for three seconds", "Breathe out on the hardest part", "Stop the set when your form slips"] } }) },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel: () => {},
  };
}
