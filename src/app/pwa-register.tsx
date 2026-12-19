"use client";

import { useEffect } from "react";

export function PWARegister() {
	useEffect(() => {
		if (!("serviceWorker" in navigator)) return;

		// Em desenvolvimento o Next reaproveita os nomes dos arquivos em /_next/static,
		// e o cache do service worker serviria versões antigas e quebraria a página.
		// Por isso ele só roda em produção, e aqui removemos o que já estiver registrado.
		if (process.env.NODE_ENV !== "production") {
			navigator.serviceWorker
				.getRegistrations()
				.then((registrations) =>
					Promise.all(
						registrations.map((registration) =>
							registration.unregister(),
						),
					),
				)
				.then(() => caches.keys())
				.then((keys) =>
					Promise.all(
						keys
							.filter((key) => key.startsWith("orbia-"))
							.map((key) => caches.delete(key)),
					),
				)
				.catch((error) => {
					console.error(
						"Falha ao remover o service worker de desenvolvimento:",
						error,
					);
				});
			return;
		}

		const register = () => {
			navigator.serviceWorker.register("/sw.js").catch((error) => {
				console.error("Falha ao registrar o service worker:", error);
			});
		};

		// O evento load pode já ter disparado quando o componente monta.
		if (document.readyState === "complete") {
			register();
			return;
		}

		window.addEventListener("load", register, { once: true });
		return () => window.removeEventListener("load", register);
	}, []);

	return null;
}
