import nodemailer from "nodemailer";

export const runtime = "nodejs";

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const MAX_TRACKED_IPS = 500;

interface RateEntry {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateEntry>();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const existing = rateLimitMap.get(ip);

  if (!existing || now >= existing.resetAt) {
    if (rateLimitMap.size >= MAX_TRACKED_IPS) {
      for (const [key, entry] of rateLimitMap.entries()) {
        if (now >= entry.resetAt) rateLimitMap.delete(key);
      }
      if (rateLimitMap.size >= MAX_TRACKED_IPS) {
        const oldestKey = rateLimitMap.keys().next().value;
        if (oldestKey) rateLimitMap.delete(oldestKey);
      }
    }
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  if (existing.count >= RATE_MAX_REQUESTS) {
    return true;
  }

  existing.count += 1;
  return false;
}

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown;
}

export async function POST(request: Request) {
  let body: ContactPayload;
  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  // Honeypot trap for automated spam bots
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return Response.json({ ok: true });
  }

  const name = typeof body.name === "string" ? sanitizeHeaderValue(body.name) : "";
  const email = typeof body.email === "string" ? sanitizeHeaderValue(body.email) : "";
  const subject =
    typeof body.subject === "string" && body.subject.trim()
      ? sanitizeHeaderValue(body.subject)
      : "General Inquiry";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || name.length > 100) {
    return Response.json(
      { error: "Please enter your name (2 to 100 characters)." },
      { status: 400 }
    );
  }
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return Response.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }
  if (subject.length > 120) {
    return Response.json(
      { error: "Subject must be 120 characters or fewer." },
      { status: 400 }
    );
  }
  if (message.length < 5 || message.length > 3000) {
    return Response.json(
      { error: "Please enter a message (5 to 3,000 characters)." },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return Response.json(
      { error: "Too many messages sent recently. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT) || 465;
  const smtpSecure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE.trim().toLowerCase() === "true"
    : smtpPort === 465;
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS;
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || "tatagamers26@gmail.com";

  if (!smtpUser || !smtpPass) {
    console.error("Contact form error: SMTP_USER or SMTP_PASS is not configured.");
    return Response.json(
      { error: "Contact email service is not configured yet." },
      { status: 503 }
    );
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const submittedAt = new Date().toISOString();

    await transporter.sendMail({
      from: `TataGamer Contact <${smtpUser}>`,
      to: toEmail,
      replyTo: `"${name.replace(/"/g, "")}" <${email}>`,
      subject: `[TataGamer] ${subject} — ${name}`,
      text: [
        `New contact form submission from TataGamer`,
        ``,
        `Name: ${name}`,
        `Email: ${email}`,
        `Topic: ${subject}`,
        `Submitted: ${submittedAt}`,
        ``,
        `Message:`,
        message,
      ].join("\n"),
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#0f172a;">
          <h2 style="margin:0 0 16px;color:#06373b;">New TataGamer Contact Message</h2>
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:14px;">
            <tr>
              <td style="padding:8px 0;font-weight:700;width:90px;color:#475569;">Name:</td>
              <td style="padding:8px 0;">${escapeHtml(name)}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-weight:700;color:#475569;">Email:</td>
              <td style="padding:8px 0;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-weight:700;color:#475569;">Topic:</td>
              <td style="padding:8px 0;">${escapeHtml(subject)}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-weight:700;color:#475569;">Sent:</td>
              <td style="padding:8px 0;">${escapeHtml(submittedAt)}</td>
            </tr>
          </table>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;white-space:pre-wrap;font-size:14px;line-height:1.6;">${escapeHtml(message)}</div>
        </div>
      `,
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error("Failed to send contact email:", err);
    return Response.json(
      { error: "Unable to send your message right now. Please try again later." },
      { status: 502 }
    );
  }
}
