import { NextResponse } from "next/server";
import { TEAM } from "@/lib/team";
import { query } from "@/lib/db";

export async function GET() {
  // Enrich team with actual show assignments from issues + shows tables
  const issueShows = await query<{ email: string; show_id: string }>(`
    SELECT DISTINCT assignee_email AS email, show_id
    FROM comments_signal_issues
  `);
  const ownerShows = await query<{ email: string; show_id: string }>(`
    SELECT DISTINCT owner_email AS email, show_id
    FROM comments_signal_shows
    WHERE is_active = 1
  `);

  const showsByEmail: Record<string, Set<string>> = {};
  for (const r of [...issueShows, ...ownerShows]) {
    if (!showsByEmail[r.email]) showsByEmail[r.email] = new Set();
    showsByEmail[r.email].add(r.show_id);
  }

  const enriched = TEAM.map((t) => ({
    ...t,
    shows: Array.from(showsByEmail[t.email] || []),
  }));

  return NextResponse.json(enriched);
}
