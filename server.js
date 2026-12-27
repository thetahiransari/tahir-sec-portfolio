"use strict";

const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";
const ROOT = __dirname;

app.disable("x-powered-by");

/* Hardened Cyber Security Headers (Firebase Auth + Firestore + Fonts + GitHub API compatible) */
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "img-src 'self' data: blob: https:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://apis.google.com",
      "connect-src 'self' https://api.github.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://www.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com",
      "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
      "base-uri 'self'",
      "form-action 'self'"
    ].join("; ")
  );
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/* Explicitly deny access to server/config source files */
const BLOCKED_FILES = new Set([
  "/server.js",
  "/package.json",
  "/package-lock.json",
  "/bun.lock",
  "/bun.lockb",
  "/firestore.rules",
  "/firebase-blueprint.json",
  "/.firebaserc",
  "/.gitignore",
  "/.gcloudignore"
]);

app.use((req, res, next) => {
  if (BLOCKED_FILES.has(req.path) || req.path.startsWith("/node_modules")) {
    return res.status(404).send("Not Found");
  }
  next();
});

/* Clean routes */
app.get("/admin", (req, res) => {
  res.sendFile(path.join(ROOT, "admin.html"));
});

app.get("/", (req, res) => {
  res.sendFile(path.join(ROOT, "index.html"));
});

/* Static files with smart caching */
app.use("/assets", express.static(path.join(ROOT, "assets"), { maxAge: "365d", immutable: true }));
app.use(express.static(ROOT, {
  index: false,
  dotfiles: "ignore",
  setHeaders(res, filePath) {
    if (filePath.endsWith(".css") || filePath.endsWith(".js")) {
      res.setHeader("Cache-Control", "public, max-age=60, must-revalidate");
    } else if (filePath.endsWith("firebase-applet-config.json")) {
      res.setHeader("Cache-Control", "public, max-age=300");
    }
  }
}));

app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Portfolio server running at http://localhost:${PORT}`);
});
