-- Registro do encerramento da meta: quando terminou e o comentário de quem a encerrou.
-- O status ganha o valor NOT_ACHIEVED (encerrada sem ser alcançada); a coluna já é texto.
ALTER TABLE "goals"
ADD COLUMN "finishedAt" TIMESTAMP(3),
ADD COLUMN "closingNote" TEXT NOT NULL DEFAULT '';

-- Metas já encerradas: a melhor aproximação da data de encerramento é a última alteração.
UPDATE "goals"
SET "finishedAt" = "updatedAt"
WHERE "status" IN ('COMPLETED', 'CANCELLED') AND "finishedAt" IS NULL;
