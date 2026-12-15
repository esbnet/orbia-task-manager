import type { HabitEntry } from "@/domain/entities/habit-entry";
import type { HabitPeriod } from "@/domain/entities/habit-period";
import type { HabitProgress } from "@/domain/services/habit-progress-service";
import type { StreakInfo } from "@/domain/services/habit-streak-service";
import type { Habit, HabitDirection } from "./types";

export interface HabitRepository {
    list(): Promise<Habit[]>;
    findById(id: string): Promise<Habit | null>;
    findByUserId(userId: string): Promise<Habit[]>;
    create(data: Omit<Habit, "id" | "createdAt" | "updatedAt">): Promise<Habit>;
    update(habit: Habit): Promise<Habit>;
    delete(id: string): Promise<void>;
    toggleComplete(id: string): Promise<Habit>;
    markIncomplete(id: string): Promise<Habit>;
    reorder(ids: string[]): Promise<void>;
    findByTags(tags: string[]): Promise<Habit[]>;
    getTagStats(): Promise<Array<{ tag: string; count: number }>>;
}

export interface HabitPeriodRepo {
    findActiveByHabitId(habitId: string): Promise<HabitPeriod | null>;
    findByHabitId(habitId: string): Promise<HabitPeriod[]>;
    create(data: { habitId: string; periodType: string; startDate: Date }): Promise<HabitPeriod>;
    finalizePeriod(id: string): Promise<HabitPeriod>;
    incrementCount(id: string): Promise<HabitPeriod>;
    findPeriodsToFinalize(): Promise<HabitPeriod[]>;
    update(id: string, data: Partial<HabitPeriod>): Promise<HabitPeriod>;
    /** Períodos do usuário com os registros feitos a partir de `since` (todos, sem `since`). */
    findWithEntriesByUser(userId: string, since?: Date): Promise<HabitPeriodWithEntries[]>;
}

/** Período com o hábito resumido e os horários dos registros (gráfico de evolução semanal). */
export interface HabitPeriodWithEntries {
    id: string;
    habitId: string;
    periodType: string;
    startDate: Date;
    endDate?: Date;
    count: number;
    target?: number;
    isActive: boolean;
    habit: { title: string; difficulty: string; tags: string[]; direction: string };
    HabitEntry: Array<{ timestamp: Date }>;
}

export interface HabitEntryRepo {
    create(data: { habitId: string; periodId: string; note?: string }): Promise<HabitEntry>;
    findByHabitId(habitId: string): Promise<HabitEntry[]>;
    findByHabitIdAndPeriod(habitId: string, periodId: string): Promise<HabitEntry[]>;
    findTodayByHabitId(habitId: string): Promise<HabitEntry[]>;
}

export interface HabitLogRepo {
    create(data: {
        habitId: string;
        habitTitle: string;
        difficulty: string;
        tags: string[];
        completedAt: Date;
    }): Promise<void>;
}

export interface GetAvailableHabitsOutput {
    availableHabits: Habit[];
    completedInCurrentPeriod: Array<Habit & { nextAvailableAt: Date }>;
    totalHabits: number;
}

export interface RegisterHabitWithLogOutput {
    entry: HabitEntry;
    currentCount: number;
    target?: number;
    periodType: string;
    todayCount: number;
}

export interface HabitPeriodStats {
    period: HabitPeriod;
    entries: HabitEntry[];
    completionRate: number;
}

export interface GetHabitStatsOutput {
    habitId: string;
    habitTitle: string;
    currentPeriod?: HabitPeriodStats;
    historicalPeriods: HabitPeriodStats[];
    totalEntries: number;
    todayEntries: number;
    averagePerPeriod: number;
    streak: StreakInfo;
    /** Tendência rumo ao êxito, considerando se o hábito é para adquirir ou abandonar. */
    progress: HabitProgress;
}

export interface HabitProgressItem extends HabitProgress {
    habitId: string;
    habitTitle: string;
}

export interface HabitsProgressSummary {
    habits: HabitProgressItem[];
    totals: {
        adquirir: number;
        abandonar: number;
        aproximando: number;
        afastando: number;
        estavel: number;
        semDados: number;
    };
}

export type { HabitDirection, HabitProgress };
