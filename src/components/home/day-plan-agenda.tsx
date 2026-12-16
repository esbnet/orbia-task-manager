"use client";

import { AlertTriangle, Check, Clock, Star } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import {
	type AgendaGap,
	type AgendaItem,
	type AgendaMoment,
	type AgendaStatus,
	type DayAgenda,
	DayPlanService,
	type WorkdayWindow,
} from "@/domain/services/day-plan-service";
import { useNowMinutes } from "@/hooks/use-now-minutes";
import { getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { formatMinutes } from "@/lib/day-plan-display";
import { formatTimeBlock, minutesToTime } from "@/lib/todo-schedule";

interface DayPlanAgendaProps {
	agenda: DayAgenda;
	/** Dia do plano (AAAA-MM-DD). Fora de hoje, a agenda aparece sem status de horário. */
	date: string;
	/** Janela do dia: limita os intervalos livres. */
	workday: WorkdayWindow | null;
	onComplete: (id: string) => void;
	disabled: boolean;
}

type Row =
	| { kind: "item"; item: AgendaItem & { status?: AgendaStatus } }
	| { kind: "gap"; gap: AgendaGap };

function plural(count: number, singular: string, pluralForm: string): string {
	return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** Itens e intervalos livres numa linha do tempo só. */
function buildRows(agenda: DayAgenda, moment: AgendaMoment | null): Row[] {
	const items = moment?.items ?? agenda.items;
	const rows: Row[] = items.map((item) => ({ kind: "item", item }));
	for (const gap of moment?.gaps ?? []) rows.push({ kind: "gap", gap });
	const start = (row: Row) =>
		row.kind === "item" ? row.item.startMinutes : row.gap.startMinutes;
	return rows.sort((a, b) => start(a) - start(b));
}

function Highlight({ moment }: { moment: AgendaMoment }) {
	if (moment.current) {
		const { current } = moment;
		return (
			<p className="flex items-center gap-1.5 bg-amber-100/70 dark:bg-amber-900/30 px-2 py-1 rounded font-medium text-amber-900 dark:text-amber-100 text-sm">
				<Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
				<span className="min-w-0 break-words">
					Agora: {current.title}
					{current.endMinutes > current.startMinutes &&
						` · até ${minutesToTime(current.endMinutes)}`}
				</span>
			</p>
		);
	}
	if (moment.next) {
		const { next } = moment;
		return (
			<p className="flex items-center gap-1.5 bg-white/60 dark:bg-gray-900/40 px-2 py-1 rounded text-sm">
				<Clock
					className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
					aria-hidden="true"
				/>
				<span className="min-w-0 break-words">
					Próxima:{" "}
					<strong className="font-medium">{next.title}</strong> às{" "}
					<span className="tabular-nums">{next.scheduledTime}</span>{" "}
					<span className="text-muted-foreground">
						· em {formatMinutes(next.startsInMinutes)}
					</span>
				</span>
			</p>
		);
	}
	return null;
}

function ItemRow({
	item,
	onComplete,
	disabled,
}: {
	item: AgendaItem & { status?: AgendaStatus };
	onComplete: (id: string) => void;
	disabled: boolean;
}) {
	const isNow = item.status === "now";
	const isPassed = item.status === "passed";
	const checkboxId = `agenda-${item.id}`;

	return (
		<li
			className={`rounded px-1.5 py-1 ${isNow ? "bg-amber-100/70 dark:bg-amber-900/30" : ""}`}
		>
			<div className="flex items-start gap-2">
				{item.completed ? (
					<Check
						className="mt-0.5 w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
						aria-label="Feita"
					/>
				) : (
					<Checkbox
						id={checkboxId}
						className="mt-0.5"
						checked={false}
						disabled={disabled}
						onCheckedChange={(checked) =>
							checked === true && onComplete(item.id)
						}
						aria-label={`Concluir "${item.title}"`}
					/>
				)}
				<span
					className={`w-[6.5rem] shrink-0 text-xs tabular-nums pt-0.5 ${isNow ? "font-semibold text-amber-900 dark:text-amber-100" : "text-muted-foreground"}`}
				>
					{formatTimeBlock(item.scheduledTime, item.estimatedMinutes)}
				</span>
				<label
					htmlFor={item.completed ? undefined : checkboxId}
					className={`flex-1 min-w-0 text-sm break-words ${item.completed ? "line-through text-muted-foreground" : ""}`}
				>
					{item.isFocus && (
						<Star
							className="inline mr-1 -mt-0.5 w-3 h-3 text-amber-500 fill-current"
							aria-label="Foco do dia"
						/>
					)}
					{item.title}
					{isNow && (
						<span className="ml-1.5 font-medium text-amber-800 dark:text-amber-200 text-xs">
							· agora
						</span>
					)}
					{isPassed && (
						<span className="ml-1.5 text-muted-foreground text-xs">
							· era às {item.scheduledTime}
						</span>
					)}
				</label>
			</div>
			{item.overlapsWith.length > 0 && (
				<p className="flex items-start gap-1 mt-0.5 ml-6 text-amber-700 dark:text-amber-300 text-xs">
					<AlertTriangle
						className="mt-0.5 w-3 h-3 shrink-0"
						aria-hidden="true"
					/>
					<span>
						Choca com{" "}
						{item.overlapsWith
							.map((o) => `"${o.title}"`)
							.join(", ")}
					</span>
				</p>
			)}
		</li>
	);
}

function GapRow({ gap }: { gap: AgendaGap }) {
	return (
		<li className="px-1.5 py-1 border border-amber-200/70 dark:border-amber-800/70 border-dashed rounded text-muted-foreground text-xs">
			<span className="tabular-nums">
				{minutesToTime(gap.startMinutes)}–
				{minutesToTime(gap.endMinutes)}
			</span>{" "}
			· {formatMinutes(gap.minutes)} livres
			{gap.suggestion && (
				<>
					{" "}
					· cabe{" "}
					<span className="text-foreground">
						{gap.suggestion.title}
					</span>{" "}
					({formatMinutes(gap.suggestion.estimatedMinutes ?? 0)})
				</>
			)}
		</li>
	);
}

/**
 * Agenda de hoje: tarefas com horário em ordem cronológica, a que está acontecendo
 * ou a próxima, sobreposições e intervalos livres onde cabe uma tarefa sem horário.
 */
export function DayPlanAgenda({
	agenda,
	date,
	workday,
	onComplete,
	disabled,
}: DayPlanAgendaProps) {
	const nowMinutes = useNowMinutes();
	const isToday = date === getTodayDateInSaoPaulo();
	const moment =
		nowMinutes !== null && isToday
			? DayPlanService.agendaAt(agenda, nowMinutes, workday)
			: null;
	const { unscheduled } = agenda;

	if (agenda.items.length === 0) {
		if (unscheduled.items.length === 0) return null;
		return (
			<p className="text-muted-foreground text-xs">
				Dê um horário às tarefas de hoje para ver a agenda do dia.
			</p>
		);
	}

	const rows = buildRows(agenda, moment);

	return (
		<section aria-labelledby="day-plan-agenda" className="space-y-2">
			<div className="flex flex-wrap justify-between items-center gap-2">
				<h3
					id="day-plan-agenda"
					className="font-medium text-gray-700 dark:text-gray-300 text-sm"
				>
					Agenda de hoje
				</h3>
				{agenda.conflictCount > 0 && (
					<span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300 text-xs">
						<AlertTriangle className="w-3 h-3" aria-hidden="true" />
						{plural(agenda.conflictCount, "conflito", "conflitos")}
					</span>
				)}
			</div>

			<div aria-live="polite">
				{moment && <Highlight moment={moment} />}
			</div>

			<ul className="space-y-0.5">
				{rows.map((row) =>
					row.kind === "item" ? (
						<ItemRow
							key={row.item.id}
							item={row.item}
							onComplete={onComplete}
							disabled={disabled}
						/>
					) : (
						<GapRow
							key={`gap-${row.gap.startMinutes}`}
							gap={row.gap}
						/>
					),
				)}
			</ul>

			{unscheduled.items.length > 0 && (
				<p className="text-muted-foreground text-xs">
					Sem horário:{" "}
					{plural(unscheduled.items.length, "tarefa", "tarefas")}
					{unscheduled.estimatedMinutes > 0 &&
						` · ${formatMinutes(unscheduled.estimatedMinutes)} estimadas`}
				</p>
			)}
		</section>
	);
}
