"use client";
import { useState } from "react";
import type { SignalData } from "@/lib/types";
import { StatusBadge, SeverityBadge } from "./Badge";

interface Props {
  data: SignalData;
  role: "writer" | "producer";
  defaultEmail: string;
  label: string;
}

export function WorkerView({ data, role, defaultEmail, label }: Props) {
  const { shows, team, issues } = data;
  const [selId, setSelId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState("");

  const person = team.find((t) => t.email === defaultEmail);
  const myIssues = issues.filter((i) => i.assigneeEmail === defaultEmail && i.assigneeType === role);
  const selected = selId ? issues.find((i) => i.id === selId) : null;

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const handleAddNote = async () => {
    if (!note.trim() || !selId) return;
    await data.addActivity({ issueId: selId, authorEmail: defaultEmail, authorRole: role, activityType: "comment", message: note.trim() });
    setNote(""); showToast("Note added");
  };

  const handleResolve = async () => {
    if (!selId || !selected) return;
    if (role === "writer") {
      await data.updateIssue(selId, { status: "writer-resolved", writerNote: note.trim() || undefined });
      await data.addActivity({ issueId: selId, authorEmail: defaultEmail, authorRole: role, activityType: "status_change", oldStatus: selected.status, newStatus: "writer-resolved", message: note.trim() || "Marked resolved by writer" });
      showToast("Marked resolved — Show Owner will review");
    } else {
      await data.updateIssue(selId, { status: "producer-resolved" });
      await data.addActivity({ issueId: selId, authorEmail: defaultEmail, authorRole: role, activityType: "status_change", oldStatus: selected.status, newStatus: "producer-resolved", message: note.trim() || "Resolved by producer — awaiting Show Owner approval" });
      showToast("Marked resolved — Show Owner will review");
    }
    setNote("");
  };

  const canAct = selected && !["resolved", "sent-to-producer"].includes(selected.status) && role === "writer";
  const canActProducer = selected && !["resolved", "producer-resolved"].includes(selected.status) && role === "producer";

  return (
    <div className="wp-layout">
      {/* List */}
      <div className="wp-list">
        <div className="wp-lhd">
          <div className="wp-lname">{person?.name || defaultEmail}</div>
          <div className="wp-lrole">{label} · Assigned Issues</div>
        </div>
        {myIssues.map((iss) => {
          const sh = shows.find((s) => s.id === iss.showId);
          const epMatch = iss.epId.match(/_e(\d+)$/);
          const epLabel = epMatch ? `Episode ${epMatch[1]}` : iss.epId;
          return (
            <div key={iss.id} className={`wp-item ${selId === iss.id ? "active" : ""}`}
              onClick={() => { setSelId(iss.id); setNote(""); }}>
              <div className="wp-ishow">{sh?.title || iss.showId}</div>
              <div className="wp-iep">{epLabel}</div>
              <div className="wp-iscene" style={{ textTransform: "capitalize" }}>{iss.subcategory} Issue</div>
              <div className="wp-ibot"><SeverityBadge severity={iss.severity} /><StatusBadge status={iss.status} /></div>
            </div>
          );
        })}
        {myIssues.length === 0 && (
          <div style={{ padding: 16, color: "var(--faint)", fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>No issues assigned</div>
        )}
      </div>

      {/* Detail */}
      <div className="wp-det">
        {selected ? (
          <>
            <div className="dc">
              <div className="dc-top">
                <div className="dc-scene" style={{ textTransform: "capitalize" }}>{selected.subcategory} Issue</div>
                <div className="dc-drop">▼</div>
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                <SeverityBadge severity={selected.severity} />
                <StatusBadge status={selected.status} />
              </div>
              <div className="dc-analysis">{selected.analysis}</div>
            </div>

            {role === "producer" && selected.writerNote && (
              <div className="dc">
                <div className="ctx-lbl">Writer&apos;s Note (handoff context)</div>
                <div className="ctx-box">{selected.writerNote}</div>
              </div>
            )}

            {selected.topComments?.length > 0 && (
              <div className="dc">
                <div className="slabel" style={{ marginBottom: 10 }}>What viewers said</div>
                {selected.topComments.map((c, i) => (
                  <div key={i} className="cmt-row">
                    <div className="cmt-t">&ldquo;{c.text}&rdquo;</div>
                    <div className="cmt-n">{c.engagement_score?.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}

            {selected.thread?.length > 0 && (
              <div className="dc">
                <div className="slabel" style={{ marginBottom: 12 }}>Thread</div>
                <div className="thread">
                  {selected.thread.map((m, i) => (
                    <div key={i} className="tmsg">
                      <div className="tav" style={{ background: m.color + "20", color: m.color }}>{m.initials}</div>
                      <div>
                        <div className="tsender">{m.from}<span className="ttime">{m.time}</span></div>
                        <div className="ttext">{m.text}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(canAct || canActProducer) && (
              <div className="dc">
                <div className="slabel" style={{ marginBottom: 10 }}>
                  {role === "writer" ? "Add Note + Mark Resolved" : "Production Note + Final Resolve"}
                </div>
                <textarea className="ni" value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder={role === "writer" ? "Describe your fix, what you changed, any flags for the producer..." : "Describe what was changed — audio mix, score levels, sound effects..."} />
                <div style={{ display: "flex", gap: 8 }}>
                  {role === "writer" && <button className="btn-lg btn-lg-ghost" onClick={handleAddNote}>Add Note</button>}
                  <button className={`btn-lg ${role === "writer" ? "btn-lg-grn" : "btn-lg-teal"}`} onClick={handleResolve}>
                    {role === "writer" ? "Mark Resolved →" : "Mark Resolved — Final ✓"}
                  </button>
                </div>
                <div style={{ marginTop: 10, fontSize: 11, fontFamily: "'JetBrains Mono',monospace", color: "var(--faint)", lineHeight: 1.6 }}>
                  {role === "writer" ? "Marking resolved sends this to the Show Owner to review. Your note travels with it."
                    : "Final step — resolved date sent to Databricks to track drop rate change."}
                </div>
              </div>
            )}

            {selected.status === "writer-resolved" && role === "writer" && (
              <div style={{ background: "var(--goldbg)", border: "1px solid var(--gold)", borderRadius: 8, padding: "12px 14px", fontSize: 12, color: "var(--gold)", fontFamily: "'JetBrains Mono',monospace" }}>
                ✓ Submitted {selected.writerClosedAt} — waiting for Show Owner review
              </div>
            )}
            {selected.status === "producer-resolved" && role === "producer" && (
              <div style={{ background: "rgba(45,212,191,.08)", border: "1px solid var(--teal)", borderRadius: 8, padding: "12px 14px", fontSize: 12, color: "var(--teal)", fontFamily: "'JetBrains Mono',monospace" }}>
                ✓ Submitted — waiting for Show Owner approval
              </div>
            )}
            {selected.status === "resolved" && (
              <div style={{ background: "var(--greenbg)", border: "1px solid var(--green)", borderRadius: 8, padding: "12px 14px", fontSize: 12, color: "var(--green)", fontFamily: "'JetBrains Mono',monospace" }}>
                ✓ Final resolution logged {selected.finalClosedAt} — tracked in Databricks
              </div>
            )}
          </>
        ) : (
          <div className="wp-empty">
            <span style={{ fontSize: 32 }}>◎</span>
            <span style={{ fontSize: 13 }}>Select an issue</span>
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
