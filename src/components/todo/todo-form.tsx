"use client";

import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useDeleteTodo, useUpdateTodo } from "@/hooks/use-todos";
import type { TodoDifficulty, TodoRecurrence } from "@/types/todo";
import { format, setDefaultOptions } from "date-fns";
import { CalendarIcon, SaveIcon, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTags } from "@/hooks/use-tags";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import type { Todo } from "../../types";
import { MultiSelect } from "../ui/multi-select";
import { TodoCard } from "./todo-card";
import { TodoPlanningFields } from "./todo-planning-fields";
import { TodoSubtaskList } from "./todo-subtask-list";

setDefaultOptions({ locale: ptBR });

interface TodoFormProps {
	todo: Todo;
	onSubmit?: (todo: Omit<Todo, "id" | "createdAt">) => Promise<void>;
	onCancel?: () => void;
	open?: boolean;
}

export function TodoForm({
	todo,
	onSubmit,
	onCancel,
	open = false,
}: TodoFormProps) {
	const updateTodoMutation = useUpdateTodo();
	const deleteTodoMutation = useDeleteTodo();
	const { tagOptions } = useTags();

	const [title, setTitle] = useState(todo.title || "");
	const [observations, setObservations] = useState(todo.observations || "");
	const [difficulty, setDifficult] = useState<TodoDifficulty>(
		todo.difficulty || "Fácil",
	);
	const [startDate, setStartDate] = useState(todo.startDate || new Date());
	const [tags, setTags] = useState<string[]>(todo.tags || []);
	const [recurrence, setRecurrence] = useState<TodoRecurrence>(
		todo.recurrence || "none",
	);
	const [recurrenceInterval, setRecurrenceInterval] = useState<number | undefined>(
		todo.recurrenceInterval || undefined,
	);
	const [todoType, setTodoType] = useState(todo.todoType || "pontual");
	const [dueDate, setDueDate] = useState(todo.dueDate ?? "");
	const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(
		todo.estimatedMinutes ?? undefined,
	);
	const [scheduledTime, setScheduledTime] = useState(todo.scheduledTime ?? "");

	const [internalOpen, setInternalOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	// Usar prop externa se fornecida, senão usar estado interno
	const isOpen = open !== undefined ? open : internalOpen;

	// Resetar campos quando o todo prop mudar
	useEffect(() => {
		setTitle(todo.title || "");
		setObservations(todo.observations || "");
		setDifficult(todo.difficulty || "Fácil");
		setStartDate(todo.startDate || new Date());
		setTags(todo.tags || []);
		setRecurrence(todo.recurrence || "none");
		setRecurrenceInterval(todo.recurrenceInterval || undefined);
		setTodoType(todo.todoType || "pontual");
		setDueDate(todo.dueDate ?? "");
		setEstimatedMinutes(todo.estimatedMinutes ?? undefined);
		setScheduledTime(todo.scheduledTime ?? "");
	}, [todo]);

	// Sem id, o formulário cria uma tarefa nova.
	const isNew = !todo.id;

	// Prazo só em tarefas pontuais: as recorrentes vencem pelo ciclo.
	const isPontual = recurrence === "none";

	async function handleUpdateTodo(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();

		if (!title.trim()) return;
		if (isLoading) return;
		if (
			estimatedMinutes !== undefined &&
			(estimatedMinutes < 5 || estimatedMinutes > 1440)
		) {
			toast.error("A duração estimada deve ficar entre 5 e 1440 minutos.");
			return;
		}

		setIsLoading(true);
		try {
			if (onSubmit && !todo.id) {
				await onSubmit({
					title,
					observations,
					tasks: todo.tasks || [],
					difficulty,
					startDate,
					tags,
					recurrence,
					recurrenceInterval: recurrence === "custom" ? recurrenceInterval : undefined,
					todoType: todoType,
					dueDate: isPontual && dueDate ? dueDate : undefined,
					estimatedMinutes,
					scheduledTime: scheduledTime || undefined,
				} as Omit<Todo, "id" | "createdAt">);

				// ✅ Limpar formulário após criação bem-sucedida
				setTitle("");
				setObservations("");
				setDifficult("Fácil");
				setStartDate(new Date());
				setTags([]);
				setRecurrence("none");
				setRecurrenceInterval(undefined);
				setDueDate("");
				setEstimatedMinutes(undefined);
				setScheduledTime("");

				setInternalOpen(false);
				if (onCancel) onCancel();
				return;
			}

			const updatedTodo = await updateTodoMutation.mutateAsync({
				id: todo.id,
				data: {
					title,
					observations: observations || "",
					difficulty: difficulty,
					startDate: startDate || new Date(),
					tags: tags || [],
					recurrence,
					recurrenceInterval: recurrence === "custom" ? recurrenceInterval : undefined,
					todoType: todoType,
					// null limpa no servidor
					dueDate: isPontual && dueDate ? dueDate : null,
					estimatedMinutes: estimatedMinutes ?? null,
					scheduledTime: scheduledTime || null,
				}
			});

			toast.success("Tarefa atualizada com sucesso!");
			setInternalOpen(false);
			if (onCancel) onCancel();
		} catch (error) {
			toast.error(`Erro ao atualizar tarefa${error}`);
		} finally {
			setIsLoading(false);
		}
	}

	return (
		<>
			{/* Só renderizar TodoCard se não estiver usando prop externa open */}
			{open === undefined && (
				<TodoCard
					todo={{
						...todo,
						todoType: {
							isPontual: () => todo.todoType === "pontual",
							isRecorrente: () => todo.todoType === "recorrente"
						} as any
					} as any}
				/>
			)}
			<Dialog
				open={isOpen}
				onOpenChange={(v) => {
					if (open === undefined) {
						setInternalOpen(v);
					}
					if (!v && onCancel) onCancel();
				}}
			>
				<DialogContent className="flex flex-col gap-4 shadow-xl backdrop-blur-sm backdrop-opacity-0">
					<DialogHeader className="flex flex-col gap-1">
						<DialogTitle>
							{isNew ? "Nova Tarefa" : "Editar Tarefa"}
						</DialogTitle>

						<DialogDescription className="text-zinc-400 text-sm">
							{isNew
								? "Preencha os detalhes da nova tarefa"
								: "Altere os detalhes da tarefa"}
						</DialogDescription>
					</DialogHeader>

					<form
						onSubmit={handleUpdateTodo}
						className="flex flex-col gap-4 bg-gray-100/20 p-2 rounded-lg animate-[fadeIn_1s_ease-in-out_forwards]"
					>
						<div className="flex flex-col gap-1">
							<Label className="font-bold">Título</Label>
							<Input
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="Nova diária"
								required
							/>
						</div>
						<div className="flex flex-col gap-1">
							<Label className="font-bold">Observação</Label>
							<Input
								value={observations}
								onChange={(e) =>
									setObservations(e.target.value)
								}
								placeholder="Adicionar observações"
							/>
						</div>
						<div className="flex flex-col gap-1">
							<Label className="font-bold">
								Lista de tarefas
							</Label>
							{todo.id && (
								<TodoSubtaskList
									todoId={todo.id}
									initialSubtasks={todo.subtasks || []}
								/>
							)}
							{!todo.id && (
								<div className="p-2 border border-dashed rounded text-gray-500 text-sm">
									Salve a tarefa primeiro para adicionar subtarefas
								</div>
							)}
						</div>
						<div className="flex flex-col gap-1">
							<Label className="font-bold" htmlFor="tags">
								Etiquetas
							</Label>
							<MultiSelect
								id="tags"
								options={tagOptions}
								onValueChange={(value) => setTags(value)}
								defaultValue={tags || []}
								placeholder="Adicionar etiquetas"
								variant="inverted"
								maxCount={3}
							/>
						</div>

						<div className="flex flex-col gap-1">
							<Label className="font-bold">Dificuldade</Label>
							<Select
								onValueChange={(value) =>
									setDifficult(value as TodoDifficulty)
								}
								value={difficulty || "Fácil"}
							>
								<SelectTrigger className="w-full">
									<SelectValue
										placeholder="Dificuldade"
										className="text-zinc-300"
									/>
								</SelectTrigger>
								<SelectContent
									className="w-full"
									defaultValue={difficulty || "Fácil"}
								>
									<SelectItem value="Trivial">
										Trivial ⭐
									</SelectItem>
									<SelectItem value="Fácil">
										Fácil ⭐⭐
									</SelectItem>
									<SelectItem value="Média">
										Média ⭐⭐⭐{" "}
									</SelectItem>
									<SelectItem value="Difícil">
										Difícil ⭐⭐⭐⭐
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex flex-col gap-1">
							<Label className="font-bold">Recorrência</Label>
							<Select
								onValueChange={(value) => {
									setRecurrence(value as TodoRecurrence);
									if (value !== "custom") {
										setRecurrenceInterval(undefined);
									}
								}}
								value={recurrence || "none"}
							>
								<SelectTrigger className="w-full">
									<SelectValue
										placeholder="Tipo de recorrência"
										className="text-zinc-300"
									/>
								</SelectTrigger>
								<SelectContent className="w-full">
									<SelectItem value="none">
										Nenhuma (tarefa única)
									</SelectItem>
									<SelectItem value="daily">
										Diária
									</SelectItem>
									<SelectItem value="weekly">
										Semanal
									</SelectItem>
									<SelectItem value="monthly">
										Mensal
									</SelectItem>
									<SelectItem value="custom">
										Personalizada
									</SelectItem>
								</SelectContent>
							</Select>
						</div>

						{recurrence === "custom" && (
							<div className="flex flex-col gap-1">
								<Label className="font-bold">Intervalo (dias)</Label>
								<Input
									type="number"
									min="1"
									value={recurrenceInterval || ""}
									onChange={(e) => setRecurrenceInterval(parseInt(e.target.value) || undefined)}
									placeholder="Ex: 3 para cada 3 dias"
								/>
							</div>
						)}

						<TodoPlanningFields
							showDueDate={isPontual}
							dueDate={dueDate}
							onDueDateChange={setDueDate}
							scheduledTime={scheduledTime}
							onScheduledTimeChange={setScheduledTime}
							estimatedMinutes={estimatedMinutes}
							onEstimatedMinutesChange={setEstimatedMinutes}
						/>

						<div className="flex flex-col gap-1">
							<Label className="font-bold">Data de início</Label>
							<Popover>
								<PopoverTrigger asChild>
									<Button
										variant="outline"
										data-empty={!startDate}
										className="justify-start w-full font-normal data-[empty=true]:text-muted-foreground text-left"
									>
										<CalendarIcon />
										{startDate ? (
											format(startDate, "PPP", {
												locale: ptBR,
											})
										) : (
											<span>Pick a date</span>
										)}
									</Button>
								</PopoverTrigger>
								<PopoverContent className="p-0 w-auto">
									<Calendar
										mode="single"
										required={true}
										selected={startDate}
										onSelect={setStartDate}
									/>
								</PopoverContent>
							</Popover>
						</div>

						<div className="flex justify-end gap-1 mt-2">
							<DialogClose asChild>
								<Button variant="link">Cancelar</Button>
							</DialogClose>
							<Button
								type="submit"
								className="flex-1"
								disabled={isLoading}
							>
								<SaveIcon />
								{isLoading ? "Salvando..." : "Salvar"}
							</Button>
						</div>
					</form>
					{!isNew && (
						<div className="flex justify-right items-center">
							<DialogConfirmDelete id={todo.id} onDeleted={onCancel} />
						</div>
					)}
				</DialogContent>
			</Dialog>
		</>
	);
}

function DialogConfirmDelete({ id, onDeleted }: { id: string; onDeleted?: () => void }) {
	const deleteTodoMutation = useDeleteTodo();
	const [isDeleting, setIsDeleting] = useState(false);
	const [open, setOpen] = useState(false);

	const onDelete = async () => {
		if (isDeleting) return;
		setIsDeleting(true);
		try {
			await deleteTodoMutation.mutateAsync(id);
			toast.success("Tarefa excluída com sucesso!");
			setOpen(false); // Fechar o dialog após exclusão bem-sucedida
			onDeleted?.(); // Notificar componente pai para fechar o form
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<div className="flex justify-center items-center mt-4 w-full">
					<Button
						variant="link"
						// size="sm"
						className="flex justify-center items-center hover:bg-background/20 rounded-lg text-destructive cursor-pointer"
					>
						<Trash2 size={16} /> Excluir esta tarefa
					</Button>
				</div>
			</DialogTrigger>
			<DialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>Você tem certeza?</DialogTitle>
					<DialogDescription>
						Confirmando a exclusão, você não poderá desfazer essa
						ação.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button
						type="submit"
						variant={"destructive"}
						onClick={onDelete}
						disabled={isDeleting}
					>
						{isDeleting ? "Excluindo..." : "Excluir"}
					</Button>
					<DialogClose asChild>
						<Button variant="outline">Cancelar</Button>
					</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
