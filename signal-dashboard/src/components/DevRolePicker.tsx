"use client";
import { TEAM } from "@/lib/team";
import type { TeamMember } from "@/lib/types";

interface Props {
  current: TeamMember | null;
  onPick: (member: TeamMember) => void;
}

export function DevRolePicker({ current, onPick }: Props) {
  return (
    <div className="dev-picker">
      <div className="dev-picker-label">DEV MODE — Pick a user</div>
      <div className="dev-picker-list">
        {TEAM.map((t) => (
          <button
            key={t.id}
            className={`dev-picker-btn ${current?.id === t.id ? "active" : ""}`}
            onClick={() => onPick(t)}
          >
            <div className="av" style={{ background: t.color + "20", color: t.color, width: 24, height: 24, fontSize: 9 }}>
              {t.initials}
            </div>
            <div>
              <div style={{ fontSize: 11, color: "var(--fg)" }}>{t.name}</div>
              <div style={{ fontSize: 9, color: "var(--sub)" }}>{t.role}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
