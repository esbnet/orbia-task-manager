import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Todo } from "@/types";
import { useAuthenticatedApi } from "./use-authenticated-api";
import { useSound } from "./use-sound";
import { taskCountKeys } from "./use-task-counts";

export const todoKeys = {
  all: ["todos"] as const,
  lists: () => [...todoKeys.all, "list"] as const,
  list: (filters: Record<string, unknown>) => [...todoKeys.lists(), filters] as const,
  /** Recorrências interrompidas. Fica sob `all` para recarregar junto com as listas. */
  ended: () => [...todoKeys.all, "ended"] as const,
  details: () => [...todoKeys.all, "detail"] as const,
  detail: (id: string) => [...todoKeys.details(), id] as const,
};

export function useTodos() {
  const { isAuthenticated } = useAuthenticatedApi();

  return useQuery({
    queryKey: todoKeys.lists(),
    queryFn: async (): Promise<Todo[]> => {
      const response = await fetch("/api/todos");
      if (!response.ok) {
        throw new Error("Erro ao buscar todos");
      }
      const data = await response.json();
      return data.todos || [];
    },
    staleTime: 30 * 1000, // 30 segundos
    gcTime: 5 * 60 * 1000, // 5 minutos
    enabled: isAuthenticated,
    refetchOnWindowFocus: true,
  });
}

/** Tarefa com recorrência interrompida, como devolvida por GET /api/todos/ended. */
export interface EndedTodo {
  id: string;
  title: string;
  recurrence: Todo["recurrence"];
  recurrenceInterval?: number;
  /** ISO 8601. */
  endedAt: string;
}

export function useEndedTodos() {
  const { isAuthenticated } = useAuthenticatedApi();

  return useQuery({
    queryKey: todoKeys.ended(),
    queryFn: async (): Promise<EndedTodo[]> => {
      const response = await fetch("/api/todos/ended");
      if (!response.ok) {
        throw new Error("Erro ao buscar tarefas encerradas");
      }
      const data = await response.json();
      return data.todos;
    },
    staleTime: 30 * 1000,
    enabled: isAuthenticated,
  });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();
  const { playCreate } = useSound();
  const { assertAuthenticated } = useAuthenticatedApi();

  return useMutation({
    mutationFn: async (data: Omit<Todo, "id" | "createdAt">): Promise<Todo> => {
      assertAuthenticated();
      const response = await fetch("/api/todos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error("Erro ao criar todo");
      }

      const result = await response.json();
      return result.todo;
    },
    onSuccess: () => {
      playCreate();
      queryClient.invalidateQueries({ queryKey: todoKeys.all });
      // Invalidate cache de contagens de tarefas
      queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
      // Invalidate tarefas do dia para atualizar coração
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
    },
  });
}

export function useUpdateTodo() {
  const queryClient = useQueryClient();
  const { playUpdate } = useSound();
  const { assertAuthenticated } = useAuthenticatedApi();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Todo> }): Promise<Todo> => {
      assertAuthenticated();
      const response = await fetch("/api/todos", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...data, id }),
      });

      if (!response.ok) {
        throw new Error("Erro ao atualizar todo");
      }

      const result = await response.json();
      return result.todo;
    },
    onSuccess: (data, { id }) => {
      playUpdate();
      queryClient.setQueryData(todoKeys.detail(id), data);
      queryClient.invalidateQueries({ queryKey: todoKeys.all });
      // Invalidate cache de contagens de tarefas
      queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
      // Invalidate cache de tarefas de hoje
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
      // Invalidate cache do gráfico de evolução semanal
      queryClient.invalidateQueries({ queryKey: ["weekly-evolution"] });
    },
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  const { playDelete } = useSound();
  const { assertAuthenticated } = useAuthenticatedApi();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      assertAuthenticated();
      const response = await fetch(`/api/todos?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Erro ao deletar todo");
      }
    },
    onSuccess: (_, id) => {
      playDelete();
      queryClient.removeQueries({ queryKey: todoKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: todoKeys.lists() });
      // Invalidate cache de contagens de tarefas
      queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
      // Invalidate tarefas do dia para atualizar coração
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
    },
  });
}

export function useCompleteTodo() {
  const queryClient = useQueryClient();
  const { playComplete } = useSound();
  const { assertAuthenticated } = useAuthenticatedApi();

  return useMutation({
    mutationFn: async (id: string): Promise<Todo> => {
      assertAuthenticated();
      const response = await fetch(`/api/todos/${id}/complete`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Erro ao completar todo");
      }

      const result = await response.json();
      return result.todo;
    },
    onSuccess: () => {
      playComplete();
      queryClient.invalidateQueries({ queryKey: todoKeys.all });
      // Invalidate cache de contagens de tarefas
      queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
      // Invalidate tarefas do dia para atualizar coração
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
      // Invalidate cache do gráfico de evolução semanal
      queryClient.invalidateQueries({ queryKey: ["weekly-evolution"] });
    },
  });
}

export function useCompletePontualTodo() {
  const queryClient = useQueryClient();
  const { playComplete } = useSound();
  const { assertAuthenticated } = useAuthenticatedApi();

  return useMutation({
    mutationFn: async (id: string): Promise<Todo> => {
      assertAuthenticated();
      const response = await fetch(`/api/todos/${id}/complete-pontual`, {
        method: "POST",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Erro ao completar tarefa pontual");
      }

      const result = await response.json();
      return result.todo;
    },
    onSuccess: (data, variables) => {
      playComplete();
      // Atualizar o cache específico da tarefa
      queryClient.setQueryData(todoKeys.detail(variables), data);
      queryClient.invalidateQueries({ queryKey: todoKeys.all });
      // Invalidate cache de contagens de tarefas
      queryClient.invalidateQueries({ queryKey: taskCountKeys.counts() });
      // Invalidate tarefas do dia para atualizar coração
      queryClient.invalidateQueries({ queryKey: ["today-tasks"] });
      // Invalidate cache do gráfico de evolução semanal
      queryClient.invalidateQueries({ queryKey: ["weekly-evolution"] });
    },
  });
}
