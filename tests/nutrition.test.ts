import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeTakeawayBill,
  buildKsirTeaser,
} from "../src/lib/nutrition/analyzer";
import {
  generateActionChecklist,
  generateKsirCalendarIcs,
} from "../src/lib/nutrition/calendar-ics";
import {
  getCravingDemoBill,
  getDisciplinedDemoBill,
} from "../src/lib/nutrition/demo-bills";
import {
  DEFAULT_USER_PROFILE,
  calculateMetabolism,
} from "../src/lib/nutrition/metabolism";
import { parseQuickMealText } from "../src/lib/nutrition/takeaway-kb";
import {
  EMPTY_INTAKE_METRICS,
  aggregateQuickMealsIntake,
  buildGoalVsActualBars,
  buildMacroPieSlices,
} from "../src/lib/nutrition/visualization";

test("calculateMetabolism computes accurate BMI, BMR, TDEE and goal macros", () => {
  const fatLoss = calculateMetabolism({
    ...DEFAULT_USER_PROFILE,
    gender: "male",
    age: 27,
    heightCm: 175,
    weightKg: 72,
    activityLevel: "light",
    goal: "fat_loss",
  });

  assert.equal(fatLoss.bmi, 23.5);
  assert.equal(fatLoss.bmiStatus, "normal");
  assert.ok(fatLoss.bmr > 1600 && fatLoss.bmr < 1800);
  assert.ok(fatLoss.dailyCalorieTarget < fatLoss.tdee);
  assert.ok(fatLoss.macrosTarget.proteinG >= 100);

  const muscleGain = calculateMetabolism({
    ...DEFAULT_USER_PROFILE,
    goal: "muscle_gain",
  });
  assert.ok(muscleGain.dailyCalorieTarget > fatLoss.tdee);
  assert.ok(muscleGain.macrosTarget.proteinG > fatLoss.macrosTarget.proteinG);

  const balanced = calculateMetabolism({
    ...DEFAULT_USER_PROFILE,
    goal: "balanced",
  });
  assert.equal(balanced.dailyCalorieTarget, balanced.tdee);
});

test("free teaser exposes full nutrition composition and meal breakdown while keeping cyclePlans locked", () => {
  const demo = getCravingDemoBill();
  const result = analyzeTakeawayBill({
    profile: { ...DEFAULT_USER_PROFILE, goal: "fat_loss" },
    transactions: demo.transactions,
  });

  assert.ok(result.summary.fuzzyMealsCount >= 2);
  assert.ok(result.summary.nutritionVerdict.includes("营养构成诊断"));
  assert.ok(result.meals.length >= 10);

  const teaser = buildKsirTeaser(result);
  assert.equal(teaser.meals.length, result.meals.length);
  assert.equal(teaser.dailyCalendar.length, result.dailyCalendar.length);
  assert.ok(teaser.planPreviews.weekly.stageCount === 7);
  assert.ok(teaser.planPreviews.monthly.stageCount === 4);
  assert.ok(teaser.planPreviews.quarterly.stageCount === 3);
  assert.equal((teaser as unknown as { cyclePlans?: unknown }).cyclePlans, undefined);
});

test("cyclePlans generate 7-day weekly, 4-week monthly, and 3-month quarterly plans with goal-specific completion medals", () => {
  const demo = getDisciplinedDemoBill();

  const expectedMedals = {
    fat_loss: "轻盈自律勋章",
    muscle_gain: "高蛋白充能勋章",
    balanced: "稳态膳食勋章",
  } as const;

  for (const goal of ["fat_loss", "muscle_gain", "balanced"] as const) {
    const result = analyzeTakeawayBill({
      profile: { ...DEFAULT_USER_PROFILE, goal },
      transactions: demo.transactions,
    });
    assert.equal(result.cyclePlans.weekly.stages.length, 7);
    assert.equal(result.cyclePlans.monthly.stages.length, 4);
    assert.equal(result.cyclePlans.quarterly.stages.length, 3);
    assert.equal(
      result.cyclePlans.monthly.completionAward.medalTitle,
      expectedMedals[goal]
    );
    assert.ok(result.cyclePlans.monthly.brandSwapFormula.length >= 2);
  }
});

