importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBLWhZt4VUoZJyZI0WCSDMgX4yZnGi-H8U",
  authDomain: "otar-services-app.firebaseapp.com",
  projectId: "otar-services-app",
  storageBucket: "otar-services-app.firebasestorage.app",
  messagingSenderId: "670507655738",
  appId: "1:670507655738:web:c82c39d0d5a8f81e110b03",
  measurementId: "G-6JBTM6KKNW",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  if (payload.notification) return;
  const data = payload.data || {};
  const title = data.title || "اتار";
  const url = data.url || data.link || "/notifications";
  self.registration.showNotification(title, {
    body: data.body || data.message || "",
    icon: data.icon || "/images/logo.png",
    badge: "/images/logo.png",
    tag: data.tag || payload.messageId || undefined,
    data: { url },
  });
});

self.addEventListener("notificationclick", (event) => {
  const url = event.notification.data && event.notification.data.url;
  if (!url) return;
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ("navigate" in client && "focus" in client) {
          return client.navigate(url).then((c) => c && c.focus());
        }
      }
      return clients.openWindow(url);
    })
  );
});
