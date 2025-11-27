

// const firebase = require("firebase-admin");

// if (!firebase.apps.length) {
//   const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

//   firebase.initializeApp({
//     credential: firebase.credential.cert({
//       ...serviceAccount,
//       private_key: serviceAccount.private_key.replace(/\\n/g, "\n"),
//     }),
//   });
// }

// module.exports = { firebase};
const admin = require("firebase-admin");

if (!admin.apps.length) {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (!raw) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is missing!");
  }

  const serviceAccount = JSON.parse(raw);

  admin.initializeApp({
    credential: admin.credential.cert({
      ...serviceAccount,
      private_key: serviceAccount.private_key.replace(/\\n/g, "\n"),
    }),
  });
}

module.exports = admin;
