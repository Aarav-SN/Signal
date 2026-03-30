import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      issueId,
      authorEmail,
      authorRole,
      activityType,
      message,
      oldStatus,
      newStatus,
    } = body;

    if (!issueId || !authorEmail || !activityType) {
      return NextResponse.json(
        { error: "issueId, authorEmail, activityType required" },
        { status: 400 }
      );
    }

    await query(
      `INSERT INTO comments_signal_activity
         (issue_id, author_email, author_role, activity_type, message, old_status, new_status, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'app')`,
      [issueId, authorEmail, authorRole || null, activityType, message || null, oldStatus || null, newStatus || null]
    );

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("POST /api/activity error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
