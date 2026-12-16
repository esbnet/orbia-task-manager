"use client";

import { Check, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	type DayPlan,
	DayPlanService,
} from "@/domain/services/day-plan-service";
import { useUpdateWorkday } from "@/hooks/use-day-plan";
import { useNowMinutes } from "@/hooks/use-now-minutes";
import { getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { formatMinutes, loadDisplay } from "@/lib/day-plan-display";

const DEFAULT_START = "09:00";
const DEFAULT_END = "18:00";

interface DayPlanWorkdayProps {
	plan: Pick<DayPlan, "date" | "workday" | "load">;
	disabled: boolean;
}

/** Quanto resta da janela do dia agora, contra o que ainda falta fazer. */
function RemainingSummary({
	plan,
	nowMinutes,
}: {
	plan: DayPlanWorkdayProps["plan"];
	nowMinutes: number;
}) {
	const remaining = DayPlanService.remainingAt(plan, nowMinutes);
	const { workday } = plan;
	if (!remaining || !workday) return null;

	const pending =
		remaining.pendingMinutes > 0
			? `faltam ${formatMinutes(remaining.pendingMinutes)} de tarefas`
			: "nenhuma tarefa estimada pendente";
	const style = loadDisplay[remaining.status];

	if (nowMinutes < workday.startMinutes) {
		return (
			<span>
				Começa às {workday.start}:{" "}
				{formatMinutes(remaining.minutesLeft)} até {workday.end} ·{" "}
				{pending}
			</span>
		);
	}
	if (remaining.minutesLeft === 0) {
		return (
			<span>
				O dia terminou às {workday.end} · {pending}
			</span>
		);
	}
	return (
		<span>
			Restam{" "}
			<strong className="font-medium tabular-nums">
				{formatMinutes(remaining.minutesLeft)}
			</strong>{" "}
			até {workday.end} · {pending}
			{remaining.pendingMinutes > 0 && (
				<span className={`ml-1 font-medium ${style.textClassName}`}>
					· {style.label}
				</span>
			)}
		</span>
	);
}

/**
 * Janela do dia (ex.: 09:00–18:00): mostra quanto tempo resta até o fim dela e
 * limita os intervalos livres da agenda. Opcional; sem ela o plano funciona como antes.
 */
export function DayPlanWorkday({ plan, disabled }: DayPlanWorkdayProps) {
	const updateWorkday = useUpdateWorkday();
	const nowMinutes = useNowMinutes();
	const [isEditing, setIsEditing] = useState(false);
	const [start, setStart] = useState(DEFAULT_START);
	const [end, setEnd] = useState(DEFAULT_END);
	const isBusy = disabled || updateWorkday.isPending;
	const { workday } = plan;

	const startEditing = () => {
		setStart(workday?.start ?? DEFAULT_START);
		setEnd(workday?.end ?? DEFAULT_END);
		setIsEditing(true);
	};

	const save = (event: React.FormEvent) => {
		event.preventDefault();
		const error = DayPlanService.validateWorkday(
			start || null,
			end || null,
		);
		if (error || !start || !end) {
			toast.error(error ?? "Informe o início e o fim do dia");
			return;
		}
		updateWorkday.mutate(
			{ start, end },
			{ onSuccess: () => setIsEditing(false) },
		);
	};

	const remove = () =>
		updateWorkday.mutate(null, { onSuccess: () => setIsEditing(false) });

	if (isEditing) {
		return (
			<form
				onSubmit={save}
				className="flex flex-wrap items-center gap-1 text-gray-600 dark:text-gray-400 text-xs"
			>
				<span>Meu dia vai das</span>
				<Input
					type="time"
					value={start}
					onChange={(e) => setStart(e.target.value)}
					aria-label="Início do dia"
					className="w-24 h-7 text-xs tabular-nums"
				/>
				<span>às</span>
				<Input
					type="time"
					value={end}
					onChange={(e) => setEnd(e.target.value)}
					aria-label="Fim do dia"
					className="w-24 h-7 text-xs tabular-nums"
				/>
				<Button
					type="submit"
					size="icon"
					variant="ghost"
					className="w-6 h-6"
					title="Salvar"
					aria-label="Salvar início e fim do dia"
					disabled={isBusy}
				>
					<Check className="w-3 h-3" />
				</Button>
				<Button
					type="button"
					size="icon"
					variant="ghost"
					className="w-6 h-6"
					title="Cancelar"
					aria-label="Cancelar edição do dia"
					onClick={() => setIsEditing(false)}
				>
					<X className="w-3 h-3" />
				</Button>
				{workday && (
					<Button
						type="button"
						size="icon"
						variant="ghost"
						className="w-6 h-6"
						title="Remover início e fim do dia"
						aria-label="Remover início e fim do dia"
						disabled={isBusy}
						onClick={remove}
					>
						<Trash2 className="w-3 h-3" />
					</Button>
				)}
			</form>
		);
	}

	if (!workday) {
		return (
			<Button
				type="button"
				variant="link"
				className="px-0 h-auto text-muted-foreground text-xs"
				onClick={startEditing}
			>
				Definir início e fim do dia para ver quanto tempo resta
			</Button>
		);
	}

	const isToday = plan.date === getTodayDateInSaoPaulo();
	return (
		<div className="flex flex-wrap items-center gap-x-1 text-gray-600 dark:text-gray-400 text-xs">
			{nowMinutes !== null && isToday ? (
				<RemainingSummary plan={plan} nowMinutes={nowMinutes} />
			) : (
				<span>
					Dia das {workday.start} às {workday.end}
				</span>
			)}
			<Button
				size="icon"
				variant="ghost"
				className="w-6 h-6"
				title={`Ajustar início e fim do dia (${workday.start}–${workday.end})`}
				aria-label="Ajustar início e fim do dia"
				onClick={startEditing}
			>
				<Pencil className="w-3 h-3" />
			</Button>
		</div>
	);
}
