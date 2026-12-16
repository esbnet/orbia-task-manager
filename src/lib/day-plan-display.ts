import type {
	DayLoadStatus,
	DayPlan,
} from "@/domain/services/day-plan-service";

export type { DayLoadStatus, DayPlan };

/** 45 → "45 min"; 60 → "1 h"; 90 → "1 h 30". */
export function formatMinutes(minutes: number): string {
	if (minutes < 60) return `${minutes} min`;
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	return rest === 0
		? `${hours} h`
		: `${hours} h ${String(rest).padStart(2, "0")}`;
}

/** Atraso legível: até 1 dia como `formatMinutes`; depois, "1 dia", "2 dias e 3 h". */
export function formatDelay(minutes: number): string {
	const minutesPerDay = 24 * 60;
	if (minutes < minutesPerDay) return formatMinutes(minutes);
	const days = Math.floor(minutes / minutesPerDay);
	const hours = Math.floor((minutes % minutesPerDay) / 60);
	const label = days === 1 ? "1 dia" : `${days} dias`;
	return hours > 0 ? `${label} e ${hours} h` : label;
}

export const loadDisplay: Record<
	DayLoadStatus,
	{ label: string; barClassName: string; textClassName: string }
> = {
	folgado: {
		label: "Folgado",
		barClassName: "bg-emerald-500",
		textClassName: "text-emerald-700 dark:text-emerald-300",
	},
	cheio: {
		label: "Cheio",
		barClassName: "bg-amber-500",
		textClassName: "text-amber-700 dark:text-amber-300",
	},
	sobrecarregado: {
		label: "Sobrecarregado",
		barClassName: "bg-red-500",
		textClassName: "text-red-700 dark:text-red-300",
	},
};

/** Selo de prazo de uma tarefa pontual pendente; null quando não há o que mostrar. */
export function describeDueDate(
	dueDate: string | undefined | null,
	today: string,
	diffDays: (from: string, to: string) => number,
): { label: string; tone: "late" | "soon" | "normal" } | null {
	if (!dueDate) return null;
	const days = diffDays(today, dueDate);
	if (days < 0) {
		const late = -days;
		return {
			label:
				late === 1 ? "Atrasada há 1 dia" : `Atrasada há ${late} dias`,
			tone: "late",
		};
	}
	if (days === 0) return { label: "Vence hoje", tone: "soon" };
	if (days === 1) return { label: "Vence amanhã", tone: "soon" };
	return {
		label: `Prazo ${dueDate.split("-").reverse().join("/")}`,
		tone: "normal",
	};
}
