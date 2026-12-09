import type {
  ActivityLevel,
  MetabolismTarget,
  UserGoal,
  UserProfile,
} from "@/lib/types";

export const DEFAULT_USER_PROFILE: UserProfile = {
  gender: "male",
  age: 27,
  heightCm: 175,
  weightKg: 72,
  activityLevel: "light",
  goal: "fat_loss",
};

export const ACTIVITY_LABELS: Record<
  ActivityLevel,
  { label: string; factor: number; desc: string }
> = {
  sedentary: { label: "久坐办公", factor: 1.2, desc: "日常伏案为主，少运动" },
  light: { label: "轻度活动", factor: 1.375, desc: "日均步数 6千+ 或周练 1~2 次" },
  moderate: { label: "规律健身", factor: 1.55, desc: "每周运动 3~4 次" },
  active: { label: "高强度训练", factor: 1.725, desc: "每周训练 5 次以上或体力劳动" },
};

export const GOAL_LABELS: Record<
  UserGoal,
  { label: string; shortLabel: string; desc: string }
> = {
  fat_loss: {
    label: "减脂瘦身",
    shortLabel: "减脂",
    desc: "温和制造热量缺口，高蛋白保肌不挨饿",
  },
  muscle_gain: {
    label: "增肌塑形",
    shortLabel: "增肌",
    desc: "适度热量盈余 + 足量优质蛋白支持增长",
  },
  balanced: {
    label: "均衡膳食",
    shortLabel: "均衡",
    desc: "维持稳态体重，优化三大营养素比例",
  },
};

export function stepsFromCalories(kcal: number): number {
  return Math.max(0, Math.round(kcal * 24));
}

export function calculateMetabolism(profile: UserProfile): MetabolismTarget {
  const heightM = profile.heightCm / 100;
  const rawBmi = profile.weightKg / (heightM * heightM);
  const bmi = Number(rawBmi.toFixed(1));

  let bmiLabel = "标准体型";
  let bmiStatus: MetabolismTarget["bmiStatus"] = "normal";
  if (bmi < 18.5) {
    bmiLabel = "偏瘦体型";
    bmiStatus = "under";
  } else if (bmi < 24) {
    bmiLabel = "标准体型";
    bmiStatus = "normal";
  } else if (bmi < 28) {
    bmiLabel = "轻微超重";
    bmiStatus = "overweight";
  } else {
    bmiLabel = "超重预警";
    bmiStatus = "obese";
  }

  // Mifflin-St Jeor Equation
  const base =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.gender === "male" ? 5 : -161);
  const bmr = Math.max(950, Math.round(base));

  const factor = ACTIVITY_LABELS[profile.activityLevel]?.factor ?? 1.375;
  const tdee = Math.round(bmr * factor);

  let dailyCalorieTarget = tdee;
  if (profile.goal === "fat_loss") {
    const minSafe = profile.gender === "male" ? 1350 : 1200;
    dailyCalorieTarget = Math.max(minSafe, Math.round(tdee - 400));
  } else if (profile.goal === "muscle_gain") {
    dailyCalorieTarget = Math.round(tdee + 280);
  }

  // Most working adults get ~65% of daily calories from tracked takeaway/drinks (lunch + dinner/coffee)
  const dailyTakeawayBudget = Math.round(dailyCalorieTarget * 0.65);

  // Macro targets in grams
  let proteinPerKg = 1.3;
  let fatRatio = 0.27;
  if (profile.goal === "fat_loss") {
    proteinPerKg = 1.6;
    fatRatio = 0.25;
  } else if (profile.goal === "muscle_gain") {
    proteinPerKg = 1.9;
    fatRatio = 0.24;
  }

  const proteinG = Math.round(profile.weightKg * proteinPerKg);
  const fatG = Math.round((dailyCalorieTarget * fatRatio) / 9);
  const remainingKcal = Math.max(
    240,
    dailyCalorieTarget - proteinG * 4 - fatG * 9
  );
  const carbsG = Math.round(remainingKcal / 4);

  return {
    bmi,
    bmiLabel,
    bmiStatus,
    bmr,
    tdee,
    dailyCalorieTarget,
    dailyTakeawayBudget,
    macrosTarget: {
      proteinG,
      carbsG,
      fatG,
    },
  };
}
