import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";

var firebaseConfig = {
  apiKey: "AIzaSyCcSMAMOaGd9ILy1KT97EiahUJvE7XPvrY",
  authDomain: "acko-ce211.firebaseapp.com",
  projectId: "acko-ce211",
  storageBucket: "acko-ce211.firebasestorage.app",
  messagingSenderId: "53869572340",
  appId: "1:53869572340:web:6f0bc47becb9d60b2e6ea1",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

export { auth };
export default app;
