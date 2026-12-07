
import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const ADMIN_EMAIL = "ramnandankumar318@gmail.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);

const loginForm = $("login-form");
const newsForm = $("news-form");
const noticeForm = $("notice-form");
const schemeForm = $("scheme-form");
const galleryForm = $("gallery-form");
const complaintForm = $("complaint-form");
const logoutButton = $("logout-button");
const dashboard = $("admin-dashboard");
const loginMessage = $("login-message");

let currentAdmin = false;

function showMessage(message) {
  if (loginMessage) loginMessage.textContent = message;
}

async function loadCollection(name, containerId) {
  const container = $(containerId);
  if (!container) return;

  container.textContent = "जानकारी लोड हो रही है...";

  try {
    const snapshot = await getDocs(collection(db, name));
    container.replaceChildren();

   if (snapshot.empty) {
  container.textContent = "अभी कोई जानकारी उपलब्ध नहीं है।";
  return;
}

snapshot.forEach((item) => {
      const data = item.data();
      const article = document.createElement("article");

      const heading = document.createElement("h3");
      heading.textContent = data.title || "जानकारी";

      const paragraph = document.createElement("p");
      paragraph.textContent = data.message || "";

      article.append(heading, paragraph);

if (data.videoUrl && /^https?:\/\//i.test(data.videoUrl)) {
  const video = document.createElement("video");
  video.src = data.videoUrl;
  video.controls = true;
  video.preload = "metadata";
  video.style.width = "100%";
  video.style.maxWidth = "600px";
  video.style.borderRadius = "12px";
  video.style.marginTop = "12px";
  article.appendChild(video);
}
  
if (data.imageUrl && /^https?:\/\//i.test(data.imageUrl)) {
  const image = document.createElement("img");
  image.src = data.imageUrl;
  image.alt = data.title || "खबर या नोटिस की फोटो";
  image.loading = "lazy";
  image.style.width = "100%";
  image.style.maxWidth = "500px";
  image.style.height = "auto";
  image.style.borderRadius = "12px";
  image.style.marginTop = "12px";
  article.appendChild(image);
}
  
      if (name === "schemes" && data.link &&
          /^https?:\/\//i.test(data.link)) {
        const link = document.createElement("a");
        link.href = data.link;
        link.textContent = "आधिकारिक वेबसाइट देखें";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        article.appendChild(link);
      }

      if (currentAdmin) {
        const controls = document.createElement("div");
        controls.style.display = "flex";
        controls.style.gap = "10px";
        controls.style.marginTop = "15px";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", async () => {
          const newTitle = prompt("नया शीर्षक:", data.title || "");
          if (newTitle === null) return;

          const newMessage = prompt("नई जानकारी:", data.message || "");
          if (newMessage === null) return;

          if (!newTitle.trim() || !newMessage.trim()) {
            alert("शीर्षक और जानकारी खाली नहीं हो सकते।");
            return;
          }

          const changes = {
            title: newTitle.trim(),
            message: newMessage.trim()
          };

          if (name === "schemes") {
            const newLink = prompt("आधिकारिक लिंक:", data.link || "");
            if (newLink === null) return;

            if (newLink.trim() &&
                !/^https?:\/\//i.test(newLink.trim())) {
              alert("सही वेबसाइट लिंक डालें।");
              return;
            }
            changes.link = newLink.trim();
          }

          try {
            await updateDoc(doc(db, name, item.id), changes);
            alert("जानकारी सफलतापूर्वक अपडेट हुई!");
            loadAll();
          } catch (error) {
            alert("अपडेट नहीं हुआ: " + error.message);
          }
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "🗑️ Delete";

        deleteButton.addEventListener("click", async () => {
          if (!confirm("क्या आप यह जानकारी हमेशा के लिए हटाना चाहते हैं?")) {
            return;
          }

          try {
            await deleteDoc(doc(db, name, item.id));
            alert("जानकारी सफलतापूर्वक हटाई गई!");
            loadAll();
          } catch (error) {
            alert("हटाया नहीं जा सका: " + error.message);
          }
        });

        controls.append(editButton, deleteButton);
        article.appendChild(controls);
      }

      container.appendChild(article);
    });
  } catch (error) {
    container.textContent = "जानकारी लोड नहीं हो सकी।";
    console.error(name, error);
  }
}

