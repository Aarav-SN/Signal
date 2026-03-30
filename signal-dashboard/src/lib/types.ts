export interface Show {
  id: string;
  code: string;
  title: string;
  type: "PGC" | "UGC" | "AI";
  lang: string;
  pending: number;
  drops: number;
  trend: number;
  owner: string;
}

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  role: "writer" | "producer" | "show-owner";
  color: string;
  email: string;
  shows: string[];
}

export interface Episode {
  epId: string;
  ep: string;
  seqNumber: number;
  r: number;              // drop_rate_pct
  runningAvg: number | null;
  delta: number | null;   // drop_rate - running_avg
  drop: boolean;          // flagged if >20% above avg
  dropBeforeFix: number | null;
  dropAfterFix: number | null;
}

export interface TopComment {
  text: string;
  likes: number;
  replies: number;
  engagement_score: number;
}

export interface ThreadMessage {
  from: string;
  initials: string;
  color: string;
  time: string;
  text: string;
  role: string;
}

export interface Issue {
  id: string;
  showId: string;
  epId: string;
  subcategory: "plot" | "character" | "production";
  severity: "critical" | "high" | "medium";
  scene: string;
  status: string;
  assigneeEmail: string;
  assigneeType: "writer" | "producer";
  analysis: string;
  topComments: TopComment[];
  thread: ThreadMessage[];
  writerNote: string;
  writerClosedAt: string | null;
  producerClosedAt: string | null;
  finalClosedAt: string | null;
}

export interface Lift {
  rank: number;
  show: string;
  ep: string;
  scene: string;
  before: number;
  after: number;
  delta: string;
  fixer: string;
  when: string;
}

export interface SignalData {
  shows: Show[];
  team: TeamMember[];
  ret: Record<string, Episode[]>;
  issues: Issue[];
  loading: boolean;
  refresh: () => void;
  updateIssue: (
    issueId: string,
    updates: {
      status?: string;
      writerNote?: string;
      assigneeEmail?: string;
      assigneeType?: string;
    }
  ) => Promise<void>;
  addActivity: (activity: {
    issueId: string;
    authorEmail: string;
    authorRole: string;
    activityType: string;
    message?: string;
    oldStatus?: string;
    newStatus?: string;
  }) => Promise<void>;
}
