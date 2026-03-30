"use client";
import { useState, useEffect } from "react";
import type { Show, TeamMember, Episode, Issue } from "./types";

export function useSignalData() {
  const [shows, setShows] = useState<Show[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [ret, setRet] = useState<Record<string, Episode[]>>({});
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      const [s, t, r, i] = await Promise.all([
        fetch("/api/shows").then((r) => r.ok ? r.json() : []),
        fetch("/api/team").then((r) => r.ok ? r.json() : []),
        fetch("/api/episodes").then((r) => r.ok ? r.json() : {}),
        fetch("/api/issues").then((r) => r.ok ? r.json() : []),
      ]);
      setShows(s);
      setTeam(t);
      setRet(r);
      setIssues(i);
    } catch (err) {
      console.error("Failed to fetch signal data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // Poll every 15s so all users see updates
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, []);

  const refresh = () => fetchAll();

  const updateIssue = async (
    issueId: string,
    updates: {
      status?: string;
      writerNote?: string;
      assigneeEmail?: string;
      assigneeType?: string;
    }
  ) => {
    await fetch("/api/issues", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ issueId, ...updates }),
    });
    await fetchAll();
  };

  const addActivity = async (activity: {
    issueId: string;
    authorEmail: string;
    authorRole: string;
    activityType: string;
    message?: string;
    oldStatus?: string;
    newStatus?: string;
  }) => {
    await fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(activity),
    });
    await fetchAll();
  };

  return { shows, team, ret, issues, loading, refresh, updateIssue, addActivity };
}
