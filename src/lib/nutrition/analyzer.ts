import type {
  DailyCaloriePoint,
  FunInsights,
  KsirAnalysisResult,
  KsirSummary,
  KsirTeaserResult,
  MealEntry,
  MealRating,
  MetabolismTarget,
  QuickMealInput,
  SanitizedTransaction,
  UserProfile,
} from "@/lib/types";
import {
  calculateMetabolism,
  stepsFromCalories,
} from "@/lib/nutrition/metabolism";
import {
  buildCyclePlanPreviews,
  buildCyclePlans,
} from "@/lib/nutrition/plan-generator";
import {
  isFoodOrDrinkTransaction,
  parseQuickMealText,
  resolveTransactionToMeal,
} from "@/lib/nutrition/takeaway-kb";

function clamp(num: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, num));
}

function buildNutritionVerdict(input: {
  profile: UserProfile;
  metabolism: MetabolismTarget;
  avgProteinG: number;
  avgCarbsG: number;
  avgFatG: number;
  avgCaloriesPerDay: number;
  redMeals: number;
  lateNightCount: number;
}): string {
  const { profile, metabolism } = input;
  const refProtein = Math.round(metabolism.macrosTarget.proteinG * 0.65);
  const refFat = Math.round(metabolism.macrosTarget.fatG * 0.65);
  const refCarbs = Math.round(metabolism.macrosTarget.carbsG * 0.65);

  const issues: string[] = [];
  if (input.avgProteinG < refProtein * 0.8) {
    issues.push(`蛋白质日均偏低 ${Math.max(8, refProtein - input.avgProteinG)}g`);
  }
  if (input.avgFatG > refFat * 1.15) {
    issues.push("外食隐形油脂占比偏高");
  } else if (input.avgCarbsG > refCarbs * 1.15) {
    issues.push("精制碳水与甜饮偏多");
  }
  if (input.lateNightCount >= 2) {
    issues.push(`含 ${input.lateNightCount} 次夜间进食`);
  }

  if (issues.length === 0) {
    if (profile.goal === "muscle_gain") {
      return "当前外食蛋白密度与热量搭配良好，按周期计划稳步推进即可。";
    }
    return "当前饮食三大营养素比例较均衡，可定制周期计划持续保持。";
  }

  const goalAction =
    profile.goal === "muscle_gain"
      ? "建议搭配高蛋白增肌外食方案。"
      : profile.goal === "fat_loss"
        ? "建议定制周期平替方案温和控卡。"
        : "建议微调配菜与饮品糖度使三餐更稳。";

  return `营养构成诊断：${issues.join("，")}；${goalAction}`;
}

