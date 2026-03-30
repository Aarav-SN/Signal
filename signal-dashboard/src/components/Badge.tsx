const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  "in-progress": "In Progress",
  "writer-resolved": "Writer Done",
  "sent-to-producer": "With Producer",
  "producer-resolved": "Producer Done",
  resolved: "Resolved",
};

const STATUS_CLS: Record<string, string> = {
  pending: "b-pending",
  "in-progress": "b-inprog",
  "writer-resolved": "b-wrres",
  "sent-to-producer": "b-sentprod",
  "producer-resolved": "b-prodres",
  resolved: "b-resolved",
};

const SEV_CLS: Record<string, string> = {
  critical: "b-critical",
  high: "b-high",
  medium: "b-medium",
};

const TYPE_CLS: Record<string, string> = {
  PGC: "b-pgc",
  UGC: "b-ugc",
  AI: "b-ai",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${STATUS_CLS[status] || "b-pending"}`}>{STATUS_LABELS[status] || status}</span>;
}

export function SeverityBadge({ severity }: { severity: string }) {
  return <span className={`badge ${SEV_CLS[severity] || "b-medium"}`}>{severity}</span>;
}

export function TypeBadge({ type }: { type: string }) {
  return <span className={`badge ${TYPE_CLS[type] || ""}`}>{type}</span>;
}

export function Badge({ text, cls }: { text: string; cls: string }) {
  return <span className={`badge ${cls}`}>{text}</span>;
}
