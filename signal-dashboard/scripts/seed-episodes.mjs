/**
 * seed-episodes.mjs
 *
 * Generates episode drop-rate data that is in sync with existing issues.
 * - Episodes that have issues are flagged as drops (is_drop_flag = 1)
 * - Surrounding episodes are generated to complete a realistic series
 * Run from signal-dashboard/: node scripts/seed-episodes.mjs
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const db = new Database(path.join(ROOT, "dev.db"));

function rand(min, max) { return Math.random() * (max - min) + min; }
function roundTo(v, d = 2) { return Math.round(v * 10 ** d) / 10 ** d; }

// ── Load existing data ────────────────────────────────────────────────────────

const shows = db.prepare("SELECT show_id FROM comments_signal_shows WHERE is_active = 1").all();
if (!shows.length) { console.error("No active shows in dev.db."); process.exit(1); }

// Group issues by show → episode
const issues = db.prepare("SELECT show_id, episode_id, status FROM comments_signal_issues").all();
const issuesByShow = {};
for (const iss of issues) {
  if (!issuesByShow[iss.show_id]) issuesByShow[iss.show_id] = new Set();
  if (iss.episode_id) issuesByShow[iss.show_id].add(iss.episode_id);
}

// ── Clear + rebuild ───────────────────────────────────────────────────────────

db.prepare("DELETE FROM comments_signal_episodes").run();
console.log("Cleared existing episodes.\n");

const insert = db.prepare(`
  INSERT OR REPLACE INTO comments_signal_episodes (
    episode_id, show_id, episode_code, seq_number,
    total_completions, total_drops,
    drop_rate_pct, running_avg_drop_rate_pct, is_drop_flag,
    drop_rate_before_fix, drop_rate_after_fix,
    air_date, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
`);

const insertMany = db.transaction((rows) => { for (const r of rows) insert.run(r); });

let total = 0;

for (const { show_id } of shows) {
  const dropEpIds = Array.from(issuesByShow[show_id] || []);

  // Determine how many episodes to generate (at least enough to include all drop eps)
  const numEps = Math.max(dropEpIds.length + Math.floor(rand(6, 14)), 12);
  const baseline = rand(12, 18);

  // Assign seq numbers to known drop episode IDs, spread across the series
  // e.g. if 3 drop eps and 15 total, place them roughly evenly
  const dropSeqs = new Set();
  if (dropEpIds.length > 0) {
    const step = Math.floor(numEps / (dropEpIds.length + 1));
    for (let i = 0; i < dropEpIds.length; i++) {
      dropSeqs.add(Math.min((i + 1) * step, numEps));
    }
  }
  const dropEpIdBySeq = {};
  let di = 0;
  for (const seq of [...dropSeqs].sort((a, b) => a - b)) {
    dropEpIdBySeq[seq] = dropEpIds[di++];
  }

  // Generate drop rates
  const rates = [];
  for (let seq = 1; seq <= numEps; seq++) {
    const isDrop = dropSeqs.has(seq);
    const r = isDrop
      ? roundTo(baseline * rand(1.4, 2.1))   // spike for drop episodes
      : roundTo(baseline * rand(0.75, 1.12)); // normal
    rates.push(Math.min(r, 65));
  }

  // Build episode rows
  const rows = [];
  for (let i = 0; i < numEps; i++) {
    const seq = i + 1;
    const r = rates[i];
    const avgSlice = rates.slice(Math.max(0, i - 5), i);
    const avg = avgSlice.length ? roundTo(avgSlice.reduce((a, b) => a + b, 0) / avgSlice.length) : null;
    const isDropFlag = dropSeqs.has(seq) ? 1 : 0;

    // Use real episode_id for drop eps, generate one for filler eps
    const episodeId = dropEpIdBySeq[seq] || `${show_id}_e${seq}`;
    const episodeCode = `E${seq}`;

    // Before/after fix: only for drop episodes that have resolved issues
    const resolvedIssue = isDropFlag
      ? issues.find((iss) => iss.episode_id === episodeId && iss.status === "resolved")
      : null;
    const beforeFix = resolvedIssue ? r : null;
    const afterFix = resolvedIssue ? roundTo(r * rand(0.55, 0.78)) : null;

    const airDate = new Date();
    airDate.setDate(airDate.getDate() - (numEps - seq) * 7);

    const completions = Math.floor(rand(50000, 500000));
    const drops = Math.floor(completions * (r / 100));

    rows.push([
      episodeId, show_id, episodeCode, seq,
      completions, drops,
      r, avg, isDropFlag,
      beforeFix, afterFix,
      airDate.toISOString().slice(0, 10),
    ]);
  }

  insertMany(rows);
  console.log(`  ${show_id}: ${rows.length} eps, ${dropSeqs.size} drops (matched ${dropEpIds.length} issue eps)`);
  total += rows.length;
}

db.close();
console.log(`\nDone! ${total} episodes seeded across ${shows.length} shows.`);
