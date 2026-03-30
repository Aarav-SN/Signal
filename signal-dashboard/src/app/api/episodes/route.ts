import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  // All episodes grouped by show for retention charts
  const rows = await query<Record<string, unknown>>(`
    SELECT
      episode_id          AS epId,
      show_id             AS showId,
      episode_code        AS ep,
      seq_number          AS seqNumber,
      drop_rate_pct       AS r,
      running_avg_drop_rate_pct AS runningAvg,
      ROUND(drop_rate_pct - COALESCE(running_avg_drop_rate_pct, drop_rate_pct), 2) AS delta,
      is_drop_flag        AS \`drop\`,
      drop_rate_before_fix AS dropBeforeFix,
      drop_rate_after_fix  AS dropAfterFix,
      air_date            AS airDate
    FROM comments_signal_episodes
    ORDER BY show_id, seq_number
  `);

  // Group by show_id → RET object
  const ret: Record<string, unknown[]> = {};
  for (const row of rows) {
    const showId = row.showId as string;
    if (!ret[showId]) ret[showId] = [];
    ret[showId].push({
      ...row,
      r: Number(row.r) || 0,
      runningAvg: row.runningAvg != null ? Number(row.runningAvg) : null,
      delta: row.delta != null ? Number(row.delta) : null,
      drop: row.drop === 1,
    });
  }

  return NextResponse.json(ret);
}
