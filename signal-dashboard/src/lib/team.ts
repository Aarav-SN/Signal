import type { TeamMember } from "./types";

// No team table in DB — derived from known assignee/owner emails.
// Update this when team changes.
export const TEAM: TeamMember[] = [
  { id: "w1", name: "Maya Chen",   initials: "MC", role: "writer",     color: "#4F8EF7", email: "maya.chen@pocketfm.com",   shows: [] },
  { id: "w2", name: "James Park",  initials: "JP", role: "writer",     color: "#D4A843", email: "james.park@pocketfm.com",  shows: [] },
  { id: "w3", name: "Lin Torres",  initials: "LT", role: "writer",     color: "#2DD4BF", email: "lin.torres@pocketfm.com",  shows: [] },
  { id: "w4", name: "Sara Obi",    initials: "SO", role: "writer",     color: "#F59E0B", email: "sara.obi@pocketfm.com",    shows: [] },
  { id: "p1", name: "David Kim",   initials: "DK", role: "producer",   color: "#2ECC8F", email: "david.kim@pocketfm.com",   shows: [] },
  { id: "p2", name: "Priya Shah",  initials: "PS", role: "producer",   color: "#FF4560", email: "priya.shah@pocketfm.com",  shows: [] },
  { id: "so1",name: "Alex Rivera", initials: "AR", role: "show-owner", color: "#D4A843", email: "alex.rivera@pocketfm.com", shows: [] },
  { id: "so2",name: "Nina Kapoor", initials: "NK", role: "show-owner", color: "#9B59B6", email: "nina.kapoor@pocketfm.com", shows: [] },
];

export function teamByEmail(email: string): TeamMember | undefined {
  return TEAM.find((t) => t.email === email);
}
