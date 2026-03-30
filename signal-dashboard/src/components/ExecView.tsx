"use client";
import { useState } from "react";
import type { Show, SignalData } from "@/lib/types";

const TC: Record<string, string> = { PGC: "#D4A843", UGC: "#4F8EF7", AI: "#2DD4BF" };

interface Props {
  data: SignalData;
  onShowClick: (id: string) => void;
}

export function ExecView({ data, onShowClick }: Props) {
  const { shows, issues } = data;
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [langFilter, setLangFilter] = useState("ALL");
  const [tip, setTip] = useState<{ show: Show; x: number; y: number } | null>(null);

  const filtered = shows.filter(
    (s) => (typeFilter === "ALL" || s.type === typeFilter) && (langFilter === "ALL" || s.lang === langFilter)
  );
  const atRisk = filtered.filter((s) => s.pending >= 3 || s.drops >= 3).length;
  const resolved = issues.filter((i) => i.status === "resolved").length;
  const langs = [...new Set(shows.map((s) => s.lang))];

  const lifts: { show: string; ep: string; before: number; after: number; delta: string }[] = [];
  for (const [showId, eps] of Object.entries(data.ret)) {
    const show = shows.find((s) => s.id === showId);
    for (const ep of eps) {
      if (ep.dropBeforeFix && ep.dropAfterFix && ep.dropAfterFix < ep.dropBeforeFix) {
        lifts.push({
          show: show?.title || showId, ep: ep.ep || "",
          before: ep.dropBeforeFix, after: ep.dropAfterFix,
          delta: `-${(ep.dropBeforeFix - ep.dropAfterFix).toFixed(0)}%`,
        });
      }
    }
  }
  lifts.sort((a, b) => parseFloat(b.delta) - parseFloat(a.delta));

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {/* Filter bar */}
      <div className="filter-bar">
        <span className="filter-lbl">Content</span>
        <div className="filter-group">
          {["ALL", "PGC", "UGC", "AI"].map((t) => (
            <button key={t} className={`filter-btn ${typeFilter === t ? "active" : ""}`} onClick={() => setTypeFilter(t)}>{t}</button>
          ))}
        </div>
        <div className="filter-sep" />
        <span className="filter-lbl">Language</span>
        <select className="filter-select" value={langFilter} onChange={(e) => setLangFilter(e.target.value)}>
          <option value="ALL">ALL</option>
          {langs.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {/* KPI bar */}
      <div className="kpi-bar">
        <div className="kpi-cell">
          <div className="kpi-val">{filtered.length}</div>
          <div className="kpi-label">Active Shows</div>
          <div className="kpi-sub" style={{ color: "var(--sub)" }}>In current filter</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-val" style={{ color: "var(--red)" }}>{atRisk}</div>
          <div className="kpi-label">Shows at Risk</div>
          <div className="kpi-sub" style={{ color: "var(--red)" }}>{atRisk} in danger zone</div>
        </div>
        <div className="kpi-cell">
          <div className="kpi-val" style={{ color: "var(--green)" }}>{resolved}</div>
          <div className="kpi-label">Resolved Issues</div>
          <div className="kpi-sub" style={{ color: "var(--green)" }}>{resolved} total resolved</div>
        </div>
      </div>

      {/* Body */}
      <div className="exec-body">
        <div className="quadrant-wrap">
          <div className="slabel">Show Landscape — Episodes With Drops vs Pending Issues</div>
          <QuadrantChart shows={filtered} onShowClick={onShowClick}
            onHover={(show, e) => setTip(show ? { show, x: e.clientX, y: e.clientY } : null)} />
          <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
            {Object.entries(TC).map(([type, color]) => (
              <div key={type} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontFamily: "'JetBrains Mono',monospace", color: "var(--sub)" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />{type}
              </div>
            ))}
          </div>
        </div>

        <div className="exec-bottom">
          <div>
            <div className="slabel">Top 10 — Fixes Needed</div>
            <Top10 shows={filtered} onShowClick={onShowClick} />
          </div>
          <div>
            <div className="slabel">Top Retention Lifts from Fixes</div>
            <LiftCards lifts={lifts.slice(0, 3)} />
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tip && (
        <div className="q-tip" style={{ display: "block", left: tip.x + 14, top: tip.y - 20 }}>
          <div className="qt-title">{tip.show.title}</div>
          <div className="qt-row"><span>Type</span><span>{tip.show.type}</span></div>
          <div className="qt-row"><span>Ep w/ Drops</span><span style={{ color: "var(--red)" }}>{tip.show.drops}</span></div>
          <div className="qt-row"><span>Pending</span><span style={{ color: "var(--amber)" }}>{tip.show.pending}</span></div>
          <div className="qt-row"><span>Trend</span><span style={{ color: tip.show.trend < 0 ? "var(--red)" : "var(--green)" }}>{tip.show.trend > 0 ? "+" : ""}{tip.show.trend}%</span></div>
        </div>
      )}
    </div>
  );
}

