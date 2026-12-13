---
name: criar-endpoint
description: Cria ou altera um endpoint em src/app/api do Orbia seguindo a arquitetura de módulos (rota fina, regra no módulo, isolamento por usuário, testes e documentação). Use quando pedirem um endpoint, rota de API ou nova operação HTTP.
---

# Criar ou alterar endpoint

Siga as regras de `.github/copilot-instructions.md` e `.github/instructions/api-routes.instructions.md`.

## Passos

1. **Entender o pedido**: método, caminho, entrada, saída e qual feature (`todo`, `habit`, `goal`, `tag` ou nova).
2. **Ler o módulo da feature** em `src/modules/<feature>/` (`index.ts`, `use-cases.ts`, `types.ts`, `repository.ts`) e uma rota existente parecida. Referência: `src/app/api/tags/route.ts`.
3. **Regra de negócio**: adicione ou ajuste a função em `use-cases.ts`, recebendo o repositório e o `userId`. Se precisar de nova consulta, acrescente o método em `repository.ts` e na implementação Prisma.
4. **Facade**: exponha a operação em `index.ts`.
5. **Rota**: autenticar → validar com Zod → chamar o facade → responder com o status certo (400, 401, 404, 500). Inclua o comentário `@swagger`.
6. **Testes**: crie ou ajuste testes em `src/__tests__/` para a função de `use-cases.ts`, usando um repositório falso em memória.
7. **Verificar**: `pnpm test` e `npx tsc --noEmit` (compare a contagem de erros com a de antes; não pode aumentar).
8. **Documentar**: endpoint no `README.md` e na tabela de rotas de `docs/codebase-overview.md`.

## Entrega

- Resumo da solução.
- Arquivos alterados.
- Verificações executadas e resultado.
- Riscos e pendências.
