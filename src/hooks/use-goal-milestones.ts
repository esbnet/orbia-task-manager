import { useMutation, useQueryClient } from "@tanstack/react-query";

import { playAppSound } from "@/lib/sounds";
import type { GoalMilestone } from "@/types";
import { toast } from "sonner";
import { goalKeys } from "./use-goals";

/**
 * Mutations das etapas de uma meta. As etapas chegam junto com a listagem de
 * metas (com o progresso calculado), então cada mutation recarrega as metas.
 */

async function sendMilestoneRequest(
	url: string,
	method: "POST" | "PATCH" | "DELETE",
	fallbackMessage: string,
	body?: unknown,
): Promise<Response> {
	const response = await fetch(url, {
		method,
		headers:
			body === undefined
				? undefined
				: { "Content-Type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	if (!response.ok) {
		const data = await response.json().catch(() => null);
		throw new Error(data?.error || fallbackMessage);
	}
	return response;
}

const milestonesUrl = (goalId: string) =>
	`/api/goals/${encodeURIComponent(goalId)}/milestones`;
const milestoneUrl = (goalId: string, milestoneId: string) =>
	`${milestonesUrl(goalId)}/${encodeURIComponent(milestoneId)}`;

/** Data de calendário (AAAA-MM-DD), como a API espera. */
export type MilestoneDate = string;

function useRefreshGoals() {
	const queryClient = useQueryClient();
	return () => queryClient.invalidateQueries({ queryKey: goalKeys.all });
}

export function useCreateMilestone() {
	const refreshGoals = useRefreshGoals();
	return useMutation({
		mutationFn: async (input: {
			goalId: string;
			title: string;
			targetDate?: MilestoneDate;
		}): Promise<GoalMilestone> => {
			const response = await sendMilestoneRequest(
				milestonesUrl(input.goalId),
				"POST",
				"Erro ao criar etapa",
				{ title: input.title, targetDate: input.targetDate },
			);
			const data = await response.json();
			return data.milestone;
		},
		retry: false,
		onSuccess: () => {
			void playAppSound("create");
			return refreshGoals();
		},
		onError: (error) => toast.error(error.message),
	});
}

export function useUpdateMilestone() {
	const refreshGoals = useRefreshGoals();
	return useMutation({
		mutationFn: async ({
			goalId,
			milestoneId,
			...changes
		}: {
			goalId: string;
			milestoneId: string;
			title?: string;
			targetDate?: MilestoneDate;
			completed?: boolean;
		}): Promise<GoalMilestone> => {
			const response = await sendMilestoneRequest(
				milestoneUrl(goalId, milestoneId),
				"PATCH",
				"Erro ao atualizar etapa",
				changes,
			);
			const data = await response.json();
			return data.milestone;
		},
		retry: false,
		onSuccess: () => {
			void playAppSound("update");
			return refreshGoals();
		},
		onError: async (error) => {
			toast.error(error.message);
			await refreshGoals();
		},
	});
}

export function useDeleteMilestone() {
	const refreshGoals = useRefreshGoals();
	return useMutation({
		mutationFn: async ({
			goalId,
			milestoneId,
		}: { goalId: string; milestoneId: string }) => {
			await sendMilestoneRequest(
				milestoneUrl(goalId, milestoneId),
				"DELETE",
				"Erro ao excluir etapa",
			);
		},
		retry: false,
		onSuccess: () => {
			void playAppSound("delete");
			return refreshGoals();
		},
		onError: (error) => toast.error(error.message),
	});
}

export function useReorderMilestones() {
	const refreshGoals = useRefreshGoals();
	return useMutation({
		mutationFn: async ({
			goalId,
			ids,
		}: { goalId: string; ids: string[] }) => {
			await sendMilestoneRequest(
				`${milestonesUrl(goalId)}/reorder`,
				"PATCH",
				"Erro ao reordenar etapas",
				{ ids },
			);
		},
		retry: false,
		onSuccess: () => refreshGoals(),
		onError: async (error) => {
			toast.error(error.message);
			await refreshGoals();
		},
	});
}
