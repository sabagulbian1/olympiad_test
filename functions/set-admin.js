// გამოყენება: node set-admin.js admin@example.com  (იხ. README)
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault() });
(async () => {
  const u = await admin.auth().getUserByEmail(process.argv[2]);
  await admin.auth().setCustomUserClaims(u.uid, { admin: true });
  console.log("ადმინისტრატორი დაყენებულია:", u.email);
})().catch(e => { console.error(e.message); process.exit(1); });
