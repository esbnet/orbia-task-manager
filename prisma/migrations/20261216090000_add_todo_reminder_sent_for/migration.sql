-- Lembrete push antes do horário da tarefa: guarda para qual dia e horário o aviso já saiu
-- (AAAA-MM-DDTHH:MM), para não repetir o envio. Só acrescenta uma coluna opcional.
ALTER TABLE "todos"
ADD COLUMN "reminderSentFor" TEXT;
