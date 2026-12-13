import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { buildWeeklyReports } from "@/domain/services/weekly-report-service";
import { prisma } from "@/infra/database/prisma/prisma-client";

export async function GET(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const timeRange = searchParams.get("timeRange") || "month";

        const analyticsData = await generateAnalyticsData(session.user.id, timeRange);
        return NextResponse.json(analyticsData);
    } catch {
        return NextResponse.json({ error: "Erro interno" }, { status: 500 });
    }
}

async function generateAnalyticsData(userId: string, timeRange: string) {
    const now = new Date();
    const startDate = new Date(now);
    if (timeRange === "week") startDate.setDate(now.getDate() - 7);
    else if (timeRange === "month") startDate.setDate(now.getDate() - 30);
    else if (timeRange === "quarter") startDate.setDate(now.getDate() - 90);

    const [habitLogs, todoLogs, goals] = await Promise.all([
        prisma.habitLog.findMany({
            where: { habit: { userId, direction: { not: "abandonar" } }, completedAt: { gte: startDate, lte: now } },
            include: { habit: true },
        }),
        prisma.todoLog.findMany({
            where: { todo: { userId }, completedAt: { gte: startDate, lte: now } },
            include: { todo: true },
        }),
        prisma.goal.findMany({ where: { userId } }),
    ]);

    return {
        productiveHours: generateProductiveHours(habitLogs, todoLogs),
        categoryAnalysis: generateCategoryAnalysis(habitLogs, todoLogs, goals),
        weeklyReports: generateWeeklyReports(habitLogs, todoLogs, timeRange, now),
        monthlyTrends: generateMonthlyTrends(habitLogs, todoLogs),
        insights: generateInsights(habitLogs, todoLogs, goals),
    };
}

function generateProductiveHours(habitLogs: any[], todoLogs: any[]) {
    const hourStats: Record<number, number> = {};
    for (let i = 6; i <= 23; i++) hourStats[i] = 0;

    [...habitLogs, ...todoLogs].forEach((log) => {
        const hour = log.completedAt.getHours();
        if (hour >= 6 && hour <= 23) hourStats[hour]++;
    });

    return Array.from({ length: 18 }, (_, idx) => {
        const hour = idx + 6;
        const completedTasks = hourStats[hour];
        return {
            hour,
            completedTasks,
            efficiency: completedTasks > 0 ? Math.min(100, 60 + completedTasks * 8) : 0,
            label: `${hour}:00`,
        };
    });
}

function generateCategoryAnalysis(habitLogs: any[], todoLogs: any[], goals: any[]) {
    const categories = [
        { category: "Hábitos", logs: habitLogs, averageTime: 15 },
        { category: "Tarefas", logs: todoLogs, averageTime: 30 },
        { category: "Metas", logs: goals, averageTime: 60 },
    ];

    return categories.map((cat) => {
        const completedTasks = cat.logs.length;
        return {
            category: cat.category,
            totalTime: completedTasks * cat.averageTime,
            completedTasks,
            averageTime: cat.averageTime,
            efficiency: completedTasks > 0 ? Math.min(100, 70 + Math.floor(completedTasks / 2)) : 0,
            trend: completedTasks > 5 ? "up" : completedTasks > 2 ? "stable" : "down",
        };
    });
}

function generateWeeklyReports(habitLogs: any[], todoLogs: any[], timeRange: string, now: Date) {
    const weeks = timeRange === "quarter" ? 12 : timeRange === "month" ? 4 : 1;
    // Mesmos tempos médios usados em generateCategoryAnalysis.
    const events = [
        ...habitLogs.map((log) => ({ completedAt: log.completedAt, category: "Hábitos", minutes: 15 })),
        ...todoLogs.map((log) => ({ completedAt: log.completedAt, category: "Tarefas", minutes: 30 })),
    ];
    return buildWeeklyReports(events, weeks, now);
}

function generateMonthlyTrends(habitLogs: any[], todoLogs: any[]) {
    const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"];
    return months.map((month, index) => {
        const monthLogs = [...habitLogs, ...todoLogs].filter((log) => log.completedAt.getMonth() === index);
        const totalTasks = monthLogs.length;
        return {
            month,
            productivity: totalTasks > 0 ? Math.min(100, 70 + totalTasks * 2) : 0,
            consistency: totalTasks > 0 ? Math.min(100, 75 + Math.floor(totalTasks / 2)) : 0,
            totalHours: Math.floor(totalTasks * 0.5),
        };
    });
}

function generateInsights(habitLogs: any[], todoLogs: any[], goals: any[]) {
    const insights = [];
    const completedGoals = goals.filter((goal: any) => goal.status === "COMPLETED").length;

    if (habitLogs.length > todoLogs.length) {
        insights.push({
            type: "category",
            title: "Boa consistência em hábitos",
            description: `Você concluiu ${habitLogs.length} hábitos no período.`,
            recommendation: "Continue mantendo regularidade nos hábitos principais.",
            impact: "high",
        });
    }

    insights.push({
        type: "goals",
        title: "Andamento de metas",
        description: `${completedGoals} metas concluídas até agora.`,
        recommendation: "Quebre metas maiores em passos menores.",
        impact: "medium",
    });

    return insights;
}
