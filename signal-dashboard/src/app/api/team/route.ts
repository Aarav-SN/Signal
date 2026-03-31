import { NextResponse } from "next/server";
import { TEAM } from "@/lib/team";
import { query } from "@/lib/db";

export async function GET() {
  // Show assignments come from DB — update this table to change who works on what
  const assignments = await query<{ email: string; show_id: string }>(
    `SELECT email, show_id FROM comments_signal_show_assignments`
  );

  // Also include show owners from the shows table
  const ownerShows = await query<{ email: string; show_id: string }>(
    `SELECT DISTINCT owner_email AS email, show_id FROM comments_signal_shows WHERE is_active = 1`
  );

  const showsByEmail: Record<string, Set<string>> = {};
  for (const r of [...assignments, ...ownerShows]) {
    if (!showsByEmail[r.email]) showsByEmail[r.email] = new Set();
    showsByEmail[r.email].add(r.show_id);
  }

  const enriched = TEAM.map((t) => ({
    ...t,
    shows: Array.from(showsByEmail[t.email] || []),
  }));

  return NextResponse.json(enriched);
}
