import { TaskDetailsDialog } from "@/components/board/task-details-dialog";
import { TaskOrb, type TaskOrbAction } from "@/components/board/task-orb";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
	useCompleteTodo,
	useEndTodoRecurrence,
} from "@/hooks/use-complete-todo";
import { useDayPlan, useToggleTodoFocus } from "@/hooks/use-day-plan";
import {
	diffDaysBetweenIsoDates,
	getTodayDateInSaoPaulo,
} from "@/lib/date-utils";
import { describeDueDate, formatMinutes } from "@/lib/day-plan-display";
import {
	describeTodoRecurrence,
	getTodoOverdueOccurrences,
	isTodoPendingForToday,
} from "@/lib/todo-recurrence";
import { formatTimeBlock } from "@/lib/todo-schedule";
import {
	AlertTriangle,
	Calendar,
	CalendarX,
	Check,
	CheckCircle,
	Clock,
	Edit,
	Info,
	Star,
	Tag,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { Todo } from "@/domain/entities/todo";
import { useState } from "react";

interface TodoCardProps {
	todo: Todo;
	onEdit?: (todo: Todo) => void;
	onDelete?: (id: string) => void;
}

const difficultyConfig = {
	Trivial: {
		color: "bg-gray-50/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-gray-600",
		stars: "⭐",
	},
	Fácil: {
		color: "bg-green-50/80 dark:bg-green-900/30 text-green-700 dark:text-green-200 border border-green-200/80 dark:border-green-700",
		stars: "⭐⭐",
	},
	Média: {
		color: "bg-yellow-50/80 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 border border-yellow-200/80 dark:border-yellow-700",
		stars: "⭐⭐⭐",
	},
	Difícil: {
		color: "bg-red-50/80 dark:bg-red-900/30 text-red-700 dark:text-red-200 border border-red-200/80 dark:border-red-700",
		stars: "⭐⭐⭐⭐",
	},
};

const dueToneClass = {
	late: "bg-red-50/80 dark:bg-red-900/30 text-red-700 dark:text-red-200 border border-red-200/80 dark:border-red-700",
	soon: "bg-amber-50/80 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border border-amber-200/80 dark:border-amber-700",
	normal: "bg-slate-50/80 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-600",
};

function formatOverdueOccurrences(
	occurrences: number,
	isPontual: boolean,
): string {
	if (occurrences <= 0) return "Em dia";
	// Pontual só tem uma ocorrência: o que atrasou foi o prazo.
	if (isPontual) return "Prazo vencido";
	return `${occurrences} ${occurrences === 1 ? "ocorrência" : "ocorrências"} em atraso`;
}

/**
 * Tarefa no quadro como uma tecla redonda: tocar conclui; segurar abre foco,
 * edição, detalhes e, nas recorrentes, a interrupção da recorrência.
 * Só aparece enquanto está pendente hoje.
 */
export function TodoCard({ todo, onEdit }: TodoCardProps) {
	const completeTodo = useCompleteTodo();
	const endRecurrence = useEndTodoRecurrence();
	const toggleFocus = useToggleTodoFocus();
	const { data: dayPlan } = useDayPlan();
	const [isDetailsOpen, setIsDetailsOpen] = useState(false);
	const [isEndRecurrenceDialogOpen, setIsEndRecurrenceDialogOpen] =
		useState(false);
	const difficulty =
		difficultyConfig[todo.difficulty as keyof typeof difficultyConfig] ||
		difficultyConfig.Fácil;

	const isPending = isTodoPendingForToday(todo);
	const overdueOccurrences = getTodoOverdueOccurrences(todo);
	const isOverdue = overdueOccurrences > 0;
	const overdueLabel = formatOverdueOccurrences(
		overdueOccurrences,
		todo.recurrence === "none",
	);

	if (!isPending) return null;

	const today = getTodayDateInSaoPaulo();
	const isFocused = todo.focusDate === today;
	const isFocusFull =
		!isFocused && dayPlan !== undefined && dayPlan.slotsLeft === 0;
	const dueBadge =
		todo.recurrence === "none"
			? describeDueDate(todo.dueDate, today, diffDaysBetweenIsoDates)
			: null;
	// Um selo só para "quando": horário (ou duração) e prazo, em vez de selos separados.
	const timeLabel = todo.scheduledTime
		? formatTimeBlock(todo.scheduledTime, todo.estimatedMinutes)
		: todo.estimatedMinutes
			? formatMinutes(todo.estimatedMinutes)
			: null;
	const whenLabel = [timeLabel, dueBadge?.label].filter(Boolean).join(" · ");
	const whenTitle = [
		todo.scheduledTime && `Horário ${todo.scheduledTime}`,
		todo.estimatedMinutes &&
			`Duração estimada ${formatMinutes(todo.estimatedMinutes)}`,
		dueBadge?.label,
	]
		.filter(Boolean)
		.join(" · ");

	const isLoading =
		completeTodo.isPending ||
		endRecurrence.isPending ||
		toggleFocus.isPending;
	// O cálculo de períodos prioriza `recurrence` sobre `todoType` (ver todo-recurrence).
	const isRecurring = todo.recurrence !== "none";

	// Evita um segundo envio enquanto a gravação anterior não terminou.
	const handleComplete = () => {
		if (isLoading) return;
		completeTodo.mutate(todo);
	};

	const handleToggleFocus = () => {
		if (isLoading || isFocusFull) return;
		toggleFocus.mutate({ id: todo.id, focus: !isFocused });
	};

	const handleEndRecurrence = () => {
		if (isLoading) return;
		endRecurrence.mutate(todo.id);
	};

	const caption = whenLabel || (isOverdue ? overdueLabel : undefined);
	const captionTone =
		isOverdue || dueBadge?.tone === "late"
			? "danger"
			: dueBadge?.tone === "soon"
				? "warning"
				: "muted";

	const actions: TaskOrbAction[] = [
		{
			id: "complete",
			label: "Concluir",
			icon: CheckCircle,
			onSelect: handleComplete,
			disabled: isLoading,
		},
		{
			id: "focus",
			label: isFocused
				? "Tirar do foco de hoje"
				: isFocusFull
					? "Foco de hoje cheio (3 tarefas)"
					: "Pôr no foco de hoje",
			icon: Star,
			onSelect: handleToggleFocus,
			disabled: isLoading || isFocusFull,
		},
		...(onEdit
			? [
					{
						id: "edit",
						label: "Editar",
						icon: Edit,
						onSelect: () => onEdit(todo),
					},
				]
			: []),
		{
			id: "details",
			label: "Detalhes",
			icon: Info,
			onSelect: () => setIsDetailsOpen(true),
		},
		...(isRecurring
			? [
					{
						id: "end-recurrence",
						label: "Interromper recorrência",
						icon: CalendarX,
						onSelect: () => setIsEndRecurrenceDialogOpen(true),
						destructive: true,
						disabled: isLoading,
						separated: true,
					},
				]
			: []),
	];

	return (
		<>
			<TaskOrb
				title={todo.title}
				tone={isOverdue ? "red" : isFocused ? "amber" : "blue"}
				pressLabel={`Concluir "${todo.title}"`}
				onPress={handleComplete}
				actions={actions}
				caption={caption}
				captionTone={captionTone}
				badge={
					isFocused ? (
						<Star
							className="fill-amber-400 text-amber-500"
							aria-hidden="true"
						/>
					) : undefined
				}
				badgeLabel={isFocused ? "No foco de hoje" : undefined}
				busy={isLoading}
			>
				{isOverdue ? (
					<AlertTriangle aria-hidden="true" />
				) : (
					<Check aria-hidden="true" strokeWidth={3} />
				)}
			</TaskOrb>

			<TaskDetailsDialog
				open={isDetailsOpen}
				onOpenChange={setIsDetailsOpen}
				title={todo.title}
				description={
					isRecurring ? "Tarefa recorrente" : "Tarefa pontual"
				}
			>
				{(whenLabel || isOverdue) && (
					<div className="flex flex-wrap items-center gap-2">
						{whenLabel && (
							<Badge
								variant="outline"
								className={`text-xs tabular-nums ${dueToneClass[dueBadge?.tone ?? "normal"]}`}
								title={whenTitle}
								aria-label={whenTitle}
							>
								{timeLabel ? (
									<Clock
										className="w-3 h-3"
										aria-hidden="true"
									/>
								) : (
									<Calendar
										className="w-3 h-3"
										aria-hidden="true"
									/>
								)}
								{whenLabel}
							</Badge>
						)}
						{isOverdue && (
							<span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 text-xs">
								<AlertTriangle
									className="w-3.5 h-3.5"
									aria-hidden="true"
								/>
								{overdueLabel}
							</span>
						)}
					</div>
				)}

				{/* Informações básicas */}
				<div className="space-y-3">
					<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
						Informações Básicas
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Badge
							className="bg-indigo-50/80 dark:bg-indigo-900/30 border border-indigo-200/80 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs"
							title="Data de criação"
						>
							<Calendar className="w-3 h-3" />
							{new Date(todo.createdAt).toLocaleDateString(
								"pt-BR",
							)}
						</Badge>

						<Badge
							className={`text-xs ${difficulty.color}`}
							title="Dificuldade"
						>
							{difficulty.stars} {todo.difficulty}
						</Badge>

						{todo.startDate && (
							<Badge
								className="bg-indigo-50/80 dark:bg-indigo-900/30 border border-indigo-200/80 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs"
								title="Data de início"
							>
								<Calendar className="w-3 h-3" />
								{new Date(todo.startDate).toLocaleDateString(
									"pt-BR",
								)}
							</Badge>
						)}

						{isRecurring && (
							<Badge
								className="bg-blue-50/80 dark:bg-blue-900/30 border border-blue-200/80 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs"
								title="Tipo de recorrência"
							>
								<div className="bg-blue-500 mr-1 rounded-full w-2 h-2" />
								{describeTodoRecurrence(
									todo.recurrence,
									todo.recurrenceInterval,
								)}
							</Badge>
						)}
					</div>
				</div>

				{/* Observações */}
				{todo.observations && (
					<div>
						<div className="mb-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
							Observações
						</div>
						<p className="text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line">
							{todo.observations}
						</p>
					</div>
				)}

				{/* Tags */}
				{todo.tags && todo.tags.length > 0 && (
					<div className="space-y-2">
						<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
							Tags
						</div>
						<div className="flex flex-wrap gap-1">
							{todo.tags.map((tag) => (
								<Badge
									key={tag}
									variant="secondary"
									className="bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs"
								>
									<Tag className="mr-1 w-3 h-3" />
									{tag}
								</Badge>
							))}
						</div>
					</div>
				)}
			</TaskDetailsDialog>

			<ConfirmationDialog
				open={isEndRecurrenceDialogOpen}
				onOpenChange={setIsEndRecurrenceDialogOpen}
				title="Interromper recorrência?"
				description={`"${todo.title}" deixará de se repetir e sairá da lista agora, sem contar como concluída. O histórico de conclusões anteriores é mantido, e você pode retomá-la depois em "Interrompidas", no topo da coluna.`}
				confirmText="Interromper"
				cancelText="Cancelar"
				onConfirm={handleEndRecurrence}
				variant="destructive"
			/>
		</>
	);
}
