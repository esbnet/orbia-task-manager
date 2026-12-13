-- Unifica o status de hábito em andamento: "active" (padrão antigo da coluna) e
-- "Em Andamento" (gravado pelo módulo) significam a mesma coisa.
UPDATE "habits" SET "status" = 'Em Andamento' WHERE "status" = 'active';

ALTER TABLE "habits" ALTER COLUMN "status" SET DEFAULT 'Em Andamento';
