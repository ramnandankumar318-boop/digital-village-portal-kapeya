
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
  doc,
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
const logoutButton = $("logout-button");
const dashboard = $("admin-dashboard");
const loginMessage = $("login-message");

function showMessage(message) {
  if (loginMessage) loginMessage.textContent = message;
}

let currentAdmin = false;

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
              alert("कृपया सही वेबसाइट लिंक डालें।");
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

  if (loginForm) loginForm.hidden = currentAdmin;
  if (dashboard) dashboard.hidden = !currentAdmin;

  if (currentAdmin) {
    showMessage("आप Admin के रूप में Login हैं।");
  }

  loadAll();
});

loadAll();

console.log("Digital Village Portal Admin Management Ready.");
