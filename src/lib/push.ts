import type { MessagePayload } from "firebase/messaging";
import { apiClient, getInstallationId } from "@/lib/api";

export type PushState = "unsupported" | "default" | "granted" | "denied";

const TOKEN_KEY = "otar_fcm_token";
const DISABLED_KEY = "otar_push_disabled";
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "BD6cA8Bwm7eOycoFqMuojv_8Qu-7pi6bewTVBl0mAwT571bQWvFoBXVu8LFnpEJUgIztUGisQn_LwUl0KisJH44";
const TOKEN_ENDPOINT = process.env.NEXT_PUBLIC_FCM_TOKEN_ENDPOINT || "";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBLWhZt4VUoZJyZI0WCSDMgX4yZnGi-H8U",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "otar-services-app.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "otar-services-app",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "otar-services-app.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "670507655738",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:670507655738:web:c82c39d0d5a8f81e110b03",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-6JBTM6KKNW",
};

async function getMessaging() {
  const [{ initializeApp, getApps }, { getMessaging: getMessagingInstance, isSupported }] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  if (!(await isSupported())) return null;
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return getMessagingInstance(app);
}

export async function getPushState(): Promise<PushState> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  try {
    const { isSupported } = await import("firebase/messaging");
    if (!(await isSupported())) return "unsupported";
  } catch {
    return "unsupported";
  }
  return Notification.permission;
}

async function registerTokenWithBackend(token: string) {
  if (!TOKEN_ENDPOINT) return;
  await apiClient(TOKEN_ENDPOINT, {
    method: "POST",
    body: JSON.stringify({
      token,
      fcmToken: token,
      installationId: getInstallationId(),
      platform: "web",
    }),
  });
}

function isPushDisabledByUser(): boolean {
  try {
    return localStorage.getItem(DISABLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function hasStoredToken(): boolean {
  try {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  } catch {
    return false;
  }
}

async function waitForActive(registration: ServiceWorkerRegistration): Promise<void> {
  if (registration.active) return;
  const worker = registration.installing || registration.waiting;
  if (!worker) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 10000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated" || worker.state === "redundant") {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

async function fetchAndStoreToken(): Promise<string> {
  const messaging = await getMessaging();
  if (!messaging) throw new Error("unsupported");
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
    scope: "/firebase-cloud-messaging-push-scope",
  });
  await waitForActive(registration);
  const { getToken } = await import("firebase/messaging");
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) throw new Error("no-token");
  localStorage.setItem(TOKEN_KEY, token);
  await registerTokenWithBackend(token).catch(() => {});
  return token;
}

export async function enablePush(): Promise<string> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error(permission);
  try {
    localStorage.removeItem(DISABLED_KEY);
  } catch {}
  return fetchAndStoreToken();
}

export async function syncPushToken(): Promise<void> {
  if (isPushDisabledByUser()) return;
  if ((await getPushState()) !== "granted") return;
  await fetchAndStoreToken().catch((error) => {
    console.error("[otar-push] token sync failed:", error);
  });
}

export async function disablePush(): Promise<void> {
  try {
    localStorage.setItem(DISABLED_KEY, "1");
  } catch {}
  const messaging = await getMessaging();
  if (messaging) {
    const { deleteToken } = await import("firebase/messaging");
    await deleteToken(messaging).catch(() => false);
  }
  localStorage.removeItem(TOKEN_KEY);
}

export async function listenForeground(onPayload: (payload: MessagePayload) => void): Promise<() => void> {
  if ((await getPushState()) !== "granted") return () => {};
  const messaging = await getMessaging();
  if (!messaging) return () => {};
  const { onMessage } = await import("firebase/messaging");
  return onMessage(messaging, onPayload);
}
