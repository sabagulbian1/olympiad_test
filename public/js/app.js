import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js";
import { firebaseConfig } from "./firebase-config.js";

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const fns = getFunctions(app, "europe-west1");
export const call = n => httpsCallable(fns, n);
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmt = t => t && t.toDate ? t.toDate().toLocaleString("ka-GE", { dateStyle: "medium", timeStyle: "short" }) : "";
export const msg = (t, ok) => { const e = $("#msg"); if (e) { e.textContent = t; e.className = ok ? "ok" : "err"; } };
if (firebaseConfig.apiKey.startsWith("YOUR_")) document.addEventListener("DOMContentLoaded", () => document.body.insertAdjacentHTML("afterbegin", '<p class="err banner">Firebase-ის კონფიგურაცია არ არის შევსებული: public/js/firebase-config.js</p>'));

export function nav() {
  onAuthStateChanged(auth, async u => {
    let h = '<a href="index.html" class="brand">ოლიმპიადა</a><span>';
    if (u) {
      const t = await u.getIdTokenResult();
      h += '<a href="dashboard.html">კაბინეტი</a>' + (t.claims.admin ? '<a href="admin.html">ადმინისტრატორი</a>' : "") + '<a href="#" id="out">გასვლა</a>';
    } else h += '<a href="login.html">შესვლა / რეგისტრაცია</a>';
    $("#nav").innerHTML = h + "</span>";
    $("#out")?.addEventListener("click", e => { e.preventDefault(); signOut(auth).then(() => location.href = "index.html"); });
  });
}
export { onAuthStateChanged };
