import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { exceptionCase } from "@/db/schema";
import { EXCEPTION_STATUSES } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { appendEvent } from "@/lib/server/events";
import { requireMember } from "@/lib/server/viewer";

const body = z.object({ status: z.enum(EXCEPTION_STATUSES), resolution: z.string().trim().max(500).optional() });

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers);
  const { status, resolution } = await readBody(req, body);
  if (status === "Resolved" && !resolution) throw new ApiError(400, "Describe how it was resolved.");

  await db.transaction(async (tx) => {
    const where = and(eq(exceptionCase.id, id), eq(exceptionCase.companyId, viewer.companyId));
    const [current] = await tx.select().from(exceptionCase).where(where).for("update");
    if (!current) throw new ApiError(404, "Exception not found.");
    await tx.update(exceptionCase).set({
      status,
      resolution: status === "Resolved" ? resolution : null,
      resolvedAt: status === "Resolved" ? new Date() : null,
    }).where(where);
    if (status === "Resolved" && current.status !== "Resolved") {
      await appendEvent(tx, { id: current.shipmentId, companyId: viewer.companyId }, {
        type: "exception", source: "staff", actorName: viewer.user.name, message: `Exception resolved: ${current.category}`,
      });
    }
  });
});
