-- Horário planejado das tarefas (HH:MM, hora de São Paulo).
-- Só acrescenta uma coluna opcional; tarefas existentes continuam sem horário.
ALTER TABLE "todos"
ADD COLUMN "scheduledTime" TEXT;
