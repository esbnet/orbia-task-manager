# Visão Geral da Codebase (Orbia)

> Última revisão: dezembro de 2026. Reflete o código após a remoção do recurso Daily e a migração parcial para `src/modules/`.

## Resumo Executivo

O **Orbia** é uma aplicação full-stack de produtividade pessoal (tarefas, hábitos, metas e analytics) construída com **Next.js App Router**, **TypeScript**, **Prisma** e **NextAuth**, orientada a **Clean Architecture**.

O recurso **Daily** foi removido (commit `2c8e0d5`). Tarefas que se repetem agora são **Todos recorrentes** (`todoType = "recorrente"`, com `recurrence` diária, semanal, mensal ou custom).

A arquitetura está em **transição**: os use cases granulares de `src/application/use-cases/` (uma pasta por caso de uso) estão sendo substituídos por **módulos por feature** em `src/modules/`, cada um com um facade que as rotas chamam diretamente. Todo, Habit, Goal e Tag já foram migrados; alguns fluxos ainda usam a abordagem antiga.

## Stack

- **Framework web**: Next.js 15.3.6 (App Router)
- **UI**: React 19, Tailwind CSS 4, Radix UI / shadcn, Recharts, next-themes
- **Visual vitrificado**: utilitários `glass`, `glass-strong`, `glass-subtle` e sombras `shadow-glass`/`shadow-glass-lg` em `src/app/globals.css`, sobre um fundo ambiente fixo (`body::before`). Os componentes de `src/components/ui` já os usam; superfícies novas devem usá-los em vez de `bg-card`/`bg-popover`.
- **Estado servidor/cache**: TanStack Query (`src/components/providers/query-client-provider.tsx`)
- **Autenticação**: NextAuth v5 beta com Google Provider e sessão JWT (`src/auth.ts`)
- **ORM / Banco**: Prisma 7 + PostgreSQL (`prisma/schema.prisma`, `src/infra/database/prisma/prisma-client.ts`). Local via `docker-compose.yml`, produção no Supabase.
- **Validação**: Zod (`src/infra/validation/schemas.ts`) e `InputSanitizer`
- **Documentação da API**: Swagger (`next-swagger-doc`, `swagger-jsdoc`, `swagger-ui-react`), em `/docs`
- **Testes**: Vitest com jsdom (`vitest.config.ts`)
- **PWA**: `manifest.json`, `sw.js`, registro em `src/app/pwa-register.tsx`
- **i18n**: `src/i18n/*`, provider no layout raiz e cookie de locale na `middleware.ts`

## Arquitetura por Camadas

### 1. Domínio (`src/domain`)

- **Entidades**: `Todo`, `TodoLog`, `TodoSubtask`, `TodoPause`, `Habit`, `HabitLog`, `HabitPeriod`, `HabitEntry`, `Goal`, `GoalMilestone`, `Tag` (a configuração do usuário é tipo do módulo `user-config`)
- **Value Objects**: `EntityId`, `Priority`, `Tag`, `TaskTitle`, `TodoType`, `UserId`
- **Contratos de repositório**: `src/domain/repositories/*`
- **Serviços de domínio**:
  - `habit-period-manager.ts`: abertura e fechamento de períodos de hábitos
  - `habit-streak-service.ts`: cálculo de sequências (streaks)
  - `habit-progress-service.ts`: tendência rumo ao êxito. Compara a janela atual com a anterior (7 dias, 4 semanas ou ~3 meses, conforme a frequência); hábitos a **adquirir** (`direction = "adquirir"`) progridem com mais registros, hábitos a **abandonar** com menos. Variação abaixo de 10% é estável. Também calcula os dias sem ocorrência dos hábitos a abandonar
  - `habit-period-rollover.ts`: quando um período de hábito termina (dia, 7 dias ou mês), no calendário de São Paulo
  - `habit-domain-service.ts`
  - `initial-dialog-manager.ts`
- **Validação, erros e factories**: `src/domain/validation`, `src/domain/errors`, `src/domain/factories`

### 2. Módulos por feature (`src/modules`) — arquitetura atual

Cada módulo segue o mesmo formato:

