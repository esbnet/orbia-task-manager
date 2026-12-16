"use client";

import { getNowMinutesInSaoPaulo } from "@/lib/date-utils";
import { useEffect, useState } from "react";

const TICK_MS = 30 * 1000;

/**
 * Minutos desde a meia-noite em São Paulo, atualizados a cada 30 s.
 * null antes da montagem, para não divergir do HTML gerado no servidor.
 */
export function useNowMinutes(): number | null {
	const [now, setNow] = useState<number | null>(null);

	useEffect(() => {
		const update = () => setNow(getNowMinutesInSaoPaulo());
		update();
		const timer = setInterval(update, TICK_MS);
		return () => clearInterval(timer);
	}, []);

	return now;
}
