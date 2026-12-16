# Diretrizes do Projeto Orbia

> Fonte única de regras para os assistentes de IA deste repositório.
> O GitHub Copilot lê este arquivo diretamente; o Claude Code o importa via `CLAUDE.md`.
> Mapa completo da configuração de IA: `docs/ai-workflow.md`.

## Contexto

- App de produtividade pessoal: tarefas (Todos pontuais e recorrentes), hábitos, metas, tags e analytics.
- Next.js 15 (App Router), React 19, TypeScript, Prisma 7 + PostgreSQL, NextAuth v5 (Google, JWT), TanStack Query, Tailwind 4 + shadcn/Radix.
- Código, comentários, mensagens de erro e interface em **português (pt-BR)**. Mensagens de commit em inglês, no formato `tipo: descrição` (`feat`, `fix`, `docs`, `chore`, `refactor`).
- Visão geral atualizada da arquitetura: `docs/codebase-overview.md`. Leia antes de propor mudanças estruturais.
- O recurso **Daily não existe mais**: tarefas repetidas são Todos com `todoType = "recorrente"`. Documentos que citam Daily são históricos.

## Arquitetura (estado atual)

O projeto está migrando de use cases granulares para **módulos por feature**. Código novo segue os módulos.

```text
Página/componente → hook (src/hooks) → API Route (src/app/api)
  → Module facade (src/modules/<feature>/index.ts) → use-cases.ts
  → repositório Prisma (src/infra/database/prisma) → PostgreSQL
```

- `src/modules/<feature>/`: `index.ts` (facade, ex.: `TodoModule`), `use-cases.ts` (regras de negócio), `types.ts`, `repository.ts` (interfaces). Já existem `todo`, `habit`, `goal`, `tag`, `analytics`, `notification`, `user-config`.
- `src/domain/`: entidades, value objects e serviços de domínio (períodos e streaks de hábitos).
- `src/application/use-cases/`: **legado**. Restam apenas `habit` (analytics), `task` e `todo-subtask`. Não crie novos use cases aqui; ao mexer neles, prefira migrar para um módulo.
- `src/infra/`: repositórios Prisma, validação (`src/infra/validation/schemas.ts` e `InputSanitizer`).
- `src/hooks/use-current-user.ts` contém funções de **servidor**, apesar da pasta.

## Regras

- **Rotas finas**: autenticar, validar com Zod, chamar o facade do módulo, retornar HTTP. Nada de regra de negócio na rota.
- **Regra de negócio** em `src/modules/<feature>/use-cases.ts` ou `src/domain/services`. Nunca em repositórios Prisma nem em componentes React.
- **Isolamento por usuário**: toda leitura e escrita filtra por `userId` da sessão. Em update/delete, confira se o registro pertence ao usuário (veja `src/modules/tag/use-cases.ts`) e responda 404 se não pertencer.
- **Erros**: 400 para validação, 401 sem sessão, 404 não encontrado, 500 genérico sem detalhes internos. Não devolva dados vazios para mascarar erro.
- **Datas**: use `src/lib/date-utils.ts` e `src/lib/todo-recurrence.ts` (fuso America/Sao_Paulo).
- Tags são associadas por **nome** (arrays de string), não por id.

## Banco de dados

- Mudança de schema exige migration em `prisma/migrations`. Nada destrutivo sem plano de compatibilidade.
- Fluxo: editar `prisma/schema.prisma` → criar migration → `pnpm prisma:generate` → validar endpoints afetados.
- Erro 500 com "relation does not exist" costuma indicar migration pendente.
- Nunca rode `db:reset:*` nem `db:push:prod` sem pedido explícito.

## Verificação

- `pnpm test`: Vitest. Rode sempre que alterar regra de negócio e adicione testes em `src/__tests__/` para use cases novos ou alterados.
- `npx tsc --noEmit`: já existem erros antigos; garanta que a mudança não adiciona nenhum.
- `pnpm lint`: deve passar sem erros nem avisos.
- `npx biome check <arquivos alterados>`: o código antigo ainda não segue o formatador e tem avisos de lint; não introduza problemas novos nos arquivos que tocar.
- Não rode `pnpm build` para validar: ele aplica migrations e seed no banco de produção.

## Estilo de mudança

- Mudanças pequenas e focadas; não reformate arquivos não relacionados.
- Atualize `README.md` e `docs/codebase-overview.md` quando mudar endpoints ou arquitetura.
- Ao final, informe: arquivos alterados, verificações executadas com resultado e riscos ou pendências.
