import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCreateTodo, useDeleteTodo, useTodos } from "@/hooks/use-todos";
import { diffDaysBetweenIsoDates, getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { getTodoNextOccurrenceIso, isTodoPendingForToday } from "@/lib/todo-recurrence";
import { compareTodosBySchedule } from "@/lib/todo-schedule";
import type { Todo, TodoDifficulty } from "@/types/todo";
import { CalendarClock, Info, ListChecks, Plus, SquareCheckBig } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useState } from "react";
import { toast } from "sonner";
import { EndedTodosDialog } from "./ended-todos-dialog";
import { TodoCard } from "./todo-card";
import { TodoForm } from "./todo-form";

const defaultTodo: Todo = {
	id: "",
	userId: "",
	title: "",
	observations: "",
	tasks: [],
	tags: [],
	difficulty: "Fácil" as TodoDifficulty,
	startDate: new Date(),
	createdAt: new Date(),
	recurrence: "none" as const,
	todoType: { isPontual: () => true, isRecorrente: () => false } as any,
};

/** "amanhã" ou "em 18/12", a partir de datas YYYY-MM-DD. */
function formatUpcomingDate(isoDate: string, todayIso: string): string {
	if (diffDaysBetweenIsoDates(todayIso, isoDate) === 1) return "amanhã";
	const [, month, day] = isoDate.split("-");
	return `em ${day}/${month}`;
}

