"use client";

import {
	AlertTriangle,
	Calendar,
	Check,
	CheckCircle,
	Edit,
	Info,
	ListChecks,
	Tag,
	Target,
	XCircle,
} from "lucide-react";

import { TaskDetailsDialog } from "@/components/board/task-details-dialog";
import {
	TaskOrb,
	type TaskOrbAction,
	type TaskOrbTone,
} from "@/components/board/task-orb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import type { GoalListItem } from "@/contexts/goal-context";
import type { Goal } from "@/domain/entities/goal";
import { getDateInSaoPaulo } from "@/lib/date-utils";
import {
	describeMilestoneProgress,
	paceDisplay,
} from "@/lib/goal-progress-display";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useState } from "react";
import { FinishGoalDialog } from "./finish-goal-dialog";
import { GoalActionPlanSummary } from "./goal-action-plan";
import { GoalMilestoneList } from "./goal-milestone-list";

interface GoalCardProps {
	goal: GoalListItem;
	onDelete?: (goalId: string) => void;
	onEdit?: (goal: Goal) => void;
	onStatusChange?: (
		goalId: string,
		status: Goal["status"],
	) => void | Promise<void>;
	/** Encerra a meta após a confirmação: alcançada ou não, com comentário opcional. */
	onFinish?: (
		goalId: string,
		result: { achieved: boolean; note?: string },
	) => Promise<void>;
}

const priorityColors: Record<Goal["priority"], string> = {
	LOW: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-700",
	MEDIUM: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-700",
	HIGH: "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-700",
	URGENT: "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-700",
};

const statusColors: Record<Goal["status"], string> = {
	IN_PROGRESS:
		"bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-700",
	COMPLETED:
		"bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-700",
	NOT_ACHIEVED:
		"bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-200 border border-orange-200 dark:border-orange-700",
	CANCELLED:
		"bg-gray-50 dark:bg-gray-900/30 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700",
};

const priorityLabels: Record<Goal["priority"], string> = {
	LOW: "Baixa",
	MEDIUM: "Média",
	HIGH: "Alta",
	URGENT: "Urgente",
};

const statusLabels: Record<Goal["status"], string> = {
	IN_PROGRESS: "Em andamento",
	COMPLETED: "Concluído",
	NOT_ACHIEVED: "Não alcançada",
	CANCELLED: "Cancelado",
};

function describeDeadline(isOverdue: boolean, daysUntilTarget: number): string {
	if (isOverdue) {
		const days = Math.abs(daysUntilTarget);
		return `Atrasada há ${days} ${days === 1 ? "dia" : "dias"}`;
	}
	if (daysUntilTarget > 0) {
		return `Faltam ${daysUntilTarget} ${daysUntilTarget === 1 ? "dia" : "dias"}`;
	}
	return "Vence hoje";
}

/**
 * Meta no quadro como uma tecla redonda: o anel mostra o progresso das etapas
 * e a cor, o ritmo. Tocar abre os detalhes (etapas, plano de ação); segurar
 * abre finalizar, editar e cancelar. Finalizar nunca acontece com um toque só.
 */