| Arquivo | Papel |
|---|---|
| `index.ts` | Facade (`TodoModule`, `HabitModule`, `GoalModule`, `TagModule`, `AnalyticsModule`, `NotificationModule`, `UserConfigModule`). Instancia os repositórios Prisma e expõe as operações. |
| `use-cases.ts` | Regras de negócio do módulo, como funções que recebem o repositório |
| `types.ts` | Tipos canônicos do módulo |
| `repository.ts` | Interfaces de repositório usadas pelos use cases |
| `adapters.ts` | (só em `todo`) conversão entre a entidade de domínio e o tipo do módulo |

Objetivo declarado em `src/modules/todo/index.ts`: alterar uma regra de Todo deve exigir mexer em no máximo dois arquivos (`use-cases.ts` e `types.ts`).

### 3. Aplicação (`src/application`) — abordagem antiga, ainda em uso

Restam apenas os use cases que ainda não foram migrados:

- `habit/get-habits-analytics-use-case` (usado pelo `HabitModule`)
- `task/get-active-tasks` (usado por `/api/active-tasks` via `UseCaseFactory`)
- `todo-subtask/*` (create, list, update, delete, verify ownership)
- `dto/`

### 4. Infraestrutura (`src/infra`)

- **Repositórios Prisma** (`src/infra/database/prisma/*`): persistência principal
- **Repositórios HTTP** (`src/infra/repositories/http/api-todo-subtask-repository.ts`) e **adapters HTTP** (`src/infra/adapters/http`)
- **Repositórios em memória** (`src/infra/repositories/memory/*`): para testes
- **DI**: `src/infra/di/use-case-factory.ts` (hoje usado só por `/api/active-tasks` e internamente pelo `TodoModule`)
- **Validação/sanitização**: `src/infra/validation/*`
- **Serviços auxiliares**: `src/infra/services/*` (cliente HTTP, tratamento de erros)

### 5. Apresentação (`src/app`, `src/components`, `src/hooks`, `src/contexts`)

- **API Routes** em `src/app/api/*`
- **Páginas autenticadas** em `src/app/(home)/*`
- **Componentes** por feature em `src/components/*`
- **Hooks de dados** em `src/hooks/*` (React Query)
- **Contexts** em `src/contexts/*`: goal, habit, tags, todo state, todo subtask

## Modelo de Domínio e Persistência (Prisma)

- **Todos**: `Todo`, `TodoLog`, `TodoSubtask`, `TodoPause` (interrupções encerradas de recorrentes)
  - `todoType`: `pontual` ou `recorrente`
  - `recurrence`: `none`, `daily`, `weekly`, `monthly`, `custom` (com `recurrenceInterval` em dias)
  - `startDate` e `lastCompletedDate` controlam se a tarefa já foi feita no período atual
  - plano do dia: `dueDate` (AAAA-MM-DD, só pontuais), `estimatedMinutes` e `focusDate` (dia em que a tarefa é foco; máx. 3 por dia). As regras ficam em `src/domain/services/day-plan-service.ts`; a carga soma só as estimativas informadas e compara com `UserConfig.dailyAvailableMinutes` (padrão 240). Pontuais sem prazo e fora do foco não pesam no dia
  - horário: `scheduledTime` (texto `HH:MM`, hora de São Paulo, sem data) vale para cada dia em que a tarefa acontece. `src/lib/todo-schedule.ts` ordena (com horário primeiro, depois a ordem manual) e monta o bloco com a duração (`14:00–15:30`, `(+1)` quando passa da meia-noite). A coluna de tarefas e o foco do plano do dia seguem essa ordem; o cartão junta horário, duração e prazo num selo só
  - agenda do dia: `DayPlan.agenda` (montada no servidor) traz as tarefas com horário que fazem parte de hoje (pendentes pela regra do plano ou concluídas hoje), os blocos sobrepostos entre pendentes e as pendentes sem horário. O que depende da hora atual fica em `DayPlanService.agendaAt(agenda, nowMinutes)`, função pura que o cliente reavalia a cada 30 s (`useNowMinutes`): status de cada item, atual, próxima e intervalos livres (≥ 15 min) com sugestão de tarefa sem horário que cabe. Interface em `src/components/home/day-plan-agenda.tsx`. O lembrete da manhã abre com a agenda (`🕑 Agenda: …`) e tira essas tarefas das linhas "vence hoje" e "recorrentes"
  - janela do dia: `UserConfig.workdayStart`/`workdayEnd` (HH:MM, os dois ou nenhum; validados por `DayPlanService.validateWorkday`) viram `DayPlan.workday`. Com ela, `agendaAt` calcula intervalos livres do início ao fim da janela (inclusive depois do último bloco) e `DayPlanService.remainingAt` compara o tempo que resta até o fim com as estimativas pendentes (folgado, cheio, sobrecarregado). Interface em `src/components/home/day-plan-workday.tsx`, na seção de carga