function loadAll() {
  loadCollection("news", "public-news");
  loadCollection("notices", "public-notices");
  loadCollection("schemes", "public-schemes");
  loadCollection("gallery", "public-gallery");
}

async function publish(form, collectionName, titleId, messageId, extra = {}) {
  const user = auth.currentUser;

  if (!user || user.email !== ADMIN_EMAIL || !user.emailVerified) {
    showMessage("केवल Verified Admin प्रकाशित कर सकता है।");
    return;
  }

  const title = $(titleId).value.trim();
  const message = $(messageId).value.trim();

  const imageInputId =
    collectionName === "news" ? "news-image" :
    collectionName === "notices" ? "notice-image" : null;

  const imageUrl = imageInputId
    ? ($(imageInputId)?.value.trim() || "")
    : "";

  if (!title || !message) {
    showMessage("कृपया जरूरी जानकारी भरें।");
    return;
  }

  if (imageUrl) {
    try {
      const parsedUrl = new URL(imageUrl);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid URL");
      }
    } catch {
      showMessage("कृपया फोटो का सही URL डालें।");
      return;
    }
  }

  try {
    await addDoc(collection(db, collectionName), {
      title,
      message,
      ...(imageInputId ? { imageUrl } : {}),
      ...extra,
      createdAt: serverTimestamp()
    });

    form.reset();
    showMessage("जानकारी सफलतापूर्वक प्रकाशित हुई!");
    loadAll();
  } catch (error) {
    showMessage("प्रकाशित नहीं हुआ: " + error.message);
  }
}


// Online complaint form
if (complaintForm) {
  complaintForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = $("complaint-name").value.trim();
    const phone = $("complaint-phone").value.trim();
    const email = $("complaint-email").value.trim();
    const subject = $("complaint-subject").value;
    const message = $("complaint-message").value.trim();
    const status = $("complaint-status");

    if (!/^[0-9]{10}$/.test(phone)) {
      status.textContent = "कृपया 10 अंकों का सही मोबाइल नंबर डालें।";
      return;
    }

    if (!name || !subject || !message) {
      status.textContent = "कृपया सभी जरूरी जानकारी भरें।";
      return;
    }

    try {
      status.textContent = "शिकायत जमा हो रही है...";

    const complaintRef = await addDoc(collection(db, "complaints"), {
        name,
        phone,
        email,
        subject,
        message,
        createdAt: serverTimestamp(),
        status: "Pending"
      });
await setDoc(doc(db, "complaintStatus", complaintRef.id), {
  status: "Pending"
});
      complaintForm.reset();
      status.textContent = `आपकी शिकायत सफलतापूर्वक जमा हो गई। आपका Tracking ID: ${complaintRef.id}`;
    } catch (error) {
      console.error("Complaint error:", error);
      status.textContent = "शिकायत जमा नहीं हो सकी। कृपया बाद में प्रयास करें।";
    }
  });
}
// Public complaint status tracking
const trackingForm = $("tracking-form");

if (trackingForm) {
  trackingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const trackingId = $("tracking-id").value.trim();
    const result = $("tracking-result");

    result.textContent = "शिकायत की स्थिति जाँची जा रही है...";

    try {
      const statusRef = doc(db, "complaintStatus", trackingId);
      const statusSnap = await getDoc(statusRef);

      if (!statusSnap.exists()) {
        result.textContent = "गलत Tracking ID या शिकायत उपलब्ध नहीं है।";
        return;
      }

      const data = statusSnap.data();

      result.textContent =
        "आपकी शिकायत की स्थिति: " +
        (data.status === "Resolved" ? "समाधान हो गया है" : "Pending - प्रक्रिया जारी है");
    } catch (error) {
      console.error("Tracking error:", error);
      result.textContent = "स्थिति नहीं मिल सकी। कृपया दोबारा प्रयास करें।";
    }
  });
}
// Admin complaint dashboard
const stats = document.createElement("div");
stats.id = "complaint-stats";
stats.style.padding = "15px";
stats.style.margin = "15px 0";
stats.style.background = "#eaf2f8";
stats.style.borderRadius = "12px";
stats.textContent = "शिकायतों की रिपोर्ट लोड हो रही है...";
function createComplaintPanel() {
  if (!dashboard || $("admin-complaints-panel")) return;

  const panel = document.createElement("section");
  panel.id = "admin-complaints-panel";
  panel.style.marginTop = "35px";

  const heading = document.createElement("h2");
  heading.textContent = "गाँव की ऑनलाइन शिकायतें";

  const description = document.createElement("p");
  description.textContent = "यह जानकारी केवल अधिकृत Admin को दिखाई देती है।";
const searchBox = document.createElement("input");
searchBox.id = "complaint-search";
searchBox.type = "search";
searchBox.placeholder = "नाम या मोबाइल नंबर से शिकायत खोजें...";
searchBox.style.width = "100%";
searchBox.style.padding = "12px";
searchBox.style.margin = "12px 0";

const filterBox = document.createElement("select");
filterBox.id = "complaint-filter";
filterBox.style.width = "100%";
filterBox.style.padding = "12px";
filterBox.style.margin = "8px 0";

[
  ["All", "सभी शिकायतें"],
  ["Pending", "Pending शिकायतें"],
  ["Resolved", "Resolved शिकायतें"]
].forEach(([value, label]) => {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  filterBox.appendChild(option);
});
  let searchTimer;

searchBox.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    loadComplaints();
  }, 400);
});