export function GoalCard({
	goal,
	onEdit,
	onStatusChange,
	onFinish,
}: GoalCardProps) {
	const [isDetailsOpen, setIsDetailsOpen] = useState(false);
	const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
	const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
	const [isCompleting, setIsCompleting] = useState(false);
	const [isCanceling, setIsCanceling] = useState(false);
	const isInProgress = goal.status === "IN_PROGRESS";
	const isOverdue = isInProgress && new Date(goal.targetDate) < new Date();
	const daysUntilTarget = Math.ceil(
		(new Date(goal.targetDate).getTime() - new Date().getTime()) /
			(1000 * 60 * 60 * 24),
	);

	const progress = goal.progress;
	const pace = progress ? paceDisplay[progress.pace] : null;
	const hasActionPlan = Boolean(
		goal.obstacle?.trim() || goal.actionPlan?.trim(),
	);
	const isBehind = isInProgress && progress?.pace === "atrasada";
	const percent = progress?.percent ?? null;

	const handleFinish = async (result: {
		achieved: boolean;
		note?: string;
	}) => {
		if (!onFinish) return;
		setIsCompleting(true);
		try {
			await onFinish(goal.id, result);
		} finally {
			setIsCompleting(false);
		}
	};

	const handleCancel = async () => {
		setIsCanceling(true);
		try {
			await onStatusChange?.(goal.id, "CANCELLED");
		} catch {
			// O contexto de metas já avisa o erro.
		} finally {
			setIsCanceling(false);
		}
	};

	const tone: TaskOrbTone =
		isOverdue || isBehind
			? "red"
			: progress?.pace === "adiantada"
				? "emerald"
				: "violet";

	const actions: TaskOrbAction[] = [
		{
			id: "details",
			label: "Detalhes e etapas",
			icon: Info,
			onSelect: () => setIsDetailsOpen(true),
		},
		...(isInProgress
			? [
					{
						id: "finish",
						label: "Finalizar meta",
						icon: CheckCircle,
						onSelect: () => setIsFinishDialogOpen(true),
						disabled: isCompleting,
					},
					...(onEdit
						? [
								{
									id: "edit",
									label:
										isBehind && !hasActionPlan
											? "Definir plano de ação"
											: "Editar",
									icon: Edit,
									onSelect: () => onEdit(goal),
								},
							]
						: []),
					{
						id: "cancel",
						label: "Cancelar meta",
						icon: XCircle,
						onSelect: () => setIsCancelDialogOpen(true),
						destructive: true,
						disabled: isCanceling,
						separated: true,
					},
				]
			: []),
	];

	return (
		<>
			<TaskOrb
				title={goal.title}
				tone={tone}
				pressLabel={`Detalhes da meta "${goal.title}"`}
				onPress={() => setIsDetailsOpen(true)}
				actions={actions}
				progress={isInProgress ? percent : null}
				caption={
					isInProgress
						? describeDeadline(isOverdue, daysUntilTarget)
						: statusLabels[goal.status]
				}
				captionTone={
					isOverdue
						? "danger"
						: isInProgress && daysUntilTarget <= 0
							? "warning"
							: "muted"
				}
				badge={
					progress?.readyToComplete ? (
						<Check aria-hidden="true" strokeWidth={3} />
					) : undefined
				}
				badgeLabel={
					progress?.readyToComplete
						? "Todas as etapas concluídas"
						: undefined
				}
				busy={isCompleting || isCanceling}
			>
				{percent !== null && isInProgress ? (
					`${percent}%`
				) : (
					<Target aria-hidden="true" />
				)}
			</TaskOrb>

			<TaskDetailsDialog
				open={isDetailsOpen}
				onOpenChange={setIsDetailsOpen}
				title={goal.title}
				description={`Meta para ${format(new Date(goal.targetDate), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}`}
			>
				{isInProgress && progress && pace && (
					<div className="space-y-1.5">
						<div className="flex justify-between items-center gap-2 text-xs">
							<span className="text-gray-600 dark:text-gray-400">
								{describeMilestoneProgress(progress)}
							</span>
							<Badge
								variant="outline"
								className={`text-xs ${pace.badgeClassName}`}
								title={pace.description}
							>
								{pace.label}
							</Badge>
						</div>
						{progress.percent !== null && (
							<div
								className="bg-gray-200 dark:bg-gray-700 rounded-full w-full h-2 overflow-hidden"
								aria-hidden="true"
							>
								<div
									className={`h-full rounded-full transition-all duration-300 ${pace.barClassName}`}
									style={{ width: `${progress.percent}%` }}
								/>
							</div>
						)}
						{progress.readyToComplete && (
							<div className="flex justify-between items-center gap-2 bg-green-50 dark:bg-green-900/20 px-2 py-1.5 border border-green-200 dark:border-green-800 rounded-md text-green-800 dark:text-green-200 text-xs">
								<span>
									Todas as etapas concluídas. Concluir a meta?
								</span>
								<Button
									size="sm"
									variant="outline"
									className="h-6 text-xs"
									onClick={() => setIsFinishDialogOpen(true)}
									disabled={isCompleting}
								>
									Concluir
								</Button>
							</div>
						)}
					</div>
				)}

				{/* Plano de ação: em destaque quando a meta está atrasada */}
				{isBehind && !hasActionPlan && onEdit ? (
					<Button
						size="sm"
						variant="link"
						className="px-0 h-auto text-amber-700 dark:text-amber-400 text-xs"
						onClick={() => onEdit(goal)}
					>
						Definir plano de ação
					</Button>
				) : (
					<GoalActionPlanSummary
						obstacle={goal.obstacle}
						actionPlan={goal.actionPlan}
						highlight={isBehind}
					/>
				)}

				{/* Prazo */}
				{isInProgress && (
					<div className="space-y-1">
						<div
							className={`flex items-center gap-2 text-sm ${isOverdue ? "font-medium text-red-600 dark:text-red-400" : daysUntilTarget > 0 ? "text-blue-600 dark:text-blue-400" : "font-medium text-orange-600 dark:text-orange-400"}`}
						>
							{isOverdue ? (
								<AlertTriangle
									className="w-4 h-4"
									aria-hidden="true"
								/>
							) : (
								<Calendar
									className="w-4 h-4"
									aria-hidden="true"
								/>
							)}
							{describeDeadline(isOverdue, daysUntilTarget)}
						</div>
						{progress && (
							<div className="text-gray-500 dark:text-gray-400 text-xs">
								Tempo decorrido do prazo:{" "}
								{progress.timeElapsedPercent}%
								{progress.totalMilestones > 0 &&
									` · previstas até hoje: ${progress.expectedByToday} de ${progress.totalMilestones} etapas`}
							</div>
						)}
					</div>
				)}

				{goal.milestones && (
					<div className="space-y-2">
						<div className="flex items-center gap-1.5 font-medium text-gray-700 dark:text-gray-300 text-sm">
							<ListChecks
								className="w-4 h-4"
								aria-hidden="true"
							/>
							Etapas
						</div>
						<GoalMilestoneList
							goalId={goal.id}
							milestones={goal.milestones}
							goalTargetDate={getDateInSaoPaulo(
								new Date(goal.targetDate),
							)}
							editable={isInProgress}
						/>
					</div>
				)}

				{/* Informações básicas */}
				<div className="flex flex-wrap items-center gap-2">
					<Badge
						variant="outline"
						className={priorityColors[goal.priority]}
					>
						{priorityLabels[goal.priority]}
					</Badge>
					<Badge
						variant="outline"
						className={statusColors[goal.status]}
					>
						{statusLabels[goal.status]}
					</Badge>
				</div>

				{goal.description && (
					<div>
						<div className="mb-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
							Descrição
						</div>
						<p className="text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line">
							{goal.description}
						</p>
					</div>
				)}

				{goal.tags.length > 0 && (
					<div className="flex flex-wrap gap-1">
						{goal.tags.map((tag) => (
							<Badge
								key={tag}
								variant="secondary"
								className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs"
							>
								<Tag className="mr-1 w-3 h-3" />
								{tag}
							</Badge>
						))}
					</div>
				)}

				{/* Encerramento */}
				{!isInProgress && goal.finishedAt && (
					<div className="space-y-1 text-gray-600 dark:text-gray-400 text-sm">
						<div>
							<strong>Encerrada em:</strong>{" "}
							{format(new Date(goal.finishedAt), "dd/MM/yyyy", {
								locale: ptBR,
							})}
							{" · "}
							{statusLabels[goal.status]}
						</div>
						{goal.closingNote && (
							<p className="break-words whitespace-pre-line">
								<strong>O que aprendi / o que faltou:</strong>{" "}
								{goal.closingNote}
							</p>
						)}
					</div>
				)}

				<div className="space-y-1 pt-2 border-gray-100 dark:border-gray-700 border-t text-gray-500 dark:text-gray-400 text-xs">
					<div>
						Criada em{" "}
						{format(goal.createdAt, "dd/MM/yyyy", { locale: ptBR })}
					</div>
					<div>
						Última atualização:{" "}
						{format(goal.updatedAt, "dd/MM/yyyy 'às' HH:mm", {
							locale: ptBR,
						})}
					</div>
				</div>
			</TaskDetailsDialog>

			<FinishGoalDialog
				open={isFinishDialogOpen}
				onOpenChange={setIsFinishDialogOpen}
				goalTitle={goal.title}
				defaultAchieved={progress?.readyToComplete}
				onConfirm={handleFinish}
			/>
			<ConfirmationDialog
				open={isCancelDialogOpen}
				onOpenChange={setIsCancelDialogOpen}
				title="Confirmar Cancelamento"
				description="Tem certeza de que deseja cancelar esta meta? Esta ação não pode ser desfeita."
				confirmText="Cancelar Meta"
				cancelText="Manter"
				onConfirm={handleCancel}
				variant="destructive"
			/>
		</>
	);
}
