"use client";

import {
	ArrowDown,
	ArrowUp,
	Check,
	Pencil,
	Plus,
	Trash2,
	X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
	useCreateMilestone,
	useDeleteMilestone,
	useReorderMilestones,
	useUpdateMilestone,
} from "@/hooks/use-goal-milestones";
import { getDateInSaoPaulo, getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { playAppSound } from "@/lib/sounds";
import type { GoalMilestone } from "@/types";

interface GoalMilestoneListProps {
	goalId: string;
	milestones: GoalMilestone[];
	/** Prazo da meta (AAAA-MM-DD): limite sugerido para as datas. */
	goalTargetDate: string;
	/** Só metas em andamento podem ter etapas alteradas. */
	editable: boolean;
}

const toCalendarDate = (date: Date | string) =>
	getDateInSaoPaulo(new Date(date));

/** AAAA-MM-DD → DD/MM/AAAA, sem passar por Date (evita deslocamento de fuso). */
const formatCalendarDate = (date: string) =>
	date.split("-").reverse().join("/");

export function GoalMilestoneList({
	goalId,
	milestones,
	goalTargetDate,
	editable,
}: GoalMilestoneListProps) {
	const createMilestone = useCreateMilestone();
	const updateMilestone = useUpdateMilestone();
	const deleteMilestone = useDeleteMilestone();
	const reorderMilestones = useReorderMilestones();

	const [newTitle, setNewTitle] = useState("");
	const [newDate, setNewDate] = useState("");
	const [editingId, setEditingId] = useState<string | null>(null);
	const [editTitle, setEditTitle] = useState("");
	const [editDate, setEditDate] = useState("");

	const today = getTodayDateInSaoPaulo();
	const isBusy =
		createMilestone.isPending ||
		updateMilestone.isPending ||
		deleteMilestone.isPending ||
		reorderMilestones.isPending;

	const handleAdd = (event: React.FormEvent) => {
		event.preventDefault();
		const title = newTitle.trim();
		if (!title || isBusy) return;
		createMilestone.mutate(
			{ goalId, title, targetDate: newDate || undefined },
			{
				onSuccess: () => {
					setNewTitle("");
					setNewDate("");
				},
			},
		);
	};

	const startEditing = (milestone: GoalMilestone) => {
		setEditingId(milestone.id);
		setEditTitle(milestone.title);
		setEditDate(toCalendarDate(milestone.targetDate));
	};

	const saveEditing = (milestone: GoalMilestone) => {
		const title = editTitle.trim();
		if (!title || isBusy) return;
		updateMilestone.mutate(
			{
				goalId,
				milestoneId: milestone.id,
				title,
				targetDate: editDate || undefined,
			},
			{ onSuccess: () => setEditingId(null) },
		);
	};

	const move = (index: number, offset: -1 | 1) => {
		const ids = milestones.map((m) => m.id);
		const target = index + offset;
		if (target < 0 || target >= ids.length || isBusy) return;
		[ids[index], ids[target]] = [ids[target], ids[index]];
		reorderMilestones.mutate({ goalId, ids });
	};

	return (
		<div className="space-y-2">
			<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
				Etapas
			</div>

			{milestones.length === 0 && (
				<p className="text-muted-foreground text-xs">
					Sem etapas, não há como medir o avanço. Divida a meta em
					entregas com data.
				</p>
			)}

			<ul className="space-y-1">
				{milestones.map((milestone, index) => {
					const date = toCalendarDate(milestone.targetDate);
					const isOverdue = !milestone.completed && date < today;

					if (editingId === milestone.id) {
						return (
							<li
								key={milestone.id}
								className="flex items-center gap-1"
							>
								<Input
									aria-label="Título da etapa"
									value={editTitle}
									onChange={(e) =>
										setEditTitle(e.target.value)
									}
									maxLength={200}
									className="h-8 text-sm"
								/>
								<Input
									type="date"
									aria-label="Data da etapa"
									value={editDate}
									max={goalTargetDate}
									onChange={(e) =>
										setEditDate(e.target.value)
									}
									className="w-36 h-8 text-sm shrink-0"
								/>
								<Button
									size="icon"
									variant="ghost"
									className="w-7 h-7"
									title="Salvar etapa"
									aria-label="Salvar etapa"
									disabled={isBusy || !editTitle.trim()}
									onClick={() => saveEditing(milestone)}
								>
									<Check className="w-3 h-3" />
								</Button>
								<Button
									size="icon"
									variant="ghost"
									className="w-7 h-7"
									title="Cancelar edição"
									aria-label="Cancelar edição"
									onClick={() => {
										void playAppSound("cancel");
										setEditingId(null);
									}}
								>
									<X className="w-3 h-3" />
								</Button>
							</li>
						);
					}

					return (
						<li
							key={milestone.id}
							className="group flex items-center gap-2"
						>
							<Checkbox
								id={`milestone-${milestone.id}`}
								checked={milestone.completed}
								disabled={!editable || isBusy}
								onCheckedChange={(checked) =>
									updateMilestone.mutate({
										goalId,
										milestoneId: milestone.id,
										completed: checked === true,
									})
								}
							/>
							<label
								htmlFor={`milestone-${milestone.id}`}
								className={`flex-1 text-sm break-words ${milestone.completed ? "line-through text-muted-foreground" : "text-gray-700 dark:text-gray-300"}`}
							>
								{milestone.title}
							</label>
							<span
								className={`text-xs shrink-0 ${isOverdue ? "font-medium text-red-600 dark:text-red-400" : "text-muted-foreground"}`}
								title={
									isOverdue
										? "Etapa atrasada"
										: "Data prevista"
								}
							>
								{formatCalendarDate(date)}
							</span>
							{editable && (
								<div className="flex items-center opacity-60 group-hover:opacity-100 group-focus-within:opacity-100">
									<Button
										size="icon"
										variant="ghost"
										className="w-6 h-6"
										title="Mover para cima"
										aria-label={`Mover "${milestone.title}" para cima`}
										disabled={index === 0 || isBusy}
										onClick={() => move(index, -1)}
									>
										<ArrowUp className="w-3 h-3" />
									</Button>
									<Button
										size="icon"
										variant="ghost"
										className="w-6 h-6"
										title="Mover para baixo"
										aria-label={`Mover "${milestone.title}" para baixo`}
										disabled={
											index === milestones.length - 1 ||
											isBusy
										}
										onClick={() => move(index, 1)}
									>
										<ArrowDown className="w-3 h-3" />
									</Button>
									<Button
										size="icon"
										variant="ghost"
										className="w-6 h-6"
										title="Editar etapa"
										aria-label={`Editar "${milestone.title}"`}
										disabled={isBusy}
										onClick={() => startEditing(milestone)}
									>
										<Pencil className="w-3 h-3" />
									</Button>
									<Button
										size="icon"
										variant="ghost"
										className="w-6 h-6 text-red-600"
										title="Excluir etapa"
										aria-label={`Excluir "${milestone.title}"`}
										disabled={isBusy}
										onClick={() =>
											deleteMilestone.mutate({
												goalId,
												milestoneId: milestone.id,
											})
										}
									>
										<Trash2 className="w-3 h-3" />
									</Button>
								</div>
							)}
						</li>
					);
				})}
			</ul>

			{editable && (
				<form onSubmit={handleAdd} className="flex items-center gap-1">
					<Input
						aria-label="Nova etapa"
						placeholder="Nova etapa"
						value={newTitle}
						onChange={(e) => setNewTitle(e.target.value)}
						maxLength={200}
						className="h-8 text-sm"
					/>
					<Input
						type="date"
						aria-label="Data da nova etapa"
						title="Sem data, vale o prazo da meta"
						value={newDate}
						max={goalTargetDate}
						onChange={(e) => setNewDate(e.target.value)}
						className="w-36 h-8 text-sm shrink-0"
					/>
					<Button
						type="submit"
						size="icon"
						variant="outline"
						className="w-8 h-8 shrink-0"
						title="Adicionar etapa"
						aria-label="Adicionar etapa"
						disabled={!newTitle.trim() || isBusy}
					>
						<Plus className="w-3 h-3" />
					</Button>
				</form>
			)}
		</div>
	);
}