export function recomputeAnalysisFromMeals(input: {
  profile: UserProfile;
  metabolism?: MetabolismTarget;
  meals: MealEntry[];
}): KsirAnalysisResult {
  const metabolism = input.metabolism ?? calculateMetabolism(input.profile);
  const meals = [...input.meals].sort((a, b) =>
    `${b.date} ${b.timeStr}`.localeCompare(`${a.date} ${a.timeStr}`)
  );

  const dayMap = new Map<string, MealEntry[]>();
  for (const m of meals) {
    const list = dayMap.get(m.date) ?? [];
    list.push(m);
    dayMap.set(m.date, list);
  }

  const budget = metabolism.dailyTakeawayBudget;
  const dailyCalendar: DailyCaloriePoint[] = Array.from(dayMap.entries())
    .map(([date, list]) => {
      const totalCalories = list.reduce((s, x) => s + x.calories, 0);
      const avgProtein = list.reduce((s, x) => s + x.proteinG, 0);
      const hasRed = list.some((x) => x.rating === "red");
      const hasYellow = list.some((x) => x.rating === "yellow");
      let rating: MealRating = "green";

      if (input.profile.goal === "muscle_gain") {
        if (totalCalories > budget * 1.35 || avgProtein < 18 || hasRed) {
          rating = "red";
        } else if (totalCalories > budget * 1.15 || avgProtein < 28 || hasYellow) {
          rating = "yellow";
        }
      } else {
        if (totalCalories > budget * 1.15 || hasRed) rating = "red";
        else if (totalCalories > budget * 0.88 || hasYellow) rating = "yellow";
      }

      return {
        date,
        totalCalories,
        budgetCalories: budget,
        mealCount: list.length,
        rating,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalTakeawayMeals = meals.length;
  const greenMeals = meals.filter((m) => m.rating === "green").length;
  const yellowMeals = meals.filter((m) => m.rating === "yellow").length;
  const redMeals = meals.filter((m) => m.rating === "red").length;
  const fuzzyMealsCount = meals.filter((m) => m.source === "bill_fuzzy").length;
  const lateNightMealsCount = meals.filter((m) => m.isLateNight).length;
  const totalTakeawaySpent = Number(
    meals.reduce((s, m) => s + m.amount, 0).toFixed(2)
  );
  const totalCaloriesTracked = meals.reduce((s, m) => s + m.calories, 0);
  const potentialMonthlyKcalSaved = meals.reduce(
    (s, m) => s + Math.max(0, m.swapTip.caloriesSaved),
    0
  );

  const trackedDays = Math.max(1, dailyCalendar.length);
  const totalP = meals.reduce((s, m) => s + m.proteinG, 0);
  const totalC = meals.reduce((s, m) => s + m.carbsG, 0);
  const totalF = meals.reduce((s, m) => s + m.fatG, 0);

  const avgCaloriesPerTrackedDay = Math.round(totalCaloriesTracked / trackedDays);
  const avgProteinPerTrackedDay = Math.round(totalP / trackedDays);
  const avgCarbsPerTrackedDay = Math.round(totalC / trackedDays);
  const avgFatPerTrackedDay = Math.round(totalF / trackedDays);

  const avgMealsPerTrackedDay =
    totalTakeawayMeals > 0 ? totalTakeawayMeals / trackedDays : 1;
  const expectedShare = clamp(avgMealsPerTrackedDay * 0.36, 0.38, 0.9);
  const expectedCaloriesPerTrackedDay = Math.max(
    320,
    Math.round(metabolism.dailyCalorieTarget * expectedShare)
  );
  const solidFoodMeals = meals.filter(
    (m) => m.category !== "coffee" && m.category !== "milk_tea"
  );
  const avgProteinPerSolidMeal =
    solidFoodMeals.length > 0
      ? solidFoodMeals.reduce((s, m) => s + m.proteinG, 0) /
        solidFoodMeals.length
      : avgProteinPerTrackedDay;
  const targetProteinPerMeal = Math.max(
    22,
    Math.round(metabolism.macrosTarget.proteinG * 0.27)
  );

  let completionScore = 75;
  if (totalTakeawayMeals > 0) {
    const greenRatio = greenMeals / totalTakeawayMeals;
    const redRatio = redMeals / totalTakeawayMeals;
    const latePenalty = (lateNightMealsCount / totalTakeawayMeals) * 18;
    const calorieFitRatio =
      expectedCaloriesPerTrackedDay > 0
        ? avgCaloriesPerTrackedDay / expectedCaloriesPerTrackedDay
        : 1;

    if (input.profile.goal === "muscle_gain") {
      const proteinHit = clamp(
        avgProteinPerSolidMeal / targetProteinPerMeal,
        0.4,
        1.15
      );
      const raw =
        54 +
        greenRatio * 34 +
        (proteinHit - 0.55) * 26 -
        redRatio * 24 -
        latePenalty * 0.5;
      completionScore = clamp(Math.round(raw), 32, 98);
    } else if (input.profile.goal === "fat_loss") {
      const overPenalty = Math.max(0, calorieFitRatio - 1.05) * 40;
      const raw =
        58 +
        greenRatio * 40 -
        redRatio * 28 -
        overPenalty -
        latePenalty;
      completionScore = clamp(Math.round(raw), 28, 98);
    } else {
      const overPenalty = Math.max(0, calorieFitRatio - 1.08) * 32;
      const raw =
        60 +
        greenRatio * 36 -
        redRatio * 22 -
        overPenalty -
        latePenalty * 0.7;
      completionScore = clamp(Math.round(raw), 30, 98);
    }
  }

  let dailyDelta = 0;
  if (input.profile.goal === "fat_loss") {
    const targetGap = metabolism.dailyCalorieTarget - metabolism.tdee;
    const adherenceShift =
      completionScore >= 85 ? -40 : completionScore >= 60 ? 150 : 340;
    dailyDelta = targetGap + adherenceShift;
  } else if (input.profile.goal === "muscle_gain") {
    dailyDelta = completionScore >= 85 ? 250 : completionScore >= 60 ? 180 : 120;
  } else {
    dailyDelta = completionScore >= 80 ? 0 : Math.round((75 - completionScore) * 4);
  }

  const estimatedMonthlyWeightDeltaKg = Number(
    clamp((dailyDelta * 30) / 7700, -3.2, 2.4).toFixed(1)
  );

  // Fun stats without premature titles
  let latestMeal: MealEntry | null = null;
  let latestMinuteVal = -1;
  const merchantCounts = new Map<string, number>();

  for (const m of meals) {
    const [hhStr, mmStr] = m.timeStr.split(":");
    const hh = Number.parseInt(hhStr || "12", 10);
    const mm = Number.parseInt(mmStr || "0", 10);
    const shiftedHour = hh < 4 ? hh + 24 : hh;
    const val = shiftedHour * 60 + mm;
    if (val > latestMinuteVal) {
      latestMinuteVal = val;
      latestMeal = m;
    }
    const brand = m.merchant || m.dishName;
    merchantCounts.set(brand, (merchantCounts.get(brand) ?? 0) + 1);
  }

  let topLoyaltyMerchant: string | undefined;
  let topLoyaltyCount = 0;
  for (const [brand, cnt] of merchantCounts.entries()) {
    if (cnt > topLoyaltyCount) {
      topLoyaltyCount = cnt;
      topLoyaltyMerchant = brand;
    }
  }

  const totalStepsEquivalent = stepsFromCalories(totalCaloriesTracked);
  const dateRange =
    dailyCalendar.length > 0
      ? {
          start: dailyCalendar[0].date,
          end: dailyCalendar[dailyCalendar.length - 1].date,
        }
      : { start: "", end: "" };

  const nutritionVerdict = buildNutritionVerdict({
    profile: input.profile,
    metabolism,
    avgProteinG: avgProteinPerTrackedDay,
    avgCarbsG: avgCarbsPerTrackedDay,
    avgFatG: avgFatPerTrackedDay,
    avgCaloriesPerDay: avgCaloriesPerTrackedDay,
    redMeals,
    lateNightCount: lateNightMealsCount,
  });

  const summary: KsirSummary = {
    completionScore,
    isAchieved: completionScore >= 85,
    estimatedMonthlyWeightDeltaKg,
    trackedDays,
    dateRange,
    totalTakeawayMeals,
    greenMeals,
    yellowMeals,
    redMeals,
    fuzzyMealsCount,
    lateNightMealsCount,
    totalTakeawaySpent,
    totalCaloriesTracked,
    potentialMonthlyKcalSaved,
    macrosActualAvg: {
      proteinG: avgProteinPerTrackedDay,
      carbsG: avgCarbsPerTrackedDay,
      fatG: avgFatPerTrackedDay,
      caloriesPerTakeawayDay: avgCaloriesPerTrackedDay,
    },
    nutritionVerdict,
  };

  const funInsights: FunInsights = {
    latestOrderTime: latestMeal?.timeStr,
    latestOrderDish: latestMeal?.dishName,
    latestOrderKcal: latestMeal?.calories,
    topLoyaltyMerchant,
    topLoyaltyCount: topLoyaltyCount > 0 ? topLoyaltyCount : undefined,
    totalStepsEquivalent,
    greenMealCount: greenMeals,
    totalMealCount: totalTakeawayMeals,
  };

  const cyclePlans = buildCyclePlans({
    profile: input.profile,
    metabolism,
    meals,
    summary,
  });

  return {
    profile: input.profile,
    metabolism,
    summary,
    funInsights,
    meals,
    dailyCalendar,
    cyclePlans,
  };
}

export function analyzeTakeawayBill(input: {
  profile: UserProfile;
  transactions: SanitizedTransaction[];
  quickMeals?: QuickMealInput[];
}): KsirAnalysisResult {
  const metabolism = calculateMetabolism(input.profile);
  const meals: MealEntry[] = [];

  let billIdx = 1;
  for (const tx of input.transactions) {
    if (tx.direction !== "支出" || tx.amount <= 0) continue;
    if (!isFoodOrDrinkTransaction(tx.merchant, tx.item, tx.category)) continue;

    meals.push(
      resolveTransactionToMeal({
        id: `meal_${billIdx++}`,
        date: tx.date,
        merchant: tx.merchant,
        item: tx.item,
        amount: tx.amount,
        goal: input.profile.goal,
      })
    );
  }

  let qIdx = 1;
  for (const qm of input.quickMeals ?? []) {
    meals.push(
      parseQuickMealText({
        id: qm.id || `quick_${qIdx++}`,
        text: qm.text,
        presetId: qm.presetId,
        date: qm.date,
        amount: qm.amount,
        goal: input.profile.goal,
      })
    );
  }

  return recomputeAnalysisFromMeals({
    profile: input.profile,
    metabolism,
    meals,
  });
}

export function buildKsirTeaser(result: KsirAnalysisResult): KsirTeaserResult {
  return {
    profile: result.profile,
    metabolism: result.metabolism,
    summary: result.summary,
    funInsights: result.funInsights,
    // Free tier exposes complete diet intake, macro composition, and meal breakdown
    meals: result.meals,
    dailyCalendar: result.dailyCalendar,
    // Strictly keep full CyclePlanDetail (stages, swap playbooks, completion awards) behind payment
    planPreviews: buildCyclePlanPreviews(result.cyclePlans),
  };
}
