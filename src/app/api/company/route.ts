import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { company } from "@/db/schema";
import { ADMIN_ROLES } from "@/lib/data";
import { companyInput, prefsInput, rateCardInput } from "@/lib/validation";
import { ApiError, readBody, route } from "@/lib/server/api";
import { features } from "@/lib/server/config";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  return { company: viewer.company, integrations: features() };
});

const body = z.object({ profile: companyInput.optional(), rateCard: rateCardInput.optional(), prefs: prefsInput.optional() });

export const PATCH = route(async (req) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const { profile, rateCard, prefs } = await readBody(req, body);
  const changes = { ...profile, ...(rateCard ? { rateCard } : {}), ...(prefs ? { prefs } : {}) };
  if (!Object.keys(changes).length) throw new ApiError(400, "Nothing to save.");
  await db.update(company).set(changes).where(eq(company.id, viewer.companyId));
});