- **Hábitos**: `Habit`, `HabitLog`, `HabitPeriod`, `HabitEntry`
  - `reset` define o ciclo (`Diariamente`, `Semanalmente`, `Mensalmente`)
  - cada ciclo é um `HabitPeriod` com contador e meta opcional; cada registro é um `HabitEntry`
  - `status`: `active` ou `archived`
- **Metas**: `Goal`, `GoalMilestone`, `GoalTask` (vincula um `habit` ou `todo` a uma meta)
  - o progresso vem das etapas (`GoalMilestone`), calculado em `src/domain/services/goal-progress-service.ts`: % de etapas concluídas e ritmo (`adiantada`, `no-ritmo`, `atrasada`, `sem-medida`) comparando as concluídas com as que têm data até hoje
  - `GET /api/goals` devolve cada meta com `milestones` e `progress`; concluir a meta continua sendo ação do usuário
  - plano de ação opcional em `obstacle` e `actionPlan` (até 500 caracteres cada), editado no formulário da meta; o card fechado mostra o plano só quando a meta está atrasada
  - `PUT /api/goals/{id}` valida o corpo com `updateGoalSchema` e ignora campos desconhecidos
  - status: `IN_PROGRESS`, `COMPLETED`, `NOT_ACHIEVED` (encerrada sem ser alcançada) e `CANCELLED` (desistência). `POST /api/goals/{id}/finish` encerra a meta em andamento como concluída ou não alcançada, com `closingNote` opcional; `finishedAt` guarda a data de encerramento, também ao cancelar, e é limpo se a meta voltar a ficar em andamento
- **Organização**: `Tag`
- **Usuário e auth**: `User`, `Account`, `Session`, `VerificationToken` (NextAuth) e `UserConfig` (tema, idioma, `homeLayout`, notificações, timezone, tempo livre e janela do dia)

Pontos relevantes:

- Todas as entidades principais são vinculadas por `userId`, com `onDelete: Cascade`
- Arrays de string (`tags`, `tasks`) em várias tabelas
- Dificuldade e prioridade são strings em português (`Trivial`, `Fácil`, `Média`, `Difícil`)
- Datas de conclusão e recorrência usam o fuso **America/Sao_Paulo** fixo (`src/lib/date-utils.ts`, `src/lib/todo-recurrence.ts`)

## Fluxo de uma Requisição

```
Página / componente
  → hook (src/hooks, React Query)
  → API Route (src/app/api)            # auth, Zod, InputSanitizer
  → Module facade (src/modules/<x>)    # use-cases.ts
  → Repositório Prisma (src/infra/database/prisma)
  → PostgreSQL
```

Exemplo (listar tarefas):

1. `src/hooks/use-todos.ts` chama `GET /api/todos` (`staleTime` de 30 s)
2. `src/app/api/todos/route.ts` verifica o usuário e chama `TodoModule.list()`
3. `listTodos()` em `src/modules/todo/use-cases.ts` reabre tarefas recorrentes que entraram num novo período
4. `PrismaTodoRepository.list()` lê o `userId` da sessão e filtra por ele

### Providers (layout raiz `src/app/layout.tsx`)

`I18nProvider` → `AuthProvider` (NextAuth) → `QueryClientProviderWrapper` (React Query) → `ThemeProviderWrapper`, além de `Toaster` e `PWARegister`.

