"use client";
import type { View } from "@/lib/auth-types";
import type { TeamMember } from "@/lib/types";

const VIEW_LABELS: Record<View, string> = {
  exec: "Exec",
  so: "Show Owner",
  writer: "Writer",
  producer: "Producer",
};

interface Props {
  view: View;
  setView: (v: View) => void;
  allowedViews: View[];
  user: TeamMember | null;
  onSignOut: () => void;
  devMode?: boolean;
  onDevSwitch?: () => void;
}

export function Topbar({ view, setView, allowedViews, user, onSignOut, devMode, onDevSwitch }: Props) {
  const dateStr = new Date()
    .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    .toUpperCase();

  return (
    <div className="topbar">
      <div className="logo">
        <div className="logo-pulse" />
        SIGNAL
      </div>

      {allowedViews.length > 1 ? (
        <div className="nav-tabs">
          {allowedViews.map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`nav-tab ${view === v ? "active" : ""}`}
            >
              {VIEW_LABELS[v]}
            </button>
          ))}
        </div>
      ) : (
        <div className="nav-tabs">
          <div className="nav-tab active">{VIEW_LABELS[view]}</div>
        </div>
      )}

      <div className="topbar-right" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span>{dateStr}</span>
        {user && (
          <div className="topbar-user">
            <div
              className="av"
              style={{
                background: user.color + "20",
                color: user.color,
                width: 26,
                height: 26,
                fontSize: 9,
                cursor: "pointer",
              }}
              title={`${user.name} (${user.role})`}
              onClick={onSignOut}
            >
              {user.initials}
            </div>
          </div>
        )}
        {devMode && (
          <button className="dev-switch-btn" onClick={onDevSwitch} title="Switch user">
            ↻
          </button>
        )}
      </div>
    </div>
  );
}
