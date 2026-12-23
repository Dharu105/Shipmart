import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { hub, manifest } from "@/db/schema";
import { ApiError, readBody, route } from "@/lib/server/api";
import { randomRef } from "@/lib/server/codes";
import { requireMember } from "@/lib/server/viewer";

const body = z.object({
  originHubId: z.string(),
  destinationHubId: z.string(),
  vehicleNumber: z.string().trim().toUpperCase().min(5, "Enter the vehicle number").max(15),
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const input = await readBody(req, body);
  if (input.originHubId === input.destinationHubId) throw new ApiError(400, "Choose a different destination hub.");
  const hubs = await db.select({ id: hub.id }).from(hub)
    .where(and(eq(hub.companyId, viewer.companyId), inArray(hub.id, [input.originHubId, input.destinationHubId])));
  if (hubs.length !== 2) throw new ApiError(404, "Hub not found.");
  const [row] = await db.insert(manifest).values({ ...input, companyId: viewer.companyId, code: `MF-${randomRef(6)}` }).returning();
  return row;
});
