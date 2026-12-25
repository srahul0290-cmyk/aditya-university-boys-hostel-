import { Resend } from "resend";
import { getAppUrl } from "@/lib/env";

interface EmailPayload {
  to: string;
  subject: string;
  heading: string;
  body: string;
  ctaLabel?: string;
  ctaPath?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildHtmlEmail(payload: EmailPayload): string {
  const ctaUrl = payload.ctaPath ? `${getAppUrl()}${payload.ctaPath}` : getAppUrl();
  return `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #ffffff;">
      <div style="background: #0B1F3A; color: #ffffff; padding: 18px 24px;">
        <div style="font-size: 16px; font-weight: 700;">Aditya University</div>
        <div style="font-size: 11px; color: #fdba74; text-transform: uppercase; letter-spacing: 0.08em;">Hostel Care Portal</div>
      </div>
      <div style="padding: 24px; color: #0f172a;">
        <h2 style="margin: 0 0 12px; font-size: 18px; color: #0B1F3A;">${escapeHtml(payload.heading)}</h2>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #334155;">${escapeHtml(payload.body)}</p>
        ${
          payload.ctaLabel
            ? `<a href="${escapeHtml(ctaUrl)}" style="display: inline-block; background: #F26522; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 18px; border-radius: 6px;">${escapeHtml(payload.ctaLabel)}</a>`
            : ""
        }
      </div>
      <div style="background: #f8fafc; padding: 14px 24px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
        24×7 National Anti-Ragging Helpline: <strong>1800-180-5522</strong> (Toll-Free)
      </div>
    </div>
  `;
}

export async function sendEmailNotification(payload: EmailPayload): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM || "Aditya University Hostel <onboarding@resend.dev>";

  if (!apiKey) {
    // Development fallback when Resend is not yet configured.
    console.info(
      `[Email Dev Preview] To: ${payload.to} | Subject: ${payload.subject} | ${payload.body}`
    );
    return false;
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: payload.to,
      subject: payload.subject,
      html: buildHtmlEmail(payload),
    });
    if (error) {
      console.error("[Email Send Error]", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email Exception]", err);
    return false;
  }
}
