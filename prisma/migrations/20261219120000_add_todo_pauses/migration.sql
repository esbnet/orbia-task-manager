-- Interrupções já encerradas das tarefas recorrentes (de endedAt até a retomada).
-- Os dias pausados deixam de contar como atraso e como ocorrência prevista no Analytics.
-- Retomadas anteriores a esta migration não foram registradas e continuam sem pausa.
CREATE TABLE "todo_pauses" (
    "id" TEXT NOT NULL,
    "todoId" TEXT NOT NULL,
    "pausedAt" TIMESTAMP(3) NOT NULL,
    "resumedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "todo_pauses_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "todo_pauses_todoId_idx" ON "todo_pauses"("todoId");

ALTER TABLE "todo_pauses" ADD CONSTRAINT "todo_pauses_todoId_fkey" FOREIGN KEY ("todoId") REFERENCES "todos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