### Início e quadro de tarefas

`src/app/(home)/page.tsx` (`/`) é o painel inicial (`OverviewPage`, em `src/components/overview`): só leitura, cabe na tela sem rolagem e mostra progresso do dia, foco, atividade dos últimos 7 dias, prazos e metas. Os indicadores vêm de `computeOverview` (`src/lib/overview-stats.ts`), alimentado pelo hook `useOverview`, que reaproveita as mesmas queries do quadro. Um botão leva ao quadro de tarefas.

`src/app/(home)/tasks/page.tsx` (`/tasks`) é o quadro de tarefas e escolhe entre dois layouts: `HomePage` (padrão) e `HomeOpenclawAlternative`. A alternativa é usada se qualquer uma destas fontes pedir `openclaw`: parâmetro `?layout=` (também aceita `alt`) ou `?variant=`, variável `HOME_LAYOUT_VARIANT` ou `homeLayout` salvo em `UserConfig`. No `HomePage` o quadro mostra uma categoria por vez (Hábitos, Tarefas ou Metas), trocada pela barra `ColumnFilter`: a escolha vai em `?ver=habitos|tarefas|metas` e a última usada fica no cookie `orbia-task-view`, lido pela página no servidor; sem nenhum dos dois, abre em Tarefas (`src/lib/task-board-view.ts`). O plano do dia aparece só em Tarefas. Cada item (hábito, tarefa ou meta) é um `TaskOrb` (`src/components/board/task-orb.tsx`): botão redondo em grade em que o toque curto faz a ação principal (registrar o hábito, concluir a tarefa; na meta, abrir os detalhes) e segurar ~0,6 s, clicar com o botão direito ou usar Shift+F10 abre o menu com os demais comandos (`src/hooks/use-long-press.ts`); o conteúdo completo de cada item fica na janela "Detalhes".

## Rotas de API

