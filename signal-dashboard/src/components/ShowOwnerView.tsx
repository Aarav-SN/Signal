"use client";
import { useState, useEffect } from "react";
import type { Episode, Issue, TeamMember, SignalData } from "@/lib/types";
import { StatusBadge, SeverityBadge, TypeBadge, Badge } from "./Badge";

interface Props {
  data: SignalData;
  initialShowId?: string | null;
  currentUserEmail?: string;
}

export function ShowOwnerView({ data, initialShowId, currentUserEmail }: Props) {
  const { shows, team, ret, issues } = data;
  const me = team.find((t) => t.email === currentUserEmail) || team.find((t) => t.role === "show-owner");

  const [selShow, setSelShow] = useState(initialShowId || shows[0]?.id || "");
  const [selEp, setSelEp] = useState<string | null>(null);
  const [selIssue, setSelIssue] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [reassignId, setReassignId] = useState<string | null>(null);

  useEffect(() => { if (initialShowId) setSelShow(initialShowId); }, [initialShowId]);

  const show = shows.find((s) => s.id === selShow);
  const eps = ret[selShow] || [];
  const showIssues = issues.filter((i) => i.showId === selShow);
  const epIssues = selEp ? showIssues.filter((i) => i.epId === selEp) : [];
  const activeIssue = selIssue ? issues.find((i) => i.id === selIssue) : null;
  const epsWithIssues = new Set(showIssues.map((i) => i.epId));

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const handlePushProducer = async (issueId: string, note?: string) => {
    const iss = issues.find((i) => i.id === issueId); if (!iss) return;
    const producer = team.find((t) => t.role === "producer" && t.shows.includes(iss.showId));
    if (!producer) { showToast("No producer assigned to this show"); return; }
    await data.updateIssue(issueId, { status: "sent-to-producer", assigneeEmail: producer.email, assigneeType: "producer" });
    await data.addActivity({ issueId, authorEmail: me?.email || "", authorRole: "show-owner", activityType: "status_change", oldStatus: iss.status, newStatus: "sent-to-producer", message: `Sent to producer ${producer.name}` });
    if (note?.trim()) {
      await data.addActivity({ issueId, authorEmail: me?.email || "", authorRole: "show-owner", activityType: "comment", message: note.trim() });
    }
    showToast(`Sent to producer — ${producer.name}`);
  };

  const handleMarkDone = async (issueId: string, note?: string) => {
    const iss = issues.find((i) => i.id === issueId); if (!iss) return;
    await data.updateIssue(issueId, { status: "resolved" });
    await data.addActivity({ issueId, authorEmail: me?.email || "", authorRole: "show-owner", activityType: "status_change", oldStatus: iss.status, newStatus: "resolved", message: "Marked resolved by show owner" });
    if (note?.trim()) {
      await data.addActivity({ issueId, authorEmail: me?.email || "", authorRole: "show-owner", activityType: "comment", message: note.trim() });
    }
    showToast("Issue marked resolved");
  };

  const handleAddNote = async (issueId: string, note: string) => {
    if (!note.trim()) return;
    await data.addActivity({ issueId, authorEmail: me?.email || "", authorRole: "show-owner", activityType: "comment", message: note.trim() });
    showToast("Note added");
  };

  const handleReassign = async (issueId: string, target: TeamMember, note?: string) => {
    const iss = issues.find((i) => i.id === issueId); if (!iss) return;
    const newStatus = target.role === "producer" ? "sent-to-producer" : "in-progress";
    await data.updateIssue(issueId, { status: newStatus, assigneeEmail: target.email, assigneeType: target.role });
    const msg = note?.trim()
      ? `Reassigned to ${target.name} (${target.role}): ${note.trim()}`
      : `Reassigned to ${target.name} (${target.role})`;
    await data.addActivity({ issueId, authorEmail: me?.email || "", authorRole: "show-owner", activityType: "reassign", oldStatus: iss.status, newStatus, message: msg });
    setReassignId(null);
    showToast(`Reassigned to ${target.name}`);
  };

  return (
    <div className="so-layout">
      {/* Sidebar */}
      <div className="so-sb">
        <div className="so-sb-hd">
          <div className="so-sb-role">Show Owner</div>
          <div className="so-sb-name">{me?.name || "Show Owner"}</div>
        </div>
        {shows.map((s) => {
          const sIss = issues.filter((i) => i.showId === s.id);
          const open = sIss.filter((i) => ["pending", "in-progress", "sent-to-producer"].includes(i.status)).length;
          const review = sIss.filter((i) => ["writer-resolved", "producer-resolved"].includes(i.status)).length;
          return (
            <div key={s.id} className={`so-si ${selShow === s.id ? "active" : ""}`}
              onClick={() => { setSelShow(s.id); setSelEp(null); setSelIssue(null); }}>
              <div className="so-si-name">{s.title}</div>
              <div className="so-si-meta">{s.code} · {s.type}</div>
              <div className="so-si-badges">
                {open > 0 && <Badge text={`${open} open`} cls="b-pending" />}
                {review > 0 && <Badge text={`${review} review`} cls="b-wrres" />}
              </div>
              <div className="so-si-dot" style={{ background: open > 0 || review > 0 ? "var(--amber)" : "var(--green)" }} />
            </div>
          );
        })}
      </div>

      {/* Center */}
      <div className="so-center">
        {show && (
          <>
            <div className="so-shd">
              <div className="so-shd-top">
                <div>
                  <TypeBadge type={show.type} />{" "}
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, color: "var(--sub)" }}>{show.lang}</span>
                  <div className="so-title">{show.title}</div>
                </div>
                <div className="so-stats">
                  <div><div className="so-sv" style={{ color: "var(--red)" }}>{show.drops}</div><div className="so-sl">Drop Eps</div></div>
                  <div><div className="so-sv" style={{ color: "var(--amber)" }}>{show.pending}</div><div className="so-sl">Pending</div></div>
                </div>
              </div>
              <div className="ep-tabs">
                {eps.filter((e) => epsWithIssues.has(e.epId)).map((e) => (
                  <button key={e.epId} className={`ep-tab ${selEp === e.epId ? "active" : ""}`}
                    onClick={() => { setSelEp(e.epId); const f = showIssues.find((i) => i.epId === e.epId); setSelIssue(f?.id || null); }}>
                    {e.ep}<span className="ep-tab-dot" />
                  </button>
                ))}
                {eps.filter((e) => epsWithIssues.has(e.epId)).length === 0 && (
                  <div style={{ padding: "10px 0", fontSize: 11, fontFamily: "'JetBrains Mono',monospace", color: "var(--faint)" }}>No episodes tracked</div>
                )}
              </div>
            </div>

            <div className="so-ca">
              <div className="so-cc">
                <div className="so-ct">
                  <div>
                    <div className="so-ct-sub">Episode Drop Rate</div>
                    <div className="so-ct-title">{show.title}</div>
                  </div>
                  <div style={{ display: "flex", gap: 20 }}>
                    <div><div className="so-sv" style={{ color: "var(--red)", fontSize: 18 }}>{eps.filter((p) => p.drop).length}</div><div className="so-sl">Drop Eps</div></div>
                    <div><div className="so-sv" style={{ color: (eps.at(-1)?.r || 0) <= 15 ? "var(--green)" : "var(--amber)", fontSize: 18 }}>{eps.at(-1)?.r || "—"}%</div><div className="so-sl">Latest Drop</div></div>
                  </div>
                </div>
                <div className="so-hint">↓ Red dots = drop rate spikes · click to inspect issues</div>
                {eps.length > 0 ? (
                  <RetentionChart eps={eps} selEp={selEp} epsWithIssues={epsWithIssues}
                    onEpClick={(epId) => { setSelEp(epId); const f = showIssues.find((i) => i.epId === epId); setSelIssue(f?.id || null); }} />
                ) : (
                  <div style={{ padding: 24, textAlign: "center", color: "var(--faint)", fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>No drop rate data</div>
                )}

                {selEp ? (
                  epIssues.length > 0 ? (
                    <div className="pills-strip">
                      {epIssues.map((iss) => {
                        const sc = { critical: "var(--red)", high: "var(--amber)", medium: "var(--blue)" }[iss.severity] || "var(--sub)";
                        return (
                          <div key={iss.id} className={`drop-pill ${selIssue === iss.id ? "sel" : ""}`}
                            onClick={() => setSelIssue(selIssue === iss.id ? null : iss.id)}>
                            <div className="pill-dot" style={{ background: sc }} />
                            <span style={{ textTransform: "capitalize" }}>{iss.subcategory}</span>
                            <SeverityBadge severity={iss.severity} />
                            <StatusBadge status={iss.status} />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: "12px 20px", fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: "var(--green)" }}>✓ No open issues for this episode</div>
                  )
                ) : (
                  <div style={{ padding: "12px 20px", fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: "var(--faint)" }}>Click a drop point or episode tab to inspect issues</div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Detail panel */}
      <div className="so-det">
        {activeIssue ? (
          <IssueDetail issue={activeIssue} team={team} onClose={() => setSelIssue(null)}
            onPushProducer={handlePushProducer} onMarkDone={handleMarkDone}
            onAddNote={handleAddNote}
            onReassignClick={() => setReassignId(activeIssue.id)} />
        ) : (
          <div className="so-det-empty"><span style={{ fontSize: 28, opacity: 0.4 }}>◎</span><span>Select a drop to inspect</span></div>
        )}
      </div>

      {/* Reassign Modal */}
      {reassignId && (
        <ReassignModal
          issue={issues.find((i) => i.id === reassignId)!}
          team={team}
          onReassign={(target, note) => handleReassign(reassignId, target, note)}
          onClose={() => setReassignId(null)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function RetentionChart({ eps, selEp, epsWithIssues, onEpClick }: {
  eps: Episode[]; selEp: string | null; epsWithIssues: Set<string>; onEpClick: (id: string) => void;
}) {
  const W = 520, H = 200, PL = 40, PR = 16, PT = 20, PB = 30;
  const cw = W - PL - PR, ch = H - PT - PB;
  const rawMin = Math.min(...eps.map((p) => p.r));
  const rawMax = Math.max(...eps.map((p) => p.r));
  const minR = Math.max(0, Math.floor(rawMin / 5) * 5 - 5);
  const maxR = Math.ceil(rawMax / 5) * 5 + 5;
  const cx = (i: number) => PL + (i / (eps.length - 1 || 1)) * cw;
  const cy = (v: number) => PT + ch - ((v - minR) / (maxR - minR)) * ch;

  const linePath = eps.map((p, i) => `${i === 0 ? "M" : "L"}${cx(i)},${cy(p.r)}`).join(" ");
  const fillPath = linePath + ` L${cx(eps.length - 1)},${PT + ch} L${cx(0)},${PT + ch} Z`;

  return (
    <div className="chart-wrap">
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#D4A843" stopOpacity="0.2" />
            <stop offset="95%" stopColor="#D4A843" stopOpacity="0" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }, (_, i) => Math.round(minR + ((maxR - minR) * (i + 1)) / 6)).map((v) => (
          <g key={v}>
            <line x1={PL} y1={cy(v)} x2={W - PR} y2={cy(v)} stroke="#1E2438" strokeWidth="1" strokeDasharray="2 6" />
            <text x={PL - 4} y={cy(v) + 4} textAnchor="end" fill="#3A4268" fontSize="9" fontFamily="JetBrains Mono">{v}%</text>
          </g>
        ))}
        {selEp && (() => { const idx = eps.findIndex((p) => p.epId === selEp); if (idx < 0) return null; return <rect x={cx(idx) - 14} y={PT} width="28" height={ch} fill="rgba(212,168,67,0.06)" rx="3" />; })()}
        <path d={fillPath} fill="url(#rg)" />
        <path d={linePath} fill="none" stroke="#D4A843" strokeWidth="2" />
        {eps.map((p, i) => {
          const x = cx(i), y = cy(p.r), isSel = selEp === p.epId, hasIss = epsWithIssues.has(p.epId);
          return (
            <g key={p.epId} style={{ cursor: "pointer" }} onClick={() => onEpClick(p.epId)}>
              <text x={x} y={H - 4} textAnchor="middle" fill="#3A4268" fontSize="9" fontFamily="JetBrains Mono">{p.ep}</text>
              {p.drop ? (
                <>
                  <circle cx={x} cy={y} r={isSel ? 9 : 7} fill={isSel ? "var(--red)" : "rgba(255,69,96,0.12)"} stroke="var(--red)" strokeWidth={isSel ? 2 : 1.5} />
                  <text x={x} y={y - 13} textAnchor="middle" fill="var(--red)" fontSize="9" fontFamily="JetBrains Mono" fontWeight="600">▲{p.r}%</text>
                </>
              ) : (
                <circle cx={x} cy={y} r="4" fill={isSel ? "var(--gold)" : "#D4A843"} stroke="#060810" strokeWidth={isSel ? 2 : 1.5} />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function IssueDetail({ issue, team, onClose, onPushProducer, onMarkDone, onAddNote, onReassignClick }: {
  issue: Issue; team: TeamMember[]; onClose: () => void;
  onPushProducer: (id: string, note?: string) => void;
  onMarkDone: (id: string, note?: string) => void;
  onAddNote: (id: string, note: string) => void;
  onReassignClick: () => void;
}) {
  const [note, setNote] = useState("");
  const a = team.find((t) => t.email === issue.assigneeEmail);
  const ac = a?.color || "#888";

  const sendNote = () => {
    if (!note.trim()) return;
    onAddNote(issue.id, note);
    setNote("");
  };

  let actionSection;
  if (["pending", "in-progress"].includes(issue.status)) {
    actionSection = (
      <>
        <div className="act-hint">Assigned to {issue.assigneeType} — awaiting resolution</div>
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onReassignClick}>Reassign</button>
        </div>
      </>
    );
  } else if (issue.status === "writer-resolved") {
    actionSection = (
      <>
        <div className="st-gold" style={{ marginBottom: 6 }}>↑ Writer resolved — your action needed</div>
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onReassignClick}>Reassign</button>
          <button className="btn btn-gold" onClick={() => { onPushProducer(issue.id, note); setNote(""); }}>Send to Producer</button>
          <button className="btn btn-grn" onClick={() => { onMarkDone(issue.id, note); setNote(""); }}>Approve + Close</button>
        </div>
      </>
    );
  } else if (issue.status === "producer-resolved") {
    actionSection = (
      <>
        <div className="st-teal" style={{ marginBottom: 6 }}>↑ Producer resolved — your approval needed</div>
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onReassignClick}>Reassign</button>
          <button className="btn btn-grn" onClick={() => { onMarkDone(issue.id, note); setNote(""); }}>Approve + Close</button>
        </div>
      </>
    );
  } else if (issue.status === "sent-to-producer") {
    actionSection = (
      <>
        <div className="st-teal">↷ With producer — waiting for resolution</div>
        <div className="btn-row">
          <button className="btn btn-outline" onClick={onReassignClick}>Reassign</button>
        </div>
      </>
    );
  } else if (issue.status === "resolved") {
    actionSection = <div className="st-green">✓ Resolved{issue.finalClosedAt ? ` · ${issue.finalClosedAt}` : ""} — tracked in Databricks</div>;
  }

  return (
    <>
      <div className="so-det-hd">
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
          <div className="so-det-scene" style={{ textTransform: "capitalize" }}>{issue.subcategory} Issue</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="so-det-drop">▼</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <SeverityBadge severity={issue.severity} />
            <StatusBadge status={issue.status} />
          </div>
        </div>
      </div>
      <div className="so-det-body">
        <div>
          <div className="det-lbl">Analysis</div>
          <div className="det-analysis">{issue.analysis}</div>
        </div>
        {issue.topComments?.length > 0 && (
          <div>
            <div className="det-lbl">Top Viewer Comments</div>
            {issue.topComments.map((c, i) => (
              <div key={i} className="cmt-row">
                <div className="cmt-t">&ldquo;{c.text}&rdquo;</div>
                <div className="cmt-n">{c.engagement_score?.toLocaleString()}</div>
              </div>
            ))}
          </div>
        )}
        <div className="divider" />
        <div>
          <div className="det-lbl">Assigned to</div>
          <div className="ass-row">
            <div className="av" style={{ background: ac + "20", color: ac }}>{a?.initials || "??"}</div>
            <div><div className="av-name">{a?.name || issue.assigneeEmail}</div><div className="av-role">{issue.assigneeType}</div></div>
          </div>
        </div>
        {issue.writerNote && (
          <div>
            <div className="wn-lbl">Writer&apos;s Note</div>
            <div className="wn-box">{issue.writerNote}</div>
          </div>
        )}
        {issue.thread?.length > 0 && (
          <div>
            <div className="det-lbl">{issue.thread.length} message{issue.thread.length > 1 ? "s" : ""} in thread</div>
            <div className="thread">
              {issue.thread.map((m, i) => (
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
        {issue.status !== "resolved" && (
          <div>
            <div className="det-lbl">Add Note</div>
            <textarea className="ni" value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note, feedback, or instructions..." />
            <button className="btn btn-outline" style={{ marginTop: 6 }} onClick={sendNote}>
              Post Note
            </button>
          </div>
        )}
      </div>
      <div className="so-act">{actionSection}</div>
    </>
  );
}

function ReassignModal({ issue, team, onReassign, onClose }: {
  issue: Issue; team: TeamMember[];
  onReassign: (target: TeamMember, note?: string) => void; onClose: () => void;
}) {
  const [note, setNote] = useState("");
  const candidates = team.filter(
    (t) => (t.role === "writer" || t.role === "producer") && t.shows.includes(issue.showId)
  );
  const writers = candidates.filter((t) => t.role === "writer");
  const producers = candidates.filter((t) => t.role === "producer");

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontFamily: "'DM Serif Display',serif", fontSize: 16, color: "var(--fg)" }}>Reassign Issue</div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: "var(--sub)", marginBottom: 16 }}>
          Currently assigned to <span style={{ color: "var(--fg)" }}>{issue.assigneeEmail}</span> ({issue.assigneeType})
        </div>

        <div style={{ marginBottom: 16 }}>
          <textarea className="ni" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note for the assignee (optional)..."
            style={{ minHeight: 60 }} />
        </div>

        {writers.length > 0 && (
          <>
            <div className="reassign-group-label">Writers</div>
            {writers.map((t) => (
              <button key={t.id} className={`reassign-option ${t.email === issue.assigneeEmail ? "current" : ""}`}
                onClick={() => onReassign(t, note)}>
                <div className="av" style={{ background: t.color + "20", color: t.color, width: 28, height: 28, fontSize: 10 }}>{t.initials}</div>
                <div>
                  <div style={{ fontSize: 12, color: "var(--fg)" }}>{t.name}</div>
                  <div style={{ fontSize: 10, color: "var(--sub)" }}>{t.email}</div>
                </div>
                {t.email === issue.assigneeEmail && <span className="reassign-current-tag">Current</span>}
              </button>
            ))}
          </>
        )}

        {producers.length > 0 && (
          <>
            <div className="reassign-group-label">Producers</div>
            {producers.map((t) => (
              <button key={t.id} className={`reassign-option ${t.email === issue.assigneeEmail ? "current" : ""}`}
                onClick={() => onReassign(t, note)}>
                <div className="av" style={{ background: t.color + "20", color: t.color, width: 28, height: 28, fontSize: 10 }}>{t.initials}</div>
                <div>
                  <div style={{ fontSize: 12, color: "var(--fg)" }}>{t.name}</div>
                  <div style={{ fontSize: 10, color: "var(--sub)" }}>{t.email}</div>
                </div>
                {t.email === issue.assigneeEmail && <span className="reassign-current-tag">Current</span>}
              </button>
            ))}
          </>
        )}

        {candidates.length === 0 && (
          <div style={{ padding: 20, textAlign: "center", color: "var(--faint)", fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>
            No writers or producers assigned to this show
          </div>
        )}
      </div>
    </div>
  );
}