function QuadrantChart({ shows, onShowClick, onHover }: {
  shows: Show[]; onShowClick: (id: string) => void;
  onHover: (show: Show | null, e: React.MouseEvent) => void;
}) {
  const W = 580, H = 300, P = 44, MX = 4, MY = 3;
  const maxX = Math.max(...shows.map((s) => s.pending), 7) + 1;
  const maxY = Math.max(...shows.map((s) => s.drops), 6) + 1;
  const cx = (v: number) => P + (v / maxX) * (W - P * 2);
  const cy = (v: number) => H - P - (v / maxY) * (H - P * 2);
  const mx = cx(MX), my = cy(MY);

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }}>
      <rect x={P} y={P} width={mx - P} height={my - P} fill="rgba(46,204,143,0.04)" rx="3" />
      <rect x={mx} y={P} width={W - P - mx} height={my - P} fill="rgba(245,158,11,0.04)" rx="3" />
      <rect x={P} y={my} width={mx - P} height={H - P - my} fill="rgba(79,142,247,0.04)" rx="3" />
      <rect x={mx} y={my} width={W - P - mx} height={H - P - my} fill="rgba(255,69,96,0.06)" rx="3" />
      <line x1={mx} y1={P} x2={mx} y2={H - P} stroke="#2E3850" strokeWidth="1.5" strokeDasharray="4 3" />
      <line x1={P} y1={my} x2={W - P} y2={my} stroke="#2E3850" strokeWidth="1.5" strokeDasharray="4 3" />
      <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="#2E3850" strokeWidth="1" />
      <line x1={P} y1={P} x2={P} y2={H - P} stroke="#2E3850" strokeWidth="1" />
      <text x={P + 8} y={P + 13} fill="rgba(46,204,143,0.5)" fontSize="8" fontFamily="JetBrains Mono" letterSpacing="1">HEALTHY</text>
      <text x={mx + 8} y={P + 13} fill="rgba(245,158,11,0.5)" fontSize="8" fontFamily="JetBrains Mono" letterSpacing="1">ON TRACK</text>
      <text x={P + 8} y={H - P - 7} fill="rgba(79,142,247,0.5)" fontSize="8" fontFamily="JetBrains Mono" letterSpacing="1">PROCESS GAP</text>
      <text x={mx + 8} y={H - P - 7} fill="rgba(255,69,96,0.6)" fontSize="8" fontFamily="JetBrains Mono" letterSpacing="1">CRISIS ZONE</text>
      <text x={W / 2} y={H - 5} fill="#3A4268" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" letterSpacing="1">PENDING ISSUES →</text>
      <text x="11" y={H / 2} fill="#3A4268" fontSize="9" fontFamily="JetBrains Mono" textAnchor="middle" letterSpacing="1" transform={`rotate(-90,11,${H / 2})`}>EPISODES WITH DROPS →</text>
      {shows.map((sh) => {
        const x = cx(sh.pending), y = cy(sh.drops), c = TC[sh.type] || "#888";
        return (
          <g key={sh.id} className="q-dot-g" onClick={() => onShowClick(sh.id)}
            onMouseEnter={(e) => onHover(sh, e)} onMouseMove={(e) => onHover(sh, e)} onMouseLeave={(e) => onHover(null, e)}>
            <circle cx={x} cy={y} r="15" fill={c + "18"} stroke={c} strokeWidth="1" />
            <text x={x} y={y + 4} textAnchor="middle" fill={c} fontSize="9" fontFamily="JetBrains Mono" fontWeight="500">{sh.code}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Top10({ shows, onShowClick }: { shows: Show[]; onShowClick: (id: string) => void }) {
  const sorted = [...shows].filter((s) => s.pending > 0 || s.drops > 0)
    .map((s) => ({ ...s, u: s.pending * 2 + s.drops })).sort((a, b) => b.u - a.u).slice(0, 10);
  const max = sorted[0]?.u || 1;

  return (
    <div className="t10-wrap">
      <div className="t10-head">
        <span className="t10-col">#</span><span className="t10-col">Show</span>
        <span className="t10-col" style={{ textAlign: "center" }}>Drops</span>
        <span className="t10-col" style={{ textAlign: "center" }}>Pending</span>
        <span className="t10-col">Urgency</span>
      </div>
      {sorted.map((s, i) => {
        const pct = Math.round((s.u / max) * 100);
        const bc = pct > 70 ? "var(--red)" : pct > 40 ? "var(--amber)" : "var(--blue)";
        return (
          <div key={s.id} className="t10-row" onClick={() => onShowClick(s.id)}>
            <div className="t10-rank">{i + 1}</div>
            <div><div className="t10-title">{s.title}</div><div className="t10-sub">{s.code} · {s.type} · {s.lang}</div></div>
            <div className="t10-num" style={{ color: "var(--red)" }}>{s.drops}</div>
            <div className="t10-num" style={{ color: "var(--amber)" }}>{s.pending}</div>
            <div>
              <div className="u-bg"><div className="u-fill" style={{ width: `${pct}%`, background: bc }} /></div>
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, color: "var(--sub)", marginTop: 2 }}>{s.u} pts</div>
            </div>
          </div>
        );
      })}
      {sorted.length === 0 && (
        <div style={{ padding: 16, textAlign: "center", color: "var(--faint)", fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>No issues in current filter</div>
      )}
    </div>
  );
}

function LiftCards({ lifts }: { lifts: { show: string; ep: string; before: number; after: number; delta: string }[] }) {
  if (!lifts.length) return <div style={{ color: "var(--faint)", fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>No drop rate improvements recorded yet</div>;
  return (
    <div className="lift-cards">
      {lifts.map((l, i) => (
        <div key={i} className="lift-card">
          <div className="lift-rank">#{i + 1} Biggest Lift</div>
          <div className="lift-show">{l.show}</div>
          <div className="lift-ep">{l.ep}</div>
          <div className="lift-nums">
            <span className="lift-before">{l.before}%</span>
            <span className="lift-arrow">→</span>
            <span className="lift-after">{l.after}%</span>
            <span className="lift-delta">{l.delta}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
