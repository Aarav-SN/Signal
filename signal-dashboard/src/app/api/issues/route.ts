import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { teamByEmail } from "@/lib/team";

export async function GET() {
  try {
    const rows = await query<Record<string, unknown>>(`
      SELECT
        i.issue_id        AS id,
        i.show_id         AS showId,
        i.episode_id      AS epId,
        i.subcategory,
        i.severity,
        i.analysis,
        i.top_comments    AS topComments,
        i.assignee_email  AS assigneeEmail,
        i.assignee_type   AS assigneeType,
        i.status,
        i.writer_note     AS writerNote,
        i.writer_closed_at    AS writerClosedAt,
        i.final_closed_at     AS finalClosedAt
      FROM comments_signal_issues i
      ORDER BY i.show_id, i.episode_id
    `);

    // Fetch all activity for threads
    const activity = await query<Record<string, unknown>>(`
      SELECT
        issue_id      AS issueId,
        author_email  AS authorEmail,
        author_role   AS authorRole,
        activity_type AS activityType,
        message,
        old_status    AS oldStatus,
        new_status    AS newStatus,
        created_at    AS createdAt
      FROM comments_signal_activity
      ORDER BY created_at ASC
    `);

    // Group activity by issue
    const actByIssue: Record<string, Record<string, unknown>[]> = {};
    for (const a of activity) {
      const iid = a.issueId as string;
      if (!actByIssue[iid]) actByIssue[iid] = [];
      actByIssue[iid].push(a);
    }

    const issues = rows.map((row) => {
      const id = row.id as string;
      const thread = (actByIssue[id] || [])
        .filter((a) => a.message) // show any activity that has a message
        .map((a) => {
          const member = teamByEmail(a.authorEmail as string);
          return {
            from: member?.name || (a.authorEmail as string),
            initials: member?.initials || "??",
            color: member?.color || "#888",
            time: formatTime(a.createdAt as string),
            text: a.message as string,
            role: member?.role || a.authorRole,
            activityType: a.activityType as string,
          };
        });

      // Parse top_comments — stored as JSON in DB
      let topComments: unknown[] = [];
      try {
        const tc = row.topComments;
        if (typeof tc === "string") topComments = JSON.parse(tc);
        else if (Array.isArray(tc)) topComments = tc;
        else if (tc && typeof tc === "object") topComments = Object.values(tc);
      } catch {
        topComments = [];
      }

      return {
        ...row,
        topComments,
        thread,
        producerClosedAt: null,
        scene: `${capitalize(row.subcategory as string)} Issue`,
      };
    });

    return NextResponse.json(issues);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("GET /api/issues error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { issueId, status, writerNote, assigneeEmail, assigneeType } = body;

    if (!issueId) {
      return NextResponse.json({ error: "issueId required" }, { status: 400 });
    }

    const updates: string[] = [];
    const params: (string | number | null)[] = [];

    if (status) {
      updates.push("status = ?");
      params.push(status);
      if (status === "writer-resolved") {
        updates.push("writer_closed_at = CURRENT_TIMESTAMP");
      }
      if (status === "resolved") {
        updates.push("final_closed_at = CURRENT_TIMESTAMP");
      }
      if (status === "in-progress") {
        updates.push("writer_closed_at = NULL");
      }
    }
    if (writerNote !== undefined) {
      updates.push("writer_note = ?");
      params.push(writerNote);
    }
    if (assigneeEmail) {
      updates.push("assignee_email = ?");
      params.push(assigneeEmail);
    }
    if (assigneeType) {
      updates.push("assignee_type = ?");
      params.push(assigneeType);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "nothing to update" }, { status: 400 });
    }

    params.push(issueId);
    await query(
      `UPDATE comments_signal_issues SET ${updates.join(", ")} WHERE issue_id = ?`,
      params
    );

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("PATCH /api/issues error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function formatTime(dt: string | Date): string {
  const d = new Date(dt);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
