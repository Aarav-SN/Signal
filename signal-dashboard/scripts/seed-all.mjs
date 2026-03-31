/**
 * seed-all.mjs
 *
 * Rebuilds all transactional data (episodes, issues, activity) from scratch.
 * Keeps shows table untouched. Everything is fully in sync.
 * Run: node scripts/seed-all.mjs
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, "..", "dev.db"));

// ── Team (mirrors src/lib/team.ts) ────────────────────────────────────────────
const WRITERS   = [
  { email: "maya.chen@pocketfm.com",  name: "Maya Chen",  initials: "MC" },
  { email: "james.park@pocketfm.com", name: "James Park", initials: "JP" },
  { email: "lin.torres@pocketfm.com", name: "Lin Torres", initials: "LT" },
  { email: "sara.obi@pocketfm.com",   name: "Sara Obi",   initials: "SO" },
];
const PRODUCERS = [
  { email: "david.kim@pocketfm.com",  name: "David Kim",  initials: "DK" },
  { email: "priya.shah@pocketfm.com", name: "Priya Shah", initials: "PS" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
const rand     = (min, max) => Math.random() * (max - min) + min;
const randInt  = (min, max) => Math.floor(rand(min, max + 1));
const pick     = (arr) => arr[Math.floor(Math.random() * arr.length)];
const roundTo  = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

function isoDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}
function isoTs(daysAgo, hoursAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(d.getHours() - hoursAgo);
  return d.toISOString().replace("T", " ").slice(0, 19);
}

const SUBCATEGORIES = ["plot", "character", "production"];
const SEVERITIES    = ["critical", "high", "medium"];

const ANALYSES = {
  plot: [
    "Viewers drop off sharply after the mid-episode plot twist — pacing feels rushed and the reveal lacks sufficient setup from earlier episodes.",
    "The storyline resolution contradicts established character motivations, causing confusion. Viewer comments indicate they feel cheated by the ending.",
    "Scene transitions between subplots are jarring. The A and B storylines feel disconnected, leading to sustained drop-off over 3 minutes.",
  ],
  character: [
    "The protagonist's decision in this scene is out of character given the arc established in E3–E6. Viewers are calling it inconsistent.",
    "Supporting character dialogue feels expository and unnatural. High disengagement in the 18–24 demographic during these scenes specifically.",
    "Character relationship progression feels unearned. The emotional payoff lands flat because the build-up was compressed too aggressively.",
  ],
  production: [
    "Audio mixing issue — background score overpowers dialogue at timestamp ~18:40. Multiple viewer comments mention difficulty following the scene.",
    "Pacing in the edit is too slow in the second act. Three scenes could be trimmed by ~30 seconds each without losing narrative value.",
    "Cold open is 4 minutes with no hook. Viewership data shows most drops happen in the first 90 seconds of this episode.",
  ],
};

const TOP_COMMENTS = {
  plot: [
    { text: "This made no sense after what happened in the last episode", likes: 842, replies: 156, engagement_score: 4310 },
    { text: "They completely undid 6 episodes of buildup in 5 minutes", likes: 631, replies: 98,  engagement_score: 3180 },
    { text: "The twist felt forced, I didn't buy it at all", likes: 419, replies: 72,  engagement_score: 2090 },
  ],
  character: [
    { text: "Why would she do that?? This isn't who she was 2 episodes ago", likes: 1102, replies: 231, engagement_score: 5610 },
    { text: "The writers forgot who this character is supposed to be", likes: 774,  replies: 143, engagement_score: 3900 },
    { text: "I stopped caring about him after this scene honestly", likes: 512,  replies: 87,  engagement_score: 2590 },
  ],
  production: [
    { text: "I literally couldn't hear what they were saying", likes: 938, replies: 174, engagement_score: 4830 },
    { text: "The audio in this episode was unwatchable, had to give up", likes: 603, replies: 112, engagement_score: 3090 },
    { text: "Why is this scene so slow, nothing happens for like 5 minutes", likes: 481, replies: 79,  engagement_score: 2420 },
  ],
};

// ── Status/workflow helpers ────────────────────────────────────────────────────
// Possible statuses with realistic distribution
const STATUS_POOL = [
  "pending", "pending",
  "in-progress", "in-progress", "in-progress",
  "writer-resolved",
  "sent-to-producer",
  "resolved", "resolved",
];

function buildThread(issueId, writer, producer, status, baseDaysAgo) {
  const acts = [];

  // System auto-create
  acts.push({
    issueId, authorEmail: "system@pocketfm.com", authorRole: "system",
    activityType: "created", source: "databricks",
    message: `Issue auto-created by Databricks pipeline. ${pick(SEVERITIES).toUpperCase()} — drop rate spike detected.`,
    createdAt: isoTs(baseDaysAgo, 2),
  });

  if (["in-progress","writer-resolved","sent-to-producer","resolved"].includes(status)) {
    acts.push({
      issueId, authorEmail: writer.email, authorRole: "writer",
      activityType: "status_change", source: "app",
      message: "Picked up and reviewing the episode.",
      oldStatus: "pending", newStatus: "in-progress",
      createdAt: isoTs(baseDaysAgo - 1, 0),
    });
  }
  if (["writer-resolved","sent-to-producer","resolved"].includes(status)) {
    acts.push({
      issueId, authorEmail: writer.email, authorRole: "writer",
      activityType: "status_change", source: "app",
      message: "Revised the scene — tightened pacing and added a callback to E3. Should address the drop.",
      oldStatus: "in-progress", newStatus: "writer-resolved",
      createdAt: isoTs(baseDaysAgo - 2, 3),
    });
  }
  if (["sent-to-producer","resolved"].includes(status)) {
    acts.push({
      issueId, authorEmail: "alex.rivera@pocketfm.com", authorRole: "show-owner",
      activityType: "status_change", source: "app",
      message: `Sending to ${producer.name} for production review.`,
      oldStatus: "writer-resolved", newStatus: "sent-to-producer",
      createdAt: isoTs(baseDaysAgo - 3, 1),
    });
    acts.push({
      issueId, authorEmail: producer.email, authorRole: "producer",
      activityType: "comment", source: "app",
      message: "Reviewing now. Will check the re-edit and audio levels.",
      createdAt: isoTs(baseDaysAgo - 3, 0),
    });
  }
  if (status === "resolved") {
    acts.push({
      issueId, authorEmail: producer.email, authorRole: "producer",
      activityType: "status_change", source: "app",
      message: "Production changes applied. Drop rate improved significantly in re-test.",
      oldStatus: "sent-to-producer", newStatus: "producer-resolved",
      createdAt: isoTs(baseDaysAgo - 4, 2),
    });
    acts.push({
      issueId, authorEmail: "alex.rivera@pocketfm.com", authorRole: "show-owner",
      activityType: "status_change", source: "app",
      message: "Approved and closing. Good work.",
      oldStatus: "producer-resolved", newStatus: "resolved",
      createdAt: isoTs(baseDaysAgo - 5, 1),
    });
  }

  return acts;
}

// ── Load shows ────────────────────────────────────────────────────────────────
const shows = db.prepare("SELECT show_id, title, owner_email FROM comments_signal_shows WHERE is_active = 1").all();
if (!shows.length) { console.error("No active shows. Run db:migrate first."); process.exit(1); }

// ── Clear transactional tables ────────────────────────────────────────────────
db.prepare("DELETE FROM comments_signal_episodes").run();
db.prepare("DELETE FROM comments_signal_issues").run();
db.prepare("DELETE FROM comments_signal_activity").run();
console.log("Cleared episodes, issues, activity.\n");

// ── Prepared statements ───────────────────────────────────────────────────────
const insEp = db.prepare(`
  INSERT INTO comments_signal_episodes
    (episode_id, show_id, episode_code, seq_number, total_completions, total_drops,
     drop_rate_pct, running_avg_drop_rate_pct, is_drop_flag,
     drop_rate_before_fix, drop_rate_after_fix, air_date, updated_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)
`);
const insIss = db.prepare(`
  INSERT INTO comments_signal_issues
    (issue_id, show_id, episode_id, subcategory, severity, analysis, top_comments,
     assignee_email, assignee_type, status, writer_note,
     writer_closed_at, producer_closed_at, final_closed_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
`);
const insAct = db.prepare(`
  INSERT INTO comments_signal_activity
    (issue_id, author_email, author_role, activity_type, message,
     old_status, new_status, source, created_at)
  VALUES (?,?,?,?,?,?,?,?,?)
`);

const seedAll = db.transaction(() => {
  let totalEps = 0, totalIss = 0, totalActs = 0;

  for (const show of shows) {
    const showId  = show.show_id;
    const numEps  = randInt(12, 24);
    const baseline = rand(11, 17);

    // Decide which episodes will be drops (20–30% of episodes)
    const dropSeqs = new Set();
    for (let seq = 1; seq <= numEps; seq++) {
      if (Math.random() < 0.22) dropSeqs.add(seq);
    }
    // Always have at least 2 drops
    while (dropSeqs.size < 2) dropSeqs.add(randInt(1, numEps));

    // Build episode rows
    const rates = [];
    for (let seq = 1; seq <= numEps; seq++) {
      const isDrop = dropSeqs.has(seq);
      const r = roundTo(isDrop ? baseline * rand(1.35, 2.1) : baseline * rand(0.72, 1.13));
      rates.push(Math.min(r, 68));
    }

    const episodeIds = {};
    for (let i = 0; i < numEps; i++) {
      const seq = i + 1;
      const r   = rates[i];
      const isDrop = dropSeqs.has(seq);
      const avgSlice = rates.slice(Math.max(0, i - 5), i);
      const avg = avgSlice.length ? roundTo(avgSlice.reduce((a, b) => a + b, 0) / avgSlice.length) : null;
      const epId = `${showId}_e${seq}`;
      episodeIds[seq] = epId;

      const completions = Math.floor(rand(60000, 600000));
      const drops       = Math.floor(completions * (r / 100));
      const daysAgo     = (numEps - seq) * 7;

      insEp.run(
        epId, showId, `E${seq}`, seq,
        completions, drops,
        r, avg, isDrop ? 1 : 0,
        null, null,   // before/after fix filled in when issue resolved
        isoDate(daysAgo),
      );
      totalEps++;
    }

    // Create 1–2 issues per drop episode
    for (const seq of [...dropSeqs].sort((a, b) => a - b)) {
      const epId     = episodeIds[seq];
      const r        = rates[seq - 1];
      const numIss   = Math.random() < 0.4 ? 2 : 1;
      const daysAgo  = (numEps - seq) * 7;

      const usedSubs = new Set();
      for (let n = 0; n < numIss; n++) {
        let sub = pick(SUBCATEGORIES);
        while (usedSubs.has(sub)) sub = pick(SUBCATEGORIES);
        usedSubs.add(sub);

        const sev      = pick(SEVERITIES);
        const writer   = pick(WRITERS);
        const producer = pick(PRODUCERS);
        const status   = pick(STATUS_POOL);
        const issueId  = randomUUID();

        const writerClosedAt   = ["writer-resolved","sent-to-producer","resolved"].includes(status) ? isoTs(daysAgo - 2) : null;
        const producerClosedAt = ["resolved"].includes(status) ? isoTs(daysAgo - 4) : null;
        const finalClosedAt    = status === "resolved" ? isoTs(daysAgo - 5) : null;

        const writerNote = ["writer-resolved","sent-to-producer","resolved"].includes(status)
          ? pick([
              "Rewrote the scene with better pacing. Added more context earlier in the episode.",
              "Addressed the continuity issue — added a brief callback line in the preceding scene.",
              "Re-edited the audio mix and tightened the scene by ~45 seconds.",
              "Revised character motivation — added internal monologue to make the decision feel earned.",
            ])
          : null;

        insIss.run(
          issueId, showId, epId, sub, sev,
          pick(ANALYSES[sub]),
          JSON.stringify(TOP_COMMENTS[sub]),
          writer.email,
          "writer",
          status,
          writerNote,
          writerClosedAt,
          producerClosedAt,
          finalClosedAt,
        );
        totalIss++;

        // If resolved, update episode with before/after fix
        if (status === "resolved") {
          const afterFix = roundTo(r * rand(0.55, 0.78));
          db.prepare(`
            UPDATE comments_signal_episodes
            SET drop_rate_before_fix = ?, drop_rate_after_fix = ?
            WHERE episode_id = ?
          `).run(r, afterFix, epId);
        }

        // Build activity thread
        const acts = buildThread(issueId, writer, producer, status, daysAgo);
        for (const a of acts) {
          insAct.run(
            a.issueId, a.authorEmail, a.authorRole,
            a.activityType, a.message,
            a.oldStatus || null, a.newStatus || null,
            a.source, a.createdAt,
          );
          totalActs++;
        }
      }
    }

    console.log(`  ${showId}: ${numEps} eps, ${dropSeqs.size} drop eps, issues created`);
  }

  return { totalEps, totalIss, totalActs };
});

const { totalEps, totalIss, totalActs } = seedAll();

db.close();
console.log(`\nDone!`);
console.log(`  ${totalEps} episodes`);
console.log(`  ${totalIss} issues`);
console.log(`  ${totalActs} activity entries`);
console.log(`\nRun: npm run dev`);
