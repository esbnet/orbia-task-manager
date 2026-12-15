// Service worker do Orbia.
// Mantém o app instalável e guarda só arquivos estáticos; páginas e API
// vêm sempre da rede, para não servir dados de outra sessão ou desatualizados.
const CACHE_NAME = "orbia-static-v3";
const PRECACHE = [
	"/manifest.json",
	"/icon-192x192.png",
	"/icon-512x512.png",
	"/icon-maskable-192x192.png",
	"/icon-maskable-512x512.png",
];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			// Um arquivo ausente não pode impedir a instalação do service worker.
			.then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
			.then(() => self.skipWaiting()),
	);
});

// Remove caches de versões anteriores.
self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
			)
			.then(() => self.clients.claim()),
	);
});

function isStaticAsset(url) {
	return url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico|webp|woff2?)$/.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
	const { request } = event;
	if (request.method !== "GET") return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// Arquivos estáticos versionados: cache primeiro, rede como reserva.
	if (isStaticAsset(url)) {
		event.respondWith(
			caches.match(request).then(
				(cached) =>
					cached ||
					fetch(request).then((response) => {
						if (response.ok) {
							const copy = response.clone();
							caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
						}
						return response;
					}),
			),
		);
		return;
	}

	// Navegação: sempre rede; sem conexão, mostra uma mensagem simples.
	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request).catch(
				() =>
					new Response(
						'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Orbia</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#09090b;color:#fafafa;font-family:system-ui,sans-serif;text-align:center;padding:24px"><div><h1 style="color:#f0b100">Sem conexão</h1><p>Conecte-se à internet para usar o Orbia.</p></div></body></html>',
						{ headers: { "Content-Type": "text/html; charset=utf-8" } },
					),
			),
		);
	}
});

// Notificações push enviadas pelo servidor (lembretes das 8h e das 18h).
self.addEventListener("push", (event) => {
	let data = {};
	try {
		data = event.data ? event.data.json() : {};
	} catch {
		data = { body: event.data ? event.data.text() : "" };
	}

	event.waitUntil(
		self.registration.showNotification(data.title || "Orbia", {
			body: data.body || "",
			icon: "/icon-192x192.png",
			tag: data.tag || "orbia",
			renotify: Boolean(data.tag),
			data: { url: data.url || "/tasks" },
		}),
	);
});

// Ao tocar na notificação: reaproveita uma janela aberta do app ou abre uma nova.
self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	const target = new URL(event.notification.data?.url || "/tasks", self.location.origin).href;

	event.waitUntil(
		self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
			const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
			if (existing) {
				return existing.focus().then((client) => (client ? client.navigate(target) : undefined));
			}
			return self.clients.openWindow(target);
		}),
	);
});
