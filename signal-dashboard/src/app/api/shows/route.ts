import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  // Shows with computed pending, drops, trend from episodes + issues
  const rows = await query<Record<string, unknown>>(`
    SELECT
      s.show_id   AS id,
      UPPER(SUBSTR(s.show_id, 1, 3)) AS code,
      s.title,
      s.type,
      s.language  AS lang,
      s.owner_email AS owner,
      COALESCE(iss.pending, 0) AS pending,
      COALESCE(ep.drops, 0)    AS drops,
      COALESCE(ep.trend, 0)    AS trend
    FROM comments_signal_shows s
    LEFT JOIN (
      SELECT show_id,
             COUNT(*) AS pending
      FROM comments_signal_issues
      WHERE status NOT IN ('resolved')
      GROUP BY show_id
    ) iss ON iss.show_id = s.show_id
    LEFT JOIN (
      SELECT show_id,
             SUM(is_drop_flag) AS drops,
             ROUND(AVG(drop_rate_pct - COALESCE(running_avg_drop_rate_pct, drop_rate_pct)), 1) AS trend
      FROM comments_signal_episodes
      GROUP BY show_id
    ) ep ON ep.show_id = s.show_id
    WHERE s.is_active = 1
    ORDER BY s.title
  `);
  return NextResponse.json(rows);
}
