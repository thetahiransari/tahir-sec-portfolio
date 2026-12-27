import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import {
  getFirebase,
  ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
  compressImageToDataUrl
} from "./firebase-client.js";

/* Normalize 127.0.0.1 -> localhost for Firebase Auth redirect compatibility */
const standaloneUrl = new URL(window.location.href);
if (standaloneUrl.hostname === "127.0.0.1") {
  standaloneUrl.hostname = "localhost";
  window.location.replace(standaloneUrl.toString());
}

const $ = (id) => document.getElementById(id);
const alertBox = $("adm-alert");
const toastBox = $("adm-toast");
let toastTimer = null;

function showAlert(msg) {
  alertBox.textContent = msg;
  alertBox.classList.remove("adm-hidden");
}
function clearAlert() { alertBox.classList.add("adm-hidden"); alertBox.textContent = ""; }
function toast(msg) {
  toastBox.textContent = msg;
  toastBox.classList.remove("adm-hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.add("adm-hidden"), 2600);
}

const openBrowserLink = $("open-browser-link");
if (window.self !== window.top && openBrowserLink) {
  openBrowserLink.href = standaloneUrl.toString();
  openBrowserLink.classList.remove("adm-hidden");
}

/* Tabs */
document.querySelectorAll(".adm-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.getAttribute("data-tab");
    document.querySelectorAll(".adm-tab").forEach((t) => {
      const act = t === btn;
      t.classList.toggle("active", act);
      t.setAttribute("aria-selected", String(act));
    });
    $("panel-posts").classList.toggle("adm-hidden", tab !== "posts");
    $("panel-events").classList.toggle("adm-hidden", tab !== "events");
  });
});

/* State for compressed image uploads */
let postCoverUrl = "";
let eventPhotoUrl = "";
let eventCertUrl = "";
let unsubPosts = null;
let unsubEvents = null;
let cachedPosts = [];
let cachedEvents = [];

function wireImageInput(inputId, previewId, imgId, clearId, setter) {
  const input = $(inputId);
  const preview = $(previewId);
  const img = $(imgId);
  const clearBtn = $(clearId);
  input.addEventListener("change", async () => {
    clearAlert();
    const file = input.files?.[0];
    if (!file) return;
    try {
      toast("Compressing image...");
      const dataUrl = await compressImageToDataUrl(file);
      setter(dataUrl);
      img.src = dataUrl;
      preview.classList.remove("adm-hidden");
      toast("Image ready (" + Math.round(dataUrl.length / 1024) + " KB)");
    } catch (err) {
      input.value = "";
      showAlert(err.message || "Could not process image.");
    }
  });
  clearBtn.addEventListener("click", () => {
    setter("");
    input.value = "";
    img.removeAttribute("src");
    preview.classList.add("adm-hidden");
  });
}

wireImageInput("post-cover-input", "post-cover-preview", "post-cover-img", "post-cover-clear", (v) => { postCoverUrl = v; });
wireImageInput("event-photo-input", "event-photo-preview", "event-photo-img", "event-photo-clear", (v) => { eventPhotoUrl = v; });
wireImageInput("event-cert-input", "event-cert-preview", "event-cert-img", "event-cert-clear", (v) => { eventCertUrl = v; });

function resetPostForm() {
  $("post-form").reset();
  $("post-id").value = "";
  $("post-form-title").textContent = "New Blog Post";
  $("post-submit").textContent = "Publish Blog Post";
  $("post-cancel-edit").classList.add("adm-hidden");
  postCoverUrl = "";
  $("post-cover-preview").classList.add("adm-hidden");
  $("post-cover-img").removeAttribute("src");
}

function resetEventForm() {
  $("event-form").reset();
  $("event-id").value = "";
  $("event-sort-date").value = new Date().toISOString().slice(0, 10);
  $("event-form-title").textContent = "Add Conference / Event";
  $("event-submit").textContent = "Save Event";
  $("event-cancel-edit").classList.add("adm-hidden");
  eventPhotoUrl = "";
  eventCertUrl = "";
  $("event-photo-preview").classList.add("adm-hidden");
  $("event-photo-img").removeAttribute("src");
  $("event-cert-preview").classList.add("adm-hidden");
  $("event-cert-img").removeAttribute("src");
}

