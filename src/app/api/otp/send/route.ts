import { z } from "zod";
import { ApiError, readBody, route } from "@/lib/server/api";
import { sendSignInCode } from "@/lib/server/otp";
import { getSession } from "@/lib/server/viewer";

export const POST = route(async (req) => {
  const session = await getSession(req.headers);
  if (!session) throw new ApiError(401, "Your session has ended. Sign in again.");
  if (session.otpVerified) return { verified: true };
  const { auto } = await readBody(req, z.object({ auto: z.boolean().default(false) }));
  return sendSignInCode(session, auto);
});
