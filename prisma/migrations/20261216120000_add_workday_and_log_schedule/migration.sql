-- Janela do dia do usuário (HH:MM, São Paulo): limita os intervalos livres da agenda
-- e mostra quanto tempo resta. Sem valor, o plano do dia funciona como antes.
ALTER TABLE "user_configs"
ADD COLUMN "workdayStart" TEXT,
ADD COLUMN "workdayEnd" TEXT;

-- Horário e duração planejados no momento da conclusão, para comparar com o horário real.
-- Conclusões antigas ficam sem valor e não entram nessa comparação.
ALTER TABLE "todo_logs"
ADD COLUMN "scheduledTime" TEXT,
ADD COLUMN "estimatedMinutes" INTEGER;