test("parseQuickMealText handles compound takeaway combinations accurately", () => {
  const meal = parseQuickMealText({
    id: "q1",
    text: "麦当劳板烧鸡腿堡+无糖可乐",
    goal: "fat_loss",
  });

  assert.ok(meal.calories > 400 && meal.calories < 700);
  assert.ok(meal.proteinG >= 15);
  assert.equal(meal.source, "quick_log");

  const americano = parseQuickMealText({
    id: "q2",
    text: "瑞幸冰美式",
    goal: "fat_loss",
  });
  assert.equal(americano.dishName, "瑞幸冰美式");
  assert.equal(americano.calories, 15);
  assert.equal(americano.rating, "green");

  const shaxianChicken = parseQuickMealText({
    id: "q3",
    text: "沙县鸡腿饭",
    goal: "fat_loss",
  });
  assert.equal(shaxianChicken.dishName, "沙县鸡腿饭");
  assert.ok(!shaxianChicken.dishName.includes("饺子"));
  assert.equal(shaxianChicken.calories, 680);
  assert.ok(shaxianChicken.proteinG >= 30);

  const lemonTea = parseQuickMealText({
    id: "q4",
    text: "蜜雪冰城柠檬水",
    goal: "fat_loss",
  });
  assert.equal(lemonTea.dishName, "蜜雪冰城柠檬水");
  assert.equal(lemonTea.calories, 120);
});

test("generateKsirCalendarIcs & generateActionChecklist emit valid period schedules", () => {
  const demo = getCravingDemoBill();
  const result = analyzeTakeawayBill({
    profile: DEFAULT_USER_PROFILE,
    transactions: demo.transactions,
  });

  for (const period of ["weekly", "monthly", "quarterly"] as const) {
    const ics = generateKsirCalendarIcs(result, period);
    assert.ok(ics.startsWith("BEGIN:VCALENDAR"));
    assert.ok(ics.includes("BEGIN:VEVENT"));
    assert.ok(ics.includes("BEGIN:VALARM"));
    assert.ok(ics.includes("勋章验收日"));
    assert.ok(ics.trim().endsWith("END:VCALENDAR"));

    const checklist = generateActionChecklist(result, period);
    assert.ok(checklist.includes("Ksir 卡路里长官"));
    assert.ok(checklist.includes("阶段执行路线"));
  }
});

test("visualization helpers compute normalized macro pie slices and capped goal-vs-actual bars", () => {
  const zeroSlices = buildMacroPieSlices(0, 0, 0);
  assert.equal(zeroSlices.length, 3);
  assert.equal(
    zeroSlices.reduce((sum, s) => sum + s.pct, 0),
    0
  );

  const slices = buildMacroPieSlices(85, 326, 68);
  assert.equal(
    slices.reduce((sum, s) => sum + s.pct, 0),
    100
  );
  assert.equal(slices[0].key, "protein");
  assert.equal(slices[1].key, "carbs");
  assert.equal(slices[2].key, "fat");

  const metabolism = calculateMetabolism({
    ...DEFAULT_USER_PROFILE,
    heightCm: 180,
    weightKg: 65.5,
    age: 29,
    goal: "balanced",
  });

  const emptyBars = buildGoalVsActualBars(metabolism, EMPTY_INTAKE_METRICS);
  assert.equal(emptyBars.length, 4);
  assert.ok(emptyBars.every((b) => b.ratioPct === 0 && !b.isOver));

  const quick = aggregateQuickMealsIntake(
    [
      { id: "q_v1", text: "沙县鸡腿饭" },
      { id: "q_v2", text: "蜜雪冰城柠檬水" },
    ],
    "fat_loss"
  );
  assert.ok(quick && quick.hasActual);
  assert.equal(quick.calories, 800);

  const overBars = buildGoalVsActualBars(metabolism, {
    calories: metabolism.dailyCalorieTarget * 2,
    proteinG: metabolism.macrosTarget.proteinG,
    carbsG: metabolism.macrosTarget.carbsG,
    fatG: metabolism.macrosTarget.fatG * 2,
    sourceLabel: "测试超标",
    hasActual: true,
  });
  const calBar = overBars.find((b) => b.key === "calories");
  const fatBar = overBars.find((b) => b.key === "fat");
  assert.ok(calBar && calBar.isOver && calBar.barHeightPct === 130);
  assert.ok(fatBar && fatBar.isOver && fatBar.barHeightPct === 130);
});
