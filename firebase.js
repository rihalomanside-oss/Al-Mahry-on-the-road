import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyA9kDp40KC5TAaYhuz7Rrp_eJIbzKo2JMY",
  authDomain: "al-monqez.firebaseapp.com",
  databaseURL: "https://al-monqez-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "al-monqez",
};

const app = initializeApp(firebaseConfig);

export const db = getDatabase(app);