filterBox.addEventListener("change", () => {
  loadComplaints();
});
  const list = document.createElement("div");
  list.id = "admin-complaints-list";
  list.textContent = "शिकायतें लोड हो रही हैं...";

  panel.append(
  heading,
  description,
  stats,
  searchBox,
  filterBox,
  list
);
  dashboard.appendChild(panel);
}

async function loadComplaints() {
  if (!currentAdmin) return;

  createComplaintPanel();

  const container = $("admin-complaints-list");
  if (!container) return;

  container.textContent = "शिकायतें लोड हो रही हैं...";

  try {
    const snapshot = await getDocs(collection(db, "complaints"));
    const stats = $("complaint-stats");

if (stats) {
  const total = snapshot.size;

  const pending = snapshot.docs.filter(
    item => (item.data().status || "Pending") === "Pending"
  ).length;

  const resolved = snapshot.docs.filter(
    item => item.data().status === "Resolved"
  ).length;

  stats.textContent =
    `कुल शिकायतें: ${total} | Pending: ${pending} | Resolved: ${resolved}`;
}
    const searchTerm = $("complaint-search").value.trim().toLowerCase();
const selectedStatus = $("complaint-filter").value;

const filteredDocs = snapshot.docs.filter((item) => {
  const data = item.data();

  const matchesSearch =
    (data.name || "").toLowerCase().includes(searchTerm) ||
    (data.phone || "").includes(searchTerm);

  const matchesStatus =
    selectedStatus === "All" ||
    (data.status || "Pending") === selectedStatus;

  return matchesSearch && matchesStatus;
});
    container.replaceChildren();

    if (filteredDocs.length === 0) {
  container.textContent = "कोई शिकायत नहीं मिली।";
  return;
    }

    filteredDocs.forEach((item) => {
      const data = item.data();

      const card = document.createElement("article");
      card.style.background = "#f3f7fb";
      card.style.padding = "18px";
      card.style.margin = "15px 0";
      card.style.borderRadius = "12px";

      const title = document.createElement("h3");
      title.textContent = data.subject || "शिकायत";

      const details = document.createElement("p");
      details.textContent =
        "नाम: " + (data.name || "") +
        " | मोबाइल: " + (data.phone || "") +
        " | ईमेल: " + (data.email || "नहीं दिया गया");

      const message = document.createElement("p");
      message.textContent = "विवरण: " + (data.message || "");

      const currentStatus = document.createElement("p");
      currentStatus.textContent = "स्थिति: " + (data.status || "Pending");

      const statusButton = document.createElement("button");
      statusButton.type = "button";
      statusButton.textContent =
        data.status === "Resolved" ? "Pending करें" : "Resolved करें";

      statusButton.addEventListener("click", async () => {
        const nextStatus =
          data.status === "Resolved" ? "Pending" : "Resolved";

        try {
          await updateDoc(doc(db, "complaints", item.id), {
            status: nextStatus
          });
    
          await setDoc(doc(db, "complaintStatus", item.id), {
  status: nextStatus
}, { merge: true });
          alert("शिकायत की स्थिति अपडेट हो गई।");
          loadComplaints();
        } catch (error) {
          alert("स्थिति अपडेट नहीं हुई: " + error.message);
        }
      });
const deleteButton = document.createElement("button");
deleteButton.textContent = "Delete शिकायत";

deleteButton.addEventListener("click", async () => {
  const confirmDelete = confirm(
    "क्या आप यह शिकायत हमेशा के लिए हटाना चाहते हैं?"
  );

  if (!confirmDelete) return;

  try {
    await deleteDoc(doc(db, "complaints", item.id));

    await deleteDoc(doc(db, "complaintStatus", item.id));

    alert("शिकायत सफलतापूर्वक Delete हो गई।");
    loadComplaints();

  } catch (error) {
    alert("शिकायत Delete नहीं हुई: " + error.message);
  }
});
      card.append(title, details, message, currentStatus, statusButton, deleteButton);
      container.appendChild(card);
    });
  } catch (error) {
    console.error("Complaint loading error:", error);
    container.textContent = "शिकायतें लोड नहीं हो सकीं।";
  }
}