| Área | Rotas | Implementação |
|---|---|---|
| Todos | `/api/todos`, `/api/todos/[id]/complete`, `/api/todos/[id]/complete-pontual`, `/api/todos/[id]/end-recurrence` e `resume-recurrence`, `/api/todos/ended` (tarefas com `endedAt` saem das listas e podem ser retomadas; a retomada grava a interrupção em `TodoPause`, e os dias pausados não contam como atraso no card nem como ocorrência prevista no Analytics), `/api/todos/day-plan`, `/api/todos/[id]/focus` | `TodoModule` |
| Logs de todo | `/api/todo-logs` (só leitura; `since` limita o período), `/api/todos/logs/count` — ambos só do usuário | `TodoModule` |
| Subtarefas | `/api/todo-subtasks` | Use cases de `application/todo-subtask` + repositórios Prisma |
| Hábitos | `/api/habits`, `/api/habits/[id]` e subrotas (`archive`, `complete`, `register`, `stats`), `available`, `reorder`, `register`, `tags`, `tags/stats`, `cleanup-periods` | `HabitModule` |
| Logs/períodos de hábito | `/api/habit-logs`, `/api/habit-periods` (só do usuário; `since` limita os registros) | `HabitModule` |
| Metas | `/api/goals`, `/api/goals/[id]`, `/api/goals/[id]/finish`, `/api/goals/[id]/tasks`, `/api/goals/[id]/tasks/[taskId]`, `/api/goals/[id]/milestones`, `/api/goals/[id]/milestones/[milestoneId]`, `/api/goals/[id]/milestones/reorder` | `GoalModule` |
| Tags | `/api/tags` (GET, POST, PATCH, DELETE) | `TagModule` |
| Analytics | `/api/analytics?range=week\|month\|quarter`: retrato do período calculado do histórico real (`TodoLog`, `HabitEntry`, metas) no calendário de São Paulo, com conclusões por dia, consistência, sequência, cumprimento das recorrentes (feitas ÷ previstas, só nos dias em que a tarefa estava ativa), pontualidade, aderência por hábito, metas, tempo estimado, padrões por dia/hora, horário planejado contra o real (`schedule`: no horário até 15 min depois do fim do bloco, atraso típico e manhã/tarde/noite, a partir de `TodoLog.scheduledDate`/`scheduledTime`/`estimatedMinutes`, gravados na conclusão; o dia planejado vem de `getTodoPlannedDateIso`, que usa a ocorrência da recorrente ou o foco, senão o prazo, da pontual, e conclusões em outro dia somam os dias ao atraso; logs sem dia planejado comparam só a hora), tags e sugestões de gestão. `/api/analytics/habits` (inclui o bloco `progress` com a tendência de cada hábito) | `AnalyticsModule`, `HabitModule` |
| Notificações push | `/api/push/subscription` (GET chave pública VAPID, POST inscrever o aparelho, DELETE cancelar; inscrições em `push_subscriptions`, uma por aparelho). `/api/cron/reminders?slot=morning\|evening`: chamada pelos crons de `vercel.json` (8h e 18h em São Paulo), pública na `middleware.ts` e protegida pelo `CRON_SECRET`. O texto do lembrete sai de `buildReminder` em `src/modules/notification/use-cases.ts`; o envio usa `web-push` (`src/infra/push/web-push-sender.ts`) e apaga inscrições expiradas (404/410). O service worker (`public/sw.js`) mostra a notificação e abre `/tasks` ao tocar. `slot=upcoming`: chamada a cada 5 min por `.github/workflows/task-reminders.yml`; `selectTaskReminders` escolhe as tarefas pendentes hoje com horário entre 10 min à frente e 10 min atrás (pontuais atrasadas só se estiverem no foco), `claimTaskReminder` grava `todos.reminderSentFor` (`AAAA-MM-DDTHH:MM`) com update condicional antes do envio e `buildTaskReminder` monta o texto | `NotificationModule` |
| Configuração do usuário | `/api/user/config` (GET devolve `{ config }`, ou `{ config: null }` antes do primeiro salvamento; PUT grava só os campos válidos enviados, responde 400 com a mensagem da primeira regra violada, inclusive quando o corpo não é um objeto JSON, e grava o cookie de idioma). A validação fica em `parseUserConfigChanges` (`src/modules/user-config/use-cases.ts`); a página `/tasks` e o plano do dia leem pelo facade | `UserConfigModule` |
| Outros | `/api/active-tasks` (`UseCaseFactory`), `/api/docs` | variado |

As rotas temporárias de debug e migração citadas em versões anteriores deste documento (`debug-session`, `auth-test`, `migrate-*`, `habits-temp`, `habits-admin`) e as rotas de daily (`/api/daily`, `/api/dailies`, `/api/daily-logs`, `/api/daily-subtasks`) **não existem mais**.

## Autenticação e Segurança

### NextAuth (`src/auth.ts`)

- `PrismaAdapter(prisma)`
- Google Provider (`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` ou `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`)
- Sessão JWT, com callbacks que preenchem `session.user.id`
- Página de login em `/auth/signin`

### Middleware (`middleware.ts`)

- Protege todas as rotas fora da lista pública (`/auth/signin`, `/api/auth`, `/_next`, arquivos estáticos)
- APIs sem sessão recebem `401`; páginas redirecionam para `/auth/signin?callbackUrl=...`
- Define o cookie de locale

### Fallback de desenvolvimento

`src/hooks/use-current-user.ts` tem `getCurrentUserIdWithFallback()`, que fora de produção devolve `DEV_FALLBACK_USER_ID` (padrão `temp-dev-user`) quando não há sessão. Pode ser desligado com `ENABLE_DEV_AUTH_FALLBACK=false`.

Apesar da pasta, esse arquivo não contém hooks React: são funções de servidor usadas pelas API Routes.

## Testes

Hoje existem **11 arquivos de teste**:

