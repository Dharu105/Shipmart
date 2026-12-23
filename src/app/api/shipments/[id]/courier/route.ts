import { OFFICE_ROLES } from "@/lib/data";
import { route } from "@/lib/server/api";
import { syncCourier } from "@/lib/server/courier";
import { afterStatusChange, findShipment } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

export const maxDuration = 60;

export const POST = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, OFFICE_ROLES);
  const row = await findShipment(viewer, id);
  const result = await syncCourier(row);
  if (result.status !== row.status) await afterStatusChange({ ...row, status: result.status }, viewer.companyId, req.nextUrl.origin);
  return result;
});
