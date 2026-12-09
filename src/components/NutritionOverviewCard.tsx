"use client";

import React, { useMemo, useState } from "react";
import { ChevronRight, Plus, Sparkles } from "lucide-react";
import type {
  DailyCaloriePoint,
  FunInsights,
  KsirSummary,
  MealEntry,
  MetabolismTarget,
  UserProfile,
} from "@/lib/types";
import { GOAL_LABELS } from "@/lib/nutrition/metabolism";
import { QUICK_MEAL_PRESETS } from "@/lib/nutrition/takeaway-kb";
import { MealCategoryIcon } from "@/components/MealCategoryIcon";
import { MealDetailSheet } from "@/components/MealDetailSheet";
import { Dialog } from "@/components/ui/dialog";

interface NutritionOverviewCardProps {
  outTradeNo: string;
  profile: UserProfile;
  metabolism: MetabolismTarget;
  summary: KsirSummary;
  funInsights: FunInsights;
  meals: MealEntry[];
  dailyCalendar: DailyCaloriePoint[];
  onQuickAddMeal: (text: string, presetId?: string) => void;
  onRefineFuzzyMeal: (mealId: string, presetId: string) => void;
  isPaid?: boolean;
}

type ActiveModal = "none" | "meals_list" | "meal_detail" | "quick_add" | "fuzzy_picker";

