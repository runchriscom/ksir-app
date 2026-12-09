"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, ShieldCheck, Trash2 } from "lucide-react";
import { BillAndMealInputCard } from "@/components/BillAndMealInputCard";
import { NutritionVisualCard } from "@/components/NutritionVisualCard";
import { PrivacySanitizerModal } from "@/components/PrivacySanitizerModal";
import { ProfileSetupCard } from "@/components/ProfileSetupCard";
import {
  DEFAULT_USER_PROFILE,
  GOAL_LABELS,
  calculateMetabolism,
} from "@/lib/nutrition/metabolism";
import {
  EMPTY_INTAKE_METRICS,
  aggregateQuickMealsIntake,
  type IntakeMetrics,
} from "@/lib/nutrition/visualization";
import {
  getCravingDemoBill,
  getDisciplinedDemoBill,
} from "@/lib/nutrition/demo-bills";
import { parseBillFile } from "@/lib/parser/bill-parser";
import {
  clearOrderHistory,
  getOrderHistory,
  loadUserProfile,
  saveOrderHistory,
  saveUserProfile,
  updateOrderIntakeSnapshot,
  type SavedKsirOrder,
} from "@/lib/storage";
import type {
  PrivacyParseReport,
  QuickMealInput,
  SanitizedTransaction,
  UserProfile,
} from "@/lib/types";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function HomePage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [stage, setStage] = React.useState<1 | 2 | 3 | 4>(1);
  const [privacyReport, setPrivacyReport] =
    React.useState<PrivacyParseReport | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [recentOrders, setRecentOrders] = React.useState<SavedKsirOrder[]>([]);
  const [queuedMeals, setQueuedMeals] = React.useState<QuickMealInput[]>([]);
  const [latestIntake, setLatestIntake] = React.useState<IntakeMetrics | null>(
    null
  );

  React.useEffect(() => {
    setProfile(loadUserProfile());
    const orders = getOrderHistory();
    setRecentOrders(orders);

    if (orders.length === 0) return;
    const latest = orders[0];
    if (latest.intakeSnapshot) {
      setLatestIntake({
        ...latest.intakeSnapshot,
        sourceLabel: `同步自最近检测 #${latest.outTradeNo.slice(-6)}`,
        hasActual: true,
      });
      return;
    }

    let cancelled = false;
    fetch(`/api/report/${encodeURIComponent(latest.outTradeNo)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const avg = data?.teaser?.summary?.macrosActualAvg;
        if (!avg) return;
        const snapshot = {
          calories: Math.round(avg.caloriesPerTakeawayDay ?? 0),
          proteinG: Math.round(avg.proteinG ?? 0),
          carbsG: Math.round(avg.carbsG ?? 0),
          fatG: Math.round(avg.fatG ?? 0),
        };
        updateOrderIntakeSnapshot(latest.outTradeNo, snapshot);
        setLatestIntake({
          ...snapshot,
          sourceLabel: `同步自最近检测 #${latest.outTradeNo.slice(-6)}`,
          hasActual: true,
        });
      })
      .catch(() => {
        // Ignore silent hydrate failure
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const metabolism = React.useMemo(() => calculateMetabolism(profile), [profile]);

  const actualIntake = React.useMemo<IntakeMetrics>(() => {
    const quickAgg = aggregateQuickMealsIntake(queuedMeals, profile.goal);
    if (quickAgg) return quickAgg;
    if (latestIntake) return latestIntake;
    return EMPTY_INTAKE_METRICS;
  }, [queuedMeals, profile.goal, latestIntake]);

  const handleProfileChange = (next: UserProfile) => {
    setProfile(next);
    saveUserProfile(next);
  };

  const runAnalyze = async (input: {
    transactions: SanitizedTransaction[];
    quickMeals?: QuickMealInput[];
    report?: PrivacyParseReport;
  }) => {
    setErrorMessage(null);
    setPrivacyReport(input.report ?? null);
    setModalOpen(true);
    setStage(1);

    try {
      await sleep(220);
      setStage(2);
      await sleep(260);
      setStage(3);
      await sleep(220);
      setStage(4);

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          transactions: input.transactions,
          quickMeals: input.quickMeals ?? [],
          privacyReport: input.report,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "分析失败，请重试");
      }

      const mealCount = data.teaser.summary.totalTakeawayMeals;
      const avg = data.teaser.summary.macrosActualAvg;
      saveOrderHistory({
        outTradeNo: data.outTradeNo,
        title: `饮食营养检测 · ${mealCount} 笔外食`,
        mealCount,
        goal: profile.goal,
        status: "PENDING",
        createdAt: new Date().toISOString(),
        intakeSnapshot: avg
          ? {
              calories: Math.round(avg.caloriesPerTakeawayDay ?? 0),
              proteinG: Math.round(avg.proteinG ?? 0),
              carbsG: Math.round(avg.carbsG ?? 0),
              fatG: Math.round(avg.fatG ?? 0),
            }
          : undefined,
      });

      router.push(`/report/${encodeURIComponent(data.outTradeNo)}`);
    } catch (err) {
      setModalOpen(false);
      setErrorMessage(
        err instanceof Error ? err.message : "账单解析失败，请稍后重试"
      );
    }
  };

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);
    try {
      const parsed = await parseBillFile(file);
      await runAnalyze({
        transactions: parsed.transactions,
        report: parsed.privacyReport,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "无法读取该账单文件"
      );
    }
  };

  const handleDemoSelected = async (mode: "disciplined" | "craving") => {
    const bundle =
      mode === "disciplined" ? getDisciplinedDemoBill() : getCravingDemoBill();
    await runAnalyze({
      transactions: bundle.transactions,
      report: bundle.privacyReport,
    });
  };

  const handleQuickAnalyze = async (quickMeals: QuickMealInput[]) => {
    await runAnalyze({
      transactions: [],
      quickMeals,
    });
  };

  const handleClearRecent = () => {
    clearOrderHistory();
    setRecentOrders([]);
    setLatestIntake(null);
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-7 sm:py-10 space-y-8">
      {/* Crisp Alipay Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1677FF] text-white font-bold text-sm shadow-sm shadow-[#1677FF]/25">
            K
          </div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
              Ksir 卡路里长官
            </div>
            <div className="text-[11px] text-[#64748B]">
              支付宝外卖控卡助手
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6ECF5] bg-white px-3 py-1.5 text-xs text-[#475569] shadow-xs">
          <ShieldCheck className="h-3.5 w-3.5 text-[#00B42A]" />
          本机脱敏
        </span>
      </header>

      {/* Concise Headline */}
      <section className="space-y-1.5 pt-1">
        <h1 className="text-2xl sm:text-[34px] font-bold tracking-tight text-[#0F172A] leading-tight">
          免费检测饮食营养构成，
          <span className="text-[#1677FF]">定制周期控卡计划</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B]">
          本机解析支付宝账单 · 免费看蛋白/碳水/脂肪构成 · 按需定制周 / 月 / 季度执行计划
        </p>
      </section>

      {/* Equal-Height 2-Column Bento Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 items-stretch gap-6">
        <ProfileSetupCard
          profile={profile}
          onChange={handleProfileChange}
          disabled={modalOpen}
        />

        <BillAndMealInputCard
          onFileSelected={handleFileSelected}
          onDemoSelected={handleDemoSelected}
          onQuickAnalyze={handleQuickAnalyze}
          onQueuedMealsChange={setQueuedMeals}
          disabled={modalOpen}
          errorMessage={errorMessage}
        />
      </section>

      {/* Full-Width Goal vs Intake Visualization (Pie + Bar Chart) */}
      <NutritionVisualCard
        profile={profile}
        metabolism={metabolism}
        actualIntake={actualIntake}
      />

      {/* Full-Width Recent Records */}
      {recentOrders.length > 0 && (
        <section className="w-full space-y-2.5 pt-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-[#64748B]">
              最近检测记录
            </span>
            <button
              type="button"
              onClick={handleClearRecent}
              className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F53F3F] transition-colors cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              清空
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {recentOrders.slice(0, 3).map((item) => (
              <Link
                key={item.outTradeNo}
                href={`/report/${encodeURIComponent(item.outTradeNo)}`}
                className="rounded-2xl border border-[#E6ECF5] bg-white px-4 py-3.5 hover:border-[#1677FF] transition-all flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#0F172A] truncate">
                      {item.title}
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] text-[#475569] shrink-0">
                      {GOAL_LABELS[item.goal]?.shortLabel || "控卡"}
                    </span>
                  </div>
                  <div className="text-xs text-[#64748B] tabular-nums mt-1">
                    #{item.outTradeNo.slice(-6)}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      item.status === "PAID"
                        ? "bg-[#ECFDF5] text-[#00B42A]"
                        : "bg-[#F8FAFC] text-[#64748B]"
                    }`}
                  >
                    {item.status === "PAID" ? "已解锁计划" : "免费检测"}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className="text-center text-[11px] text-[#94A3B8] pt-1">
        热量与营养为常见外食参考估算，非医疗建议
      </footer>

      <PrivacySanitizerModal
        open={modalOpen}
        stage={stage}
        privacyReport={privacyReport}
      />
    </main>
  );
}
