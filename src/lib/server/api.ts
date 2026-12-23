import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { MailNotConfiguredError } from "./mail";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Params = Record<string, string>;
type Handler = (req: NextRequest, params: Params) => Promise<unknown>;

export function zodMessage(error: ZodError) {
  const issue = error.issues[0];
  const where = issue.path.filter((p) => typeof p === "string").join(" ");
  const prefix = /^(sender|receiver)/.test(where) ? (where.startsWith("sender") ? "Sender: " : "Receiver: ") : "";
  return prefix + issue.message;
}

/** Wraps a route handler with cross-site protection and consistent error responses. */
export function route(handler: Handler) {
  return async (req: NextRequest, ctx: { params: Promise<Params> }) => {
    try {
      if (req.method !== "GET" && req.headers.get("sec-fetch-site") === "cross-site") throw new ApiError(403, "Cross-site request blocked.");
      const result = await handler(req, await ctx.params);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
      if (error instanceof ZodError) return NextResponse.json({ error: zodMessage(error) }, { status: 400 });
      if (error instanceof MailNotConfiguredError) return NextResponse.json({ error: error.message }, { status: 503 });
      const code = (error as { code?: string; cause?: { code?: string } }).cause?.code ?? (error as { code?: string }).code;
      if (code === "23505") return NextResponse.json({ error: "That record already exists." }, { status: 409 });
      console.error(`${req.method} ${req.nextUrl.pathname} failed:`, error);
      return NextResponse.json({ error: "Something went wrong on the server. Please try again." }, { status: 500 });
    }
  };
}

export async function readBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  if (!req.headers.get("content-type")?.includes("application/json")) throw new ApiError(415, "Expected a JSON request.");
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "The request body is not valid JSON.");
  }
  return schema.parse(json);
}
