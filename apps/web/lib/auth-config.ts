import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { database } from "@jobpilot/database";
export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [Google],
  callbacks: {
    async signIn({ account, profile }) {
      return (
        account?.provider === "google" &&
        profile?.email_verified === true &&
        !!process.env.JOBPILOT_OWNER_EMAIL &&
        profile.email?.toLowerCase() ===
          process.env.JOBPILOT_OWNER_EMAIL.trim().toLowerCase()
      );
    },
    async jwt({ token, account }) {
      if (account?.provider === "google")
        token.owner = "google:" + account.providerAccountId;
      return token;
    },
    async session({ session, token }) {
      session.user.id = typeof token.owner === "string" ? token.owner : "";
      return session;
    },
  },
});
export async function identity() {
  const session = await auth();
  if (!session?.user?.id) throw Error("Authentication required");
  return session.user.id;
}
export async function currentUser() {
  const owner = await identity();
  await database().user.upsert({
    where: { id: owner },
    create: { id: owner },
    update: {},
  });
  return owner;
}
