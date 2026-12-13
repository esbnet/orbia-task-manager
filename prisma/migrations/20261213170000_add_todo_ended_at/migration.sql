-- Momento em que a recorrência de uma tarefa foi interrompida.
-- Tarefas com endedAt preenchido saem das listas; os logs de conclusão continuam.
ALTER TABLE "todos"
ADD COLUMN "endedAt" TIMESTAMP(3);
