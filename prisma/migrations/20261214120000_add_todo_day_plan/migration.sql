-- Plano do dia: prazo e estimativa nas tarefas, foco diário e tempo livre do usuário.
-- Só acrescenta colunas; tarefas e configurações existentes continuam válidas.
ALTER TABLE "todos"
ADD COLUMN "dueDate" TEXT,
ADD COLUMN "estimatedMinutes" INTEGER,
ADD COLUMN "focusDate" TEXT;

ALTER TABLE "user_configs"
ADD COLUMN "dailyAvailableMinutes" INTEGER NOT NULL DEFAULT 240;