export function NutritionOverviewCard({
  outTradeNo: _outTradeNo,
  profile,
  metabolism,
  summary,
  funInsights: _funInsights,
  meals,
  dailyCalendar: _dailyCalendar,
  onQuickAddMeal,
  onRefineFuzzyMeal,
  isPaid = false,
}: NutritionOverviewCardProps) {
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [selectedMeal, setSelectedMeal] = useState<MealEntry | null>(null);
  const [fuzzyTargetMeal, setFuzzyTargetMeal] = useState<MealEntry | null>(null);
  const [quickInput, setQuickInput] = useState("");
  const [returnToMealsList, setReturnToMealsList] = useState(false);

  const macroStats = useMemo(() => {
    const { proteinG, carbsG, fatG } = summary.macrosActualAvg;
    const pCal = Math.max(0, proteinG) * 4;
    const cCal = Math.max(0, carbsG) * 4;
    const fCal = Math.max(0, fatG) * 9;
    const total = pCal + cCal + fCal || 1;
    const proteinPct = Math.round((pCal / total) * 100);
    const carbsPct = Math.round((cCal / total) * 100);
    return {
      proteinG,
      carbsG,
      fatG,
      proteinPct,
      carbsPct,
      fatPct: Math.max(0, 100 - proteinPct - carbsPct),
    };
  }, [summary.macrosActualAvg]);

  const mealCounts = useMemo(() => {
    let green = 0;
    let red = 0;
    let fuzzy = 0;
    for (const m of meals) {
      if (m.rating === "green") green += 1;
      if (m.rating === "red") red += 1;
      if (m.source === "bill_fuzzy") fuzzy += 1;
    }
    return { green, red, fuzzy };
  }, [meals]);

  const avgDailyCalories = summary.macrosActualAvg.caloriesPerTakeawayDay;
  const calorieDelta = avgDailyCalories - metabolism.dailyCalorieTarget;
  const statusBadge =
    calorieDelta <= 50 && calorieDelta >= -150
      ? "热量达标"
      : calorieDelta > 50
        ? `日均多 +${calorieDelta} kcal`
        : `盈余空间 ${Math.abs(calorieDelta)} kcal`;

  const closeAllModals = () => {
    setActiveModal("none");
    setSelectedMeal(null);
    setFuzzyTargetMeal(null);
    setReturnToMealsList(false);
  };

  const handleOpenMealDetail = (meal: MealEntry, fromList: boolean) => {
    setSelectedMeal(meal);
    setReturnToMealsList(fromList);
    setActiveModal("meal_detail");
  };

  const handleOpenFuzzyPicker = (meal: MealEntry) => {
    setFuzzyTargetMeal(meal);
    setActiveModal("fuzzy_picker");
  };

  const handleSubmitQuickMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed) return;
    onQuickAddMeal(trimmed);
    setQuickInput("");
    setActiveModal("none");
  };

  return (
    <>
      <section className="overflow-hidden rounded-3xl border border-[#E6ECF5] bg-white shadow-sm">
        {/* 顶部支付宝蓝紧凑检测卡头 */}
        <div className="bg-gradient-to-r from-[#1677FF] to-[#0E5CE5] px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/menu-macros.png"
                alt="营养检测"
                className="h-8 w-8 rounded-xl bg-white/95 object-cover p-0.5 shadow-sm"
              />
              <div>
                <p className="text-[11px] font-medium text-white/80">
                  饮食营养检测 · {GOAL_LABELS[profile.goal].label}
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tracking-tight">
                    {avgDailyCalories}
                  </span>
                  <span className="text-xs text-white/85">
                    / {metabolism.dailyCalorieTarget} kcal
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {statusBadge}
              </span>
              <p className="mt-1 text-[11px] text-white/75">
                基础 {metabolism.bmr} · 消耗 {metabolism.tdee}
              </p>
            </div>
          </div>
        </div>

        {/* 单条宏量比例带 + 一行三大营养素 */}
        <div className="px-5 py-4">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="bg-[#1677FF] transition-all"
              style={{ width: `${macroStats.proteinPct}%` }}
            />
            <div
              className="bg-[#10B981] transition-all"
              style={{ width: `${macroStats.carbsPct}%` }}
            />
            <div
              className="bg-[#F59E0B] transition-all"
              style={{ width: `${macroStats.fatPct}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
              <span className="inline-flex items-center justify-center gap-1 text-xs text-[#64748B] sm:justify-start">
                <span className="h-2 w-2 rounded-full bg-[#1677FF]" />
                蛋白
              </span>
              <span className="text-xs font-semibold text-[#0F172A]">
                {macroStats.proteinG}g ({macroStats.proteinPct}%)
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
              <span className="inline-flex items-center justify-center gap-1 text-xs text-[#64748B] sm:justify-start">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                碳水
              </span>
              <span className="text-xs font-semibold text-[#0F172A]">
                {macroStats.carbsG}g ({macroStats.carbsPct}%)
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
              <span className="inline-flex items-center justify-center gap-1 text-xs text-[#64748B] sm:justify-start">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                脂肪
              </span>
              <span className="text-xs font-semibold text-[#0F172A]">
                {macroStats.fatG}g ({macroStats.fatPct}%)
              </span>
            </div>
          </div>
        </div>

        {/* 单行外食明细入口栏 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] bg-[#FAFCFF] px-5 py-3">
          <button
            type="button"
            onClick={() => setActiveModal("meals_list")}
            className="flex min-w-0 items-center gap-2.5 text-left transition hover:opacity-80"
          >
            <img
              src="/images/menu-meals.png"
              alt="外食明细"
              className="h-7 w-7 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                <span>外食明细 · {meals.length} 笔</span>
                <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                  {mealCounts.green}绿
                </span>
                {mealCounts.red > 0 && (
                  <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#DC2626]">
                    {mealCounts.red}红
                  </span>
                )}
              </div>
              {mealCounts.fuzzy > 0 && (
                <p className="text-[11px] text-[#D97706]">
                  有 {mealCounts.fuzzy} 笔模糊订单可点击补充菜品
                </p>
              )}
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveModal("quick_add")}
              className="inline-flex items-center gap-1 rounded-full border border-[#D8E5F8] bg-white px-3 py-1.5 text-xs font-medium text-[#1677FF] transition hover:bg-[#F0F7FF]"
            >
              <Plus className="h-3.5 w-3.5" />
              记一餐
            </button>
            <button
              type="button"
              onClick={() => setActiveModal("meals_list")}
              className="inline-flex items-center gap-0.5 rounded-full bg-[#EFF6FF] px-3 py-1.5 text-xs font-medium text-[#1677FF] transition hover:bg-[#E0EEFF]"
            >
              查看明细
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 外食明细列表弹窗 */}
      <Dialog
        open={activeModal === "meals_list"}
        onClose={closeAllModals}
        title={`外食明细 (${meals.length} 笔)`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>点击单笔查看营养拆分与替餐建议</span>
            <button
              type="button"
              onClick={() => setActiveModal("quick_add")}
              className="inline-flex items-center gap-1 font-medium text-[#1677FF] hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              新增一餐
            </button>
          </div>

          <div className="max-h-[60vh] divide-y divide-[#F1F5F9] overflow-y-auto rounded-2xl border border-[#E6ECF5]">
            {meals.map((meal) => {
              const badgeStyle =
                meal.rating === "green"
                  ? "bg-[#ECFDF5] text-[#059669]"
                  : meal.rating === "red"
                    ? "bg-[#FEF2F2] text-[#DC2626]"
                    : "bg-[#FFFBEB] text-[#D97706]";

              return (
                <div
                  key={meal.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 transition hover:bg-[#F8FAFC]"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenMealDetail(meal, true)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <MealCategoryIcon category={meal.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {meal.dishName}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {meal.merchant} · 蛋白 {meal.proteinG}g
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    {meal.source === "bill_fuzzy" && (
                      <button
                        type="button"
                        onClick={() => handleOpenFuzzyPicker(meal)}
                        className="rounded-full bg-[#FFFBEB] px-2.5 py-1 text-[11px] font-medium text-[#D97706] hover:bg-[#FEF3C7]"
                      >
                        选菜品
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenMealDetail(meal, true)}
                      className="flex items-center gap-1"
                    >
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badgeStyle}`}>
                        {meal.calories} kcal
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Dialog>

      {/* 快捷记一餐弹窗 */}
      <Dialog
        open={activeModal === "quick_add"}
        onClose={closeAllModals}
        title="快捷记一餐"
      >
        <form onSubmit={handleSubmitQuickMeal} className="space-y-4">
          <div>
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="输入外卖菜名，如：沙县鸡腿饭、轻食鸡胸沙拉"
              className="w-full rounded-2xl border border-[#DCE5F2] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] outline-none focus:border-[#1677FF] focus:bg-white"
              autoFocus
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-[#64748B]">常用外食速选</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_MEAL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onQuickAddMeal(preset.label, preset.id);
                    setActiveModal("none");
                  }}
                  className="rounded-full border border-[#E6ECF5] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#334155] transition hover:border-[#1677FF] hover:text-[#1677FF]"
                >
                  {preset.label} · {preset.calories}kcal
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!quickInput.trim()}
            className="w-full rounded-2xl bg-[#1677FF] py-3 text-sm font-semibold text-white transition hover:bg-[#0E5CE5] disabled:opacity-40"
          >
            计入营养检测
          </button>
        </form>
      </Dialog>

      {/* 模糊订单选菜品弹窗 */}
      <Dialog
        open={activeModal === "fuzzy_picker"}
        onClose={() => {
          setFuzzyTargetMeal(null);
          setActiveModal("meals_list");
        }}
        title="补充具体菜品"
      >
        <div className="space-y-3">
          {fuzzyTargetMeal && (
            <div className="flex items-center gap-2 rounded-2xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#64748B]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#1677FF]" />
              <span>
                原订单 <strong className="text-[#0F172A]">{fuzzyTargetMeal.dishName}</strong> 仅含商户信息，选定菜品后立即重算热量：
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {QUICK_MEAL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (fuzzyTargetMeal) {
                    onRefineFuzzyMeal(fuzzyTargetMeal.id, preset.id);
                  }
                  setFuzzyTargetMeal(null);
                  setActiveModal("meals_list");
                }}
                className="flex items-center justify-between rounded-2xl border border-[#E6ECF5] px-3.5 py-2.5 text-left text-xs transition hover:border-[#1677FF] hover:bg-[#F0F7FF]"
              >
                <span className="font-semibold text-[#0F172A]">{preset.label}</span>
                <span className="text-[#64748B]">{preset.calories} kcal</span>
              </button>
            ))}
          </div>
        </div>
      </Dialog>

      {/* 单笔餐食明细弹窗（与列表互斥打开） */}
      <MealDetailSheet
        meal={activeModal === "meal_detail" ? selectedMeal : null}
        onClose={() => {
          setSelectedMeal(null);
          setActiveModal(returnToMealsList ? "meals_list" : "none");
        }}
        showSwapTip={isPaid}
      />
    </>
  );
}
