-- Dia planejado (AAAA-MM-DD) da tarefa concluída: a ocorrência da recorrente, ou o dia
-- de foco (senão o prazo) da pontual. Permite comparar o planejado com o real também
-- quando a conclusão acontece em outro dia. Conclusões antigas ficam sem valor.
ALTER TABLE "todo_logs"
ADD COLUMN "scheduledDate" TEXT;
