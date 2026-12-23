import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export class MailNotConfiguredError extends Error {
  constructor() {
    super("Email is not configured on this server (SMTP_HOST is missing).");
  }
}

let transport: Transporter | undefined;

function getTransport() {
  const port = Number(process.env.SMTP_PORT || 587);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transport;
}

export type Mail = { to: string; subject: string; text: string; html: string };

export async function sendMail(mail: Mail) {
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV === "production") throw new MailNotConfiguredError();
    console.log(`[mail not configured] To: ${mail.to}\nSubject: ${mail.subject}\n${mail.text}\n`);
    return;
  }
  await getTransport().sendMail({ from: process.env.EMAIL_FROM || process.env.SMTP_USER, ...mail });
}

/** For notices that must never fail the action that triggered them. */
export async function trySendMail(mail: Mail) {
  try {
    await sendMail(mail);
    return true;
  } catch (error) {
    console.error("Email could not be sent:", (error as Error).message);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function template(opts: {
  to: string;
  subject: string;
  heading: string;
  lines: string[];
  code?: string;
  link?: { label: string; url: string };
}): Mail {
  const { to, subject, heading, lines, code, link } = opts;
  const text = [heading, "", ...lines, ...(code ? ["", code] : []), ...(link ? ["", `${link.label}: ${link.url}`] : []), "", "— ShipSmart 360"].join("\n");
  const html = `<div style="background:#F8F3E9;padding:28px;font-family:Arial,sans-serif;color:#302421">
<div style="max-width:480px;margin:auto;background:#FFFDF8;border:1px solid #E8DED0;border-radius:16px;padding:28px">
<div style="font-family:Georgia,serif;font-size:18px;font-weight:bold;color:#49131F">ShipSmart 360</div>
<h1 style="font-family:Georgia,serif;font-size:20px;margin:18px 0 10px">${esc(heading)}</h1>
${lines.map((l) => `<p style="font-size:14px;line-height:1.5;margin:6px 0">${esc(l)}</p>`).join("")}
${code ? `<div style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#F4E7E9;color:#49131F;border-radius:12px;padding:16px;text-align:center;margin-top:16px">${esc(code)}</div>` : ""}
${link ? `<p style="margin-top:20px"><a href="${esc(link.url)}" style="background:#49131F;color:#F8F3E9;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:bold;font-size:14px">${esc(link.label)}</a></p>` : ""}
</div></div>`;
  return { to, subject, text, html };
}
