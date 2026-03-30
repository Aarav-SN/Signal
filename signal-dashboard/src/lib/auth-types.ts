// Extend next-auth session types
export interface SignalUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: "writer" | "producer" | "show-owner";
  teamId?: string;
}

export type View = "exec" | "so" | "writer" | "producer";

// Map role to allowed views
export function getAllowedViews(role?: string): View[] {
  switch (role) {
    case "show-owner":
      return ["exec", "so"];
    case "writer":
      return ["writer"];
    case "producer":
      return ["producer"];
    default:
      return [];
  }
}

export function getDefaultView(role?: string): View {
  switch (role) {
    case "show-owner":
      return "so";
    case "writer":
      return "writer";
    case "producer":
      return "producer";
    default:
      return "exec";
  }
}
