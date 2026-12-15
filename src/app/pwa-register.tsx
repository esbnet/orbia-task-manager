"use client";

import { useEffect } from "react";

export function PWARegister() {
	useEffect(() => {
		if (!("serviceWorker" in navigator)) return;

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
