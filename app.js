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
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const ADMIN_EMAIL = "ramnandankumar318@gmail.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginForm = document.getElementById("login-form");
const noticeForm = document.getElementById("notice-form");
const newsForm = document.getElementById("news-form");
const logoutButton = document.getElementById("logout-button");
const dashboard = document.getElementById("admin-dashboard");
const loginMessage = document.getElementById("login-message");
const publicNotices = document.getElementById("public-notices");
const publicNews = document.getElementById("public-news");

function showMessage(message) {
  loginMessage.textContent = message;
}

async function loadCollection(collectionName, container) {
  container.textContent = "जानकारी लोड हो रही है...";

  try {
    const snapshot = await getDocs(collection(db, collectionName));
    container.replaceChildren();

    if (snapshot.empty) {
      container.textContent = "अभी कोई जानकारी उपलब्ध नहीं है।";
      return;
    }

    snapshot.forEach((item) => {
      const data = item.data();
      const article = document.createElement("article");
      const heading = document.createElement("h3");
      const paragraph = document.createElement("p");

      heading.textContent = data.title || "जानकारी";
      paragraph.textContent = data.message || "";

      article.append(heading, paragraph);
      container.appendChild(article);
    });
  } catch (error) {
    container.textContent = "जानकारी लोड नहीं हो सकी।";
    console.error(collectionName, error);
  }
}

function loadNotices() {
  return loadCollection("notices", publicNotices);
}

function loadNews() {
  return loadCollection("news", publicNews);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("admin-email").value.trim().toLowerCase();
  const password = document.getElementById("admin-password").value;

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
      showMessage("आपके Email पर Verification Link भेजा गया है। Email Verify करके फिर Login करें।");
      return;
    }

    showMessage("Admin Login सफल!");
  } catch (error) {
    showMessage("Login असफल: " + error.message);
  }
});

newsForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const user = auth.currentUser;

  if (!user || user.email !== ADMIN_EMAIL || !user.emailVerified) {
    showMessage("केवल Verified Admin खबर प्रकाशित कर सकता है।");
    return;
  }

  const title = document.getElementById("news-title").value.trim();
  const message = document.getElementById("news-message").value.trim();

  if (!title || !message) {
    showMessage("कृपया खबर का शीर्षक और जानकारी भरें।");
    return;
  }

  try {
    await addDoc(collection(db, "news"), {
      title,
      message,
      createdAt: serverTimestamp()
    });

    newsForm.reset();
    showMessage("खबर सफलतापूर्वक प्रकाशित हुई!");
    await loadNews();
  } catch (error) {
    showMessage("खबर प्रकाशित नहीं हुई: " + error.message);
  }
});

noticeForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const user = auth.currentUser;

  if (!user || user.email !== ADMIN_EMAIL || !user.emailVerified) {
    showMessage("केवल Verified Admin नोटिस प्रकाशित कर सकता है।");
    return;
  }

  const title = document.getElementById("notice-title").value.trim();
  const message = document.getElementById("notice-message").value.trim();

  if (!title || !message) {
    showMessage("कृपया शीर्षक और सूचना दोनों भरें।");
    return;
  }

  try {
    await addDoc(collection(db, "notices"), {
      title,
      message,
      createdAt: serverTimestamp()
    });

    noticeForm.reset();
    showMessage("नोटिस सफलतापूर्वक प्रकाशित हुआ!");
    await loadNotices();
  } catch (error) {
    showMessage("नोटिस प्रकाशित नहीं हुआ: " + error.message);
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showMessage("आप Logout हो गए हैं।");
  } catch (error) {
    showMessage("Logout में समस्या: " + error.message);
  }
});

onAuthStateChanged(auth, (user) => {
  const isAdmin = !!user &&
    user.email === ADMIN_EMAIL &&
    user.emailVerified;

  loginForm.hidden = isAdmin;
  dashboard.hidden = !isAdmin;

  if (isAdmin) {
    showMessage("आप Admin के रूप में Login हैं।");
  }
});

loadNotices();
loadNews();

