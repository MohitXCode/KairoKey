import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = "KairoKey <onboarding@resend.dev>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

// -- OTP Verification Email

export async function sendOTPEmail(email: string, displayName: string, otp: string) {
  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: email,
      subject: `${otp} is your KairoKey verification code`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="background:#141210;color:#e8e4e0;font-family:Georgia,serif;margin:0;padding:0;">
<div style="max-width:480px;margin:48px auto;padding:40px 32px;border:1px solid #2a2724;">
<div style="margin-bottom:28px;"><span style="font-family:monospace;font-size:12px;letter-spacing:0.15em;color:#6b6560;text-transform:uppercase;">KairoKey</span></div>
<p style="color:#9a948e;font-size:15px;line-height:1.6;margin:0 0 28px;">Hi ${displayName}, here is your verification code:</p>
<div style="background:#1e1b18;border:1px solid #3a3530;padding:28px;text-align:center;margin-bottom:28px;">
<span style="font-family:monospace;font-size:42px;font-weight:700;letter-spacing:0.25em;color:#e8e4e0;">${otp}</span>
<p style="color:#6b6560;font-size:12px;font-family:monospace;margin:12px 0 0;letter-spacing:0.08em;">EXPIRES IN 10 MINUTES</p>
</div>
<p style="color:#6b6560;font-size:13px;line-height:1.6;margin:0 0 24px;">Enter this code on the KairoKey signup page to verify your email and activate your account.</p>
<p style="color:#4a4540;font-size:12px;line-height:1.6;margin:0;">If you did not request this code, you can safely ignore this email.</p>
<div style="margin-top:40px;padding-top:20px;border-top:1px solid #2a2724;">
<p style="color:#4a4540;font-size:11px;margin:0;font-family:monospace;letter-spacing:0.05em;">KairoKey - Every keystroke, diagnosed.</p>
</div></div></body></html>`,
    });
    if (error) { console.error("[resend] OTP email error:", error); return { success: false, error: error.message }; }
    return { success: true };
  } catch (err) {
    console.error("[resend] OTP email exception:", err);
    return { success: false, error: "Email delivery failed" };
  }
}

// -- Welcome Email

export async function sendWelcomeEmail(email: string, displayName: string) {
  try {
    await resend.emails.send({
      from: FROM,
      to: email,
      subject: "Welcome to KairoKey - let us diagnose your typing",
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="background:#141210;color:#e8e4e0;font-family:Georgia,serif;margin:0;padding:0;">
<div style="max-width:480px;margin:48px auto;padding:40px 32px;border:1px solid #2a2724;">
<div style="margin-bottom:28px;"><span style="font-family:monospace;font-size:12px;letter-spacing:0.15em;color:#6b6560;text-transform:uppercase;">KairoKey</span></div>
<h1 style="font-size:26px;font-weight:400;margin:0 0 16px;line-height:1.15;">Account verified, ${displayName}.</h1>
<p style="color:#9a948e;line-height:1.7;margin:0 0 24px;font-size:15px;">Your KairoKey account is active. The platform will diagnose your keystroke patterns, identify weak fingers, and give you AI coaching after every session.</p>
<a href="${APP_URL}/test" style="display:inline-block;background:#e8e4e0;color:#141210;padding:11px 26px;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;text-decoration:none;font-family:monospace;">Start First Session</a>
<div style="margin-top:40px;padding-top:20px;border-top:1px solid #2a2724;">
<p style="color:#4a4540;font-size:11px;margin:0;font-family:monospace;">KairoKey - Every keystroke, diagnosed.</p>
</div></div></body></html>`,
    });
  } catch (err) {
    console.error("[resend] Welcome email error:", err);
  }
}

// -- Password Reset Email

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: email,
      subject: "Reset your KairoKey password",
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="background:#141210;color:#e8e4e0;font-family:Georgia,serif;margin:0;padding:0;">
<div style="max-width:480px;margin:48px auto;padding:40px 32px;border:1px solid #2a2724;">
<div style="margin-bottom:28px;"><span style="font-family:monospace;font-size:12px;letter-spacing:0.15em;color:#6b6560;text-transform:uppercase;">KairoKey</span></div>
<p style="color:#9a948e;font-size:15px;line-height:1.6;margin:0 0 24px;">We received a request to reset your KairoKey password. Click the button below to set a new one.</p>
<div style="text-align:center;margin:32px 0;">
<a href="${resetUrl}" style="display:inline-block;background:#e8e4e0;color:#141210;padding:13px 32px;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;text-decoration:none;font-family:monospace;">Reset Password</a>
</div>
<p style="color:#6b6560;font-size:12px;line-height:1.6;margin:0 0 12px;">This link expires in <strong style="color:#9a948e;">30 minutes</strong>. If you did not request a reset, you can safely ignore this email.</p>
<p style="color:#4a4540;font-size:11px;line-height:1.6;margin:0;word-break:break-all;">Or copy: ${resetUrl}</p>
<div style="margin-top:40px;padding-top:20px;border-top:1px solid #2a2724;">
<p style="color:#4a4540;font-size:11px;margin:0;font-family:monospace;letter-spacing:0.05em;">KairoKey - Every keystroke, diagnosed.</p>
</div></div></body></html>`,
    });
    if (error) { console.error("[resend] Reset email error:", error); return { success: false }; }
    return { success: true };
  } catch (err) {
    console.error("[resend] Reset email exception:", err);
    return { success: false };
  }
}
// -- Password Changed Notification Email

export async function sendPasswordChangedEmail(email: string) {
  try {
    await resend.emails.send({
      from: FROM,
      to: email,
      subject: "Your KairoKey password was changed",
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="background:#141210;color:#e8e4e0;font-family:Georgia,serif;margin:0;padding:0;">
<div style="max-width:480px;margin:48px auto;padding:40px 32px;border:1px solid #2a2724;">
<div style="margin-bottom:28px;"><span style="font-family:monospace;font-size:12px;letter-spacing:0.15em;color:#6b6560;text-transform:uppercase;">KairoKey</span></div>
<h2 style="font-size:20px;font-weight:400;margin:0 0 16px;">Password changed</h2>
<p style="color:#9a948e;font-size:15px;line-height:1.6;margin:0 0 20px;">
  Your KairoKey account password was successfully changed. If you made this change, no action is needed.
</p>
<div style="background:#2a1818;border:1px solid #5a2020;padding:16px;margin-bottom:20px;">
<p style="color:#e87070;font-size:13px;margin:0;line-height:1.5;">
  <strong>Did not make this change?</strong> Your account may be compromised. Contact us immediately and change your password now.
</p>
</div>
<a href="${APP_URL}/forgot-password" style="display:inline-block;background:#e8e4e0;color:#141210;padding:11px 26px;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;text-decoration:none;font-family:monospace;">Reset Password Again</a>
<div style="margin-top:40px;padding-top:20px;border-top:1px solid #2a2724;">
<p style="color:#4a4540;font-size:11px;margin:0;font-family:monospace;">KairoKey - Every keystroke, diagnosed.</p>
</div></div></body></html>`,
    });
  } catch (err) {
    console.error("[resend] Password changed notification error:", err);
  }
}
