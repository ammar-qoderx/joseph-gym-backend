

const firebase = require("firebase-admin");

if (!firebase.apps.length) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

  firebase.initializeApp({
    credential: firebase.credential.cert({
      ...serviceAccount,
      private_key: serviceAccount.private_key.replace(/\\n/g, "\n"),
    }),
  });
}

module.exports = { firebase};
