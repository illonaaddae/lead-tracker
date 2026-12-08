import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
} from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  remove,
} from "https://www.gstatic.com/firebasejs/12.3.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "leads-tracker-app-3cffb.firebaseapp.com",
  projectId: "leads-tracker-app-3cffb",
  databaseURL:
    "https://leads-tracker-app-3cffb-default-rtdb.europe-west1.firebasedatabase.app/",
};

const MAX_LEAD_LENGTH = 2048;

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);
let referenceInDB = null;
let unsubscribeLeads = null;

const inputEl = document.getElementById("input-el");
const inputBtn = document.getElementById("input-btn");
const ulEl = document.getElementById("ul-el");
const deleteBtn = document.getElementById("delete-btn");

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.href;
    }
  } catch (error) {
    // Not an absolute URL
  }
  return null;
}

function render(leads) {
  ulEl.replaceChildren();
  for (const lead of leads) {
    const text = String(lead);
    const li = document.createElement("li");
    const href = safeHttpUrl(text);
    if (href) {
      const a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = text;
      li.appendChild(a);
    } else {
      li.textContent = text;
    }
    ulEl.appendChild(li);
  }
}

onAuthStateChanged(auth, function (user) {
  if (unsubscribeLeads) {
    unsubscribeLeads();
    unsubscribeLeads = null;
  }
  ulEl.replaceChildren();

  if (!user) {
    referenceInDB = null;
    signInAnonymously(auth).catch(function (error) {
      console.error("Sign-in failed", error);
    });
    return;
  }

  referenceInDB = ref(database, `leads/${user.uid}`);
  unsubscribeLeads = onValue(referenceInDB, function (snapshot) {
    if (snapshot.exists()) {
      render(Object.values(snapshot.val()));
    } else {
      ulEl.replaceChildren();
    }
  });
});

deleteBtn.addEventListener("dblclick", function () {
  if (!referenceInDB) return;
  remove(referenceInDB);
  ulEl.replaceChildren();
});

inputBtn.addEventListener("click", function () {
  const value = inputEl.value.trim();
  if (!referenceInDB || !value || value.length >= MAX_LEAD_LENGTH) return;
  push(referenceInDB, value);
  inputEl.value = "";
});
