import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bag, hub } from "@/db/schema";
import { ApiError, readBody, route } from "@/lib/server/api";
import { randomRef } from "@/lib/server/codes";
import { requireMember } from "@/lib/server/viewer";

const body = z.object({ originHubId: z.string(), destinationHubId: z.string() });

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const { originHubId, destinationHubId } = await readBody(req, body);
  if (originHubId === destinationHubId) throw new ApiError(400, "Choose a different destination hub.");
  const hubs = await db.select({ id: hub.id }).from(hub)
    .where(and(eq(hub.companyId, viewer.companyId), inArray(hub.id, [originHubId, destinationHubId])));
  if (hubs.length !== 2) throw new ApiError(404, "Hub not found.");
  const [row] = await db.insert(bag).values({ companyId: viewer.companyId, originHubId, destinationHubId, code: `BAG-${randomRef(6)}` }).returning();
  return row;
});
