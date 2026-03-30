import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { teamByEmail } from "@/lib/team";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    signIn({ profile }) {
      // Only allow @pocketfm.com emails that are in the team list
      const email = profile?.email;
      if (!email) return false;
      if (!email.endsWith("@pocketfm.com")) return "/login?error=domain";
      if (!teamByEmail(email)) return "/login?error=norole";
      return true;
    },
    jwt({ token, profile }) {
      if (profile?.email) {
        const member = teamByEmail(profile.email);
        if (member) {
          token.role = member.role;
          token.teamId = member.id;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const user = session.user as any;
        user.role = token.role;
        user.teamId = token.teamId;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});
