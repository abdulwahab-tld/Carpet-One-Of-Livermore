import nodemailer from "nodemailer";

type MailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

export function smtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.EMAIL_FROM,
  );
}

function secureFlag() {
  const raw = process.env.SMTP_SECURE;
  if (raw === undefined || raw.trim() === "") return true;
  return raw.trim().toLowerCase() === "true";
}

export async function sendMail(input: MailInput) {
  const from = process.env.EMAIL_FROM;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!from || !host || !user || !pass) {
    return { ok: false as const, error: "smtp_not_configured" as const };
  }

  const port = Number(process.env.SMTP_PORT || "465");
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: secureFlag(),
    auth: { user, pass },
  });

  try {
    const info = await transport.sendMail({
      from,
      to: input.to,
      replyTo: input.replyTo,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    return { ok: true as const, id: info.messageId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP send failed";
    return { ok: false as const, error: message };
  }
}
