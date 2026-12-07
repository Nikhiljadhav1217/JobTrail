import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// These are the public web-app settings from Firebase Console.
// Never put service-account private keys in a frontend application.
const firebaseConfig = {
  apiKey: 'AIzaSyDJ3rf_pgHEHb131ros66E5TplU-RIlFzc',
  authDomain: 'job-trail-1dfb8.firebaseapp.com',
  projectId: 'job-trail-1dfb8',
  storageBucket: 'job-trail-1dfb8.firebasestorage.app',
  messagingSenderId: '102307256749',
  appId: '1:102307256749:web:03e0dfd7e36cb6e4fa2924',
  measurementId: 'G-GHN7PHDBHR',
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp);
