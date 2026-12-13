"use client";

import { ArrowRight, ShieldAlert } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MAX_LENGTH = 500;

interface GoalActionPlanFieldsProps {
	obstacle: string;
	actionPlan: string;
	onChange: (changes: { obstacle?: string; actionPlan?: string }) => void;
}

/**
 * Campos do plano de ação (WOOP / "se… então…"): o obstáculo mais provável e a
 * reação já decidida para ele. Ambos opcionais.
 */
export function GoalActionPlanFields({
	obstacle,
	actionPlan,
	onChange,
}: GoalActionPlanFieldsProps) {
	const missingPlan =
		obstacle.trim().length > 0 && actionPlan.trim().length === 0;

	return (
		<fieldset className="space-y-2">
			<legend className="font-medium text-sm">Plano de ação</legend>
			<p className="text-muted-foreground text-xs">
				Nomear o obstáculo mais provável e decidir antes como reagir
				aumenta a chance de cumprir a meta.
			</p>
			<div className="space-y-1">
				<Label htmlFor="goal-obstacle" className="font-normal text-xs">
					O que pode te impedir?
				</Label>
				<Textarea
					id="goal-obstacle"
					value={obstacle}
					onChange={(e) => onChange({ obstacle: e.target.value })}
					placeholder="Ex.: chegar cansado do trabalho"
					maxLength={MAX_LENGTH}
					rows={2}
				/>
			</div>
			<div className="space-y-1">
				<Label
					htmlFor="goal-action-plan"
					className="font-normal text-xs"
				>
					Quando isso acontecer, eu vou…
				</Label>
				<Textarea
					id="goal-action-plan"
					value={actionPlan}
					onChange={(e) => onChange({ actionPlan: e.target.value })}
					placeholder="Ex.: quando chegar cansado, corro só 10 minutos"
					maxLength={MAX_LENGTH}
					rows={2}
					aria-describedby={
						missingPlan ? "goal-action-plan-hint" : undefined
					}
				/>
				{missingPlan && (
					<p
						id="goal-action-plan-hint"
						className="text-amber-700 dark:text-amber-400 text-xs"
					>
						Complete com a sua reação: é o plano que faz diferença
						na hora do obstáculo.
					</p>
				)}
			</div>
		</fieldset>
	);
}

interface GoalActionPlanSummaryProps {
	obstacle?: string;
	actionPlan?: string;
	/** Destaque visual, usado como lembrete quando a meta está atrasada. */
	highlight?: boolean;
}

/** "Se [obstáculo] → [plano]". Não renderiza nada se ambos estiverem vazios. */
export function GoalActionPlanSummary({
	obstacle,
	actionPlan,
	highlight = false,
}: GoalActionPlanSummaryProps) {
	const obstacleText = obstacle?.trim();
	const planText = actionPlan?.trim();
	if (!obstacleText && !planText) return null;

	return (
		<div
			className={`space-y-1 rounded-md border px-2 py-1.5 text-xs ${
				highlight
					? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-100"
					: "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-300"
			}`}
		>
			<div className="flex items-center gap-1 font-medium">
				<ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
				{highlight ? "Lembre do seu plano" : "Plano de ação"}
			</div>
			{obstacleText && (
				<p className="break-words">
					<span className="font-medium">Se:</span> {obstacleText}
				</p>
			)}
			{planText && (
				<p className="flex items-start gap-1 break-words">
					<ArrowRight
						className="mt-0.5 w-3 h-3 shrink-0"
						aria-hidden="true"
					/>
					<span>{planText}</span>
				</p>
			)}
		</div>
	);
}
