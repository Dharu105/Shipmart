import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { company, invite, user } from "@/db/schema";
import { AuthScreen, Onboarding, OtpScreen, SetupScreen } from "@/components/auth-screens";
import { AppShell } from "@/components/app-shell";
import { features } from "@/lib/server/config";
import { getMembership, getSession } from "@/lib/server/viewer";

export const dynamic = "force-dynamic";

/** Decides on the server which screen this visitor is allowed to see. */
async function load(requestHeaders: Headers) {
  const session = await getSession(requestHeaders);
  if (!session) {
    // Signed-out visitors don't otherwise touch the database, so check it here to show the setup screen.
    await db.select({ id: user.id }).from(user).limit(1);
    return { screen: "auth" as const };
  }
  if (!session.otpVerified) return { screen: "otp" as const, session };
  const membership = await getMembership(session.user.id);
  if (!membership) {
    const invites = await db.select({ id: invite.id, role: invite.role, companyName: company.name }).from(invite)
      .innerJoin(company, eq(company.id, invite.companyId))
      .where(and(eq(invite.email, session.user.email), gt(invite.expiresAt, new Date())));
    return { screen: "onboarding" as const, session, invites };
  }
  return { screen: "app" as const, session, membership };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const requestHeaders = await headers();

  let state: Awaited<ReturnType<typeof load>>;
  try {
    state = await load(requestHeaders);
  } catch (e) {
    console.error("Startup check failed:", e);
    const problems = [
      !process.env.DATABASE_URL && "DATABASE_URL is not set.",
      process.env.NODE_ENV === "production" && (process.env.BETTER_AUTH_SECRET?.length ?? 0) < 32 && "BETTER_AUTH_SECRET must be at least 32 random characters.",
    ].filter((p): p is string => !!p);
    return <SetupScreen problems={problems.length ? problems : ["The database couldn't be reached or hasn't been migrated. Check the server logs."]} />;
  }

  const enabled = features();
  if (state.screen === "auth") {
    return <AuthScreen google={enabled.google} emailReady={enabled.email || process.env.NODE_ENV !== "production"} oauthError={error} />;
  }
  if (state.screen === "otp") return <OtpScreen email={state.session.user.email} />;
  if (state.screen === "onboarding") return <Onboarding email={state.session.user.email} invites={state.invites} />;

  const { role, company: org } = state.membership;
  // Only serialisable values cross to the browser.
  const me = JSON.parse(JSON.stringify({ user: state.session.user, role, company: org, integrations: enabled }));
  return <AppShell initial={me} />;
}
