"use client";
import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useSignalData } from "@/lib/hooks";
import { TEAM } from "@/lib/team";
import { teamByEmail } from "@/lib/team";
import { getAllowedViews, getDefaultView } from "@/lib/auth-types";
import type { View } from "@/lib/auth-types";
import type { TeamMember } from "@/lib/types";
import { Topbar } from "@/components/Topbar";
import { ExecView } from "@/components/ExecView";
import { ShowOwnerView } from "@/components/ShowOwnerView";
import { WorkerView } from "@/components/WorkerView";
import { DevRolePicker } from "@/components/DevRolePicker";

const DEV_MODE = process.env.NEXT_PUBLIC_DEV_AUTH === "true";

export default function Home() {
  const { data: session, status } = useSession();
  const signalData = useSignalData();

  // Dev mode: pick any team member
  const [devUser, setDevUser] = useState<TeamMember | null>(null);
  const [view, setView] = useState<View>("exec");
  const [soShowId, setSoShowId] = useState<string | null>(null);

  // Resolve the current user — either from session or dev picker
  const currentUser: TeamMember | null = DEV_MODE
    ? devUser
    : session?.user?.email
      ? teamByEmail(session.user.email) || null
      : null;

  const allowedViews = getAllowedViews(currentUser?.role);
  const defaultView = getDefaultView(currentUser?.role);

  // Set default view when user is resolved
  useEffect(() => {
    if (currentUser) {
      setView(defaultView);
    }
  }, [currentUser?.id, defaultView]);

  // Loading state
  if (!DEV_MODE && status === "loading") {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--bg)]">
        <div className="font-mono text-[var(--faint)] text-sm tracking-widest uppercase">
          Loading...
        </div>
      </div>
    );
  }

  // Not authenticated and not dev mode — redirect to login
  if (!DEV_MODE && !session) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    return null;
  }

  // Dev mode: show role picker if no user selected
  if (DEV_MODE && !devUser) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--bg)]">
        <DevRolePicker current={null} onPick={(m) => setDevUser(m)} />
      </div>
    );
  }

  // Data loading
  if (signalData.loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--bg)]">
        <div className="font-mono text-[var(--faint)] text-sm tracking-widest uppercase">
          Loading Signal...
        </div>
      </div>
    );
  }

  const goToShow = (id: string) => {
    setSoShowId(id);
    setView("so");
  };

  const handleSignOut = () => {
    if (DEV_MODE) {
      setDevUser(null);
    } else {
      signOut({ callbackUrl: "/login" });
    }
  };

  return (
    <>
      <Topbar
        view={view}
        setView={setView}
        allowedViews={allowedViews}
        user={currentUser}
        onSignOut={handleSignOut}
        devMode={DEV_MODE}
        onDevSwitch={() => setDevUser(null)}
      />
      {view === "exec" && <ExecView data={signalData} onShowClick={goToShow} />}
      {view === "so" && <ShowOwnerView data={signalData} initialShowId={soShowId} currentUserEmail={currentUser?.email || ""} />}
      {view === "writer" && (
        <WorkerView data={signalData} role="writer" defaultEmail={currentUser?.email || ""} label="Writer" />
      )}
      {view === "producer" && (
        <WorkerView data={signalData} role="producer" defaultEmail={currentUser?.email || ""} label="Producer" />
      )}
    </>
  );
}
