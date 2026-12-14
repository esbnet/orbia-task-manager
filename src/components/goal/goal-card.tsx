"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	AlertTriangle,
	Calendar,
	CheckCircle,
	ChevronDown,
	Edit,
	Tag,
	XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import type { GoalListItem } from "@/contexts/goal-context";
import type { Goal } from "@/domain/entities/goal";
import { getDateInSaoPaulo } from "@/lib/date-utils";
import { describeMilestoneProgress, paceDisplay } from "@/lib/goal-progress-display";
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
	IN_PROGRESS: "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-700",
	COMPLETED: "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-700",
	NOT_ACHIEVED: "bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-200 border border-orange-200 dark:border-orange-700",
	CANCELLED: "bg-gray-50 dark:bg-gray-900/30 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700",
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

export function GoalCard({ goal, onEdit, onStatusChange, onFinish }: GoalCardProps) {
	const [isExpanded, setIsExpanded] = useState(false);
	const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
	const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
	const [isCompleting, setIsCompleting] = useState(false);
	const [isCanceling, setIsCanceling] = useState(false);
	const isOverdue =
		goal.status === "IN_PROGRESS" && new Date(goal.targetDate) < new Date();
	const daysUntilTarget = Math.ceil(
		(new Date(goal.targetDate).getTime() - new Date().getTime()) /
		(1000 * 60 * 60 * 24),
	);

	const progress = goal.progress;
	const pace = progress ? paceDisplay[progress.pace] : null;
	const hasActionPlan = Boolean(goal.obstacle?.trim() || goal.actionPlan?.trim());
	const isBehind = goal.status === "IN_PROGRESS" && progress?.pace === "atrasada";

	const handleFinish = async (result: { achieved: boolean; note?: string }) => {
		if (!onFinish) return;
		setIsCompleting(true);
		try {
			await onFinish(goal.id, result);
		} finally {
			setIsCompleting(false);
		}
	};

	const handleStatusChange = async (newStatus: Goal["status"]) => {
		// Definir qual estado de loading usar baseado na ação
		const setLoading = newStatus === "COMPLETED" ? setIsCompleting : setIsCanceling;

		setLoading(true);
		try {
			if (onStatusChange) {
				await onStatusChange(goal.id, newStatus);
			}
		} catch (error) {
		} finally {
			setLoading(false);
		}
	};

	return (
		<Card
			className={`hover:shadow-md gap-0 transition-shadow duration-200 relative overflow-hidden ${isOverdue ? "border-red-300 bg-red-50 dark:border-red-600 dark:bg-red-950/20" : ""} ${(isCompleting || isCanceling) ? "opacity-50 pointer-events-none" : ""}`}
		>
			{/* Barra de controles fixa no canto superior direito */}
			<div className="absolute top-2 right-2 flex items-center gap-1 z-10">
				{goal.status === "IN_PROGRESS" && (
					<>
						<Button
							title="Finalizar meta"
							aria-label="Finalizar meta"
							size="icon"
							variant="ghost"
							onClick={() => setIsFinishDialogOpen(true)}
							className="hover:bg-green-100 dark:hover:bg-green-900/30 border border-green-200/50 dark:border-green-700/50 p-2 rounded-full w-7 h-7 text-green-600"
							disabled={isCompleting}
						>
							{isCompleting ? (
								<div className="border-2 border-green-600 border-t-transparent rounded-full w-3 h-3 animate-spin" />
							) : (
								<CheckCircle className="w-3 h-3" />
							)}
						</Button>
						{onEdit && (
							<Button
								title="Editar"
								size="icon"
								variant="ghost"
								onClick={() => onEdit(goal)}
								className="hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200/50 dark:border-gray-600/50 p-2 rounded-full w-7 h-7 text-gray-600"
							>
								<Edit className="w-3 h-3" />
							</Button>
						)}
						<Button
							title="Cancelar"
							size="icon"
							variant="ghost"
							onClick={() => setIsCancelDialogOpen(true)}
							className="hover:bg-red-100 dark:hover:bg-red-900/30 border border-red-200/50 dark:border-red-700/50 p-2 rounded-full w-7 h-7 text-red-600"
							disabled={isCanceling}
						>
							{isCanceling ? (
								<div className="border-2 border-t-transparent border-red-600 rounded-full w-3 h-3 animate-spin" />
							) : (
								<XCircle className="w-3 h-3" />
							)}
						</Button>
					</>
				)}

				<Button
					size="sm"
					variant="ghost"
					onClick={() => setIsExpanded(!isExpanded)}
					className="border border-gray-200/50 dark:border-gray-600/50 p-0 w-7 h-7"
				>
					<ChevronDown className={`w-3 h-3 transition-all duration-200 ${isExpanded ? "rotate-180" : "rotate-0"}`} />
				</Button>
			</div>
			<CardHeader className="pb-0">
				<div className="pr-20">
					<CardTitle className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-base break-words leading-snug">
						{goal.title}
					</CardTitle>
				</div>
			</CardHeader>

			<CardContent className="py-0">
				{goal.status === "IN_PROGRESS" && progress && pace && (
					<div className="space-y-1.5 pt-2">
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
						{isBehind &&
							(hasActionPlan ? (
								<GoalActionPlanSummary
									obstacle={goal.obstacle}
									actionPlan={goal.actionPlan}
									highlight
								/>
							) : (
								onEdit && (
									<Button
										size="sm"
										variant="link"
										className="px-0 h-auto text-amber-700 dark:text-amber-400 text-xs"
										onClick={() => onEdit(goal)}
									>
										Definir plano de ação
									</Button>
								)
							))}
						{progress.readyToComplete && (
							<div className="flex justify-between items-center gap-2 bg-green-50 dark:bg-green-900/20 px-2 py-1.5 border border-green-200 dark:border-green-800 rounded-md text-green-800 dark:text-green-200 text-xs">
								<span>Todas as etapas concluídas. Concluir a meta?</span>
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

				{/* Conteúdo expandido */}
				{isExpanded && (
					<div className="space-y-4 pt-4 border-gray-100 dark:border-gray-700 border-t max-w-full overflow-hidden">
						{/* Informações básicas */}
						<div className="space-y-3">
							<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
								Informações Básicas
							</div>
							{/* Sempre visível - apenas data de criação */}
							<div className="pt-3">
								<Badge
									className="bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs"
									title="Data de criação"
								>
									<Calendar className="w-3 h-3" />
									{format(goal.createdAt, "dd/MM/yyyy", { locale: ptBR })}
								</Badge>
							</div>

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
						</div>

						{/* Descrição */}
						{goal.description && (
							<div>
								<div className="mb-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
									Descrição
								</div>
								<p className="text-gray-600 dark:text-gray-400 leading-relaxed">
									{goal.description}
								</p>
							</div>
						)}

						{/* Plano de ação: no card fechado só aparece quando a meta está atrasada */}
						{!isBehind && (
							<GoalActionPlanSummary
								obstacle={goal.obstacle}
								actionPlan={goal.actionPlan}
							/>
						)}

						{/* Data da meta */}
						<div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm">
							<Calendar className="w-4 h-4" />
							<span>
								Meta:{" "}
								{format(
									new Date(goal.targetDate),
									"dd 'de' MMMM 'de' yyyy",
									{
										locale: ptBR,
									},
								)}
							</span>
							{isOverdue && (
								<AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400" />
							)}
						</div>

						{/* Status e progresso para metas em andamento */}
						{goal.status === "IN_PROGRESS" && (
							<>
								<div className="text-gray-600 dark:text-gray-400 text-sm">
									{isOverdue ? (
										<span className="font-medium text-red-600 dark:text-red-400">
											Atrasado há {Math.abs(daysUntilTarget)} dias
										</span>
									) : daysUntilTarget > 0 ? (
										<span className="text-blue-600 dark:text-blue-400">
											Faltam {daysUntilTarget} dias
										</span>
									) : (
										<span className="font-medium text-orange-600 dark:text-orange-400">
											Vence hoje!
										</span>
									)}
								</div>
								{progress && (
									<div className="text-gray-500 dark:text-gray-400 text-xs">
										Tempo decorrido do prazo: {progress.timeElapsedPercent}%
										{progress.totalMilestones > 0 &&
											` · previstas até hoje: ${progress.expectedByToday} de ${progress.totalMilestones} etapas`}
									</div>
								)}
							</>
						)}

						{goal.milestones && (
							<GoalMilestoneList
								goalId={goal.id}
								milestones={goal.milestones}
								goalTargetDate={getDateInSaoPaulo(new Date(goal.targetDate))}
								editable={goal.status === "IN_PROGRESS"}
							/>
						)}

						{/* Tags */}
						{goal.tags.length > 0 && (
							<div className="space-y-2">
								<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
									Tags
								</div>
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
							</div>
						)}

						{/* Encerramento */}
						{goal.status !== "IN_PROGRESS" && goal.finishedAt && (
							<div className="space-y-1 text-gray-600 dark:text-gray-400 text-sm">
								<div>
									<strong>Encerrada em:</strong>{" "}
									{format(new Date(goal.finishedAt), "dd/MM/yyyy", { locale: ptBR })}
									{" · "}
									{statusLabels[goal.status]}
								</div>
								{goal.closingNote && (
									<p className="break-words whitespace-pre-line">
										<strong>O que aprendi / o que faltou:</strong> {goal.closingNote}
									</p>
								)}
							</div>
						)}

						{/* Última atualização */}
						<div className="pt-2 border-gray-100 dark:border-gray-700 border-t text-gray-600 dark:text-gray-400 text-sm">
							<strong>Última atualização:</strong>{" "}
							{format(goal.updatedAt, "dd/MM/yyyy 'às' HH:mm", {
								locale: ptBR,
							})}
						</div>
					</div>
				)}
			</CardContent>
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
				onConfirm={() => handleStatusChange("CANCELLED")}
				variant="destructive"
			/>
		</Card>
	);
}
