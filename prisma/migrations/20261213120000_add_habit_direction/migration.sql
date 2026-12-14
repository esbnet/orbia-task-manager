-- Indica se o hábito é para adquirir (mais registros = progresso)
-- ou abandonar (cada registro é uma recaída). Hábitos existentes viram "adquirir".
ALTER TABLE "habits"
ADD COLUMN "direction" TEXT NOT NULL DEFAULT 'adquirir';
