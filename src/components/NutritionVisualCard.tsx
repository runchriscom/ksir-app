"use client";

import * as React from "react";
import { BarChart3, PieChart } from "lucide-react";
import { GOAL_LABELS } from "@/lib/nutrition/metabolism";
import {
  buildGoalVsActualBars,
  buildMacroPieSlices,
  type IntakeMetrics,
} from "@/lib/nutrition/visualization";
import type { MetabolismTarget, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NutritionVisualCardProps {
  profile: UserProfile;
  metabolism: MetabolismTarget;
  actualIntake: IntakeMetrics;
}

const DONUT_RADIUS = 62;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const TARGET_LINE_PCT = (100 / 130) * 100; // 76.923%
const HALF_LINE_PCT = (50 / 130) * 100; // 38.461%

export function NutritionVisualCard({
  profile,
  metabolism,
  actualIntake,
}: NutritionVisualCardProps) {
  const [pieMode, setPieMode] = React.useState<"actual" | "target">(
    actualIntake.hasActual ? "actual" : "target"
  );
  const [userPickedPieMode, setUserPickedPieMode] = React.useState(false);
  const [hoveredSliceKey, setHoveredSliceKey] = React.useState<string | null>(
    null
  );
  const [hoveredBarKey, setHoveredBarKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!userPickedPieMode) {
      setPieMode(actualIntake.hasActual ? "actual" : "target");
    }
  }, [actualIntake.hasActual, userPickedPieMode]);

  const effectivePieMode =
    pieMode === "actual" && !actualIntake.hasActual ? "target" : pieMode;

  const pieSlices = React.useMemo(() => {
    if (effectivePieMode === "actual" && actualIntake.hasActual) {
      return buildMacroPieSlices(
        actualIntake.proteinG,
        actualIntake.carbsG,
        actualIntake.fatG
      );
    }
    return buildMacroPieSlices(
      metabolism.macrosTarget.proteinG,
      metabolism.macrosTarget.carbsG,
      metabolism.macrosTarget.fatG
    );
  }, [
    effectivePieMode,
    actualIntake.hasActual,
    actualIntake.proteinG,
    actualIntake.carbsG,
    actualIntake.fatG,
    metabolism.macrosTarget.proteinG,
    metabolism.macrosTarget.carbsG,
    metabolism.macrosTarget.fatG,
  ]);

  const pieTotalKcal = React.useMemo(() => {
    if (effectivePieMode === "actual" && actualIntake.hasActual) {
      return actualIntake.calories;
    }
    return metabolism.dailyCalorieTarget;
  }, [
    effectivePieMode,
    actualIntake.hasActual,
    actualIntake.calories,
    metabolism.dailyCalorieTarget,
  ]);

  const bars = React.useMemo(
    () => buildGoalVsActualBars(metabolism, actualIntake),
    [metabolism, actualIntake]
  );

  const caloriePct = actualIntake.hasActual
    ? Math.round((actualIntake.calories / Math.max(1, metabolism.dailyCalorieTarget)) * 100)
    : 0;

  const activeSlice =
    pieSlices.find((s) => s.key === hoveredSliceKey) ?? null;

  // Compute cumulative SVG dash offsets for donut segments
  const donutSegments = React.useMemo(() => {
    let accumulatedPct = 0;
    return pieSlices.map((slice) => {
      const length = (slice.pct / 100) * DONUT_CIRCUMFERENCE;
      const offset = -((accumulatedPct / 100) * DONUT_CIRCUMFERENCE);
      accumulatedPct += slice.pct;
      return {
        ...slice,
        strokeLength: Math.max(0, length),
        strokeOffset: offset,
      };
    });
  }, [pieSlices]);

  return (
    <section className="rounded-3xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
      {/* 顶栏标题与当前数据源状态 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1677FF]">
            <PieChart className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
                营养参数可视化
              </h2>
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                {actualIntake.sourceLabel}
              </span>
            </div>
            <p className="text-xs text-[#64748B]">
              {GOAL_LABELS[profile.goal].label}标准 · 饼图看三大供能比，柱图看每日达成度
            </p>
          </div>
        </div>

        <div className="rounded-full border border-[#E6ECF5] bg-[#FAFCFF] px-3.5 py-1.5 text-xs font-medium text-[#334155] tabular-nums">
          {actualIntake.hasActual ? (
            <span>
              当前 <strong className="text-[#1677FF]">{actualIntake.calories}</strong> /{" "}
              {metabolism.dailyCalorieTarget} kcal ({caloriePct}%)
            </span>
          ) : (
            <span>
              每日目标 <strong className="text-[#1677FF]">{metabolism.dailyCalorieTarget}</strong>{" "}
              kcal
            </span>
          )}
        </div>
      </div>

      {/* 主体双栏图表区 */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* 左侧：供能结构饼状图 */}
        <div className="lg:col-span-5 rounded-2xl border border-[#F1F5F9] bg-[#FAFCFF] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#334155]">
              供能结构占比
            </span>
            <div className="inline-flex rounded-xl bg-[#EEF2F7] p-0.5">
              <button
                type="button"
                disabled={!actualIntake.hasActual}
                onClick={() => {
                  setUserPickedPieMode(true);
                  setPieMode("actual");
                }}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                  effectivePieMode === "actual"
                    ? "bg-white text-[#1677FF] shadow-xs"
                    : "text-[#64748B] hover:text-[#0F172A] disabled:opacity-40 disabled:cursor-not-allowed"
                )}
              >
                当前摄入
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserPickedPieMode(true);
                  setPieMode("target");
                }}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                  effectivePieMode === "target"
                    ? "bg-white text-[#1677FF] shadow-xs"
                    : "text-[#64748B] hover:text-[#0F172A]"
                )}
              >
                每日目标
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            {/* SVG 环形饼图 */}
            <div className="relative h-40 w-40 shrink-0">
              <svg
                viewBox="0 0 180 180"
                className="h-full w-full -rotate-90"
                aria-label="营养供能比例饼状图"
              >
                <circle
                  cx="90"
                  cy="90"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="22"
                />
                {donutSegments.map((seg) => {
                  const isDimmed =
                    hoveredSliceKey !== null && hoveredSliceKey !== seg.key;
                  return (
                    <circle
                      key={seg.key}
                      cx="90"
                      cy="90"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={hoveredSliceKey === seg.key ? 25 : 22}
                      strokeDasharray={`${seg.strokeLength} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={seg.strokeOffset}
                      className="cursor-pointer transition-all duration-300"
                      style={{ opacity: isDimmed ? 0.35 : 1 }}
                      onMouseEnter={() => setHoveredSliceKey(seg.key)}
                      onMouseLeave={() => setHoveredSliceKey(null)}
                    />
                  );
                })}
              </svg>

              {/* 圆心指标显示 */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {activeSlice ? (
                  <>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      {activeSlice.label} {activeSlice.pct}%
                    </span>
                    <span className="text-lg font-bold text-[#0F172A] tabular-nums leading-tight">
                      {activeSlice.grams}g
                    </span>
                    <span className="text-[10px] text-[#94A3B8] tabular-nums">
                      {activeSlice.kcal} kcal
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] text-[#64748B]">
                      {effectivePieMode === "actual" ? "当前总摄入" : "日建议总量"}
                    </span>
                    <span className="text-xl font-bold text-[#0F172A] tabular-nums leading-tight">
                      {pieTotalKcal}
                    </span>
                    <span className="text-[10px] text-[#94A3B8]">kcal</span>
                  </>
                )}
              </div>
            </div>

            {/* 三行紧凑图例 */}
            <div className="w-full sm:w-auto flex-1 space-y-2">
              {pieSlices.map((slice) => {
                const isActive = hoveredSliceKey === slice.key;
                return (
                  <div
                    key={slice.key}
                    onMouseEnter={() => setHoveredSliceKey(slice.key)}
                    onMouseLeave={() => setHoveredSliceKey(null)}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs transition cursor-pointer",
                      isActive ? "bg-white shadow-xs ring-1 ring-[#DCE5F2]" : "bg-white/60"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="font-medium text-[#334155]">
                        {slice.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-semibold text-[#0F172A]">
                        {slice.grams}g
                      </span>
                      <span className="w-9 text-right text-[#64748B]">
                        {slice.pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 右侧：目标 vs 当前摄入分组柱状图 */}
        <div className="lg:col-span-7 rounded-2xl border border-[#F1F5F9] bg-[#FAFCFF] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-[#1677FF]" />
              <span className="text-xs font-semibold text-[#334155]">
                每日目标 vs 当前摄入
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-[#64748B]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#DBEAFE]" />
                目标基准 (100%)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#1677FF]" />
                当前摄入
              </span>
            </div>
          </div>

          {/* 柱图区域（0% ~ 130% 等比例高度，100% 基准线与目标柱顶对齐） */}
          <div className="relative mt-5 h-44 px-1 sm:px-3">
            {/* 100% 目标虚线 */}
            <div
              className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#93C5FD]"
              style={{ bottom: `${TARGET_LINE_PCT}%` }}
            >
              <span className="absolute -top-4 right-1 text-[10px] font-medium text-[#1677FF]">
                目标 100%
              </span>
            </div>

            {/* 50% 参考虚线 */}
            <div
              className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#E2E8F0]"
              style={{ bottom: `${HALF_LINE_PCT}%` }}
            />

            {/* 底部基线 */}
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 border-b border-[#E2E8F0]" />

            <div className="relative z-10 grid h-full grid-cols-4 gap-2 sm:gap-5 items-end">
              {bars.map((bar) => {
                const actualPctHeight = (bar.barHeightPct / 130) * 100;
                const fillColor = bar.isOver ? "#F53F3F" : bar.color;
                const isHovered = hoveredBarKey === bar.key;

                return (
                  <div
                    key={bar.key}
                    onMouseEnter={() => setHoveredBarKey(bar.key)}
                    onMouseLeave={() => setHoveredBarKey(null)}
                    className="relative flex h-full items-end justify-center gap-1.5 sm:gap-2 cursor-pointer"
                  >
                    {/* 悬浮/超标差额提示 */}
                    {(isHovered || bar.isOver) && actualIntake.hasActual && (
                      <div
                        className={cn(
                          "pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-xs",
                          bar.isOver
                            ? "bg-[#FEF2F2] text-[#F53F3F]"
                            : "bg-white text-[#0F172A] border border-[#E6ECF5]"
                        )}
                      >
                        {bar.delta >= 0
                          ? `超 +${bar.delta}${bar.unit}`
                          : `差 ${Math.abs(bar.delta)}${bar.unit}`}
                      </div>
                    )}

                    {/* 目标柱（固定 100% 高度） */}
                    <div
                      className="w-5 sm:w-7 rounded-t-lg bg-[#DBEAFE] transition-all duration-300"
                      style={{ height: `${TARGET_LINE_PCT}%` }}
                      title={`${bar.label}目标: ${bar.target}${bar.unit}`}
                    />

                    {/* 当前摄入柱 */}
                    <div className="relative flex h-full items-end">
                      <div
                        className={cn(
                          "w-5 sm:w-7 rounded-t-lg transition-all duration-300",
                          !actualIntake.hasActual && "opacity-35"
                        )}
                        style={{
                          height: actualIntake.hasActual
                            ? `${Math.max(4, actualPctHeight)}%`
                            : "4%",
                          backgroundColor: actualIntake.hasActual
                            ? fillColor
                            : "#CBD5E1",
                        }}
                        title={`${bar.label}当前: ${bar.actual}${bar.unit}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 柱图底轴指标与数值 */}
          <div className="mt-2.5 grid grid-cols-4 gap-2 sm:gap-5 px-1 sm:px-3 text-center">
            {bars.map((bar) => (
              <div key={bar.key} className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-[#0F172A]">
                  {bar.label}
                </div>
                <div className="truncate text-[11px] font-medium text-[#475569] tabular-nums">
                  {bar.actual}/{bar.target}
                  {bar.unit === "g" ? "g" : ""}
                </div>
                <div
                  className={cn(
                    "text-[10px] font-semibold tabular-nums",
                    !actualIntake.hasActual
                      ? "text-[#94A3B8]"
                      : bar.isOver
                        ? "text-[#F53F3F]"
                        : "text-[#1677FF]"
                  )}
                >
                  {actualIntake.hasActual ? `${bar.ratioPct}%` : "待输入"}
                </div>
              </div>
            ))}
          </div>

          {!actualIntake.hasActual && (
            <p className="mt-2.5 text-center text-[11px] text-[#94A3B8]">
              上传账单或右侧快捷记一餐后自动填充当前摄入柱
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