export const TodoColumn = () => {
	const { data: todos = [], isLoading } = useTodos();
	const createTodoMutation = useCreateTodo();
	const deleteTodoMutation = useDeleteTodo();

	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editingTodo, setEditingTodo] = useState<any>(null);
	const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
	const [todoToDelete, setTodoToDelete] = useState<any>(null);


	const shouldShowTodo = (todo: any): boolean => isTodoPendingForToday(todo);

	// Com horário primeiro, em ordem cronológica; sem horário depois, na ordem manual.
	const inProgressTodos = todos.filter(shouldShowTodo).sort(compareTodosBySchedule);

	// Quando nada está pendente hoje, o estado vazio diz o que existe fora do dia.
	const todayIso = getTodayDateInSaoPaulo();
	const completedTodayCount = todos.filter((todo) => todo.lastCompletedDate === todayIso).length;
	const upcomingTodos = todos
		.map((todo) => ({ todo, nextIso: getTodoNextOccurrenceIso(todo, todayIso) }))
		.filter((item): item is { todo: Todo; nextIso: string } => item.nextIso !== null)
		.sort((a, b) => a.nextIso.localeCompare(b.nextIso));
	const nextUpcoming = upcomingTodos[0];

	// Funções de controle do formulário
	const openEditForm = (todo: any) => {
		setEditingTodo(todo);
		setIsFormOpen(true);
	};

	const closeForm = () => {
		setIsFormOpen(false);
		setEditingTodo(null);
	};

	// Criar novo todo
	const handleCreateTodo = async (todoData: Omit<any, "id" | "createdAt">) => {
		try {
			await createTodoMutation.mutateAsync(todoData);
			toast.success(`Todo "${todoData.title}" criado com sucesso!`);
			setIsFormOpen(false);
		} catch (error) {
			toast.error("Erro ao criar todo. Tente novamente.");
		}
	};

	// Editar todo existente
	const handleEditTodo = async (todoData: Omit<any, "id" | "createdAt">) => {
		// TODO: Implementar edição quando useUpdateTodo estiver funcionando
		toast.success(`Todo "${todoData.title}" - edição será implementada em breve!`);
		setIsFormOpen(false);
		setEditingTodo(null);
	};

	// Deletar todo
	const handleDeleteTodo = (id: string) => {
		const todo = inProgressTodos.find(t => t.id === id);
		if (todo) {
			setTodoToDelete(todo);
			setIsDeleteDialogOpen(true);
		}
	};



	const confirmDeleteTodo = async () => {
		if (todoToDelete) {
			try {
				await deleteTodoMutation.mutateAsync(todoToDelete.id);
				toast.success(`Todo "${todoToDelete.title}" removido com sucesso!`);
				setIsDeleteDialogOpen(false);
				setTodoToDelete(null);
			} catch (error) {
				toast.error("Erro ao remover todo. Tente novamente.");
			}
		}
	};

	return (
		<div className="flex flex-col gap-4 bg-gradient-to-br from-blue-50/30 dark:from-blue-950/20 to-sky-50/30 dark:to-sky-950/20 p-4 border border-blue-100/50 dark:border-blue-800/30 rounded-xl">
			<Card className="bg-gradient-to-r from-blue-50 dark:from-blue-900/50 to-sky-50 dark:to-sky-900/50 border-blue-200 dark:border-blue-700">
				<CardHeader className="pb-3">
					<div className="flex flex-wrap justify-between items-center gap-2">
						<div className="flex items-center gap-2">
							<ListChecks className="w-6 h-6 text-blue-600 dark:text-blue-400" />
							<CardTitle className="font-bold text-blue-900 dark:text-blue-100 text-xl">
								Tarefa
							</CardTitle>
						</div>
						<div className="flex flex-wrap justify-end items-center gap-2 ml-auto">
							<EndedTodosDialog />
							<Button
								onClick={() => setIsFormOpen(true)}
								size="sm"
								className="bg-blue-600 hover:bg-blue-700 text-white"
							>
								<Plus className="mr-1 w-4 h-4" />
								Nova Tarefa
							</Button>
						</div>
					</div>
				</CardHeader>
				<CardContent className="pt-0">
					<div className="flex justify-between items-center gap-4 text-blue-700 dark:text-blue-300 text-sm">
						<div className="flex items-center gap-1">
							<span>{inProgressTodos.length} para hoje</span>
						</div>
						<Tooltip>
							<TooltipTrigger asChild>
								<Info className="w-4 h-4 text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-200 transition-colors cursor-help" />
							</TooltipTrigger>
							<TooltipContent side="bottom" align="end" className="max-w-xs">
								<h1><SquareCheckBig className="inline-block mr-1 w-3 h-3" />Foco: produtividade</h1>
								<p>Tarefas pontuais que precisam ser realizadas uma vez ou em datas específicas. Ideal para atividades únicas ou projetos com prazo definido.</p>
							</TooltipContent>
						</Tooltip>

					</div>
				</CardContent>
			</Card>

			{/* Loading State */}
			{isLoading && (
				<Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900">
					<CardContent className="py-8 text-center">
						<div className="mx-auto mb-3 border-4 border-blue-600 dark:border-blue-400 border-t-transparent dark:border-t-transparent rounded-full w-8 h-8 animate-spin"></div>
						<p className="text-blue-600 dark:text-blue-300">Carregando tarefa...</p>
					</CardContent>
				</Card>
			)}

			<div className="space-y-4">
				{inProgressTodos.length > 0 ? (
					<div className="grid grid-cols-3 min-[480px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 justify-items-center items-start gap-x-2 gap-y-6 px-1 pt-3 pb-2">
						{inProgressTodos.map((todo) => (
							<TodoCard
								key={todo.id}
								todo={{
									...todo,
									todoType: {
										isPontual: () => todo.todoType === "pontual",
										isRecorrente: () => todo.todoType === "recorrente"
									} as any
								} as any}
								onEdit={openEditForm}
								onDelete={handleDeleteTodo}
							/>
						))}
					</div>
				) : (
					!isLoading &&
					(todos.length === 0 ? (
						<Card className="bg-muted/40 border-border border-dashed">
							<CardContent className="py-8 text-center">
								<ListChecks className="mx-auto mb-3 w-12 h-12 text-muted-foreground/60" />
								<h3 className="mb-2 font-medium text-foreground/80 text-lg">
									Nenhuma tarefa cadastrada
								</h3>
								<p className="mb-4 text-muted-foreground">
									Comece criando sua primeira tarefa para organizar
									seu dia
								</p>
								<Button
									onClick={() => setIsFormOpen(true)}
									className="bg-blue-600 hover:bg-blue-700 text-white"
								>
									<Plus className="mr-2 w-4 h-4" />
									Criar Primeira Tarefa
								</Button>
							</CardContent>
						</Card>
					) : (
						<Card className="bg-muted/40 border-border border-dashed">
							<CardContent className="py-8 text-center">
								<SquareCheckBig className="mx-auto mb-3 w-12 h-12 text-muted-foreground/60" />
								<h3 className="mb-2 font-medium text-foreground/80 text-lg">
									Nenhuma tarefa pendente para hoje
								</h3>
								{completedTodayCount > 0 && (
									<p className="text-muted-foreground">
										{completedTodayCount === 1
											? "1 tarefa concluída hoje."
											: `${completedTodayCount} tarefas concluídas hoje.`}
									</p>
								)}
								{nextUpcoming && (
									<p className="flex justify-center items-center gap-1.5 mt-1 text-muted-foreground">
										<CalendarClock className="w-4 h-4 shrink-0" />
										<span>
											Próxima: <strong className="font-medium text-foreground/80">{nextUpcoming.todo.title}</strong>{" "}
											{formatUpcomingDate(nextUpcoming.nextIso, todayIso)}
											{upcomingTodos.length > 1 &&
												` (+${upcomingTodos.length - 1} agendada${upcomingTodos.length > 2 ? "s" : ""})`}
										</span>
									</p>
								)}
								<Button
									onClick={() => setIsFormOpen(true)}
									variant="outline"
									className="mt-4"
								>
									<Plus className="mr-2 w-4 h-4" />
									Nova Tarefa
								</Button>
							</CardContent>
						</Card>
					))
				)}
			</div>

			{/* Todo Form Modal */}
			<TodoForm
				todo={editingTodo || defaultTodo}
				onSubmit={editingTodo ? handleEditTodo : handleCreateTodo}
				onCancel={closeForm}
				open={isFormOpen}
			/>

			{/* Delete Confirmation Dialog */}
			<ConfirmationDialog
				open={isDeleteDialogOpen}
				onOpenChange={setIsDeleteDialogOpen}
				onConfirm={confirmDeleteTodo}
				title="Remover Todo"
				description={`Tem certeza que deseja remover o todo "${todoToDelete?.title}"? Esta ação não pode ser desfeita.`}
				confirmText="Remover"
				cancelText="Cancelar"
			/>
		</div>
	);
};
