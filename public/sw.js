// Study Cards app helper. It lets Chromebooks and phones install Study Cards as an app.
// It saves nothing offline on purpose, so students always get the newest page and their answers.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
