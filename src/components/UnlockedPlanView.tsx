"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Copy,
} from "lucide-react";
import type {
  BrandSwapFormulaItem,
  KsirAnalysisResult,
  PlanPeriod,
  PlanStageItem,
} from "@/lib/types";
import {
  generateActionChecklist,
  generateKsirCalendarIcs,
} from "@/lib/nutrition/calendar-ics";
import { getCompletedStageIds, saveCompletedStageIds } from "@/lib/storage";
import { CompletionAwardCard } from "@/components/CompletionAwardCard";
import { Dialog } from "@/components/ui/dialog";

interface UnlockedPlanViewProps {
  outTradeNo: string;
  analysisResult: KsirAnalysisResult;
  initialPeriod?: PlanPeriod;
}

const PERIOD_TABS: { key: PlanPeriod; label: string }[] = [
  { key: "weekly", label: "周计划 7天" },
  { key: "monthly", label: "月计划 30天" },
  { key: "quarterly", label: "季度 90天" },
];

export function UnlockedPlanView({
  outTradeNo,
  analysisResult,
  initialPeriod = "monthly",
}: UnlockedPlanViewProps) {
  const [activePeriod, setActivePeriod] = useState<PlanPeriod>(initialPeriod);
  const [activeTab, setActiveTab] = useState<"stages" | "swaps">("stages");
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedStage, setSelectedStage] = useState<PlanStageItem | null>(null);
  const [selectedSwap, setSelectedSwap] = useState<BrandSwapFormulaItem | null>(null);
  const [awardModalOpen, setAwardModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const plan =
    analysisResult.cyclePlans[activePeriod] ?? analysisResult.cyclePlans.monthly;

  useEffect(() => {
    setCompletedIds(getCompletedStageIds(outTradeNo, activePeriod));
  }, [outTradeNo, activePeriod]);

  const toggleStage = (stageId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(stageId)
        ? prev.filter((id) => id !== stageId)
        : [...prev, stageId];
      saveCompletedStageIds(outTradeNo, activePeriod, next);
      return next;
    });
  };

  const completedCount = plan.stages.filter((s) =>
    completedIds.includes(s.id)
  ).length;
  const totalStages = plan.stages.length || 1;
  const progressPct = Math.round((completedCount / totalStages) * 100);
  const allDone = completedCount === plan.stages.length && plan.stages.length > 0;

  const handleDownloadIcs = () => {
    const ics = generateKsirCalendarIcs(analysisResult, activePeriod);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ksir-${activePeriod}-${outTradeNo.slice(-6)}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyChecklist = async () => {
    const text = generateActionChecklist(analysisResult, activePeriod);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted headless environments
    }
  };

  return (
    <div className="space-y-4">
      {/* 顶部紧凑控制台 */}
      <section className="rounded-3xl border border-[#E6ECF5] bg-white p-4 shadow-sm space-y-3.5">
        {/* 周期切换胶囊 */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F1F5F9] p-1">
          {PERIOD_TABS.map((tab) => {
            const active = activePeriod === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActivePeriod(tab.key)}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-white text-[#1677FF] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 细进度条 */}
        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#334155]">{plan.title}执行进度</span>
            <span className="font-semibold text-[#1677FF]">
              已完成 {completedCount}/{plan.stages.length}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="h-full rounded-full bg-[#1677FF] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* 3 键轻量图标操作栏 */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E6ECF5] bg-[#FAFCFF] py-2 text-xs font-medium text-[#334155] transition hover:border-[#1677FF] hover:text-[#1677FF]"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-[#1677FF]" />
            日历 .ics
          </button>

          <button
            type="button"
            onClick={() => void handleCopyChecklist()}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E6ECF5] bg-[#FAFCFF] py-2 text-xs font-medium text-[#334155] transition hover:border-[#1677FF] hover:text-[#1677FF]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" />
                已复制
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#1677FF]" />
                复制清单
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAwardModalOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#E6ECF5] bg-[#FAFCFF] py-2 text-xs font-medium text-[#334155] transition hover:border-[#F59E0B] hover:text-[#D97706]"
          >
            <Award className="h-3.5 w-3.5 text-[#F59E0B]" />
            {allDone ? "查看勋章" : "结业预览"}
          </button>
        </div>
      </section>

      {/* 二级分段切换：执行路线 | 外卖平替 */}
      <div className="space-y-3">
        <div className="inline-flex rounded-2xl bg-[#EEF2F7] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("stages")}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "stages"
                ? "bg-white text-[#0F172A] shadow-sm"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            执行路线 ({plan.stages.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("swaps")}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === "swaps"
                ? "bg-white text-[#0F172A] shadow-sm"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            外卖平替 ({plan.brandSwapFormula.length})
          </button>
        </div>

        {/* 单行清单卡片 */}
        {activeTab === "stages" ? (
          <div className="overflow-hidden rounded-3xl border border-[#E6ECF5] bg-white divide-y divide-[#F1F5F9] shadow-sm">
            {plan.stages.map((stage) => {
              const done = completedIds.includes(stage.id);
              return (
                <div
                  key={stage.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[#FAFCFF]"
                >
                  <button
                    type="button"
                    aria-label={done ? `取消完成 ${stage.label}` : `标记完成 ${stage.label}`}
                    onClick={() => toggleStage(stage.id)}
                    className="shrink-0 text-[#94A3B8] transition hover:text-[#1677FF]"
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedStage(stage)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium ${
                          done ? "text-[#94A3B8] line-through" : "text-[#0F172A]"
                        }`}
                      >
                        {stage.focusTitle}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-xs font-medium text-[#64748B]">
                        {stage.targetKcal} kcal
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-[#E6ECF5] bg-white divide-y divide-[#F1F5F9] shadow-sm">
            {plan.brandSwapFormula.map((swap) => (
              <button
                key={swap.id}
                type="button"
                onClick={() => setSelectedSwap(swap)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#FAFCFF]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <img
                    src="/images/menu-swaps.png"
                    alt="外卖平替"
                    className="h-8 w-8 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">
                      {swap.toOrder}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      替换 {swap.fromDish}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#059669]">
                    -{swap.caloriesSaved} kcal
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 完成全部打卡自动点亮结业勋章 */}
      {allDone && (
        <CompletionAwardCard
          outTradeNo={outTradeNo}
          goal={analysisResult.profile.goal}
          plan={plan}
          dailyCalorieTarget={analysisResult.metabolism.dailyCalorieTarget}
        />
      )}

      {/* 阶段详情弹窗 */}
      <Dialog
        open={Boolean(selectedStage)}
        onClose={() => setSelectedStage(null)}
        title={selectedStage ? `${selectedStage.label} · ${selectedStage.focusTitle}` : ""}
      >
        {selectedStage && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-[#F0F7FF] px-4 py-3">
              <span className="text-xs font-medium text-[#475569]">本阶段每日目标</span>
              <span className="text-base font-bold text-[#1677FF]">
                {selectedStage.targetKcal} kcal / 天
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="rounded-2xl border border-[#E6ECF5] p-3.5">
                <p className="text-xs font-semibold text-[#64748B]">三餐外食安排</p>
                <p className="mt-1 text-[#0F172A] leading-relaxed">
                  {selectedStage.mealPlanSummary}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6ECF5] p-3.5">
                <p className="text-xs font-semibold text-[#64748B]">长官控卡技巧</p>
                <p className="mt-1 text-[#0F172A] leading-relaxed">
                  {selectedStage.actionTip}
                </p>
              </div>

              <div className="rounded-2xl bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-medium text-[#059669]">
                预期体感：{selectedStage.expectedWeightNote}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                toggleStage(selectedStage.id);
                setSelectedStage(null);
              }}
              className="w-full rounded-2xl bg-[#1677FF] py-3 text-sm font-semibold text-white transition hover:bg-[#0E5CE5]"
            >
              {completedIds.includes(selectedStage.id)
                ? "取消已完成标记"
                : "标记本阶段已完成"}
            </button>
          </div>
        )}
      </Dialog>

      {/* 平替详情弹窗 */}
      <Dialog
        open={Boolean(selectedSwap)}
        onClose={() => setSelectedSwap(null)}
        title="外卖无痛平替公式"
      >
        {selectedSwap && (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-[#FEF2F2] px-4 py-3">
              <p className="text-[11px] font-medium text-[#DC2626]">少点高负担餐</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                {selectedSwap.fromDish}
              </p>
            </div>

            <div className="rounded-2xl bg-[#ECFDF5] px-4 py-3">
              <p className="text-[11px] font-medium text-[#059669]">推荐替换点法</p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                {selectedSwap.toOrder}
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#059669]">
                <span>少摄入 {selectedSwap.caloriesSaved} kcal</span>
                {selectedSwap.proteinDeltaG > 0 && (
                  <span>· 蛋白 +{selectedSwap.proteinDeltaG}g</span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569]">
              <p className="font-semibold text-[#1677FF]">支付宝点单省钱攻略</p>
              <p className="mt-1 leading-relaxed">{selectedSwap.alipayPerkTip}</p>
            </div>
          </div>
        )}
      </Dialog>

      {/* 结业勋章预览弹窗 */}
      <Dialog
        open={awardModalOpen}
        onClose={() => setAwardModalOpen(false)}
        title={`${plan.title} · 结业激励预演`}
      >
        <CompletionAwardCard
          outTradeNo={outTradeNo}
          goal={analysisResult.profile.goal}
          plan={plan}
          dailyCalorieTarget={analysisResult.metabolism.dailyCalorieTarget}
        />
      </Dialog>
    </div>
  );
}
