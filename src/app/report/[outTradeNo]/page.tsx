"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Loader2 } from "lucide-react";
import { NutritionOverviewCard } from "@/components/NutritionOverviewCard";
import { PlanPaywallSection } from "@/components/PlanPaywallSection";
import { UnlockedPlanView } from "@/components/UnlockedPlanView";
import { Button } from "@/components/ui/button";
import { recomputeAnalysisFromMeals } from "@/lib/nutrition/analyzer";
import {
  parseQuickMealText,
  resolveTransactionToMeal,
} from "@/lib/nutrition/takeaway-kb";
import { updateOrderStatusInHistory } from "@/lib/storage";
import type {
  KsirAnalysisResult,
  KsirReportApiResponse,
  KsirTeaserResult,
  MealEntry,
} from "@/lib/types";
import { buildCyclePlanPreviews } from "@/lib/nutrition/plan-generator";

export default function ReportPage() {
  const params = useParams<{ outTradeNo: string }>();
  const outTradeNo = decodeURIComponent(params.outTradeNo || "");

  const [report, setReport] = React.useState<KsirReportApiResponse | null>(
    null
  );
  const [liveTeaser, setLiveTeaser] = React.useState<KsirTeaserResult | null>(
    null
  );
  const [liveAnalysis, setLiveAnalysis] =
    React.useState<KsirAnalysisResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchReport = React.useCallback(async () => {
    if (!outTradeNo) return;
    try {
      const res = await fetch(
        `/api/report/${encodeURIComponent(outTradeNo)}`,
        { cache: "no-store" }
      );
      const data: KsirReportApiResponse = await res.json();
      if (!res.ok) {
        throw new Error((data as unknown as { error?: string }).error || "加载失败");
      }
      setReport(data);
      setLiveTeaser(data.teaser);
      setLiveAnalysis(data.analysisResult);
      if (data.status === "PAID") {
        updateOrderStatusInHistory(outTradeNo, "PAID", data.selectedPlanPeriod);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载异常");
    } finally {
      setLoading(false);
    }
  }, [outTradeNo]);

  React.useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const applyMealsMutation = (nextMeals: MealEntry[]) => {
    if (!liveTeaser) return;
    const recomputed = recomputeAnalysisFromMeals({
      profile: liveTeaser.profile,
      metabolism: liveTeaser.metabolism,
      meals: nextMeals,
    });

    setLiveTeaser({
      profile: recomputed.profile,
      metabolism: recomputed.metabolism,
      summary: recomputed.summary,
      funInsights: recomputed.funInsights,
      meals: recomputed.meals,
      dailyCalendar: recomputed.dailyCalendar,
      planPreviews: buildCyclePlanPreviews(recomputed.cyclePlans),
    });

    if (liveAnalysis) {
      setLiveAnalysis(recomputed);
    }
  };

  const handleQuickAddMeal = (text: string, presetId?: string) => {
    if (!liveTeaser) return;
    const newMeal = parseQuickMealText({
      id: `live_${Date.now()}`,
      text: text || "快捷加餐",
      presetId,
      goal: liveTeaser.profile.goal,
    });
    applyMealsMutation([newMeal, ...liveTeaser.meals]);
  };

  const handleRefineFuzzyMeal = (mealId: string, presetId: string) => {
    if (!liveTeaser) return;
    const target = liveTeaser.meals.find((m) => m.id === mealId);
    if (!target) return;

    const updated = resolveTransactionToMeal({
      id: target.id,
      date: `${target.date} ${target.timeStr}:00`,
      merchant: target.merchant,
      item: target.item,
      amount: target.amount,
      goal: liveTeaser.profile.goal,
      presetOverrideId: presetId,
    });

    const nextMeals = liveTeaser.meals.map((m) =>
      m.id === mealId ? updated : m
    );
    applyMealsMutation(nextMeals);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center space-y-3">
        <Loader2 className="h-6 w-6 animate-spin text-[#1677FF] mx-auto" />
        <p className="text-xs text-[#64748B]">正在载入饮食营养检测报告</p>
      </main>
    );
  }

  if (error || !report || !liveTeaser) {
    return (
      <main className="mx-auto max-w-md px-5 py-24 text-center space-y-4">
        <h1 className="text-base font-semibold text-[#0F172A]">
          {error || "报告不存在"}
        </h1>
        <Link href="/">
          <Button variant="primary">返回首页</Button>
        </Link>
      </main>
    );
  }

  const isPaid = report.status === "PAID" && Boolean(liveAnalysis);

  return (
    <main className="mx-auto max-w-xl px-5 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-0.5 text-sm font-medium text-[#1677FF] hover:opacity-80 transition-opacity"
        >
          <ChevronLeft className="h-4 w-4" />
          返回首页
        </Link>
        <span className="text-[11px] font-mono text-[#94A3B8]">
          #{report.outTradeNo.slice(-8)}
        </span>
      </div>

      {/* FREE Tier: Diet & Nutrition Composition Overview + Meals List */}
      <NutritionOverviewCard
        outTradeNo={report.outTradeNo}
        profile={liveTeaser.profile}
        metabolism={liveTeaser.metabolism}
        summary={liveTeaser.summary}
        funInsights={liveTeaser.funInsights}
        meals={liveTeaser.meals}
        dailyCalendar={liveTeaser.dailyCalendar}
        onQuickAddMeal={handleQuickAddMeal}
        onRefineFuzzyMeal={handleRefineFuzzyMeal}
        isPaid={isPaid}
      />

      {/* PAID Tier: Personalized Weekly / Monthly / Quarterly Plan & Milestone Award */}
      {isPaid && liveAnalysis ? (
        <UnlockedPlanView
          outTradeNo={report.outTradeNo}
          analysisResult={liveAnalysis}
          initialPeriod={report.selectedPlanPeriod}
        />
      ) : (
        <PlanPaywallSection
          outTradeNo={report.outTradeNo}
          amount={report.amount}
          initialPeriod={report.selectedPlanPeriod}
          teaser={liveTeaser}
          alipayConfigured={report.alipayConfigured}
          mockPayEnabled={report.mockPayEnabled}
          onUnlocked={fetchReport}
        />
      )}

      <footer className="text-center text-[11px] text-[#94A3B8] pt-2">
        热量与营养为饮食参考估算，非医疗建议 · Ksir 卡路里长官
      </footer>
    </main>
  );
}
