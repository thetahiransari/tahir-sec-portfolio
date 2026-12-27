(function () {
  "use strict";

  const EMAIL = "tahiransari1727@gmail.com";

  /* ── Mobile Navigation Drawer ── */
  const drawer = document.getElementById("mobile-drawer");
  const openBtn = document.getElementById("menu-open");
  const closeBtn = document.getElementById("menu-close");

  function setMenu(open) {
    if (!drawer || !openBtn) return;
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    openBtn.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
  }

  if (openBtn) openBtn.addEventListener("click", () => setMenu(true));
  if (closeBtn) closeBtn.addEventListener("click", () => setMenu(false));
  if (drawer) {
    drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer && drawer.classList.contains("open")) setMenu(false);
  });

  /* ── Live Bhiwandi (IST) Clock ── */
  const clockEl = document.getElementById("ist-clock");
  function updateClock() {
    if (!clockEl) return;
    try {
      const time = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      }).format(new Date()).toUpperCase();
      clockEl.textContent = "IST " + time;
    } catch {
      clockEl.textContent = "IST · BHIWANDI";
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  /* ── Copy Email Helper ── */
  const feedback = document.getElementById("copy-feedback");
  let fbTimer = null;
  async function copyEmail(btn) {
    const orig = btn.textContent;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(EMAIL);
      } else {
        const ta = document.createElement("textarea");
        ta.value = EMAIL;
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      btn.textContent = "Email Copied";
      if (feedback) feedback.textContent = "Copied: " + EMAIL;
    } catch {
      btn.textContent = "Copy Failed";
      if (feedback) feedback.textContent = EMAIL;
    }
    clearTimeout(fbTimer);
    fbTimer = setTimeout(() => {
      btn.textContent = orig;
      if (feedback) feedback.textContent = "";
    }, 2400);
  }
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", () => copyEmail(btn));
  });

  /* ── Interactive Field Notes Accordion ── */
  const noteItems = Array.from(document.querySelectorAll(".note-item"));
  noteItems.forEach((item) => {
    const trigger = item.querySelector(".note-trigger");
    const plus = item.querySelector(".note-plus");
    if (!trigger) return;
    trigger.addEventListener("click", () => {
      const willOpen = !item.classList.contains("open");
      noteItems.forEach((other) => {
        const t = other.querySelector(".note-trigger");
        const p = other.querySelector(".note-plus");
        other.classList.remove("open");
        if (t) t.setAttribute("aria-expanded", "false");
        if (p) p.textContent = "+";
      });
      if (willOpen) {
        item.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
        if (plus) plus.textContent = "\u2212";
      }
    });
  });

  /* ── Scroll Reveals & Semester Bars (properly unobserved) ── */
  const reveals = document.querySelectorAll(".reveal");
  const bars = document.querySelectorAll(".sem-track i");

  if ("IntersectionObserver" in window) {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          ro.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => ro.observe(el));

    const bo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.width = entry.target.getAttribute("data-w") || "0%";
          bo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    bars.forEach((el) => bo.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
    bars.forEach((el) => { el.style.width = el.getAttribute("data-w") || "0%"; });
  }

  /* ── Lazy Certificate Preview Modal ── */
  const certModal = document.getElementById("cert-modal");
  const certTitle = document.getElementById("cert-modal-title");
  const certImg = document.getElementById("cert-modal-img");
  const certClose = document.getElementById("cert-modal-close");

  function openCert(btn) {
    if (!certModal || !certImg || !certTitle) return;
    certTitle.textContent = btn.getAttribute("data-cert-title") || "Certificate";
    certImg.src = btn.getAttribute("data-cert") || "";
    certImg.alt = btn.getAttribute("data-cert-alt") || "Certificate preview";
    certModal.classList.add("open");
    certModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("menu-open");
  }
  function closeCert() {
    if (!certModal) return;
    certModal.classList.remove("open");
    certModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cert]");
    if (btn) openCert(btn);
  });
  if (certClose) certClose.addEventListener("click", closeCert);
  if (certModal) {
    certModal.addEventListener("click", (e) => { if (e.target === certModal) closeCert(); });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && certModal && certModal.classList.contains("open")) closeCert();
  });

  /* ── Events Category Filter (queries live DOM so dynamic events filter too) ── */
  const evFilters = document.querySelectorAll("[data-ev-filter]");
  evFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-ev-filter");
      evFilters.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      document.querySelectorAll(".event-row[data-ev-cat]").forEach((row) => {
        row.classList.toggle("hidden", cat !== "all" && row.getAttribute("data-ev-cat") !== cat);
      });
    });
  });

  /* ── Live GitHub Dashboard Hydration (10-min cache + static snapshot fallback) ── */
  const GH_USER = "thetahiransari";
  const GH_CACHE_KEY = "gh_dossier_cache_v1";
  const LANG_COLORS = { HTML: "#8e1b21", CSS: "#171514", JavaScript: "#b85a86", Python: "#2f6b55", TypeScript: "#3178c6", PHP: "#6c5b9e" };

  function applyGitHub(user, repos) {
    if (!user || !Array.isArray(repos)) return;
    const orig = repos.filter((r) => !r.fork);
    const forks = repos.length - orig.length;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
    set("gh-repos", user.public_repos ?? repos.length);
    set("gh-original", orig.length);
    set("gh-forks", forks);
    set("gh-followers", user.followers ?? 0);
    if (user.created_at) set("gh-joined", new Date(user.created_at).getUTCFullYear());

    const syncEl = document.getElementById("gh-sync");
    if (syncEl) syncEl.textContent = "LIVE · GITHUB API";

    const latest = orig.map((r) => r.pushed_at).filter(Boolean).sort().pop();
    if (latest) {
      const d = new Date(latest);
      const upd = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      set("gh-updated", "Last push: " + upd);
    }

    const counts = {};
    orig.forEach((r) => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, c]) => sum + c, 0);
    const bar = document.getElementById("gh-lang-bar");
    const leg = document.getElementById("gh-lang-legend");
    if (bar && leg && total > 0) {
      bar.innerHTML = "";
      leg.innerHTML = "";
      entries.forEach(([lang, cnt]) => {
        const color = LANG_COLORS[lang] || "#7a7068";
        const seg = document.createElement("span");
        seg.style.width = ((cnt / total) * 100).toFixed(1) + "%";
        seg.style.background = color;
        seg.title = lang + " (" + cnt + ")";
        bar.appendChild(seg);
        const item = document.createElement("span");
        const dot = document.createElement("i");
        dot.style.background = color;
        item.appendChild(dot);
        item.appendChild(document.createTextNode(lang + " (" + cnt + ")"));
        leg.appendChild(item);
      });
    }
  }

  async function hydrateGitHub() {
    if (!document.getElementById("github") || !window.fetch) return;
    try {
      const raw = sessionStorage.getItem(GH_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Date.now() - cached.ts < 600000) { applyGitHub(cached.user, cached.repos); return; }
      }
      const [uRes, rRes] = await Promise.all([
        fetch("https://api.github.com/users/" + GH_USER),
        fetch("https://api.github.com/users/" + GH_USER + "/repos?per_page=100&sort=updated")
      ]);
      if (!uRes.ok || !rRes.ok) return;
      const user = await uRes.json();
      const repos = await rRes.json();
      sessionStorage.setItem(GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), user, repos }));
      applyGitHub(user, repos);
    } catch {}
  }

  if ("IntersectionObserver" in window && document.getElementById("github")) {
    const ghObs = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { hydrateGitHub(); ghObs.disconnect(); }
    }, { rootMargin: "200px 0px" });
    ghObs.observe(document.getElementById("github"));
  }

  /* ── Auto-Synced Credentials & Events Counts ── */
  const pad2 = (n) => String(n).padStart(2, "0");
  const certCount = document.querySelectorAll('.cred-list[data-cred="certs"] .cred-row').length;
  const honorCount = document.querySelectorAll('.cred-list[data-cred="honors"] .cred-row').length;
  const eventCertCount = document.querySelectorAll("[data-cert]").length;
  const eventCount = document.querySelectorAll(".event-row[data-ev-cat]").length;
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt("count-certs", pad2(certCount));
  setTxt("count-honors", pad2(honorCount));
  setTxt("count-event-certs", pad2(eventCertCount));
  setTxt("count-events", pad2(eventCount));
  setTxt("label-certs-count", "(" + certCount + ")");
  setTxt("label-honors-count", "(" + honorCount + ")");
})();
