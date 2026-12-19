"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger
} from "@/components/ui/tooltip";
import { AlertTriangle, Info, Plus, Target, TargetIcon, TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useGoals } from "@/contexts/goal-context";
import type { Goal } from "@/domain/entities/goal";
import { paceSortOrder } from "@/lib/goal-progress-display";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { GoalCard } from "./goal-card";
import { GoalForm } from "./goal-form";

/** "Você tem 2 metas encerradas, 1 delas concluída." */
function describeClosedGoals(completed: number, closed: number): string {
	const total = closed === 1 ? "1 meta encerrada" : `${closed} metas encerradas`;
	if (completed === 0) return `Você tem ${total}.`;
	if (completed === closed) {
		return closed === 1 ? "Você tem 1 meta concluída." : `Você tem ${closed} metas concluídas.`;
	}
	return `Você tem ${total}, ${completed} delas concluída${completed > 1 ? "s" : ""}.`;
}

export function GoalColumn() {
	const { goals, loading, error, createGoal, updateGoal, deleteGoal, finishGoal } = useGoals();
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const queryClient = useQueryClient();

	const inProgressGoals = goals.filter(
		(goal) => goal.status === "IN_PROGRESS",
	);
	const completedGoals = goals.filter((goal) => goal.status === "COMPLETED");
	// Metas encerradas sem sucesso ou canceladas continuam cadastradas.
	const closedGoalsCount = goals.length - inProgressGoals.length;
	const overdueGoals = goals.filter(
		(goal) => goal.status === "IN_PROGRESS" && new Date(goal.targetDate) < new Date(),
	);

	const handleCreateGoal = async (goalData: {
		title: string;
		description: string;
		targetDate: Date;
		priority: Goal["priority"];
		tags: string[];
		attachedTasks?: Array<{ taskId: string; taskType: "habit" | "todo" }>;
		obstacle?: string;
		actionPlan?: string;
		milestones?: Array<{ title: string; targetDate?: string }>;
	}) => {
		setIsSaving(true);
		try {
			await createGoal(goalData);
			setIsFormOpen(false);
			setEditingGoal(null);
		} catch (error) {
		} finally {
			setIsSaving(false);
		}
	};

	const handleEditGoal = async (goalData: {
		title: string;
		description: string;
		targetDate: Date;
		priority: Goal["priority"];
		tags: string[];
		attachedTasks?: Array<{ taskId: string; taskType: "habit" | "todo" }>;
		obstacle?: string;
		actionPlan?: string;
	}) => {
		if (editingGoal) {
			setIsSaving(true);
			try {
				// Para edição, precisamos converter GoalFormData para Partial<Goal>
				const updateData: Partial<Goal> = {
					title: goalData.title,
					description: goalData.description,
					targetDate: goalData.targetDate,
					priority: goalData.priority,
					tags: goalData.tags,
					obstacle: goalData.obstacle,
					actionPlan: goalData.actionPlan,
				};

				await updateGoal(editingGoal.id, updateData);

				// Se houver tarefas anexadas, atualizar separadamente
				if (goalData.attachedTasks && goalData.attachedTasks.length > 0) {
					try {
						// TODO: Implementar mutation para attached tasks quando disponível
						// Por enquanto, apenas invalidar o cache das tarefas anexadas
						queryClient.invalidateQueries({ queryKey: ["attached-tasks", editingGoal.id] });
					} catch (error) {
					}
				}

				setEditingGoal(null);
				setIsFormOpen(false);
			} catch (error) {
			} finally {
				setIsSaving(false);
			}
		}
	};
	const handleDeleteGoal = async (goalId: string) => {
		await deleteGoal(goalId);
	};

	const handleStatusChange = async (
		goalId: string,
		status: Goal["status"],
	) => {
		const goal = goals.find((g) => g.id === goalId);
		if (goal) {
			await updateGoal(goalId, { status });
		}
	};

	const openEditForm = (goal: Goal) => {
		setEditingGoal(goal);
		setIsFormOpen(true);
	};
	const closeForm = () => {
		setIsFormOpen(false);
		setEditingGoal(null);
		setIsSaving(false);
	};

	return (
		<div className="flex flex-col gap-4 bg-gradient-to-br from-purple-50/30 dark:from-purple-950/20 to-indigo-50/30 dark:to-indigo-950/20 p-4 border border-purple-100/50 dark:border-purple-800/30 rounded-xl">
			{/* Header */}
			<Card className="bg-gradient-to-r from-purple-50 dark:from-purple-900/50 to-blue-50 dark:to-blue-900/50 border-purple-200 dark:border-purple-700">
				<CardHeader className="pb-3">
					<div className="flex justify-between items-center">
						<div className="flex items-center gap-2">
							<Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
							<CardTitle className="font-bold text-purple-900 dark:text-purple-100 text-xl">
								Metas
							</CardTitle>
						</div>
						<div className="flex items-center gap-2">
							<Button
								onClick={() => {
									setEditingGoal(null);
									setIsFormOpen(true);
								}}
								size="sm"
								className="bg-purple-600 hover:bg-purple-700 text-white"
							>
								<Plus className="mr-1 w-4 h-4" />
								Nova Meta
							</Button>
						</div>
					</div>
				</CardHeader>
				<CardContent className="pt-0">
					<div className="flex justify-between items-center gap-4 text-purple-700 dark:text-purple-300 text-sm">
						<div className="flex items-center gap-1">
							<TrendingUp className="w-4 h-4" />
							<span>{inProgressGoals.length} em andamento</span>
						</div>
						<div className="flex items-center gap-1">
							<AlertTriangle className="w-4 h-4" />
							<span>{overdueGoals.length} atrasadas</span>
						</div>
						<Tooltip>
							<TooltipTrigger asChild>
								<Info className="w-4 h-4 text-purple-500 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-200 transition-colors cursor-help" />
							</TooltipTrigger>
							<TooltipContent side="bottom" align="end" className="max-w-xs">
								<h1><TargetIcon className="inline-block mr-1 w-3 h-3" />Foco: objetivo</h1>
								<p>Objetivos de longo prazo com data específica para conclusão. São projetos maiores que requerem planejamento, acompanhamento e podem estar associados a hábitos, tarefas diárias ou tarefa.</p>
							</TooltipContent>
						</Tooltip>

					</div>
				</CardContent>
			</Card>

			{/* Loading State */}
			{loading && (
				<Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
					<CardContent className="py-8 text-center">
						<div className="mx-auto mb-3 border-4 border-blue-600 dark:border-blue-400 border-t-transparent dark:border-t-transparent rounded-full w-8 h-8 animate-spin"></div>
						<p className="text-blue-600 dark:text-blue-300">Carregando metas...</p>
					</CardContent>
				</Card>
			)}

			{/* Error State */}
			{error && (
				<Card className="bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900">
					<CardContent className="py-8 text-center">
						<AlertTriangle className="mx-auto mb-3 w-8 h-8 text-red-500 dark:text-red-400" />
						<p className="text-red-600 dark:text-red-400">Erro ao carregar metas: {error}</p>
					</CardContent>
				</Card>
			)}

			{/* Goals List */}
			{!loading && !error && (
				<div className="space-y-4">
					{overdueGoals.length > 0 && (
						<div>
							<h3 className="flex items-center gap-1 mb-2 font-semibold text-red-600 dark:text-red-400 text-sm">
								<AlertTriangle className="w-4 h-4" />
								Metas Atrasadas
							</h3>
							<div className="grid grid-cols-3 min-[480px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 justify-items-center items-start gap-x-2 gap-y-6 px-1 pt-3 pb-2">
								{overdueGoals.map((goal) => (
									<GoalCard
										key={goal.id}
										goal={goal}
										onEdit={openEditForm}
										onDelete={handleDeleteGoal}
										onStatusChange={handleStatusChange}
										onFinish={finishGoal}
									/>
								))}
							</div>
						</div>
					)}

					{inProgressGoals.length > 0 && (
						<div>
							{/* <h3 className="flex items-center gap-1 mb-2 font-semibold text-blue-600 dark:text-blue-400 text-sm">
								<Target className="w-4 h-4" />
								Em Andamento
							</h3> */}
							<div className="grid grid-cols-3 min-[480px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 justify-items-center items-start gap-x-2 gap-y-6 px-1 pt-3 pb-2">
								{inProgressGoals
									.filter((goal) => new Date(goal.targetDate) >= new Date())
									.sort(
										(a, b) =>
											(a.progress ? paceSortOrder[a.progress.pace] : 99) -
											(b.progress ? paceSortOrder[b.progress.pace] : 99),
									)
									.map((goal) => (
										<GoalCard
											key={goal.id}
											goal={goal}
											onEdit={openEditForm}
											onStatusChange={handleStatusChange}
										onFinish={finishGoal}
										/>
									))}
							</div>
						</div>
					)}

					{/* Mostrar card de "nenhuma meta" quando não há metas ativas (em andamento ou atrasadas) */}
					{(inProgressGoals.length === 0 && overdueGoals.length === 0) && (
						<Card className="bg-muted/40 border-border border-dashed">
							<CardContent className="py-8 text-center">
								<Target className="mx-auto mb-3 w-12 h-12 text-muted-foreground/60" />
								{closedGoalsCount > 0 ? (
									<>
										<h3 className="mb-2 font-medium text-foreground/80 text-lg">
											Nenhuma meta em andamento
										</h3>
										<p className="mb-4 text-muted-foreground">
											{describeClosedGoals(completedGoals.length, closedGoalsCount)}
										</p>
									</>
								) : (
									<>
										<h3 className="mb-2 font-medium text-foreground/80 text-lg">
											Nenhuma meta definida
										</h3>
										<p className="mb-4 text-muted-foreground">
											Comece criando sua primeira meta para organizar
											seus objetivos
										</p>
									</>
								)}
								<Button
									onClick={() => {
										setEditingGoal(null);
										setIsFormOpen(true);
									}}
									className="bg-purple-600 hover:bg-purple-700 text-white"
								>
									<Plus className="mr-2 w-4 h-4" />
									{closedGoalsCount > 0 ? "Nova Meta" : "Criar Primeira Meta"}
								</Button>
							</CardContent>
						</Card>
					)}
				</div>
			)}

			{/* Goal Form Modal */}
			<GoalForm
				goal={editingGoal}
				onSubmit={editingGoal ? handleEditGoal : handleCreateGoal}
				onCancel={closeForm}
				open={isFormOpen}
				isLoading={isSaving}
			/>
		</div>
	);
}
