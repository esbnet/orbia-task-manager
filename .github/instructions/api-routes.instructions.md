---
description: "Use ao criar ou alterar endpoints Next.js em src/app/api: autenticação, validação, isolamento por usuário e delegação para os módulos."
name: "API Routes Orbia"
applyTo: "src/app/api/**/*.ts"
---

# API Routes - Orbia

## Formato do handler

1. Autenticar com `auth()` de `@/auth`; sem `session.user.id`, responder 401.
2. Validar entrada com Zod (schemas em `src/infra/validation/schemas.ts`, `idSchema` para ids) e sanitizar com `InputSanitizer` quando houver texto livre.
3. Chamar o facade do módulo (`TodoModule`, `HabitModule`, `GoalModule`, `TagModule`) passando o `userId`.
4. Responder: 200/201 com `{ <recurso> }`, 204 em delete, 400 para `ZodError`, 404 se não encontrado ou de outro usuário, 500 genérico.

Exemplo de referência: `src/app/api/tags/route.ts`.

## Não fazer

- Regra de negócio na rota: ela pertence a `src/modules/<feature>/use-cases.ts`.
- Prisma direto na rota. Rotas antigas que fazem isso (`habit-periods`, `analytics/performance`, `analytics/advanced`, `todo-logs`) são dívida técnica, não modelo.
- Devolver lista vazia ou sucesso para mascarar erro.
- Expor mensagens internas de erro ou stack trace.
- Usar `getCurrentUserIdWithFallback` em rotas novas: o fallback de dev esconde falhas de autenticação.

## Depois de alterar

- Documente o endpoint com o comentário `@swagger` (aparece em `/docs`).
- Atualize a lista de endpoints no `README.md` e a tabela em `docs/codebase-overview.md`.
