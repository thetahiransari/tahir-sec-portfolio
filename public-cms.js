/* Lightweight public CMS loader (REST-first: zero heavy SDK & no WebChannel hang on public page) */
function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
}

function parseFirestoreValue(v) {
  if (!v || typeof v !== "object") return "";
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("integerValue" in v) return Number(v.integerValue);
  return "";
}

async function fetchPublicCollection(config, collectionId) {
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}` +
    `/databases/${encodeURIComponent(config.firestoreDatabaseId)}/documents:runQuery`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath: "isPublic" },
            op: "EQUAL",
            value: { booleanValue: true }
          }
        }
      }
    })
  });
  if (!res.ok) throw new Error("Public query failed: " + res.status);
  const rows = await res.json();
  return rows
    .filter((r) => r.document && r.document.fields)
    .map((r) => {
      const parts = String(r.document.name || "").split("/");
      const obj = { id: parts[parts.length - 1] };
      for (const [k, val] of Object.entries(r.document.fields)) {
        obj[k] = parseFirestoreValue(val);
      }
      return obj;
    });
}

function refreshCounts() {
  const certCount = document.querySelectorAll('.cred-list[data-cred="certs"] .cred-row').length;
  const honorCount = document.querySelectorAll('.cred-list[data-cred="honors"] .cred-row').length;
  const uniqueEventCerts =
    document.querySelectorAll(".event-row [data-cert-kind='cert']").length ||
    document.querySelectorAll("[data-cert]").length;
  const evRows = Array.from(document.querySelectorAll(".event-row[data-ev-cat]"));
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

  set("count-certs", pad2(certCount));
  set("count-honors", pad2(honorCount));
  set("count-event-certs", pad2(uniqueEventCerts));
  set("count-events", pad2(evRows.length));
  set("label-certs-count", "(" + certCount + ")");
  set("label-honors-count", "(" + honorCount + ")");

  const catCounts = { all: evRows.length, security: 0, tech: 0, industry: 0 };
  evRows.forEach((r) => {
    const c = r.getAttribute("data-ev-cat");
    if (c in catCounts) catCounts[c]++;
  });
  const labels = {
    all: "All (" + catCounts.all + ")",
    security: "Security & Infra (" + catCounts.security + ")",
    tech: "Dev, AI & Data (" + catCounts.tech + ")",
    industry: "Industry & Edu (" + catCounts.industry + ")"
  };
  document.querySelectorAll("[data-ev-filter]").forEach((btn) => {
    const k = btn.getAttribute("data-ev-filter");
    if (labels[k]) btn.textContent = labels[k];
  });
}

function renderPublishedPostCard(grid, post) {
  const card = document.createElement("article");
  card.className = "pub-card";
  card.setAttribute("data-dynamic-post", post.id);

  if (post.coverImage && /^data:image\/(webp|jpeg|png);base64,/i.test(post.coverImage)) {
    const media = document.createElement("div");
    media.className = "pub-media";
    const img = document.createElement("img");
    img.src = post.coverImage;
    img.alt = post.title || "Blog post cover";
    img.loading = "lazy";
    media.appendChild(img);
    card.appendChild(media);
  }

  const body = document.createElement("div");
  body.className = "pub-body";

  const top = document.createElement("div");
  top.className = "pub-meta";
  const tag = document.createElement("span");
  tag.className = "pub-tag";
  tag.textContent = post.tag || "Field Note";
  const dateEl = document.createElement("span");
  dateEl.className = "pub-date";
  dateEl.textContent = formatDate(post.createdAt);
  top.append(tag, dateEl);

  const title = document.createElement("h3");
  title.className = "pub-title";
  title.textContent = post.title || "Untitled Post";

  const excerpt = document.createElement("p");
  excerpt.className = "pub-excerpt";
  excerpt.textContent = post.excerpt || "";

  const full = document.createElement("div");
  full.className = "pub-full";
  full.hidden = true;

  String(post.content || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .forEach((para) => {
      const pEl = document.createElement("p");
      pEl.textContent = para;
      full.appendChild(pEl);
    });

  if (post.takeaway) {
    const tk = document.createElement("div");
    tk.className = "note-takeaway";
    tk.textContent = "KEY CHECK: " + post.takeaway;
    full.appendChild(tk);
  }

  const foot = document.createElement("div");
  foot.className = "pub-foot";
  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "pub-read-btn";
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.textContent = "Read Post \u2193";
  toggleBtn.addEventListener("click", () => {
    const open = full.hidden;
    full.hidden = !open;
    card.classList.toggle("is-open", open);
    toggleBtn.setAttribute("aria-expanded", String(open));
    toggleBtn.textContent = open ? "Hide Post \u2191" : "Read Post \u2193";
  });
  foot.appendChild(toggleBtn);

  body.append(top, title, excerpt, full, foot);
  card.appendChild(body);
  grid.appendChild(card);
}

function appendDynamicEvent(log, ev) {
  const row = document.createElement("div");
  const cat = ["security", "tech", "industry"].includes(ev.category) ? ev.category : "tech";
  row.className = "event-row" + (cat === "security" ? " is-sec" : "");
  row.setAttribute("data-ev-cat", cat);
  row.setAttribute("data-dynamic-event", ev.id);

  const dateEl = document.createElement("div");
  dateEl.className = "ev-date";
  dateEl.textContent = ev.dateLabel || "";

  const main = document.createElement("div");
  main.className = "ev-main";
  const st = document.createElement("strong");
  st.textContent = ev.title || "";
  const p = document.createElement("p");
  p.textContent = ev.description || "";
  main.append(st, p);

  const meta = document.createElement("div");
  meta.className = "ev-meta";

  const hasPhoto = ev.photoDataUrl && /^data:image\/(webp|jpeg|png);base64,/i.test(ev.photoDataUrl);
  const hasCert = ev.certDataUrl && /^data:image\/(webp|jpeg|png);base64,/i.test(ev.certDataUrl);

  if (hasPhoto) {
    const pb = document.createElement("button");
    pb.className = "cert-btn";
    pb.type = "button";
    pb.textContent = "View Photo \u2197";
    pb.setAttribute("data-cert", ev.photoDataUrl);
    pb.setAttribute("data-cert-kind", "photo");
    pb.setAttribute("data-cert-title", (ev.title || "Event") + " — Photo");
    pb.setAttribute("data-cert-alt", (ev.title || "Event") + " photo");
    meta.appendChild(pb);
  }
  if (hasCert) {
    const cb = document.createElement("button");
    cb.className = "cert-btn";
    cb.type = "button";
    cb.textContent = "View Cert \u2197";
    cb.setAttribute("data-cert", ev.certDataUrl);
    cb.setAttribute("data-cert-kind", "cert");
    cb.setAttribute("data-cert-title", (ev.title || "Event") + " — Certificate");
    cb.setAttribute("data-cert-alt", (ev.title || "Event") + " certificate");
    meta.appendChild(cb);
  }
  if (!hasPhoto && !hasCert) {
    const pill = document.createElement("span");
    pill.className = "event-pill" + (cat === "security" ? " sec" : "");
    pill.textContent = ev.badgeLabel || "Event";
    meta.appendChild(pill);
  }

  row.append(dateEl, main, meta);
  log.prepend(row);
}

function createdMs(ts) {
  const ms = Date.parse(String(ts || ""));
  return Number.isNaN(ms) ? 0 : ms;
}

async function loadPublicContent() {
  let config;
  try {
    const cfgRes = await fetch("/firebase-applet-config.json", { cache: "no-store" });
    if (!cfgRes.ok) return;
    config = await cfgRes.json();
  } catch {
    return;
  }

  const [postsRes, eventsRes] = await Promise.allSettled([
    fetchPublicCollection(config, "posts"),
    fetchPublicCollection(config, "events")
  ]);

  if (postsRes.status === "fulfilled" && postsRes.value.length) {
    const posts = postsRes.value.sort((a, b) => createdMs(b.createdAt) - createdMs(a.createdAt));
    const wrap = document.getElementById("published-posts-wrap");
    const grid = document.getElementById("published-posts-grid");
    const countEl = document.getElementById("published-posts-count");
    if (wrap && grid) {
      grid.innerHTML = "";
      posts.forEach((p) => renderPublishedPostCard(grid, p));
      if (countEl) countEl.textContent = pad2(posts.length) + " LIVE";
      wrap.hidden = false;
    }
  }

  if (eventsRes.status === "fulfilled" && eventsRes.value.length) {
    const events = eventsRes.value.sort((a, b) => String(a.sortDate || "").localeCompare(String(b.sortDate || "")));
    const log = document.getElementById("events-log");
    if (log) {
      events.forEach((ev) => appendDynamicEvent(log, ev));
      refreshCounts();
    }
  }
}

loadPublicContent();