$("post-cancel-edit").addEventListener("click", resetPostForm);
$("event-cancel-edit").addEventListener("click", resetEventForm);
$("event-sort-date").value = new Date().toISOString().slice(0, 10);

function renderPosts(auth, db) {
  $("tab-posts-cnt").textContent = "(" + cachedPosts.length + ")";
  const list = $("posts-list");
  list.innerHTML = "";
  if (!cachedPosts.length) {
    const p = document.createElement("p");
    p.className = "adm-muted";
    p.textContent = "No custom posts yet. Publish your first field note!";
    list.appendChild(p);
    return;
  }
  cachedPosts.forEach((post) => {
    const card = document.createElement("div");
    card.className = "adm-item";

    const top = document.createElement("div");
    top.className = "adm-item-top";
    const status = document.createElement("span");
    status.className = "adm-pill " + (post.isPublic ? "live" : "draft");
    status.textContent = post.isPublic ? "Published" : "Draft";
    const tag = document.createElement("span");
    tag.className = "adm-pill";
    tag.textContent = post.tag;
    top.append(status, tag);

    const h3 = document.createElement("h3");
    h3.textContent = post.title;
    const p = document.createElement("p");
    p.textContent = post.excerpt;
    card.append(top, h3, p);

    if (post.coverImage) {
      const thumbs = document.createElement("div");
      thumbs.className = "adm-item-thumbs";
      const im = document.createElement("img");
      im.src = post.coverImage;
      im.alt = post.title;
      thumbs.appendChild(im);
      card.appendChild(thumbs);
    }

    const actions = document.createElement("div");
    actions.className = "adm-item-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "adm-btn adm-btn-outline";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      $("post-id").value = post.id;
      $("post-title").value = post.title;
      $("post-tag").value = post.tag;
      $("post-excerpt").value = post.excerpt;
      $("post-content").value = post.content;
      $("post-takeaway").value = post.takeaway || "";
      $("post-public").value = String(Boolean(post.isPublic));
      postCoverUrl = post.coverImage || "";
      if (postCoverUrl) {
        $("post-cover-img").src = postCoverUrl;
        $("post-cover-preview").classList.remove("adm-hidden");
      } else {
        $("post-cover-preview").classList.add("adm-hidden");
      }
      $("post-form-title").textContent = "Edit Blog Post";
      $("post-submit").textContent = "Update Post";
      $("post-cancel-edit").classList.remove("adm-hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "adm-btn adm-btn-danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      if (!confirm('Delete "' + post.title + '"?')) return;
      try {
        await deleteDoc(doc(db, "posts", post.id));
        toast("Post deleted");
      } catch (err) {
        handleFirestoreError(auth, err, OperationType.DELETE, "posts/" + post.id);
      }
    });

    actions.append(editBtn, delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

function renderEvents(auth, db) {
  $("tab-events-cnt").textContent = "(" + cachedEvents.length + ")";
  const list = $("events-list");
  list.innerHTML = "";
  if (!cachedEvents.length) {
    const p = document.createElement("p");
    p.className = "adm-muted";
    p.textContent = "No custom events yet. Add your next conference or upload a photo!";
    list.appendChild(p);
    return;
  }
  cachedEvents.forEach((ev) => {
    const card = document.createElement("div");
    card.className = "adm-item";

    const top = document.createElement("div");
    top.className = "adm-item-top";
    const status = document.createElement("span");
    status.className = "adm-pill " + (ev.isPublic ? "live" : "draft");
    status.textContent = ev.isPublic ? "Published" : "Draft";
    const datePill = document.createElement("span");
    datePill.className = "adm-pill";
    datePill.textContent = ev.dateLabel;
    top.append(status, datePill);

    const h3 = document.createElement("h3");
    h3.textContent = ev.title;
    const p = document.createElement("p");
    p.textContent = ev.description;
    card.append(top, h3, p);

    if (ev.photoDataUrl || ev.certDataUrl) {
      const thumbs = document.createElement("div");
      thumbs.className = "adm-item-thumbs";
      if (ev.photoDataUrl) {
        const im = document.createElement("img");
        im.src = ev.photoDataUrl;
        im.alt = ev.title + " photo";
        thumbs.appendChild(im);
      }
      if (ev.certDataUrl) {
        const im = document.createElement("img");
        im.src = ev.certDataUrl;
        im.alt = ev.title + " certificate";
        thumbs.appendChild(im);
      }
      card.appendChild(thumbs);
    }

    const actions = document.createElement("div");
    actions.className = "adm-item-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "adm-btn adm-btn-outline";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      $("event-id").value = ev.id;
      $("event-title").value = ev.title;
      $("event-date-label").value = ev.dateLabel;
      $("event-sort-date").value = ev.sortDate;
      $("event-category").value = ev.category;
      $("event-badge").value = ev.badgeLabel;
      $("event-desc").value = ev.description;
      $("event-public").value = String(Boolean(ev.isPublic));
      eventPhotoUrl = ev.photoDataUrl || "";
      eventCertUrl = ev.certDataUrl || "";
      if (eventPhotoUrl) {
        $("event-photo-img").src = eventPhotoUrl;
        $("event-photo-preview").classList.remove("adm-hidden");
      } else $("event-photo-preview").classList.add("adm-hidden");
      if (eventCertUrl) {
        $("event-cert-img").src = eventCertUrl;
        $("event-cert-preview").classList.remove("adm-hidden");
      } else $("event-cert-preview").classList.add("adm-hidden");
      $("event-form-title").textContent = "Edit Event";
      $("event-submit").textContent = "Update Event";
      $("event-cancel-edit").classList.remove("adm-hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "adm-btn adm-btn-danger";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      if (!confirm('Delete "' + ev.title + '"?')) return;
      try {
        await deleteDoc(doc(db, "events", ev.id));
        toast("Event deleted");
      } catch (err) {
        handleFirestoreError(auth, err, OperationType.DELETE, "events/" + ev.id);
      }
    });

    actions.append(editBtn, delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

(async function boot() {
  try {
    const { auth, db } = await getFirebase();

    const doSignIn = async () => {
      clearAlert();
      try {
        await signInWithPopup(auth, new GoogleAuthProvider());
      } catch (err) {
        const code = err?.code || "";
        if (["auth/popup-blocked", "auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/unauthorized-domain"].includes(code)) {
          openBrowserLink.href = standaloneUrl.toString();
          openBrowserLink.classList.remove("adm-hidden");
        }
        showAlert("Sign-in error: " + (err.message || code));
      }
    };
    const doSignOut = async () => {
      await signOut(auth);
      clearAlert();
    };

    $("signin-btn").addEventListener("click", doSignIn);
    $("signout-btn").addEventListener("click", doSignOut);
    $("unauth-signout-btn").addEventListener("click", doSignOut);

    onAuthStateChanged(auth, (user) => {
      unsubPosts?.(); unsubPosts = null;
      unsubEvents?.(); unsubEvents = null;

      if (!user) {
        $("auth-gate").classList.remove("adm-hidden");
        $("unauth-gate").classList.add("adm-hidden");
        $("studio").classList.add("adm-hidden");
        $("signout-btn").classList.add("adm-hidden");
        $("auth-user").textContent = "";
        return;
      }

      $("auth-gate").classList.add("adm-hidden");
      $("signout-btn").classList.remove("adm-hidden");
      $("auth-user").textContent = user.email || "";

      if (user.email !== ADMIN_EMAIL || !user.emailVerified) {
        $("unauth-email").textContent = user.email || "unknown";
        $("unauth-gate").classList.remove("adm-hidden");
        $("studio").classList.add("adm-hidden");
        return;
      }

      $("unauth-gate").classList.add("adm-hidden");
      $("studio").classList.remove("adm-hidden");

      const postsQ = query(collection(db, "posts"), where("ownerId", "==", user.uid));
      unsubPosts = onSnapshot(
        postsQ,
        (snap) => {
          cachedPosts = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
          renderPosts(auth, db);
        },
        (err) => {
          showAlert("Could not load posts: " + err.message);
          handleFirestoreError(auth, err, OperationType.LIST, "posts");
        }
      );

      const eventsQ = query(collection(db, "events"), where("ownerId", "==", user.uid));
      unsubEvents = onSnapshot(
        eventsQ,
        (snap) => {
          cachedEvents = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => String(b.sortDate || "").localeCompare(String(a.sortDate || "")));
          renderEvents(auth, db);
        },
        (err) => {
          showAlert("Could not load events: " + err.message);
          handleFirestoreError(auth, err, OperationType.LIST, "events");
        }
      );
    });

    /* Post Submit */
    $("post-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      clearAlert();
      const user = auth.currentUser;
      if (!user) return doSignIn();
      if (user.email !== ADMIN_EMAIL || !user.emailVerified) {
        return showAlert("Access denied: only the verified owner account can publish or edit posts.");
      }

      const id = $("post-id").value.trim();
      const payload = {
        title: $("post-title").value.trim(),
        tag: $("post-tag").value.trim(),
        excerpt: $("post-excerpt").value.trim(),
        content: $("post-content").value.trim(),
        takeaway: $("post-takeaway").value.trim(),
        coverImage: postCoverUrl || "",
        isPublic: $("post-public").value === "true",
        updatedAt: serverTimestamp()
      };
      try {
        $("post-submit").disabled = true;
        if (id) {
          await updateDoc(doc(db, "posts", id), payload);
          toast("Post updated!");
        } else {
          await addDoc(collection(db, "posts"), { ...payload, ownerId: user.uid, createdAt: serverTimestamp() });
          toast("Post published!");
        }
        resetPostForm();
      } catch (err) {
        showAlert("Failed to save post: " + err.message);
        handleFirestoreError(auth, err, id ? OperationType.UPDATE : OperationType.CREATE, id ? "posts/" + id : "posts");
      } finally {
        $("post-submit").disabled = false;
      }
    });

    /* Event Submit */
    $("event-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      clearAlert();
      const user = auth.currentUser;
      if (!user) return doSignIn();
      if (user.email !== ADMIN_EMAIL || !user.emailVerified) {
        return showAlert("Access denied: only the verified owner account can save or edit events.");
      }

      const id = $("event-id").value.trim();
      const payload = {
        title: $("event-title").value.trim(),
        dateLabel: $("event-date-label").value.trim().toUpperCase(),
        sortDate: $("event-sort-date").value.trim(),
        category: $("event-category").value,
        badgeLabel: $("event-badge").value.trim(),
        description: $("event-desc").value.trim(),
        photoDataUrl: eventPhotoUrl || "",
        certDataUrl: eventCertUrl || "",
        isPublic: $("event-public").value === "true",
        updatedAt: serverTimestamp()
      };
      try {
        $("event-submit").disabled = true;
        if (id) {
          await updateDoc(doc(db, "events", id), payload);
          toast("Event updated!");
        } else {
          await addDoc(collection(db, "events"), { ...payload, ownerId: user.uid, createdAt: serverTimestamp() });
          toast("Event saved!");
        }
        resetEventForm();
      } catch (err) {
        showAlert("Failed to save event: " + err.message);
        handleFirestoreError(auth, err, id ? OperationType.UPDATE : OperationType.CREATE, id ? "events/" + id : "events");
      } finally {
        $("event-submit").disabled = false;
      }
    });
  } catch (err) {
    showAlert("Initialization error: " + (err.message || String(err)));
  }
})();
