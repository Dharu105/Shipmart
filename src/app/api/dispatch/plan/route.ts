import { route } from "@/lib/server/api";
import { buildPlan } from "@/lib/server/dispatch";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  return buildPlan(viewer.companyId);
});
