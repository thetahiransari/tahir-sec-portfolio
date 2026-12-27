import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

export const ADMIN_EMAIL = "OWNER_EMAIL_HERE@example.com";

let cached = null;

export const OperationType = Object.freeze({
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write"
});

export async function getFirebase() {
  if (cached) return cached;
  const res = await fetch("/firebase-applet-config.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load Firebase configuration.");
  const config = await res.json();
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app, config.firestoreDatabaseId);
  cached = { app, auth, db, config };
  return cached;
}

export function handleFirestoreError(auth, error, operationType, path) {
  const u = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path: path || null,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId || null,
      providerInfo: (u?.providerData || []).map((p) => ({
        providerId: p.providerId || null,
        email: p.email || null
      }))
    }
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/* Compress uploaded images cleanly in-browser to crisp WebP data URI (<= 460 KB) */
export async function compressImageToDataUrl(file, maxWidth = 960, maxChars = 460000) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file (JPG, PNG, or WebP).");
  }
  const bitmap = await createImageBitmap(file);
  let w = bitmap.width;
  let h = bitmap.height;
  if (w > maxWidth) {
    h = Math.round((h * maxWidth) / w);
    w = maxWidth;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, w, h);

  let quality = 0.82;
  let dataUrl = canvas.toDataURL("image/webp", quality);
  if (!dataUrl.startsWith("data:image/webp")) {
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }
  while (dataUrl.length > maxChars && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL(dataUrl.startsWith("data:image/webp") ? "image/webp" : "image/jpeg", quality);
  }
  if (dataUrl.length > maxChars) {
    const scale = 0.7;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL("image/webp", 0.7);
  }
  if (dataUrl.length > maxChars) {
    throw new Error("Image is still too large after compression. Please use a smaller image.");
  }
  return dataUrl;
}
