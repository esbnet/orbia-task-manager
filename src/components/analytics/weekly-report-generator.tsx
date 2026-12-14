"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircle,
  Award,
  Calendar,
  Clock,
  Download,
  Loader2,
  Mail,
  Target,
  TrendingUp
} from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdvancedAnalytics } from "@/hooks/use-advanced-analytics";
import { useGoals } from "@/hooks/use-goals";
import { useHabits } from "@/hooks/use-habits";
import { useHabitsAnalytics } from "@/hooks/use-habits-analytics";
import { useTodos } from "@/hooks/use-todos";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { describeFrequency, directionLabels, trendDisplay } from "@/lib/habit-progress-display";

export function WeeklyReportGenerator() {
  const [isGenerating, setIsGenerating] = useState(false);

  // Hooks para dados em tempo real
  const { data: todos, isLoading: todosLoading, error: todosError } = useTodos();
  const { data: habits, isLoading: habitsLoading, error: habitsError } = useHabits();
  const { data: goals, isLoading: goalsLoading, error: goalsError } = useGoals("COMPLETED");
  const { data: analytics, isLoading: analyticsLoading, error: analyticsError } = useAdvancedAnalytics("week");
  // Tendência rumo ao êxito: considera se cada hábito é para adquirir ou abandonar.
  const { data: habitsAnalytics } = useHabitsAnalytics("week");
  const habitProgress = habitsAnalytics?.progress;
  const habitsMovingAway = habitProgress?.habits.filter((h) => h.trend === "afastando") ?? [];
  const habitsApproaching = habitProgress?.habits.filter((h) => h.trend === "aproximando") ?? [];

  // Debug: verificar estado do hook
  if (process.env.NODE_ENV === 'development') {
    console.log('[WEEKLY-REPORT] 🔍 === DEBUG HOOK GOALS ===');
    console.log('[WEEKLY-REPORT] Goals Loading:', goalsLoading);
    console.log('[WEEKLY-REPORT] Goals Error:', goalsError);
  }

  // Calcular métricas em tempo real baseadas nos dados locais
  const realTimeMetrics = useMemo(() => {
    if (!todos || !habits || !goals) return null;

    const now = new Date();
    const weekStart = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));

    // Debug: verificar dados das metas
    if (process.env.NODE_ENV === 'development') {
      console.log('[WEEKLY-REPORT] 🔍 === DEBUG METAS ===');
      console.log('[WEEKLY-REPORT] Total de metas recebidas:', goals.length);
      console.log('[WEEKLY-REPORT] Week start:', weekStart.toISOString());
      console.log('[WEEKLY-REPORT] Exemplo de meta:', goals[0]);
      console.log('[WEEKLY-REPORT] Estrutura completa dos dados:', goals);
      console.log('[WEEKLY-REPORT] Tipo de goals:', typeof goals);
      console.log('[WEEKLY-REPORT] Goals é array?', Array.isArray(goals));
    }

    // Filtrar dados da semana atual
    const weekTodos = todos.filter((todo: any) => new Date(todo.createdAt) >= weekStart);
    // Hábitos a abandonar não contam como produção: são acompanhados pela tendência rumo ao êxito.
    const weekHabits = habits.filter((habit: any) => habit.createdAt && new Date(habit.createdAt) >= weekStart && habit.direction !== "abandonar");
    const weekGoals = goals.filter((goal: any) => {
      if (!goal || !goal.updatedAt) {
        if (process.env.NODE_ENV === 'development') {
          console.log('[WEEKLY-REPORT] ❌ Meta inválida ou sem updatedAt:', goal);
        }
        return false;
      }

      const updatedAt = new Date(goal.updatedAt);
      const isInWeek = updatedAt >= weekStart;

      if (process.env.NODE_ENV === 'development') {
        console.log('[WEEKLY-REPORT] 🔍 Verificando meta:', {
          title: InputSanitizer.sanitizeForLog(goal.title),
          updatedAt: goal.updatedAt,
          updatedAtParsed: updatedAt.toISOString(),
          weekStart: weekStart.toISOString(),
          isInWeek: isInWeek
        });

        if (isInWeek) {
          console.log('[WEEKLY-REPORT] ✅ Meta incluída na semana:', InputSanitizer.sanitizeForLog(goal.title), updatedAt.toISOString());
        }
      }

      return isInWeek;
    });

    if (process.env.NODE_ENV === 'development') {
      console.log('[WEEKLY-REPORT] 📋 === RESUMO DOS DADOS FILTRADOS ===');
      console.log('[WEEKLY-REPORT] Metas da semana:', weekGoals.length);
      console.log('[WEEKLY-REPORT] Todos da semana:', weekTodos.length);
      console.log('[WEEKLY-REPORT] Hábitos da semana:', weekHabits.length);

      if (weekGoals.length > 0) {
        console.log('[WEEKLY-REPORT] ✅ METAS DA SEMANA ENCONTRADAS:');
        weekGoals.forEach((goal, index) => {
          console.log(`[WEEKLY-REPORT]   ${index + 1}. "${goal.title}" - ${goal.updatedAt}`);
        });
      } else {
        console.log('[WEEKLY-REPORT] ❌ NENHUMA META DA SEMANA ENCONTRADA');
        console.log('[WEEKLY-REPORT] 📋 TODAS AS METAS RECEBIDAS:');
        goals.forEach((goal, index) => {
          console.log(`[WEEKLY-REPORT]   ${index + 1}. "${goal.title}" - ${goal.updatedAt} - Status: ${goal.status}`);
        });
      }
    }

    // Calcular métricas
    const totalTasks = weekTodos.length + weekHabits.length + weekGoals.length;
    const completedTasks = weekTodos.filter((t: any) => t.completed).length +
      weekHabits.filter((h: any) => h.completedToday).length +
      weekGoals.length; // Todas as metas filtradas já são completadas

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    if (process.env.NODE_ENV === 'development') {
      console.log('[WEEKLY-REPORT] 📊 === MÉTRICAS FINAIS ===');
      console.log('[WEEKLY-REPORT] Total de tarefas:', totalTasks);
      console.log('[WEEKLY-REPORT] Tarefas concluídas:', completedTasks);
      console.log('[WEEKLY-REPORT] Taxa de conclusão:', completionRate + '%');
      console.log('[WEEKLY-REPORT] Detalhamento:');
      console.log('[WEEKLY-REPORT]  - Todos:', weekTodos.length);
      console.log('[WEEKLY-REPORT]  - Hábitos:', weekHabits.length);
      console.log('[WEEKLY-REPORT]  - Metas:', weekGoals.length);
    }

    // Calcular tempo estimado (em minutos)
    const estimatedTime = (weekTodos.length * 30) + (weekHabits.length * 15);
    const averageDaily = Math.round(estimatedTime / 7);

    // Encontrar melhor e pior dia (baseado em volume de tarefas)
    const daysOfWeek = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const dayStats = daysOfWeek.map((day, index) => {
      const dayStart = new Date(weekStart);
      dayStart.setDate(weekStart.getDate() + index);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const dayTodos = weekTodos.filter((t: any) => {
        const created = new Date(t.createdAt);
        return created >= dayStart && created <= dayEnd;
      });

      return { day, tasks: dayTodos.length };
    });

    const bestDay = dayStats.reduce((best, current) => current.tasks > best.tasks ? current : best, dayStats[0]);
    const worstDay = dayStats.reduce((worst, current) => current.tasks < worst.tasks ? current : worst, dayStats[0]);

    // Top categorias
    const categoryStats = {
      'Tarefas': weekTodos.length,
      'Hábitos': weekHabits.length,
      'Metas': weekGoals.length
    };
    const topCategories = Object.entries(categoryStats)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([category]) => category);

    return {
      totalTasks,
      completedTasks,
      completionRate,
      estimatedTime,
      averageDaily,
      bestDay: bestDay.day,
      worstDay: worstDay.day,
      topCategories
    };
  }, [todos, habits, goals]);

  const generateReport = async () => {
    setIsGenerating(true);
    // Simular geração de relatório
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsGenerating(false);

    // Aqui você implementaria a geração real do PDF
    console.log("Relatório gerado!");
  };

  const sendByEmail = async () => {
    // Implementar envio por email
    console.log("Enviando por email...");
  };

  // Loading state
  const isLoading = todosLoading || habitsLoading || goalsLoading || analyticsLoading;
  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex justify-center items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Carregando dados do relatório...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error state
  const hasError = todosError || habitsError || goalsError || analyticsError;
  if (hasError) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex justify-center items-center gap-2 text-red-600 dark:text-red-400">
            <AlertCircle className="w-5 h-5" />
            <span>Erro ao carregar dados do relatório</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Usar dados em tempo real se disponíveis, senão fallback para API
  const currentWeek = realTimeMetrics || (analytics?.weeklyReports[0] ? {
    completedTasks: analytics.weeklyReports[0].completedTasks,
    totalTime: analytics.weeklyReports[0].totalTime,
    estimatedTime: analytics.weeklyReports[0].totalTime, // Para compatibilidade
    averageDaily: analytics.weeklyReports[0].averageDaily,
    bestDay: analytics.weeklyReports[0].bestDay ?? "—",
    worstDay: analytics.weeklyReports[0].worstDay ?? "—",
    topCategories: analytics.weeklyReports[0].topCategories
  } : null) as any;

  if (!currentWeek) return null;

  const completionRate = realTimeMetrics?.completionRate || (currentWeek.totalTasks ? Math.round((currentWeek.completedTasks / currentWeek.totalTasks) * 100) : 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Relatório Semanal Automático
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={sendByEmail}
              disabled={isGenerating}
            >
              <Mail className="mr-2 w-4 h-4" />
              Enviar Email
            </Button>
            <Button
              size="sm"
              onClick={generateReport}
              disabled={isGenerating}
            >
              <Download className="mr-2 w-4 h-4" />
              {isGenerating ? "Gerando..." : "Gerar PDF"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="gap-4 grid grid-cols-2 md:grid-cols-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-center">
              <Target className="mx-auto mb-2 w-6 h-6 text-blue-600 dark:text-blue-400" />
              <p className="font-bold text-blue-600 text-2xl dark:text-blue-400">{completionRate}%</p>
              <p className="text-blue-700 text-sm dark:text-blue-300">Taxa de Conclusão</p>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg text-center">
              <TrendingUp className="mx-auto mb-2 w-6 h-6 text-green-600 dark:text-green-400" />
              <p className="font-bold text-green-600 text-2xl dark:text-green-400">{currentWeek.completedTasks}</p>
              <p className="text-green-700 text-sm dark:text-green-300">Tarefas Concluídas</p>
            </div>

            <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg text-center">
              <Clock className="mx-auto mb-2 w-6 h-6 text-purple-600 dark:text-purple-400" />
              <p className="font-bold text-purple-600 text-2xl dark:text-purple-400">{currentWeek.estimatedTime || currentWeek.totalTime}min</p>
              <p className="text-purple-700 text-sm dark:text-purple-300">Tempo Total</p>
            </div>

            <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg text-center">
              <Award className="mx-auto mb-2 w-6 h-6 text-orange-600 dark:text-orange-400" />
              <p className="font-bold text-orange-600 text-2xl dark:text-orange-400">{currentWeek.averageDaily}</p>
              <p className="text-orange-700 text-sm dark:text-orange-300">Média Diária</p>
            </div>
          </div>

          {/* Highlights */}
          <div className="gap-4 grid grid-cols-1 md:grid-cols-2">
            <div className="space-y-3">
              <h4 className="flex items-center gap-2 font-medium">
                <TrendingUp className="w-4 h-4 text-green-500" />
                Destaques Positivos
              </h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 p-2 rounded">
                  <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-100">
                    {currentWeek.bestDay}
                  </Badge>
                  <span className="text-sm">foi seu melhor dia</span>
                </div>
                <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-100">
                    {currentWeek.topCategories[0]}
                  </Badge>
                  <span className="text-sm">categoria mais produtiva</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-orange-500" />
                Áreas de Melhoria
              </h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 bg-orange-50 dark:bg-orange-900/20 p-2 rounded">
                  <Badge variant="secondary" className="bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-100">
                    {currentWeek.worstDay}
                  </Badge>
                  <span className="text-sm">precisa de mais atenção</span>
                </div>
                {completionRate < 80 && (
                  <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 p-2 rounded">
                    <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-100">
                      Meta
                    </Badge>
                    <span className="text-sm">aumentar taxa de conclusão</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Hábitos rumo ao êxito */}
          {habitProgress && habitProgress.habits.length > 0 && (
            <div className="space-y-3">
              <h4 className="flex items-center gap-2 font-medium">
                <Target className="w-4 h-4 text-purple-500" />
                Hábitos rumo ao êxito
              </h4>
              <p className="text-muted-foreground text-sm">
                {habitProgress.totals.aproximando} aproximando · {habitProgress.totals.afastando} afastando ·{" "}
                {habitProgress.totals.estavel} estáveis
                {habitProgress.totals.semDados > 0 && ` · ${habitProgress.totals.semDados} sem dados suficientes`}
              </p>
              {habitsMovingAway.length > 0 ? (
                <ul className="space-y-2">
                  {habitsMovingAway.map((habit) => (
                    <li
                      key={habit.habitId}
                      className={`flex sm:flex-row flex-col sm:justify-between sm:items-center gap-1 p-2 border rounded ${trendDisplay.afastando.className}`}
                    >
                      <span className="font-medium text-sm">
                        {habit.habitTitle}{" "}
                        <span className="font-normal text-xs">({directionLabels[habit.direction]})</span>
                      </span>
                      <span className="text-xs">{describeFrequency(habit)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm">Nenhum hábito se afastando do êxito nesta semana.</p>
              )}
            </div>
          )}

          {/* Recommendations */}
          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <h4 className="mb-3 font-medium">Recomendações para Próxima Semana</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-blue-500">•</span>
                <span>Foque em manter a consistência nos dias de maior produtividade</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500">•</span>
                <span>Continue priorizando a categoria &ldquo;{currentWeek.topCategories[0]}&rdquo;</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-orange-500">•</span>
                <span>Planeje atividades mais leves para {currentWeek.worstDay}</span>
              </li>
              {habitsMovingAway.map((habit) => (
                <li key={habit.habitId} className="flex items-start gap-2">
                  <span className="text-red-500">•</span>
                  <span>
                    {habit.direction === "abandonar"
                      ? `"${habit.habitTitle}": as ocorrências aumentaram; identifique os gatilhos e reduza a exposição a eles`
                      : `"${habit.habitTitle}": a frequência caiu; reserve um horário fixo para retomar`}
                  </span>
                </li>
              ))}
              {habitsMovingAway.length === 0 && habitsApproaching.length > 0 && (
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  <span>
                    Mantenha o ritmo: {habitsApproaching.map((h) => `"${h.habitTitle}"`).join(", ")}{" "}
                    {habitsApproaching.length === 1 ? "está" : "estão"} se aproximando do êxito
                  </span>
                </li>
              )}
            </ul>
          </div>

          {/* Auto-generation Settings */}
          <div className="p-4 border border-dashed rounded-lg">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-medium">Relatórios Automáticos</h4>
                <p className="text-muted-foreground text-sm">
                  Receba relatórios semanais por email toda segunda-feira
                </p>
              </div>
              <Button variant="outline" size="sm">
                Configurar
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}