// Admin login
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = $("admin-email").value.trim().toLowerCase();
    const password = $("admin-password").value;

    if (email !== ADMIN_EMAIL) {
      showMessage("यह Admin Email अधिकृत नहीं है।");
      return;
    }

    try {
      showMessage("Login हो रहा है...");

      const result = await signInWithEmailAndPassword(auth, email, password);

      if (!result.user.emailVerified) {
        await sendEmailVerification(result.user);
        await signOut(auth);
        showMessage("Email Verify करके फिर Login करें।");
        return;
      }

      showMessage("Admin Login सफल!");
    } catch (error) {
      showMessage("Login असफल: " + error.message);
    }
  });
}

if (newsForm) {
  newsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    publish(newsForm, "news", "news-title", "news-message");
  });
}

if (noticeForm) {
  noticeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    publish(noticeForm, "notices", "notice-title", "notice-message");
  });
}

if (schemeForm) {
  schemeForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const link = $("scheme-link").value.trim();

    if (link && !/^https?:\/\//i.test(link)) {
      showMessage("सही वेबसाइट लिंक डालें।");
      return;
    }

    publish(schemeForm, "schemes", "scheme-title", "scheme-message", { link });
  });
}

if (galleryForm) {
  galleryForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const user = auth.currentUser;
    const title = $("gallery-title").value.trim();
    const message = $("gallery-message").value.trim();
    const imageUrl = $("gallery-image").value.trim();
    const videoUrl = $("gallery-video").value.trim();
    if (!user || user.email !== ADMIN_EMAIL || !user.emailVerified) {
      showMessage("केवल Verified Admin फोटो प्रकाशित कर सकता है।");
      return;
    }

    if (!title || !message || (!imageUrl && !videoUrl)) {
  alert("कृपया शीर्षक, विवरण और फोटो या वीडियो URL भरें।");
  return;
}

if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
  alert("कृपया सही फोटो URL डालें।");
  return;
}

if (videoUrl && !/^https?:\/\//i.test(videoUrl)) {
  alert("कृपया सही वीडियो URL डालें।");
  return;
}

    try {
      await addDoc(collection(db, "gallery"), {
  title,
  message,
  imageUrl,
  videoUrl,
  createdAt: serverTimestamp()
});

      galleryForm.reset();
      alert("फोटो सफलतापूर्वक Gallery में प्रकाशित हुई!");
      loadAll();
    } catch (error) {
      alert("फोटो प्रकाशित नहीं हुई: " + error.message);
    }
  });
}

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    try {
      await signOut(auth);
      showMessage("आप Logout हो गए हैं।");
    } catch (error) {
      showMessage("Logout में समस्या: " + error.message);
    }
  });
}

onAuthStateChanged(auth, (user) => {
  currentAdmin = !!user &&
    user.email === ADMIN_EMAIL &&
    user.emailVerified;

  if (loginForm) {
    loginForm.hidden = currentAdmin;
  }

  if (dashboard) {
    dashboard.hidden = !currentAdmin;
  }

  if (galleryForm) {
    galleryForm.hidden = !currentAdmin;
  }

  if (currentAdmin) {
    showMessage("आप Admin के रूप में Login हैं।");
    loadComplaints();
  }

  loadAll();
});

console.log("Digital Village Portal Complaint System Ready.");
