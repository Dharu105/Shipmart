import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { company, driver, invite, member } from "@/db/schema";
import { DEFAULT_RATE_CARD } from "@/lib/pricing";
import { companyInput } from "@/lib/validation";
import { ApiError, readBody, route } from "@/lib/server/api";
import { notify } from "@/lib/server/shipments";
import { DEFAULT_PREFS, getMembership, requireUser } from "@/lib/server/viewer";

const body = z.union([z.object({ inviteId: z.string() }), z.object({ company: companyInput })]);

/** Creates a company (the creator becomes its owner) or accepts an invitation. */
export const POST = route(async (req) => {
  const session = await requireUser(req.headers);
  const input = await readBody(req, body);
  if (await getMembership(session.user.id)) throw new ApiError(409, "You already belong to a company.");

  await db.transaction(async (tx) => {
    if ("inviteId" in input) {
      // The signed-in email has been proven by the emailed code, so it may accept its own invitations.
      const [found] = await tx.delete(invite)
        .where(and(eq(invite.id, input.inviteId), eq(invite.email, session.user.email), gt(invite.expiresAt, new Date())))
        .returning();
      if (!found) throw new ApiError(404, "That invitation is no longer valid. Ask for a new one.");
      await tx.insert(member).values({ userId: session.user.id, companyId: found.companyId, role: found.role });
      await tx.update(driver).set({ userId: session.user.id })
        .where(and(eq(driver.companyId, found.companyId), eq(driver.email, session.user.email), isNull(driver.userId)));
      await notify(tx, found.companyId, "success", "New team member", `${session.user.name} joined as ${found.role}`);
    } else {
      const [created] = await tx.insert(company)
        .values({ ...input.company, supportEmail: input.company.supportEmail ?? session.user.email, rateCard: DEFAULT_RATE_CARD, prefs: DEFAULT_PREFS })
        .returning();
      await tx.insert(member).values({ userId: session.user.id, companyId: created.id, role: "owner" });
    }
  });
});
