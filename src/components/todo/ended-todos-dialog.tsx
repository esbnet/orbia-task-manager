"use client";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { useResumeTodoRecurrence } from "@/hooks/use-complete-todo";
import { useEndedTodos } from "@/hooks/use-todos";
import { describeTodoRecurrence } from "@/lib/todo-recurrence";
import { CalendarX, LoaderCircle, RotateCcw } from "lucide-react";

/**
 * Botão "Interrompidas (N)" com o diálogo das tarefas de recorrência interrompida.
 * Cada tarefa pode ser retomada; some quando não há nenhuma.
 */
export function EndedTodosDialog() {
	const { data: endedTodos = [] } = useEndedTodos();
	const resume = useResumeTodoRecurrence();

	if (endedTodos.length === 0) return null;

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					size="sm"
					variant="outline"
					className="border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
					title="Tarefas com recorrência interrompida"
					aria-label={`Recorrências interrompidas: ${endedTodos.length}`}
				>
					<CalendarX className="w-4 h-4" aria-hidden="true" />
					<span className="hidden sm:inline">Interrompidas</span>
					<span>({endedTodos.length})</span>
				</Button>
			</DialogTrigger>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Recorrências interrompidas</DialogTitle>
					<DialogDescription>
						Ao retomar, a tarefa volta para a lista com a mesma
						recorrência e o mesmo histórico. Ocorrências vencidas
						durante a interrupção aparecem como atrasadas.
					</DialogDescription>
				</DialogHeader>
				<ul className="divide-y max-h-80 overflow-y-auto">
					{endedTodos.map((todo) => {
						const isResuming =
							resume.isPending && resume.variables === todo.id;
						return (
							<li
								key={todo.id}
								className="flex justify-between items-center gap-3 py-3"
							>
								<div className="min-w-0">
									<p className="font-medium truncate">
										{todo.title}
									</p>
									<p className="text-muted-foreground text-xs">
										{describeTodoRecurrence(
											todo.recurrence,
											todo.recurrenceInterval,
										)}{" "}
										· interrompida em{" "}
										{new Date(
											todo.endedAt,
										).toLocaleDateString("pt-BR")}
									</p>
								</div>
								<Button
									size="sm"
									variant="outline"
									onClick={() => resume.mutate(todo.id)}
									disabled={resume.isPending}
									aria-label={`Retomar recorrência de ${todo.title}`}
								>
									{isResuming ? (
										<LoaderCircle className="mr-1 w-4 h-4 animate-spin" />
									) : (
										<RotateCcw
											className="mr-1 w-4 h-4"
											aria-hidden="true"
										/>
									)}
									Retomar
								</Button>
							</li>
						);
					})}
				</ul>
			</DialogContent>
		</Dialog>
	);
}
