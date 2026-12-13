---
description: "Use ao alterar schema Prisma, migrations ou repositórios em src/infra/database/prisma. Regras de segurança para evolução do banco."
name: "Prisma e Dados Orbia"
applyTo:
  - "prisma/**/*.prisma"
  - "prisma/migrations/**"
  - "src/infra/database/prisma/**/*.ts"
  - "src/modules/**/index.ts"
  - "scripts/prisma-*.js"
---

# Prisma e Camada de Dados - Orbia

## Regras

- Toda mudança de schema vem com migration em `prisma/migrations`.
- Nada destrutivo (remover ou renomear coluna, mudar tipo) sem plano de compatibilidade e migração dos dados existentes.
- Campos persistidos alinhados às entidades de domínio e aos `types.ts` dos módulos.
- Repositórios só persistem e consultam: sem regra de negócio, sem criar logs ou períodos como efeito colateral.
- Toda consulta de dados do usuário filtra por `userId`.
- Relações com o usuário usam `onDelete: Cascade`, como no restante do schema.

## Fluxo

1. Editar `prisma/schema.prisma`.
2. Criar a migration (`npx prisma migrate dev --name <descricao>` no banco de desenvolvimento).
3. `pnpm prisma:generate`.
4. Validar os endpoints afetados.

## Comandos que exigem pedido explícito

- `pnpm db:reset:dev` e `pnpm db:reset:prod` (apagam dados).
- `pnpm db:push:prod` e `pnpm build` (alteram o banco de produção).

## Problema comum

- Erro 500 com "relation does not exist" costuma indicar migration pendente em banco novo: `pnpm prisma:migrate:deploy`.