console.log("Digital Village Portal News and Notice system ready.");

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
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const ADMIN_EMAIL = "ramnandankumar318@gmail.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginForm = document.getElementById("login-form");
const noticeForm = document.getElementById("notice-form");
const newsForm = document.getElementById("news-form");
const schemeForm = document.getElementById("scheme-form");
const logoutButton = document.getElementById("logout-button");

const dashboard = document.getElementById("admin-dashboard");
const loginMessage = document.getElementById("login-message");

const publicNotices = document.getElementById("public-notices");
const publicNews = document.getElementById("public-news");
const publicSchemes = document.getElementById("public-schemes");

function showMessage(message) {
  loginMessage.textContent = message;
}

async function loadCollection(name, container) {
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
      const paragraph = document.createElement("p");

      heading.textContent = data.title || "जानकारी";
      paragraph.textContent = data.message || "";

      article.append(heading, paragraph);

      if (
        name === "schemes" &&
        typeof data.link === "string" &&
        /^https?:\/\//i.test(data.link)
      ) {
        const anchor = document.createElement("a");
        anchor.href = data.link;
        anchor.textContent = "आधिकारिक वेबसाइट देखें";
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        article.appendChild(anchor);
      }

      container.appendChild(article);
    });
  } catch (error) {
    container.textContent = "जानकारी लोड नहीं हो सकी।";
    console.error(name, error);
  }
}

function loadNotices() {
  return loadCollection("notices", publicNotices);
}

function loadNews() {
  return loadCollection("news", publicNews);
}

function loadSchemes() {
  return loadCollection("schemes", publicSchemes);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("admin-email").value.trim().toLowerCase();
  const password = document.getElementById("admin-password").value;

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
      showMessage("Email पर Verification Link भेजा गया है। Verify करके फिर Login करें।");
      return;
    }

    showMessage("Admin Login सफल!");
  } catch (error) {
    showMessage("Login असफल: " + error.message);
  }
});

async function publishItem(form, collectionName, titleId, messageId, extra = {}) {
  const user = auth.currentUser;

  if (!user || user.email !== ADMIN_EMAIL || !user.emailVerified) {
    showMessage("केवल Verified Admin प्रकाशित कर सकता है।");
    return;
  }

  const title = document.getElementById(titleId).value.trim();
  const message = document.getElementById(messageId).value.trim();

  if (!title || !message) {
    showMessage("कृपया सभी जरूरी जानकारी भरें।");
    return;
  }

  try {
    await addDoc(collection(db, collectionName), {
      title,
      message,
      ...extra,
      createdAt: serverTimestamp()
    });

    form.reset();
    showMessage("जानकारी सफलतापूर्वक प्रकाशित हुई!");

    if (collectionName === "news") await loadNews();
    if (collectionName === "notices") await loadNotices();
    if (collectionName === "schemes") await loadSchemes();

  } catch (error) {
    showMessage("प्रकाशित नहीं हुआ: " + error.message);
  }
}

newsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  publishItem(newsForm, "news", "news-title", "news-message");
});

noticeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  publishItem(noticeForm, "notices", "notice-title", "notice-message");
});

schemeForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const link = document.getElementById("scheme-link").value.trim();

  if (link && !/^https?:\/\//i.test(link)) {
    showMessage("कृपया सही वेबसाइट लिंक डालें।");
    return;
  }

  publishItem(
    schemeForm,
    "schemes",
    "scheme-title",
    "scheme-message",
    { link }
  );
});

logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showMessage("आप Logout हो गए हैं।");
  } catch (error) {
    showMessage("Logout में समस्या: " + error.message);
  }
});

onAuthStateChanged(auth, (user) => {
  const isAdmin = !!user &&
    user.email === ADMIN_EMAIL &&
    user.emailVerified;

  loginForm.hidden = isAdmin;
  dashboard.hidden = !isAdmin;

  if (isAdmin) showMessage("आप Admin के रूप में Login हैं।");
});

loadNotices();
loadNews();
loadSchemes();

console.log("Village Portal: News, Notice and Schemes ready.");


