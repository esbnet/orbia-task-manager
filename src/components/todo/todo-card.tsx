import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCompleteTodo, useEndTodoRecurrence, useIncompleteTodo } from "@/hooks/use-complete-todo";
import { useDayPlan, useToggleTodoFocus } from "@/hooks/use-day-plan";
import { diffDaysBetweenIsoDates, getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { describeDueDate, formatMinutes } from "@/lib/day-plan-display";
import { formatTimeBlock } from "@/lib/todo-schedule";
import {
	describeTodoRecurrence,
	getTodoOverdueOccurrences,
	isTodoPendingForToday,
} from "@/lib/todo-recurrence";
import {
    AlertTriangle,
    Calendar,
    CalendarX,
    CheckCircle,
    ChevronDown,
    Clock,
    Edit,
    LoaderCircle,
    Star,
    Tag
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Todo } from "@/domain/entities/todo";
import { useState } from "react";

interface TodoCardProps {
	todo: Todo;
	onEdit?: (todo: Todo) => void;
	onDelete?: (id: string) => void;
}

const difficultyConfig = {
	"Trivial": { color: "bg-gray-50/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-gray-600", stars: "⭐" },
	"Fácil": { color: "bg-green-50/80 dark:bg-green-900/30 text-green-700 dark:text-green-200 border border-green-200/80 dark:border-green-700", stars: "⭐⭐" },
	"Média": { color: "bg-yellow-50/80 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 border border-yellow-200/80 dark:border-yellow-700", stars: "⭐⭐⭐" },
	"Difícil": { color: "bg-red-50/80 dark:bg-red-900/30 text-red-700 dark:text-red-200 border border-red-200/80 dark:border-red-700", stars: "⭐⭐⭐⭐" },
};

const dueToneClass = {
	late: "bg-red-50/80 dark:bg-red-900/30 text-red-700 dark:text-red-200 border border-red-200/80 dark:border-red-700",
	soon: "bg-amber-50/80 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 border border-amber-200/80 dark:border-amber-700",
	normal: "bg-slate-50/80 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-600",
};

const statusConfig = {
	completed: "bg-green-50/80 dark:bg-green-900/30 text-green-700 dark:text-green-200 border border-green-200/80 dark:border-green-700",
	pending: "bg-blue-50/80 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 border border-blue-200/80 dark:border-blue-700",
};

function formatOverdueOccurrences(occurrences: number, isPontual: boolean): string {
	if (occurrences <= 0) return "Em dia";
	// Pontual só tem uma ocorrência: o que atrasou foi o prazo.
	if (isPontual) return "Prazo vencido";
	return `${occurrences} ${occurrences === 1 ? "ocorrência" : "ocorrências"} em atraso`;
}

export function TodoCard({
	todo,
	onEdit,
	onDelete
}: TodoCardProps) {
	const completeTodo = useCompleteTodo();
	const incompleteTodo = useIncompleteTodo();
	const endRecurrence = useEndTodoRecurrence();
	const toggleFocus = useToggleTodoFocus();
	const { data: dayPlan } = useDayPlan();
	const [isExpanded, setIsExpanded] = useState(false);
	const [isEndRecurrenceDialogOpen, setIsEndRecurrenceDialogOpen] = useState(false);
	const difficulty = difficultyConfig[todo.difficulty as keyof typeof difficultyConfig] || difficultyConfig["Fácil"];

	const isPending = isTodoPendingForToday(todo);
	const isCompleted = !isPending;
	const shouldShow = isPending;
	const overdueOccurrences = getTodoOverdueOccurrences(todo);
	const isOverdue = overdueOccurrences > 0;
	const overdueLabel = formatOverdueOccurrences(
		overdueOccurrences,
		todo.recurrence === "none",
	);

	if (!shouldShow) return null;

	const today = getTodayDateInSaoPaulo();
	const isFocused = todo.focusDate === today;
	const isFocusFull = !isFocused && dayPlan !== undefined && dayPlan.slotsLeft === 0;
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
		todo.estimatedMinutes && `Duração estimada ${formatMinutes(todo.estimatedMinutes)}`,
		dueBadge?.label,
	]
		.filter(Boolean)
		.join(" · ");

	const isLoading =
		completeTodo.isPending ||
		incompleteTodo.isPending ||
		endRecurrence.isPending ||
		toggleFocus.isPending;
	// O cálculo de períodos prioriza `recurrence` sobre `todoType` (ver todo-recurrence).
	const isRecurring = todo.recurrence !== "none";

	// Evita um segundo envio enquanto a gravação anterior não terminou.
	const handleComplete = () => {
		if (isLoading) return;
		completeTodo.mutate(todo);
	};

	const handleIncomplete = () => {
		if (isLoading) return;
		incompleteTodo.mutate(todo.id);
	};

	const handleToggleFocus = () => {
		if (isLoading || isFocusFull) return;
		toggleFocus.mutate({ id: todo.id, focus: !isFocused });
	};

	const focusTitle = isFocused
		? "Tirar do foco de hoje"
		: isFocusFull
			? "O foco de hoje já tem 3 tarefas"
			: "Pôr no foco de hoje";

	const handleEndRecurrence = () => {
		if (isLoading) return;
		endRecurrence.mutate(todo.id);
	};

	return (
		<Card className={`hover:shadow-md gap-0 transition-shadow duration-200 relative overflow-hidden border border-gray-200/50 dark:border-gray-700/50 ${isLoading ? "opacity-50 pointer-events-none" : ""}`}>
			{/* Barra de controles fixa no canto superior direito */}
			<div className="top-2 right-2 z-10 absolute flex items-center gap-1">
				{isCompleted ? (
					<Button
						title="Desmarcar como concluído"
						variant="ghost"
						onClick={handleIncomplete}
						size="icon"
						className="hover:bg-orange-100 dark:hover:bg-orange-900/30 p-2 border border-orange-200/50 dark:border-orange-700/50 rounded-full w-7 h-7 text-orange-600"
						disabled={isLoading}
					>
						{isLoading ? (
							<LoaderCircle className="w-3 h-3 text-orange-600 animate-spin" />
						) : (
							<CheckCircle className="opacity-50 w-3 h-3" />
						)}
					</Button>
				) : (
					<Button
						title="Marcar como concluído"
						variant="ghost"
						onClick={handleComplete}
						size="icon"
						className="hover:bg-blue-100 dark:hover:bg-blue-900/30 p-2 border border-blue-200/50 dark:border-blue-700/50 rounded-full w-7 h-7 text-blue-600"
						disabled={isLoading}
					>
						{isLoading ? (
							<LoaderCircle className="w-3 h-3 text-blue-600 animate-spin" />
						) : (
							<CheckCircle className="opacity-50 w-3 h-3" />
						)}
					</Button>
				)}

				<Button
					title={focusTitle}
					aria-label={focusTitle}
					aria-pressed={isFocused}
					variant="ghost"
					size="icon"
					onClick={handleToggleFocus}
					disabled={isLoading || isFocusFull}
					className={`p-2 border rounded-full w-7 h-7 ${isFocused ? "border-amber-300 bg-amber-50 dark:bg-amber-900/30 text-amber-500" : "border-amber-200/50 dark:border-amber-700/50 text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900/30"}`}
				>
					{toggleFocus.isPending ? (
						<LoaderCircle className="w-3 h-3 animate-spin" />
					) : (
						<Star className={`w-3 h-3 ${isFocused ? "fill-current" : ""}`} />
					)}
				</Button>

				{onEdit && (
					<Button
						onClick={() => onEdit(todo)}
						variant="ghost"
						size="icon"
						className="hover:bg-gray-100 dark:hover:bg-gray-800 p-2 border border-gray-200/50 dark:border-gray-600/50 rounded-full w-7 h-7 text-gray-600"
					>
						<Edit className="w-3 h-3" />
					</Button>
				)}

				{isRecurring && (
					<Button
						title="Interromper recorrência"
						aria-label="Interromper recorrência"
						variant="ghost"
						size="icon"
						onClick={() => setIsEndRecurrenceDialogOpen(true)}
						disabled={isLoading}
						className="hover:bg-red-100 dark:hover:bg-red-900/30 p-2 border border-red-200/50 dark:border-red-700/50 rounded-full w-7 h-7 text-red-600"
					>
						{endRecurrence.isPending ? (
							<LoaderCircle className="w-3 h-3 animate-spin" />
						) : (
							<CalendarX className="w-3 h-3" />
						)}
					</Button>
				)}

				<Button
					size="sm"
					variant="ghost"
					onClick={() => setIsExpanded(!isExpanded)}
					className="p-0 border border-gray-200/50 dark:border-gray-600/50 w-7 h-7"
				>
					<ChevronDown className={`w-3 h-3 transition-all duration-200 ${isExpanded ? "rotate-180" : "rotate-0"}`} />
				</Button>
			</div>
			<CardHeader className="pb-0">
				<div className={isRecurring ? "pr-36" : "pr-28"}>
					<div className="flex items-center gap-2">
						<CardTitle className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-base break-words leading-snug">
							{todo.title}
						</CardTitle>
						{isOverdue && (
							<Tooltip>
								<TooltipTrigger asChild>
									<span className="inline-flex items-center" aria-label={overdueLabel}>
										<AlertTriangle className="w-3.5 h-3.5 text-red-400 dark:text-red-500" />
									</span>
								</TooltipTrigger>
								<TooltipContent side="top" align="start" className="max-w-60">
									{overdueLabel}
								</TooltipContent>
							</Tooltip>
						)}
					</div>
					{whenLabel && (
						<div className="flex flex-wrap items-center gap-1 mt-1">
							<Badge
								variant="outline"
								className={`text-xs tabular-nums ${dueToneClass[dueBadge?.tone ?? "normal"]}`}
								title={whenTitle}
								aria-label={whenTitle}
							>
								{timeLabel ? (
									<Clock className="w-3 h-3" aria-hidden="true" />
								) : (
									<Calendar className="w-3 h-3" aria-hidden="true" />
								)}
								{whenLabel}
							</Badge>
						</div>
					)}
				</div>
			</CardHeader>

			<CardContent className="py-0">
				{/* Conteúdo expandido */}
				{isExpanded && (
					<div className="space-y-4 pt-4 border-gray-100 dark:border-gray-700 border-t max-w-full overflow-hidden">
						{/* Informações básicas */}
						<div className="space-y-3">
							<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
								Informações Básicas
							</div>
							<div className="pt-3">
								<Badge
									className="bg-indigo-50/80 dark:bg-indigo-900/30 border border-indigo-200/80 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs"
									title="Data de criação"
								>
									<Calendar className="w-3 h-3" />
									{new Date(todo.createdAt).toLocaleDateString('pt-BR')}
								</Badge>
							</div>

							<div className="flex flex-wrap items-center gap-2">
								<Badge className={`text-xs ${difficulty.color}`} title="Dificuldade">
									{difficulty.stars} {todo.difficulty}
								</Badge>

								<Badge
									className={`text-xs ${statusConfig[isCompleted ? 'completed' : 'pending']} dark:text-gray-300`}
									title="Status"
								>
									<CheckCircle className="w-3 h-3" />
									{isCompleted ? "Concluído" : "Em andamento"}
								</Badge>

								{todo.startDate && (
									<Badge className="bg-indigo-50/80 dark:bg-indigo-900/30 border border-indigo-200/80 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs" title="Data de início">
										<Calendar className="w-3 h-3" />
										{new Date(todo.startDate).toLocaleDateString()}
									</Badge>
								)}

								{todo.recurrence !== "none" && (
									<Badge className="bg-blue-50/80 dark:bg-blue-900/30 border border-blue-200/80 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs" title="Tipo de recorrência">
										<div className="bg-blue-500 mr-1 rounded-full w-2 h-2" />
										{describeTodoRecurrence(todo.recurrence, todo.recurrenceInterval)}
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
								<p className="text-gray-600 dark:text-gray-400 leading-relaxed">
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
									{todo.tags.slice(0, 3).map((tag) => (
										<Badge
											key={tag}
											variant="secondary"
											className="bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs"
										>
											<Tag className="mr-1 w-3 h-3" />
											{tag}
										</Badge>
									))}
									{todo.tags.length > 3 && (
										<Badge variant="outline" className="bg-slate-50/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs">
											+{todo.tags.length - 3}
										</Badge>
									)}
								</div>
							</div>
						)}
					</div>
				)}
			</CardContent>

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
		</Card>
	);
}
