import { z } from "zod";
import { ApiError, readBody, route } from "@/lib/server/api";
import { verifySignInCode } from "@/lib/server/otp";
import { getSession } from "@/lib/server/viewer";

export const POST = route(async (req) => {
  const session = await getSession(req.headers);
  if (!session) throw new ApiError(401, "Your session has ended. Sign in again.");
  if (session.otpVerified) return { ok: true };
  const { code } = await readBody(req, z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") }));
  await verifySignInCode(session, code);
});
