"use client";

import {
	AlertTriangle,
	CalendarClock,
	Check,
	ChevronDown,
	Pencil,
	Star,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { Todo } from "@/domain/entities/todo";
import { useCompleteTodo } from "@/hooks/use-complete-todo";
import {
	useDayPlan,
	useToggleTodoFocus,
	useUpdateDailyAvailableMinutes,
} from "@/hooks/use-day-plan";
import { useTodos } from "@/hooks/use-todos";
import { DayPlanAgenda } from "./day-plan-agenda";
import { DayPlanWorkday } from "./day-plan-workday";
import { formatMinutes, loadDisplay } from "@/lib/day-plan-display";
import { formatTimeBlock } from "@/lib/todo-schedule";
import { playAppSound } from "@/lib/sounds";
import { toast } from "sonner";

const MIN_HOURS = 0.5;
const MAX_HOURS = 16;
const COLLAPSED_STORAGE_KEY = "dayPlanCollapsed";

/** A lista da API traz `todoType` como texto; a conclusão espera o objeto com isPontual(). */
function toCardTodo(todo: { todoType: string }): Todo {
	return {
		...todo,
		todoType: {
			isPontual: () => todo.todoType === "pontual",
			isRecorrente: () => todo.todoType === "recorrente",
		},
	} as unknown as Todo;
}

/**
 * Plano do dia: até 3 tarefas de foco, agenda das tarefas com horário, carga de hoje
 * comparada ao tempo livre, prazos vencidos ou próximos e a revisão do foco de dias anteriores.
 */
export function DayPlanCard() {
	const { data: plan, isLoading, isError } = useDayPlan();
	const { data: todos = [] } = useTodos();
	const toggleFocus = useToggleTodoFocus();
	const completeTodo = useCompleteTodo();
	const updateAvailable = useUpdateDailyAvailableMinutes();
	const [isEditingTime, setIsEditingTime] = useState(false);
	const [hoursInput, setHoursInput] = useState("");
	const [isCollapsed, setIsCollapsed] = useState(false);

	// Lido depois da montagem para não divergir do HTML gerado no servidor.
	useEffect(() => {
		setIsCollapsed(localStorage.getItem(COLLAPSED_STORAGE_KEY) === "true");
	}, []);

	const toggleCollapsed = () => {
		setIsCollapsed((collapsed) => {
			const next = !collapsed;
			localStorage.setItem(COLLAPSED_STORAGE_KEY, String(next));
			return next;
		});
	};

	if (isLoading) {
		return (
			<Card className="border-amber-200 dark:border-amber-800">
				<CardContent className="py-4 text-muted-foreground text-sm">
					Carregando o plano do dia…
				</CardContent>
			</Card>
		);
	}
	if (isError || !plan) {
		return (
			<Card className="border-red-200 dark:border-red-800">
				<CardContent className="py-4 text-red-700 dark:text-red-300 text-sm">
					Não foi possível carregar o plano do dia.
				</CardContent>
			</Card>
		);
	}

	const isBusy =
		toggleFocus.isPending ||
		completeTodo.isPending ||
		updateAvailable.isPending;
	const load = plan.load;
	const loadStyle = loadDisplay[load.status];
	const barWidth = Math.min(100, load.percent);
	const focusDone = plan.focus.filter((f) => f.completed).length;
	const collapseLabel = isCollapsed
		? "Exibir plano do dia"
		: "Ocultar plano do dia";

	const handleComplete = (id: string) => {
		const todo = todos.find((t) => t.id === id);
		if (!todo || isBusy) return;
		completeTodo.mutate(toCardTodo(todo));
	};

	const startEditingTime = () => {
		setHoursInput(String(load.availableMinutes / 60));
		setIsEditingTime(true);
	};

	const saveTime = (event: React.FormEvent) => {
		event.preventDefault();
		const hours = Number.parseFloat(hoursInput.replace(",", "."));
		if (Number.isNaN(hours) || hours < MIN_HOURS || hours > MAX_HOURS) {
			toast.error(`Informe entre ${MIN_HOURS} e ${MAX_HOURS} horas.`);
			return;
		}
		updateAvailable.mutate(Math.round(hours * 60), {
			onSuccess: () => setIsEditingTime(false),
		});
	};

	return (
		<Card className="gap-3 border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50/60 dark:from-amber-950/20 to-orange-50/40 dark:to-orange-950/10">
			<CardHeader className="items-center pb-0">
				<CardTitle className="flex items-center gap-2 text-amber-900 dark:text-amber-100 text-lg">
					<Star
						className="fill-current w-5 h-5 text-amber-500"
						aria-hidden="true"
					/>
					Plano do dia
					{isCollapsed && (
						<span className="font-normal text-muted-foreground text-sm">
							· {focusDone} de {plan.focus.length} feitas
						</span>
					)}
				</CardTitle>
				<CardAction className="self-center">
					<Button
						size="icon"
						variant="ghost"
						className="w-8 h-8"
						title={collapseLabel}
						aria-label={collapseLabel}
						aria-expanded={!isCollapsed}
						aria-controls="day-plan-content"
						onClick={toggleCollapsed}
					>
						<ChevronDown
							className={`w-4 h-4 transition-transform ${isCollapsed ? "" : "rotate-180"}`}
							aria-hidden="true"
						/>
					</Button>
				</CardAction>
			</CardHeader>

			<CardContent
				id="day-plan-content"
				hidden={isCollapsed}
				className="space-y-4"
			>
				{/* Foco */}
				<section aria-labelledby="day-plan-focus" className="space-y-2">
					<h3
						id="day-plan-focus"
						className="font-medium text-gray-700 dark:text-gray-300 text-sm"
					>
						Foco de hoje ({focusDone} de {plan.focus.length} feitas)
					</h3>
					<ul className="space-y-1">
						{plan.focus.map((item) => (
							<li
								key={item.id}
								className="flex items-center gap-2"
							>
								<Checkbox
									id={`focus-${item.id}`}
									checked={item.completed}
									disabled={item.completed || isBusy}
									onCheckedChange={(checked) =>
										checked === true &&
										handleComplete(item.id)
									}
									aria-label={`Concluir "${item.title}"`}
								/>
								<label
									htmlFor={`focus-${item.id}`}
									className={`flex-1 text-sm break-words ${item.completed ? "line-through text-muted-foreground" : ""}`}
								>
									{item.title}
								</label>
								{item.scheduledTime ? (
									<span className="tabular-nums text-muted-foreground text-xs shrink-0">
										{formatTimeBlock(
											item.scheduledTime,
											item.estimatedMinutes,
										)}
									</span>
								) : item.estimatedMinutes ? (
									<span className="text-muted-foreground text-xs shrink-0">
										{formatMinutes(item.estimatedMinutes)}
									</span>
								) : null}
								{!item.completed && (
									<Button
										size="icon"
										variant="ghost"
										className="w-6 h-6"
										title="Tirar do foco"
										aria-label={`Tirar "${item.title}" do foco`}
										disabled={isBusy}
										onClick={() =>
											toggleFocus.mutate({
												id: item.id,
												focus: false,
											})
										}
									>
										<X className="w-3 h-3" />
									</Button>
								)}
							</li>
						))}
						{Array.from({ length: plan.slotsLeft }, (_, index) => (
							<li
								// biome-ignore lint/suspicious/noArrayIndexKey: vagas vazias não têm identidade
								key={`slot-${index}`}
								className="px-2 py-1 border border-amber-200/70 dark:border-amber-800/70 border-dashed rounded text-muted-foreground text-xs"
							>
								Escolha uma tarefa com ★ na lista de tarefas
							</li>
						))}
					</ul>
				</section>

				<DayPlanAgenda
					agenda={plan.agenda}
					date={plan.date}
					workday={plan.workday}
					onComplete={handleComplete}
					disabled={isBusy}
				/>

				{/* Carga */}
				<section
					aria-labelledby="day-plan-load"
					className="space-y-1.5"
				>
					<div className="flex flex-wrap justify-between items-center gap-2">
						<h3
							id="day-plan-load"
							className="font-medium text-gray-700 dark:text-gray-300 text-sm"
						>
							Carga de hoje
						</h3>
						<span
							className={`font-medium text-xs ${loadStyle.textClassName}`}
						>
							{loadStyle.label}
						</span>
					</div>
					<div
						className="bg-gray-200 dark:bg-gray-700 rounded-full w-full h-2 overflow-hidden"
						aria-hidden="true"
					>
						<div
							className={`h-full rounded-full ${loadStyle.barClassName}`}
							style={{ width: `${barWidth}%` }}
						/>
					</div>
					<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-gray-600 dark:text-gray-400 text-xs">
						<span>
							{formatMinutes(load.plannedMinutes)} planejadas de{" "}
							{isEditingTime
								? null
								: `${formatMinutes(load.availableMinutes)} livres`}
						</span>
						{isEditingTime ? (
							<form
								onSubmit={saveTime}
								className="flex items-center gap-1"
							>
								<Input
									type="number"
									inputMode="decimal"
									min={MIN_HOURS}
									max={MAX_HOURS}
									step={0.5}
									value={hoursInput}
									onChange={(e) =>
										setHoursInput(e.target.value)
									}
									aria-label="Horas livres por dia para tarefas"
									className="w-20 h-7 text-xs"
								/>
								<span>h livres</span>
								<Button
									type="submit"
									size="icon"
									variant="ghost"
									className="w-6 h-6"
									title="Salvar"
									aria-label="Salvar tempo livre"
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
									aria-label="Cancelar edição"
									onClick={() => {
										void playAppSound("cancel");
										setIsEditingTime(false);
									}}
								>
									<X className="w-3 h-3" />
								</Button>
							</form>
						) : (
							<Button
								size="icon"
								variant="ghost"
								className="w-6 h-6"
								title="Ajustar tempo livre por dia"
								aria-label="Ajustar tempo livre por dia"
								onClick={startEditingTime}
							>
								<Pencil className="w-3 h-3" />
							</Button>
						)}
						{load.unestimatedCount > 0 && (
							<span>
								· {load.unestimatedCount}{" "}
								{load.unestimatedCount === 1
									? "tarefa sem estimativa"
									: "tarefas sem estimativa"}
							</span>
						)}
					</div>
					<DayPlanWorkday plan={plan} disabled={isBusy} />
				</section>

				{/* Prazos */}
				{(plan.overdue.length > 0 || plan.dueSoon.length > 0) && (
					<section aria-label="Prazos" className="space-y-1 text-xs">
						{plan.overdue.length > 0 && (
							<p className="flex items-start gap-1 text-red-700 dark:text-red-300">
								<AlertTriangle
									className="mt-0.5 w-3 h-3 shrink-0"
									aria-hidden="true"
								/>
								<span>
									{plan.overdue.length === 1
										? "1 tarefa atrasada"
										: `${plan.overdue.length} tarefas atrasadas`}
									:{" "}
									{plan.overdue
										.slice(0, 3)
										.map(
											(o) =>
												`${o.title} (${o.daysLate} ${o.daysLate === 1 ? "dia" : "dias"})`,
										)
										.join(", ")}
									{plan.overdue.length > 3 && "…"}
								</span>
							</p>
						)}
						{plan.dueSoon.length > 0 && (
							<p className="flex items-start gap-1 text-amber-700 dark:text-amber-300">
								<CalendarClock
									className="mt-0.5 w-3 h-3 shrink-0"
									aria-hidden="true"
								/>
								<span>
									Vencem em breve:{" "}
									{plan.dueSoon
										.slice(0, 3)
										.map(
											(d) =>
												`${d.title} (${d.daysLeft === 0 ? "hoje" : "amanhã"})`,
										)
										.join(", ")}
									{plan.dueSoon.length > 3 && "…"}
								</span>
							</p>
						)}
					</section>
				)}

				{/* Revisão do foco de dias anteriores */}
				{plan.carryOver.length > 0 && (
					<section
						aria-labelledby="day-plan-carry-over"
						className="space-y-2 bg-white/60 dark:bg-gray-900/40 p-2 border border-amber-200 dark:border-amber-800 rounded-md"
					>
						<h3
							id="day-plan-carry-over"
							className="font-medium text-sm"
						>
							{plan.carryOver.length === 1
								? "1 tarefa do foco anterior ficou pendente"
								: `${plan.carryOver.length} tarefas do foco anterior ficaram pendentes`}
						</h3>
						<ul className="space-y-1">
							{plan.carryOver.map((item) => (
								<li
									key={item.id}
									className="flex flex-wrap items-center gap-1 text-sm"
								>
									<span className="flex-1 min-w-0 break-words">
										{item.title}
									</span>
									<Button
										size="sm"
										variant="outline"
										className="h-7 text-xs"
										disabled={
											isBusy || plan.slotsLeft === 0
										}
										title={
											plan.slotsLeft === 0
												? "O foco de hoje já tem 3 tarefas"
												: undefined
										}
										onClick={() =>
											toggleFocus.mutate({
												id: item.id,
												focus: true,
											})
										}
									>
										Passar para hoje
									</Button>
									<Button
										size="sm"
										variant="ghost"
										className="h-7 text-xs"
										disabled={isBusy}
										onClick={() =>
											toggleFocus.mutate({
												id: item.id,
												focus: false,
											})
										}
									>
										Tirar do foco
									</Button>
								</li>
							))}
						</ul>
					</section>
				)}
			</CardContent>
		</Card>
	);
}
