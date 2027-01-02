import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

const firebaseConfig: FirebaseAppletConfig = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf8")
);

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  switch (mimeType) {
    case "image/png":
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case "image/jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "image/gif":
      return buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38;
    case "image/webp":
      return (
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    default:
      return false;
  }
}

async function verifyAdminRequest(req: express.Request): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const idToken = authHeader.slice("Bearer ".length).trim();
  if (!idToken || idToken.length > 4096) {
    return null;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      return null;
    }

    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = lookupData.users?.[0];
    if (!user?.localId || !user?.email || user.emailVerified !== true) {
      return null;
    }

    const ADMIN_EMAILS = new Set(["jadovdav@gmail.com", "info.rexsoccer@gmail.com"]);
    if (ADMIN_EMAILS.has(user.email.toLowerCase())) {
      return { uid: user.localId, email: user.email };
    }

    // Fallback: verify admin role in Firestore using caller's verified ID token
    const dbId = firebaseConfig.firestoreDatabaseId || "(default)";
    const userDocRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/users/${encodeURIComponent(user.localId)}`,
      {
        headers: { Authorization: `Bearer ${idToken}` },
      }
    );
    if (!userDocRes.ok) {
      return null;
    }
    const userDoc = (await userDocRes.json()) as {
      fields?: { role?: { stringValue?: string } };
    };
    if (userDoc.fields?.role?.stringValue === "admin") {
      return { uid: user.localId, email: user.email };
    }
    return null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  const uploadsDir = path.resolve(process.cwd(), "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });

  // Serve uploaded images safely
  app.use(
    "/uploads",
    express.static(uploadsDir, {
      fallthrough: false,
      setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    })
  );

  // JSON middleware (allow up to 8mb for base64 encoded 5mb image uploads)
  app.use(express.json({ limit: "8mb" }));

  // API routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // List uploaded images (Admin only)
  app.get("/api/uploads", async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin) {
      res.status(401).json({ error: "Admin authentication required." });
      return;
    }

    try {
      const entries = await fs.promises.readdir(uploadsDir, { withFileTypes: true });
      const files = await Promise.all(
        entries
          .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp|gif)$/i.test(entry.name))
          .map(async (entry) => {
            const fullPath = path.resolve(uploadsDir, entry.name);
            if (!fullPath.startsWith(uploadsDir + path.sep)) return null;
            const stats = await fs.promises.stat(fullPath);
            return {
              name: entry.name,
              url: `/uploads/${entry.name}`,
              size: stats.size,
              createdAt: stats.mtimeMs,
            };
          })
      );

      res.json({
        files: files
          .filter((f): f is NonNullable<typeof f> => f !== null)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, 100),
      });
    } catch {
      res.status(500).json({ error: "Failed to list uploaded files." });
    }
  });

  // Upload image (Admin only)
  app.post("/api/upload", async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin) {
      res.status(401).json({ error: "Admin authentication required." });
      return;
    }

    const { mimeType, base64Data } = req.body ?? {};
    if (typeof mimeType !== "string" || typeof base64Data !== "string") {
      res.status(400).json({ error: "Invalid upload payload." });
      return;
    }

    const ext = ALLOWED_IMAGE_MIMES[mimeType.toLowerCase()];
    if (!ext) {
      res.status(400).json({ error: "Unsupported image type. Use PNG, JPEG, WEBP, or GIF." });
      return;
    }

    const cleanedBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    const buffer = Buffer.from(cleanedBase64, "base64");

    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      res.status(400).json({ error: "Image must be between 1 byte and 5 MB." });
      return;
    }

    if (!matchesImageMagicBytes(buffer, mimeType.toLowerCase())) {
      res.status(400).json({ error: "File contents do not match the declared image format." });
      return;
    }

    const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const destPath = path.resolve(uploadsDir, safeName);
    if (!destPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: "Invalid destination path." });
      return;
    }

    try {
      await fs.promises.writeFile(destPath, buffer);
      res.json({
        url: `/uploads/${safeName}`,
        name: safeName,
        size: buffer.length,
      });
    } catch {
      res.status(500).json({ error: "Failed to save uploaded image." });
    }
  });

  // Contact form endpoint
  app.post("/api/contact", (req, res) => {
    const { name, email, message } = req.body ?? {};
    if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string") {
      res.status(400).json({ error: "Invalid contact payload." });
      return;
    }
    res.json({ success: true, message: "Message received!" });
  });

  // In-memory rate limit for public waiver email endpoint (max 6 per 10 min per IP)
  const contractRateBuckets = new Map<string, number[]>();
  const CONTRACT_RECIPIENT = "info.rexsoccer@gmail.com";
  const WAIVER_EMAIL_PARAGRAPHS = [
    "As the parent/legal guardian of the participant (if under the age of 18), hereby grant permission for participation in all training sessions, programs, and related activities conducted by Rex Soccer Training.",
    "I acknowledge that participation in soccer training and athletic activities involves inherent risks, including but not limited to physical injury, illness, or other unforeseen circumstances. I voluntarily assume full responsibility for any and all risks, injuries, damages, or losses that may arise from participation.",
    "I agree to release, waive, and hold harmless Rex Soccer Training, including its owners, coaches, trainers, staff, volunteers, affiliates, and any facilities or locations utilized, from any and all claims, liabilities, damages, or expenses arising out of or related to participation, including those resulting from negligence, to the fullest extent permitted by law.",
    "I certify that the participant is physically fit to participate and will disclose any medical conditions, injuries, or limitations prior to participation. In the event of an emergency, I authorize Rex Soccer Training to obtain necessary medical care, and I accept full financial responsibility for any resulting medical costs.",
    "I grant Rex Soccer Training the unrestricted and irrevocable right to photograph and record video of the participant during training sessions and related activities. I understand that such media may be used for promotional, marketing, and advertising purposes, including social media, websites, and printed materials, and I understand that while reasonable efforts may be made, removal of published content may not always be possible.",
    "I acknowledge that all scheduled sessions require advance notice for cancellation or rescheduling. I understand that any cancellation or request made less than five (5) hours prior to the scheduled start time will result in full responsibility for the entire session fee, and no refunds or credits will be issued. Failure to attend a scheduled session without notice will also result in a full charge.",
    "I understand that payment for all sessions is due no later than the day of the scheduled session, and that any unpaid balance after that time will be considered past due. I agree that a late fee of five dollars ($5.00) per day will be applied beginning the following day until paid in full, and I understand that Rex Soccer Training may suspend or deny services until all outstanding balances are satisfied.",
    "I understand that sessions may be delayed, rescheduled, or relocated due to weather or other unforeseen circumstances at the sole discretion of Rex Soccer Training.",
    "I agree to maintain respectful and appropriate conduct at all times and understand that Rex Soccer Training reserves the right to remove or terminate participation at its sole discretion for misconduct, non-payment, or violation of any policies, without refund.",
    "I acknowledge that Rex Soccer Training is not responsible for any lost, stolen, or damaged personal belongings brought to training sessions.",
    "I acknowledge full responsibility for the timely arrival and departure of the participant and understand that Rex Soccer Training does not provide supervision outside of scheduled session times and assumes no responsibility outside those times.",
    "I acknowledge that no guarantees have been made regarding player development, performance improvement, team selection, or any specific athletic outcome.",
    "I understand that this agreement applies to all current and future training sessions, programs, and services provided by Rex Soccer Training, and by signing below I confirm that I have read this agreement in its entirety, fully understand its terms, and voluntarily agree to be bound by them, and that this document is legally binding and enforceable.",
  ];

  const escapeHtml = (str: string): string =>
    str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const decodePngSignature = (raw: unknown): Buffer | null => {
    if (typeof raw !== "string" || raw.length === 0) return null;
    if (raw.length > 180000) return null;
    const match = raw.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return null;
    const buf = Buffer.from(match[1], "base64");
    if (!matchesImageMagicBytes(buf, "image/png")) return null;
    return buf;
  };

  const sendEmailMessage = async (opts: {
    to: string;
    subject: string;
    text: string;
    html: string;
    replyTo?: string;
    attachments?: Array<{ filename: string; content: Buffer; cid?: string; contentType?: string }>;
  }): Promise<{ emailed: boolean; reason?: string }> => {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      try {
        const fromAddress =
          process.env.CONTRACT_EMAIL_FROM?.trim() || "REX Soccer Training <onboarding@resend.dev>";
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [opts.to],
            subject: opts.subject,
            text: opts.text,
            html: opts.html,
            ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
            ...(opts.attachments?.length
              ? {
                  attachments: opts.attachments.map((att) => ({
                    filename: att.filename,
                    content: att.content.toString("base64"),
                  })),
                }
              : {}),
          }),
        });
        if (resendRes.ok) {
          return { emailed: true };
        }
        console.error("Resend API error:", resendRes.status);
        return { emailed: false, reason: "provider_error" };
      } catch (err) {
        console.error("Resend delivery failed:", err);
        return { emailed: false, reason: "provider_error" };
      }
    }

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    if (smtpUser && smtpPass) {
      try {
        const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
        const smtpPort = Number(process.env.SMTP_PORT || 465);
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        const fromAddress =
          process.env.CONTRACT_EMAIL_FROM?.trim() || `"REX Soccer Training" <${smtpUser}>`;
        await transporter.sendMail({
          from: fromAddress,
          to: opts.to,
          subject: opts.subject,
          text: opts.text,
          html: opts.html,
          ...(opts.replyTo ? { replyTo: opts.replyTo } : {}),
          ...(opts.attachments?.length ? { attachments: opts.attachments } : {}),
        });
        return { emailed: true };
      } catch (err) {
        console.error("SMTP delivery failed:", err);
        return { emailed: false, reason: "provider_error" };
      }
    }

    return { emailed: false, reason: "email_not_configured" };
  };

  app.post("/api/contracts/email", async (req, res) => {
    // Rate limit by client IP
    const ip = (req.ip || req.socket.remoteAddress || "unknown").slice(0, 64);
    const now = Date.now();
    const recent = (contractRateBuckets.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
    if (recent.length >= 6) {
      res.status(429).json({ emailed: false, reason: "rate_limited" });
      return;
    }
    recent.push(now);
    contractRateBuckets.set(ip, recent);

    const body = req.body ?? {};
    const strField = (val: unknown, max: number): string =>
      typeof val === "string" ? val.trim().slice(0, max) : "";

    const contractRef = strField(body.contractRef, 32) || "N/A";
    const waiverVersion = strField(body.waiverVersion, 32) || "2026-v1";
    const participantFirstName = strField(body.participantFirstName, 100);
    const participantLastName = strField(body.participantLastName, 100);
    const dateOfBirth = strField(body.dateOfBirth, 20);
    const isMinor = body.isMinor === true;
    const parentFirstName = strField(body.parentFirstName, 100);
    const parentLastName = strField(body.parentLastName, 100);
    const parentPhone = strField(body.parentPhone, 32);
    const emergencyFirstName = strField(body.emergencyFirstName, 100);
    const emergencyLastName = strField(body.emergencyLastName, 100);
    const emergencyPhone = strField(body.emergencyPhone, 32);
    const signingDate = strField(body.signingDate, 20);
    const agreedToTerms = body.agreedToTerms === true;

    const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;
    if (
      !participantFirstName ||
      !participantLastName ||
      !isoDateRe.test(dateOfBirth) ||
      !emergencyFirstName ||
      !emergencyLastName ||
      emergencyPhone.replace(/\D/g, "").length < 7 ||
      !isoDateRe.test(signingDate) ||
      !agreedToTerms
    ) {
      res.status(400).json({ emailed: false, reason: "invalid_payload" });
      return;
    }

    const participantSigBuf = decodePngSignature(body.participantSignature);
    const parentSigBuf = decodePngSignature(body.parentSignature);
    if (body.participantSignature && !participantSigBuf) {
      res.status(400).json({ emailed: false, reason: "invalid_participant_signature" });
      return;
    }
    if (body.parentSignature && !parentSigBuf) {
      res.status(400).json({ emailed: false, reason: "invalid_parent_signature" });
      return;
    }
    if (isMinor && (!parentFirstName || !parentLastName || parentPhone.replace(/\D/g, "").length < 7 || !parentSigBuf)) {
      res.status(400).json({ emailed: false, reason: "missing_guardian_info" });
      return;
    }

    const participantName = `${participantFirstName} ${participantLastName}`;
    const parentName = `${parentFirstName} ${parentLastName}`.trim();
    const emergencyName = `${emergencyFirstName} ${emergencyLastName}`;
    const subject = `Signed Waiver: ${participantName} (${contractRef})`;

    const textBody = [
      "Rex Soccer Training Participant Waiver & Registration Form",
      `Reference ID: ${contractRef}`,
      `Waiver Version: ${waiverVersion}`,
      `Signing Date: ${signingDate}`,
      "",
      `Participant Name: ${participantName}`,
      `Date of Birth: ${dateOfBirth}${isMinor ? " (Under 18)" : ""}`,
      `Parent/Guardian Name: ${parentName || "N/A"}`,
      `Parent/Guardian Phone: ${parentPhone || "N/A"}`,
      `Emergency Contact Name: ${emergencyName}`,
      `Emergency Contact Phone: ${emergencyPhone}`,
      "",
      `Participant Signature Attached: ${participantSigBuf ? "Yes" : "No"}`,
      `Parent/Guardian Signature Attached: ${parentSigBuf ? "Yes" : "No"}`,
      "",
      "Agreed Waiver Clauses:",
      ...WAIVER_EMAIL_PARAGRAPHS.map((p, i) => `${i + 1}. ${p}`),
    ].join("\n");

    const sigSectionHtml = `
      <div style="margin-top:20px;">
        ${
          participantSigBuf
            ? `<p style="margin:0 0 6px;font-weight:700;font-size:13px;">Participant Signature:</p><img src="cid:participant-signature" alt="Participant Signature" style="max-width:420px;width:100%;border:1px solid #d4d4d8;border-radius:8px;background:#fafafa;padding:8px;" />`
            : ""
        }
        ${
          parentSigBuf
            ? `<p style="margin:16px 0 6px;font-weight:700;font-size:13px;">Parent/Guardian Signature:</p><img src="cid:parent-signature" alt="Parent/Guardian Signature" style="max-width:420px;width:100%;border:1px solid #d4d4d8;border-radius:8px;background:#fafafa;padding:8px;" />`
            : ""
        }
      </div>
    `;

    const htmlBody = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111827;line-height:1.5;">
        <div style="background:#000;color:#fff;padding:24px;border-radius:12px 12px 0 0;">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#caeafa;font-weight:700;">REX Soccer Training</p>
          <h1 style="margin:0;font-size:20px;">Participant Waiver &amp; Registration Form</h1>
          <p style="margin:8px 0 0;font-size:12px;color:#d4d4d8;">Ref: ${escapeHtml(contractRef)} &bull; Version: ${escapeHtml(waiverVersion)} &bull; Signed: ${escapeHtml(signingDate)}</p>
        </div>
        <div style="border:1px solid #e4e4e7;border-top:none;padding:24px;border-radius:0 0 12px 12px;">
          <h2 style="margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid #e4e4e7;padding-bottom:6px;">Participant Information</h2>
          <p style="margin:4px 0;font-size:14px;"><strong>Name:</strong> ${escapeHtml(participantName)}</p>
          <p style="margin:4px 0;font-size:14px;"><strong>Date of Birth:</strong> ${escapeHtml(dateOfBirth)}${isMinor ? " (Under 18)" : ""}</p>

          <h2 style="margin:20px 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid #e4e4e7;padding-bottom:6px;">Parent/Guardian &amp; Emergency Contact</h2>
          <p style="margin:4px 0;font-size:14px;"><strong>Parent/Guardian Name:</strong> ${escapeHtml(parentName || "N/A")}</p>
          <p style="margin:4px 0;font-size:14px;"><strong>Parent/Guardian Phone:</strong> ${escapeHtml(parentPhone || "N/A")}</p>
          <p style="margin:4px 0;font-size:14px;"><strong>Emergency Contact Name:</strong> ${escapeHtml(emergencyName)}</p>
          <p style="margin:4px 0;font-size:14px;"><strong>Emergency Contact Phone:</strong> ${escapeHtml(emergencyPhone)}</p>

          ${sigSectionHtml}

          <h2 style="margin:24px 0 10px;font-size:14px;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid #e4e4e7;padding-bottom:6px;">Agreed Waiver Terms</h2>
          <div style="font-size:12px;color:#3f3f46;">
            ${WAIVER_EMAIL_PARAGRAPHS.map((p) => `<p style="margin:8px 0;">${escapeHtml(p)}</p>`).join("")}
          </div>
        </div>
      </div>
    `;

    const contractAttachments: Array<{
      filename: string;
      content: Buffer;
      cid: string;
      contentType: string;
    }> = [];
    if (participantSigBuf) {
      contractAttachments.push({
        filename: `participant-signature-${contractRef}.png`,
        content: participantSigBuf,
        cid: "participant-signature",
        contentType: "image/png",
      });
    }
    if (parentSigBuf) {
      contractAttachments.push({
        filename: `parent-signature-${contractRef}.png`,
        content: parentSigBuf,
        cid: "parent-signature",
        contentType: "image/png",
      });
    }

    const result = await sendEmailMessage({
      to: CONTRACT_RECIPIENT,
      subject,
      text: textBody,
      html: htmlBody,
      attachments: contractAttachments,
    });
    res.json(result);
  });

  // In-memory rate limit for booking confirmation emails (max 6 per 10 min per IP)
  const bookingRateBuckets = new Map<string, number[]>();
  const SITE_URL = "https://rexsoccertraining.com";
  const CONTRACT_URL = "https://rexsoccertraining.com/contract";

  app.post("/api/bookings/confirm-email", async (req, res) => {
    const ip = (req.ip || req.socket.remoteAddress || "unknown").slice(0, 64);
    const now = Date.now();
    const recent = (bookingRateBuckets.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
    if (recent.length >= 6) {
      res.status(429).json({ emailed: false, reason: "rate_limited" });
      return;
    }
    recent.push(now);
    bookingRateBuckets.set(ip, recent);

    const body = req.body ?? {};
    const strField = (val: unknown, max: number): string =>
      typeof val === "string" ? val.trim().slice(0, max) : "";

    const bookingRef = strField(body.bookingRef, 32) || "REX-BOOKING";
    const playerName = strField(body.playerName, 100);
    const email = strField(body.email, 256);
    const packageLabel = strField(body.packageLabel, 160);
    const preferredLocation = strField(body.preferredLocation, 160);
    const preferredDate = strField(body.preferredDate, 20);
    const preferredTime = strField(body.preferredTime, 100);
    const phone = strField(body.phone, 32);
    const notes = strField(body.notes, 1000);

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;
    if (
      !playerName ||
      !emailRe.test(email) ||
      !packageLabel ||
      !preferredLocation ||
      !isoDateRe.test(preferredDate) ||
      !preferredTime
    ) {
      res.status(400).json({ emailed: false, reason: "invalid_payload" });
      return;
    }

    const subject = `Booking Confirmation — REX Soccer Training (${bookingRef})`;
    const textBody = [
      `Hi ${playerName},`,
      "",
      "Thank you for booking with REX Soccer Training! This email confirms we have received your training request.",
      "",
      "BOOKING DETAILS",
      `Reference: ${bookingRef}`,
      `Package: ${packageLabel}`,
      `Location: ${preferredLocation}`,
      `Preferred Date: ${preferredDate}`,
      `Time Window: ${preferredTime}`,
      ...(phone ? [`Phone: ${phone}`] : []),
      ...(notes ? [`Notes: ${notes}`] : []),
      "",
      "NEXT STEP — SIGN YOUR PARTICIPANT WAIVER",
      "Before your first session, please complete and sign the Rex Soccer Training Participant Waiver & Registration Form here:",
      CONTRACT_URL,
      "",
      `Questions? Reply to this email or contact us at ${CONTRACT_RECIPIENT}.`,
      `REX Soccer Training • ${SITE_URL}`,
    ].join("\n");

    const htmlBody = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;color:#111827;line-height:1.55;">
        <div style="background:#000000;color:#ffffff;padding:28px 24px;border-radius:12px 12px 0 0;">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#caeafa;font-weight:700;">REX Soccer Training</p>
          <h1 style="margin:0;font-size:22px;letter-spacing:-0.3px;">Booking Confirmation</h1>
          <p style="margin:8px 0 0;font-size:13px;color:#d4d4d8;">Reference: ${escapeHtml(bookingRef)}</p>
        </div>
        <div style="border:1px solid #e4e4e7;border-top:none;padding:28px 24px;border-radius:0 0 12px 12px;background:#ffffff;">
          <p style="margin:0 0 14px;font-size:15px;">Hi <strong>${escapeHtml(playerName)}</strong>,</p>
          <p style="margin:0 0 20px;font-size:14px;color:#3f3f46;">
            Thank you for booking with <strong>REX Soccer Training</strong>! This is a confirmation that we received your training request with the details below. Our coaching team will follow up shortly to finalize your slot.
          </p>

          <div style="background:#f9fafb;border:1px solid #e4e4e7;border-radius:10px;padding:16px 18px;margin-bottom:24px;">
            <p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#71717a;">Session Details</p>
            <p style="margin:5px 0;font-size:14px;"><strong>Package:</strong> ${escapeHtml(packageLabel)}</p>
            <p style="margin:5px 0;font-size:14px;"><strong>Location:</strong> ${escapeHtml(preferredLocation)}</p>
            <p style="margin:5px 0;font-size:14px;"><strong>Preferred Date:</strong> ${escapeHtml(preferredDate)}</p>
            <p style="margin:5px 0;font-size:14px;"><strong>Time Window:</strong> ${escapeHtml(preferredTime)}</p>
            ${phone ? `<p style="margin:5px 0;font-size:14px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ""}
            ${notes ? `<p style="margin:5px 0;font-size:14px;"><strong>Notes:</strong> ${escapeHtml(notes)}</p>` : ""}
          </div>

          <div style="background:#09090b;color:#ffffff;border-radius:10px;padding:22px 20px;text-align:center;margin-bottom:22px;">
            <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#caeafa;">Required Before First Session</p>
            <p style="margin:0 0 16px;font-size:14px;color:#e4e4e7;">Please review and sign the Participant Waiver &amp; Registration Form.</p>
            <a href="${CONTRACT_URL}" style="display:inline-block;background:#caeafa;color:#000000;text-decoration:none;font-weight:800;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;padding:12px 26px;border-radius:999px;">
              Sign Participant Waiver
            </a>
            <p style="margin:14px 0 0;font-size:11px;color:#a1a1aa;word-break:break-all;">${CONTRACT_URL}</p>
          </div>

          <p style="margin:0;font-size:13px;color:#71717a;">
            Questions or need to reschedule? Email <a href="mailto:${CONTRACT_RECIPIENT}" style="color:#0284c7;text-decoration:none;font-weight:600;">${CONTRACT_RECIPIENT}</a>.
          </p>
        </div>
      </div>
    `;

    // Send confirmation email to the user
    const userResult = await sendEmailMessage({
      to: email,
      subject,
      text: textBody,
      html: htmlBody,
      replyTo: CONTRACT_RECIPIENT,
    });

    // Best-effort copy to info.rexsoccer@gmail.com when configured so the coach sees every new booking immediately
    if (userResult.emailed) {
      await sendEmailMessage({
        to: CONTRACT_RECIPIENT,
        subject: `New Booking: ${playerName} — ${preferredDate} (${bookingRef})`,
        text: `New booking submitted on ${SITE_URL}\n\nCustomer Email: ${email}\n${textBody}`,
        html: `<p style="font-family:Arial,sans-serif;font-size:13px;color:#3f3f46;margin:0 0 12px;"><strong>Customer Email:</strong> ${escapeHtml(email)}</p>${htmlBody}`,
        replyTo: email,
      });
    }

    res.json(userResult);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Error starting server:", err);
  process.exit(1);
});
