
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

const $ = (id) => document.getElementById(id);

const loginForm = $("login-form");
const newsForm = $("news-form");
const noticeForm = $("notice-form");
const schemeForm = $("scheme-form");
const logoutButton = $("logout-button");
const dashboard = $("admin-dashboard");
const loginMessage = $("login-message");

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

    snapshot.forEach((doc) => {
      const data = doc.data();
      const article = document.createElement("article");
      const heading = document.createElement("h3");
      const paragraph = document.createElement("p");

      heading.textContent = data.title || "जानकारी";
      paragraph.textContent = data.message || "";
      article.append(heading, paragraph);

      if (name === "schemes" && data.link &&
          /^https?:\/\//i.test(data.link)) {
        const link = document.createElement("a");
        link.href = data.link;
        link.textContent = "आधिकारिक वेबसाइट देखें";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        article.appendChild(link);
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
}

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
        showMessage("Email Verify करके फिर Login करें। Verification Link भेजा गया है।");
        return;
      }

      showMessage("Admin Login सफल!");
    } catch (error) {
      showMessage("Login असफल: " + error.message);
    }
  });
}

async function publish(form, collectionName, titleId, messageId, extra = {}) {
  const user = auth.currentUser;

  if (!user || user.email !== ADMIN_EMAIL || !user.emailVerified) {
    showMessage("केवल Verified Admin प्रकाशित कर सकता है।");
    return;
  }

  const title = $(titleId).value.trim();
  const message = $(messageId).value.trim();

  if (!title || !message) {
    showMessage("कृपया जरूरी जानकारी भरें।");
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
    loadAll();
  } catch (error) {
    showMessage("प्रकाशित नहीं हुआ: " + error.message);
  }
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
  const isAdmin = !!user &&
    user.email === ADMIN_EMAIL &&
    user.emailVerified;

  if (loginForm) loginForm.hidden = isAdmin;
  if (dashboard) dashboard.hidden = !isAdmin;

  if (isAdmin) showMessage("आप Admin के रूप में Login हैं।");
});

loadAll();

console.log("Digital Village Portal Firebase ready.");
