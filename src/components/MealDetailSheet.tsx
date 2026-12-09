"use client";

import { Footprints, Sparkles } from "lucide-react";
import { MealCategoryIcon } from "@/components/MealCategoryIcon";
import { Dialog } from "@/components/ui/dialog";
import type { MealEntry } from "@/lib/types";

interface MealDetailSheetProps {
  meal: MealEntry | null;
  onClose: () => void;
  showSwapTip?: boolean;
}

export function MealDetailSheet({
  meal,
  onClose,
  showSwapTip = false,
}: MealDetailSheetProps) {
  const totalMacroCal = meal
    ? Math.max(1, meal.proteinG * 4 + meal.carbsG * 4 + meal.fatG * 9)
    : 1;
  const pPct = meal ? Math.round(((meal.proteinG * 4) / totalMacroCal) * 100) : 0;
  const cPct = meal ? Math.round(((meal.carbsG * 4) / totalMacroCal) * 100) : 0;
  const fPct = Math.max(0, 100 - pPct - cPct);

  const ratingLabel =
    meal?.rating === "green"
      ? "绿灯推荐"
      : meal?.rating === "yellow"
        ? "黄灯微调"
        : "红灯高热";
  const ratingClass =
    meal?.rating === "green"
      ? "bg-[#ECFDF5] text-[#00B42A]"
      : meal?.rating === "yellow"
        ? "bg-[#FFF7ED] text-[#EA580C]"
        : "bg-[#FEF2F2] text-[#F53F3F]";

  return (
    <Dialog
      open={Boolean(meal)}
      onClose={onClose}
      title="单餐营养成分详情"
    >
      {meal && (
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <MealCategoryIcon category={meal.category} size="lg" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-semibold text-[#0F172A] truncate">
                  {meal.dishName}
                </h4>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${ratingClass}`}
                >
                  {ratingLabel}
                </span>
              </div>
              <div className="text-xs text-[#64748B]">
                {meal.date} {meal.timeStr}
                {meal.amount > 0 ? ` · 实付 ¥${meal.amount}` : ""}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#F8FAFD] border border-[#EEF2F7] p-3.5">
              <div className="text-[11px] text-[#64748B]">本餐估算热量</div>
              <div className="text-xl font-bold text-[#0F172A] tabular-nums mt-0.5">
                {meal.calories}{" "}
                <span className="text-xs font-normal text-[#64748B]">kcal</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] text-[#1677FF] mt-1">
                <Footprints className="h-3 w-3" />
                ≈ 支付宝步数 {meal.stepsEquivalent.toLocaleString()}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F2F7FF] border border-[#DCE8FA] p-3.5">
              <div className="text-[11px] text-[#475569]">三大营养素总计</div>
              <div className="text-sm font-bold text-[#1677FF] tabular-nums mt-1">
                蛋白 {meal.proteinG}g
              </div>
              <div className="text-[11px] text-[#64748B] tabular-nums mt-0.5">
                碳水 {meal.carbsG}g · 脂肪 {meal.fatG}g
              </div>
            </div>
          </div>

          {/* 3-Macro Ratio Bar */}
          <div className="rounded-2xl border border-[#EEF2F7] bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
              <span>供能营养比例</span>
              <span className="text-[11px] font-normal text-[#64748B]">
                蛋白 {pPct}% · 碳水 {cPct}% · 脂肪 {fPct}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#F1F5F9]">
              <div className="bg-[#00B42A] h-full" style={{ width: `${pPct}%` }} />
              <div className="bg-[#1677FF] h-full" style={{ width: `${cPct}%` }} />
              <div className="bg-[#FF7D00] h-full" style={{ width: `${fPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#64748B]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#00B42A]" />
                蛋白质 {meal.proteinG}g
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#1677FF]" />
                碳水 {meal.carbsG}g
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#FF7D00]" />
                脂肪 {meal.fatG}g
              </span>
            </div>
          </div>

          {showSwapTip && (
            <div className="rounded-2xl bg-[#F2F7FF] border border-[#DCE8FA] p-4 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <Sparkles className="h-3.5 w-3.5 text-[#1677FF]" />
                周期计划平替：{meal.swapTip.altOrder}
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                {meal.swapTip.reason}
              </p>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
