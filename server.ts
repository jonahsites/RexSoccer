import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import crypto from "crypto";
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
