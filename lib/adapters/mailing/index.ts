import "server-only";
import nodemailer from "nodemailer";
import { env } from "@/lib/server/env";
import type { Locale } from "@/i18n/routing";

export type DoiPurpose = "jelly_list" | "marketing";

export type DoiEmail = {
  to: string;
  locale: Locale;
  confirmUrl: string;
  subject: string;
  html: string;
  text: string;
};

export type EmailAttachment = { name: string; contentBase64: string };

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  tag: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  logUrl?: string;
};

export interface MailingAdapter {
  readonly name: string;
  sendDoubleOptIn(mail: DoiEmail): Promise<void>;
  /** Any other transactional email (e.g. internal notification about a new submission). */
  sendEmail(mail: OutgoingEmail): Promise<void>;
  /** Called only AFTER double opt-in. Adds the contact to the right list(s); the ESP automation sends the Jelly Drop. */
  subscribe(input: { email: string; locale: Locale; purpose: DoiPurpose; interest?: string }): Promise<void>;
}

/** Development adapter: prints the confirmation link to the server console so the DOI flow can be tested locally. */
const consoleMailer: MailingAdapter = {
  name: "console",
  async sendDoubleOptIn(m) {
    console.info(`[mail:console] DOI email (${m.locale}) → confirm at:\n  ${m.confirmUrl}`);
  },
  async sendEmail(m) {
    // Subject/body may contain personal data — log only the tag and attachment count.
    console.info(`[mail:console] ${m.tag} email${m.attachments?.length ? ` (+${m.attachments.length} attachment)` : ""}${m.logUrl ? ` → ${m.logUrl}` : ""}`);
  },
  async subscribe(i) {
    console.info("[mail:console] subscribed", { purpose: i.purpose, locale: i.locale, interest: i.interest });
  },
};

/** Brevo (ex-Sendinblue): transactional email for the DOI message + Contacts API for lists. */
function brevo(apiKey: string): MailingAdapter {
  const call = async (path: string, body: unknown) => {
    const res = await fetch(`https://api.brevo.com/v3${path}`, {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (!res.ok && res.status !== 204) throw new Error(`Brevo ${path} → ${res.status}`);
  };
  return {
    name: "brevo",
    async sendDoubleOptIn(m) {
      await call("/smtp/email", {
        sender: { email: env.mailFrom, name: env.mailFromName },
        to: [{ email: m.to }],
        subject: m.subject,
        htmlContent: m.html,
        textContent: m.text,
        tags: ["doi"],
      });
    },
    async sendEmail(m) {
      await call("/smtp/email", {
        sender: { email: env.mailFrom, name: env.mailFromName },
        to: [{ email: m.to }],
        subject: m.subject,
        htmlContent: m.html,
        textContent: m.text,
        tags: [m.tag],
        ...(m.replyTo ? { replyTo: { email: m.replyTo } } : {}),
        ...(m.attachments?.length ? { attachment: m.attachments.map((a) => ({ name: a.name, content: a.contentBase64 })) } : {}),
      });
    },
    async subscribe(i) {
      const lists = [
        i.purpose === "jelly_list" && (i.interest === "jelly_signal" ? env.brevoListSignal : env.brevoListJellyList),
        i.purpose === "jelly_list" && i.interest === "both" && env.brevoListSignal,
        i.purpose === "marketing" && env.brevoListMarketing,
      ]
        .filter((v): v is string => typeof v === "string")
        .map(Number);
      await call("/contacts", { email: i.email, attributes: { LOCALE: i.locale }, listIds: [...new Set(lists)], updateEnabled: true });
    },
  };
}

/** Plain SMTP (Google Workspace by default). Transactional only — list management stays in an ESP (Brevo). */
function smtp(user: string, pass: string): MailingAdapter {
  const transport = nodemailer.createTransport({ host: env.smtpHost, port: env.smtpPort, secure: env.smtpPort === 465, auth: { user, pass } });
  const from = { name: env.mailFromName, address: env.mailFrom };
  const send = (m: OutgoingEmail) =>
    transport.sendMail({
      from,
      to: m.to,
      replyTo: m.replyTo,
      subject: m.subject,
      html: m.html,
      text: m.text,
      attachments: m.attachments?.map((a) => ({ filename: a.name, content: Buffer.from(a.contentBase64, "base64") })),
    });
  return {
    name: "smtp",
    async sendDoubleOptIn(m) {
      await send({ to: m.to, subject: m.subject, html: m.html, text: m.text, tag: "doi" });
    },
    async sendEmail(m) {
      await send(m);
    },
    async subscribe(i) {
      // No mailing lists over SMTP: the confirmed sign-up is logged; connect Brevo later for newsletters.
      console.info("[mail:smtp] confirmed subscription (no list provider configured)", { purpose: i.purpose, locale: i.locale });
    },
  };
}

export function getMailer(): MailingAdapter {
  if (env.mailProvider === "smtp") {
    if (!env.smtpUser || !env.smtpPass) throw new Error("MAIL_PROVIDER=smtp but SMTP_USER / SMTP_PASS is missing");
    return smtp(env.smtpUser, env.smtpPass);
  }
  if (env.mailProvider === "brevo") {
    if (!env.brevoKey) throw new Error("MAIL_PROVIDER=brevo but BREVO_API_KEY is missing");
    return brevo(env.brevoKey);
  }
  return consoleMailer;
}
