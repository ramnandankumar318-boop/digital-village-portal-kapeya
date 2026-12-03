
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

window.villagePortal = {
  login: async (email, password) => {
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
      throw new Error("केवल अधिकृत Admin Login कर सकता है।");
    }

    const result = await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );

    if (!result.user.emailVerified) {
      await sendEmailVerification(result.user);
      await signOut(auth);
      throw new Error("पहले अपने Email को Verify करें। Verification link ईमेल पर भेजा गया है।");
    }

    return "Admin Login सफल!";
  },

  logout: () => signOut(auth),

  addNotice: async (title, message) => {
    if (!auth.currentUser ||
        auth.currentUser.email !== ADMIN_EMAIL ||
        !auth.currentUser.emailVerified) {
      throw new Error("केवल Verified Admin सूचना जोड़ सकता है।");
    }

    return addDoc(collection(db, "notices"), {
      title,
      message,
      createdAt: serverTimestamp()
    });
  },

  getNotices: async () => {
    const snapshot = await getDocs(collection(db, "notices"));
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  }
};

onAuthStateChanged(auth, user => {
  window.dispatchEvent(new CustomEvent("admin-auth-changed", {
    detail: {
      loggedIn: !!user && user.email === ADMIN_EMAIL && user.emailVerified,
      email: user?.email || null
    }
  }));
});

console.log("Digital Village Portal Firebase connected.");

