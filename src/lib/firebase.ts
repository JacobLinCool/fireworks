import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';

// Firebase 的 Web 設定值本來就是公開的，權限由授權網域與伺服器端驗證控管。只使用 Auth。
const auth = initializeAuth(
  initializeApp({
    apiKey: 'AIzaSyBZVr54oRxDutCi4mHrncMCN1s8bIkTi-U',
    authDomain: 'stratoxphere-platform.firebaseapp.com',
    projectId: 'stratoxphere-platform',
    appId: '1:704648960301:web:fefce853c67d9a56f59ba4',
  }),
  { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver },
);

export const watch = (f: (user: User | null) => void) => onAuthStateChanged(auth, f);
export const token = async () => (await auth.currentUser?.getIdToken()) ?? null;
export function login(language: string) {
  auth.languageCode = language;
  return signInWithPopup(auth, new GoogleAuthProvider());
}
export const logout = () => signOut(auth);