- `src/__tests__/use-cases/create-task/create-task.spec.ts`
- `src/__tests__/use-cases/list-tasks/ListTasksUseCase.spec.ts`
- `src/__tests__/use-cases/todo-recurrence/todo-recurrence.spec.ts`
- `src/__tests__/use-cases/habit/register-habit.spec.ts`
- `src/__tests__/use-cases/habit/habit-progress.spec.ts`
- `src/__tests__/use-cases/habit/habit-status.spec.ts`
- `src/__tests__/use-cases/todo/end-todo-recurrence.spec.ts`
- `src/__tests__/use-cases/todo/day-plan.spec.ts`
- `src/__tests__/services/day-plan-service.spec.ts`
- `src/__tests__/services/habit-progress-service.spec.ts`
- `src/__tests__/use-cases/goal/goal-milestones.spec.ts`
- `src/__tests__/use-cases/goal/update-goal.spec.ts`
- `src/__tests__/use-cases/goal/finish-goal.spec.ts`
- `src/__tests__/services/goal-progress-service.spec.ts`
- `src/domain/services/__tests__/habit-streak-service.test.ts`
- `src/__tests__/use-cases/analytics/compute-analytics.spec.ts`
- `src/__tests__/use-cases/notification/build-reminder.spec.ts`
- `src/domain/services/__tests__/habit-period-rollover.test.ts`

As pastas em `src/__tests__/` para outros use cases (goal, todo-subtask, integration, repositories) existem, mas estão vazias: os testes foram removidos junto com os use cases granulares e ainda não foram reescritos para `src/modules/`.

Configuração (`vitest.config.ts`): ambiente `jsdom`, `setupFiles: ./src/setupTests.ts`, plugins de React e paths do TypeScript.

## Documentação Interna

Em `docs/`:

- `ARCHITECTURE_REVIEW.md`, `architecture-refactor-log.md`: revisões e histórico de refatoração
- `HABIT_REQUIREMENTS_REVIEW.md`, `STREAK_FUNCTIONALITY.md`, `STATUS_FIELD_FIX.md`
- `habit-update-flow.excalidraw`, `todo-lifecycle-flow.excalidraw`: diagramas de fluxo
- `DAILY_REQUIREMENTS_REVIEW.md`: **histórico**, descreve o recurso Daily já removido
- `ai-workflow.md`: onde ficam as regras e skills usadas pelo Claude Code e pelo GitHub Copilot
- `history/PROMPT.md`: **histórico**, prompt original de criação do projeto

## Pontos Fortes

- Camadas explícitas e formato uniforme nos módulos migrados
- Domínio rico (logs, períodos, entradas, subtarefas, metas, configuração de usuário)
- Rotas com validação Zod e sanitização de entrada
- PWA, i18n, autenticação e analytics na mesma base
- Documentação de decisões e revisões preservada em `docs/`

## Pontos de Atenção / Dívida Técnica

- **Migração incompleta**: convivem facades de `modules/`, use cases de `application/`, `UseCaseFactory` e rotas antigas que ainda concentram lógica fora dos módulos.
- **Cobertura de testes baixa**: 27 arquivos de teste; parte dos módulos ainda não tem testes. Rotas de API só têm teste de contrato em `/api/user/config` (`src/__tests__/integration/`), e componentes React só têm teste de renderização no formulário de tarefa (`src/__tests__/components/`).
- **Sem registro de tempo real**: não há tabela de tempo gasto. O Analytics soma o tempo estimado de cada tarefa concluída (`estimatedMinutes` ou, sem ele, a dificuldade via `src/lib/todo-estimate.ts`); Organizador, Modo Foco e Estimador também usam estimativas, e as tarefas do Estimador ficam só na memória da página.
- **`/api/analytics/habits`**: o `completionRate` do use case legado conta hábitos com status "Completo" e fica perto de 0%. As telas não usam mais essa rota; o Analytics calcula a aderência por hábito em `src/modules/analytics`.
- **Renomear tag não atualiza os vínculos**: todos, hábitos e metas guardam o *nome* da tag (arrays de string), não o id. Ao renomear ou excluir uma tag, os itens continuam com o nome antigo.
- **Fallback de usuário em dev** (`temp-dev-user`) pode esconder problemas de autenticação.
- **Funções de servidor em `src/hooks/`** (`use-current-user.ts`) confundem a fronteira cliente/servidor.
- **Fuso horário fixo** em America/Sao_Paulo, embora `UserConfig` tenha campo `timezone`.
