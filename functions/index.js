const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret, defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();
const { FieldValue } = admin.firestore;
const BREVO = defineSecret("BREVO_API_KEY");
const SENDER = defineString("SENDER_EMAIL");
const region = "europe-west1";
const fmt = t => t ? t.toDate().toLocaleString("ka-GE", { timeZone: "Asia/Tbilisi", dateStyle: "medium", timeStyle: "short" }) : "";
const h = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ატომური რეგისტრაცია: ადგილების შემოწმება + დუბლიკატის აკრძალვა ერთ ტრანზაქციაში
exports.registerForOlympiad = onCall({ region }, async req => {
  const a = req.auth;
  if (!a) throw new HttpsError("unauthenticated", "გაიარეთ ავტორიზაცია");
  if (!a.token.email_verified) throw new HttpsError("failed-precondition", "ჯერ დაადასტურეთ ელფოსტა");
  const centerId = String(req.data?.centerId || "");
  if (!/^[\w-]{1,64}$/.test(centerId)) throw new HttpsError("invalid-argument", "ცენტრი არასწორია");
  await db.runTransaction(async t => {
    const [ol, us, ap, ce] = await Promise.all([t.get(db.doc("olympiads/current")), t.get(db.doc("users/" + a.uid)), t.get(db.doc("applications/" + a.uid)), t.get(db.doc("examinationCenters/" + centerId))]);
    const o = ol.data();
    if (!o || !o.regOpen || (o.regDeadline && Date.now() > o.regDeadline.toMillis())) throw new HttpsError("failed-precondition", "რეგისტრაცია დახურულია");
    if (!us.exists) throw new HttpsError("failed-precondition", "ჯერ შეავსეთ პროფილი");
    if (ap.exists) throw new HttpsError("already-exists", "თქვენ უკვე გაგზავნილი გაქვთ განაცხადი");
    if (!ce.exists || !ce.data().active) throw new HttpsError("not-found", "ცენტრი მიუწვდომელია");
    const c = ce.data();
    if (c.booked >= c.capacity) throw new HttpsError("resource-exhausted", "ცენტრში ადგილები ამოიწურა");
    const rg = await t.get(db.doc("regions/" + c.regionId));
    const u = us.data();
    t.set(db.doc("applications/" + a.uid), { uid: a.uid, olympiadId: "current", centerId, regionId: c.regionId, regionName: rg.data()?.name || "", centerName: c.name, examAt: c.examAt,
      firstName: u.firstName, lastName: u.lastName, email: u.email, phone: u.phone, school: u.school, grade: u.grade, city: u.city, status: "დადასტურებული", createdAt: FieldValue.serverTimestamp() });
    t.update(ce.ref, { booked: FieldValue.increment(1) });
  });
  return { ok: true };
});

async function sendMail(to, subject, text) {
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", headers: { "api-key": BREVO.value(), "content-type": "application/json" },
    body: JSON.stringify({ sender: { email: SENDER.value(), name: "ოლიმპიადა" }, to: [{ email: to }], subject, htmlContent: h(text).replace(/\n/g, "<br>") })
  });
  if (!r.ok) throw new Error("Brevo " + r.status);
}
const fill = (s, p) => s.replace(/{{name}}/g, p.firstName + " " + p.lastName).replace(/{{examDate}}/g, fmt(p.examAt)).replace(/{{center}}/g, p.centerName);
const configured = () => { try { return !!BREVO.value() && !!SENDER.value(); } catch { return false; } };

exports.sendBulkEmail = onCall({ region, secrets: [BREVO], timeoutSeconds: 540 }, async req => {
  if (!req.auth?.token.admin) throw new HttpsError("permission-denied", "მხოლოდ ადმინისტრატორისთვის");
  if (!configured()) throw new HttpsError("failed-precondition", "ელფოსტის სერვისი არ არის დაკონფიგურირებული (იხ. README)");
  const { audience, targetId, subject, body, sendId } = req.data || {};
  if (!["all", "region", "center"].includes(audience) || typeof subject !== "string" || typeof body !== "string" || !subject.trim() || !body.trim() || subject.length > 200 || body.length > 5000 || !/^[\w-]{8,64}$/.test(String(sendId)))
    throw new HttpsError("invalid-argument", "მონაცემები არასწორია");
  const log = db.doc("emailLogs/" + sendId);
  try { await log.create({ subject, audience, targetId: targetId || null, status: "მიმდინარეობს", createdAt: FieldValue.serverTimestamp(), by: req.auth.uid }); }
  catch { throw new HttpsError("already-exists", "ეს წერილი უკვე გაგზავნილია"); }
  let q = db.collection("applications");
  if (audience === "region") q = q.where("regionId", "==", String(targetId));
  if (audience === "center") q = q.where("centerId", "==", String(targetId));
  const people = (await q.get()).docs.map(d => d.data());
  let sent = 0, failed = 0;
  for (let i = 0; i < people.length; i += 20) {
    const r = await Promise.allSettled(people.slice(i, i + 20).map(p => sendMail(p.email, fill(subject, p), fill(body, p))));
    r.forEach(x => x.status === "fulfilled" ? sent++ : failed++);
  }
  await log.update({ status: failed ? (sent ? "ნაწილობრივ" : "ვერ გაიგზავნა") : "გაიგზავნა", sent, failed, total: people.length });
  return { sent, failed };
});

exports.onApplicationCreated = onDocumentCreated({ document: "applications/{uid}", region, secrets: [BREVO] }, async ev => {
  const p = ev.data.data();
  if (!configured()) return;
  let status = "გაიგზავნა";
  try { await sendMail(p.email, "რეგისტრაცია დადასტურებულია", `გამარჯობა, ${p.firstName}!\nთქვენ დარეგისტრირდით ოლიმპიადაზე.\nცენტრი: ${p.centerName}\nთარიღი: ${fmt(p.examAt)}`); } catch { status = "ვერ გაიგზავნა"; }
  await db.collection("emailLogs").add({ subject: "დადასტურება: " + p.email, status, createdAt: FieldValue.serverTimestamp() });
});
