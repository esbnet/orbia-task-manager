---
name: migrar-para-modulo
description: Move regra de negócio de rotas, repositórios Prisma ou use cases legados (src/application/use-cases) para o módulo da feature em src/modules, sem quebrar o contrato da API. Use para refatorações de arquitetura ou quando encontrar lógica no lugar errado.
---

# Migrar para módulo

Siga as regras de `.github/copilot-instructions.md`. O objetivo é que a regra de negócio fique em `src/modules/<feature>/use-cases.ts` e que a rota só chame o facade.

## Candidatos conhecidos

- Use cases legados: `src/application/use-cases/` (`todo-subtask`, `user-config`, `task/get-active-tasks`, `habit/get-habits-analytics-use-case`).
- Rotas com Prisma direto: `habit-periods`, `analytics/performance`, `analytics/advanced`, `todo-logs`, `todos/logs/count`.
- `src/infra/di/use-case-factory.ts`, que deve deixar de ser usado à medida que os módulos cobrem os fluxos.

## Passos

1. **Mapear o contrato atual**: para cada rota afetada, anote método, entrada, formato da resposta e status. Esse contrato não pode mudar sem pedido explícito.
2. **Mapear os consumidores**: busque os hooks e contexts que chamam a rota (`grep -rn "/api/<rota>" src`).
3. **Escrever testes primeiro** para o comportamento atual, quando ainda não existirem.
4. **Mover a lógica** para `use-cases.ts` do módulo (criando o módulo no formato `index.ts`, `use-cases.ts`, `types.ts`, `repository.ts` se ainda não existir).
5. **Trocar a rota** para chamar o facade e remover o código antigo que ficou sem uso (use case legado, método do factory, testes antigos).
6. **Verificar**: `pnpm test` e `npx tsc --noEmit` sem erros novos.
7. **Documentar** a mudança em `docs/codebase-overview.md` (tabela de rotas e seção de dívida técnica).

## Entrega

- O que foi movido e de onde.
- Arquivos alterados e removidos.
- Verificações executadas e resultado.
- Riscos de regressão e como foram mitigados.
