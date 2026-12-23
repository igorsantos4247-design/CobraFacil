const CACHE_NAME = "cobrafacil-v2";

const ARQUIVOS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", evento => {
  evento.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ARQUIVOS);
    })
  );

  self.skipWaiting();
});

self.addEventListener("activate", evento => {
  evento.waitUntil(
    caches.keys().then(chaves => {
      return Promise.all(
        chaves
          .filter(chave => chave !== CACHE_NAME)
          .map(chave => caches.delete(chave))
      );
    })
  );

  self.clients.claim();
});

self.addEventListener("fetch", evento => {
  if (evento.request.method !== "GET") return;

  const url = new URL(evento.request.url);

  if (url.origin !== self.location.origin) return;

  evento.respondWith(
    fetch(evento.request)
      .then(resposta => {
        if (resposta.ok) {
          const copia = resposta.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(evento.request, copia);
          });
        }

        return resposta;
      })
      .catch(() => caches.match(evento.request))
  );
});

// Receber notificações push
self.addEventListener("push", evento => {
  let dados = {};

  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = {
      body: evento.data ? evento.data.text() : ""
    };
  }

  evento.waitUntil(
    self.registration.showNotification(
      dados.title || "CobraFácil",
      {
        body: dados.body || "Você tem uma cobrança para conferir.",
        icon: "./icon.svg",
        badge: "./icon.svg",
        data: { url: "./" }
      }
    )
  );
});

// Abrir o CobraFácil ao tocar na notificação
self.addEventListener("notificationclick", evento => {
  evento.notification.close();

  evento.waitUntil(
    clients.openWindow("./")
  );
});
