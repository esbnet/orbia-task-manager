-- Plano de ação da meta (WOOP / "se… então…"): obstáculo provável e reação planejada.
-- Colunas novas com padrão vazio: metas existentes continuam válidas.
ALTER TABLE "goals"
ADD COLUMN "obstacle" TEXT NOT NULL DEFAULT '',
ADD COLUMN "actionPlan" TEXT NOT NULL DEFAULT '';
