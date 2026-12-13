"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Filter,
  Search,
  GripVertical,
  Timer,
  Focus
} from "lucide-react";
import { useState, useMemo } from "react";
import { Switch } from "@/components/ui/switch";
import { useTodos } from "@/hooks/use-todos";
import { estimateTodoMinutes } from "@/lib/todo-estimate";
import { isTodoPendingForToday } from "@/lib/todo-recurrence";

interface Task {
  id: string;
  title: string;
  category: string | null;
  difficulty: string;
  estimatedTime: number;
  tags: string[];
}

export function TaskOrganizer() {
  const [focusMode, setFocusMode] = useState(false);
  const { data: todos, isLoading } = useTodos();
  // Ordem definida arrastando os cartões (só nesta tela, não é salva).
  const [customOrder, setCustomOrder] = useState<string[]>([]);

  const [filters, setFilters] = useState({
    search: "",
    category: "all",
    timeRange: "all"
  });

  // Todos pendentes hoje, na ordem salva do usuário.
  const tasks = useMemo((): Task[] => {
    return (todos ?? [])
      .filter((todo) => isTodoPendingForToday(todo))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((todo) => ({
        id: todo.id,
        title: todo.title,
        category: todo.tags?.[0] ?? null,
        difficulty: todo.difficulty,
        estimatedTime: estimateTodoMinutes(todo.difficulty),
        tags: todo.tags ?? [],
      }));
  }, [todos]);

  const categories = useMemo(
    () => [...new Set(tasks.map((task) => task.category).filter((c): c is string => !!c))].sort(),
    [tasks],
  );

  const filteredTasks = useMemo(() => {
    const position = (id: string) => {
      const index = customOrder.indexOf(id);
      return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };

    return tasks.filter(task => {
      if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      if (filters.category !== "all" && task.category !== filters.category) return false;

      if (filters.timeRange !== "all") {
        const [min, max] = filters.timeRange.split("-").map(Number);
        if (task.estimatedTime < min || task.estimatedTime > max) return false;
      }

      return true;
    }).sort((a, b) => position(a.id) - position(b.id));
  }, [tasks, filters, customOrder]);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("text/plain", taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetTaskId: string) => {
    e.preventDefault();
    const draggedTaskId = e.dataTransfer.getData("text/plain");

    if (draggedTaskId === targetTaskId) return;

    const ids = filteredTasks.map((task) => task.id);
    const draggedIndex = ids.indexOf(draggedTaskId);
    const targetIndex = ids.indexOf(targetTaskId);
    if (draggedIndex === -1 || targetIndex === -1) return;

    ids.splice(draggedIndex, 1);
    ids.splice(targetIndex, 0, draggedTaskId);
    setCustomOrder(ids);
  };

  const updateFilter = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Difícil": return "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-100";
      case "Média": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-100";
      default: return "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-100";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="font-bold text-2xl">Organizador de Tarefas</h2>
          <p className="text-muted-foreground">
            Filtre e reordene as tarefas pendentes de hoje
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Focus className="w-4 h-4" />
          <span className="text-sm">Modo Foco</span>
          <Switch checked={focusMode} onCheckedChange={setFocusMode} />
        </div>
      </div>

      {!focusMode && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros Inteligentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar tarefas..."
                  value={filters.search}
                  onChange={(e) => updateFilter("search", e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={filters.category} onValueChange={(value) => updateFilter("category", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as categorias</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filters.timeRange} onValueChange={(value) => updateFilter("timeRange", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tempo Estimado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Qualquer tempo</SelectItem>
                  <SelectItem value="0-15">Até 15 min</SelectItem>
                  <SelectItem value="16-30">16-30 min</SelectItem>
                  <SelectItem value="31-60">31-60 min</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GripVertical className="w-5 h-5" />
            Tarefas Organizadas
            {focusMode && <Badge variant="secondary">Modo Foco</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {isLoading && (
              <p className="py-8 text-muted-foreground text-sm text-center">Carregando tarefas...</p>
            )}

            {!isLoading && filteredTasks.length === 0 && (
              <p className="py-8 text-muted-foreground text-sm text-center">
                {tasks.length === 0
                  ? "Nenhuma tarefa pendente para hoje. Crie tarefas na tela Tarefas."
                  : "Nenhuma tarefa corresponde aos filtros."}
              </p>
            )}

            {filteredTasks.map((task) => (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => handleDragStart(e, task.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, task.id)}
                className={`
                  p-4 border rounded-lg cursor-move hover:shadow-md transition-all
                  ${focusMode ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-white dark:bg-gray-800'}
                `}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <GripVertical className="w-4 h-4 text-gray-400" />
                    <div className="flex-1">
                      <h4 className="font-medium">{task.title}</h4>
                      {!focusMode && (
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <Badge className={getDifficultyColor(task.difficulty)}>
                            {task.difficulty}
                          </Badge>
                          {task.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Timer className="w-4 h-4" />
                      <span>~{task.estimatedTime}min</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
