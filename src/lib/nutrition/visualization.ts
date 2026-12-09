import { parseQuickMealText } from "@/lib/nutrition/takeaway-kb";
import type { MetabolismTarget, QuickMealInput, UserGoal } from "@/lib/types";

export interface IntakeMetrics {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sourceLabel: string;
  hasActual: boolean;
}

export interface MacroPieSlice {
  key: "protein" | "carbs" | "fat";
  label: string;
  grams: number;
  kcal: number;
  pct: number;
  color: string;
}

export interface MetricBarItem {
  key: "calories" | "protein" | "carbs" | "fat";
  label: string;
  unit: "kcal" | "g";
  target: number;
  actual: number;
  ratioPct: number;
  barHeightPct: number;
  delta: number;
  isOver: boolean;
  color: string;
}

export const EMPTY_INTAKE_METRICS: IntakeMetrics = {
  calories: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  sourceLabel: "待导入当前摄入",
  hasActual: false,
};

/**
 * Computes normalized macro energy percentages (always summing to 100 when non-zero).
 */
export function buildMacroPieSlices(
  proteinG: number,
  carbsG: number,
  fatG: number
): MacroPieSlice[] {
  const safeP = Math.max(0, Math.round(proteinG));
  const safeC = Math.max(0, Math.round(carbsG));
  const safeF = Math.max(0, Math.round(fatG));

  const pKcal = safeP * 4;
  const cKcal = safeC * 4;
  const fKcal = safeF * 9;
  const totalKcal = pKcal + cKcal + fKcal;

  if (totalKcal <= 0) {
    return [
      { key: "protein", label: "蛋白", grams: 0, kcal: 0, pct: 0, color: "#00B42A" },
      { key: "carbs", label: "碳水", grams: 0, kcal: 0, pct: 0, color: "#1677FF" },
      { key: "fat", label: "脂肪", grams: 0, kcal: 0, pct: 0, color: "#FF7D00" },
    ];
  }

  const rawP = (pKcal / totalKcal) * 100;
  const rawC = (cKcal / totalKcal) * 100;
  const rawF = (fKcal / totalKcal) * 100;

  const pcts = [Math.floor(rawP), Math.floor(rawC), Math.floor(rawF)];
  const remainders = [
    { idx: 0, rem: rawP - pcts[0] },
    { idx: 1, rem: rawC - pcts[1] },
    { idx: 2, rem: rawF - pcts[2] },
  ].sort((a, b) => b.rem - a.rem);

  let diff = 100 - (pcts[0] + pcts[1] + pcts[2]);
  for (let i = 0; i < remainders.length && diff > 0; i++) {
    pcts[remainders[i].idx] += 1;
    diff -= 1;
  }

  return [
    {
      key: "protein",
      label: "蛋白",
      grams: safeP,
      kcal: pKcal,
      pct: pcts[0],
      color: "#00B42A",
    },
    {
      key: "carbs",
      label: "碳水",
      grams: safeC,
      kcal: cKcal,
      pct: pcts[1],
      color: "#1677FF",
    },
    {
      key: "fat",
      label: "脂肪",
      grams: safeF,
      kcal: fKcal,
      pct: pcts[2],
      color: "#FF7D00",
    },
  ];
}

/**
 * Builds 4 normalized goal vs actual comparison bars (target fixed at 100%, actual capped at 130%).
 */
export function buildGoalVsActualBars(
  metabolism: MetabolismTarget,
  actual: IntakeMetrics
): MetricBarItem[] {
  const specs: Array<{
    key: MetricBarItem["key"];
    label: string;
    unit: "kcal" | "g";
    target: number;
    actualVal: number;
    color: string;
  }> = [
    {
      key: "calories",
      label: "热量",
      unit: "kcal",
      target: metabolism.dailyCalorieTarget,
      actualVal: actual.calories,
      color: "#0E5CE5",
    },
    {
      key: "protein",
      label: "蛋白",
      unit: "g",
      target: metabolism.macrosTarget.proteinG,
      actualVal: actual.proteinG,
      color: "#00B42A",
    },
    {
      key: "carbs",
      label: "碳水",
      unit: "g",
      target: metabolism.macrosTarget.carbsG,
      actualVal: actual.carbsG,
      color: "#1677FF",
    },
    {
      key: "fat",
      label: "脂肪",
      unit: "g",
      target: metabolism.macrosTarget.fatG,
      actualVal: actual.fatG,
      color: "#FF7D00",
    },
  ];

  return specs.map((s) => {
    const safeTarget = Math.max(1, Math.round(s.target));
    const safeActual = actual.hasActual ? Math.max(0, Math.round(s.actualVal)) : 0;
    const ratioPct = actual.hasActual ? Math.round((safeActual / safeTarget) * 100) : 0;
    const barHeightPct = Math.min(130, ratioPct);
    const delta = safeActual - safeTarget;
    const isOver = actual.hasActual && ratioPct > 115;

    return {
      key: s.key,
      label: s.label,
      unit: s.unit,
      target: safeTarget,
      actual: safeActual,
      ratioPct,
      barHeightPct,
      delta,
      isOver,
      color: s.color,
    };
  });
}

/**
 * Aggregates queued quick-log meals in real time using the takeaway nutrition KB.
 */
export function aggregateQuickMealsIntake(
  quickMeals: QuickMealInput[],
  goal: UserGoal
): IntakeMetrics | null {
  if (!quickMeals || quickMeals.length === 0) return null;

  let calories = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;

  for (let i = 0; i < quickMeals.length; i++) {
    const qm = quickMeals[i];
    const parsed = parseQuickMealText({
      id: qm.id ?? `qm_${i}`,
      text: qm.text,
      presetId: qm.presetId,
      date: qm.date,
      amount: qm.amount,
      goal,
    });
    calories += parsed.calories;
    proteinG += parsed.proteinG;
    carbsG += parsed.carbsG;
    fatG += parsed.fatG;
  }

  return {
    calories: Math.round(calories),
    proteinG: Math.round(proteinG),
    carbsG: Math.round(carbsG),
    fatG: Math.round(fatG),
    sourceLabel: `快捷记餐实时预览（${quickMeals.length} 餐）`,
    hasActual: true,
  };
}
