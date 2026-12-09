import { z } from "zod";

export const TransactionDirectionSchema = z.enum(["支出", "收入", "不计收支"]);
export type TransactionDirection = z.infer<typeof TransactionDirectionSchema>;

export const SanitizedTransactionSchema = z.object({
  date: z.string().min(1).max(40),
  category: z.string().max(80),
  merchant: z.string().max(160),
  item: z.string().max(240),
  amount: z.number().finite().nonnegative().max(10_000_000),
  direction: TransactionDirectionSchema,
});
export type SanitizedTransaction = z.infer<typeof SanitizedTransactionSchema>;

export const PrivacyParseReportSchema = z.object({
  source: z.enum(["alipay", "wechat", "unknown", "demo"]),
  encoding: z.enum(["UTF-8", "GB18030/GBK", "XLSX", "DEMO"]),
  discardedHeaderRows: z.number().int().nonnegative(),
  strippedSensitiveColumns: z.array(z.string()),
  totalRawRows: z.number().int().nonnegative(),
  keptTransactions: z.number().int().nonnegative(),
  expenseCount: z.number().int().nonnegative(),
  filteredInvalidRows: z.number().int().nonnegative(),
});
export type PrivacyParseReport = z.infer<typeof PrivacyParseReportSchema>;

export const GenderSchema = z.enum(["male", "female"]);
export type Gender = z.infer<typeof GenderSchema>;

export const ActivityLevelSchema = z.enum([
  "sedentary",
  "light",
  "moderate",
  "active",
]);
export type ActivityLevel = z.infer<typeof ActivityLevelSchema>;

export const UserGoalSchema = z.enum(["fat_loss", "muscle_gain", "balanced"]);
export type UserGoal = z.infer<typeof UserGoalSchema>;

export const PlanPeriodSchema = z.enum(["weekly", "monthly", "quarterly"]);
export type PlanPeriod = z.infer<typeof PlanPeriodSchema>;

export const UserProfileSchema = z.object({
  gender: GenderSchema,
  age: z.number().int().min(14).max(90),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(30).max(220),
  activityLevel: ActivityLevelSchema,
  goal: UserGoalSchema,
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const QuickMealInputSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  text: z.string().min(1).max(160),
  presetId: z.string().max(64).optional(),
  date: z.string().max(40).optional(),
  amount: z.number().finite().nonnegative().max(10000).optional(),
});
export type QuickMealInput = z.infer<typeof QuickMealInputSchema>;

export interface MetabolismTarget {
  bmi: number;
  bmiLabel: string;
  bmiStatus: "under" | "normal" | "overweight" | "obese";
  bmr: number;
  tdee: number;
  dailyCalorieTarget: number;
  dailyTakeawayBudget: number;
  macrosTarget: {
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

export type MealSource =
  | "bill_exact"
  | "bill_estimated"
  | "bill_fuzzy"
  | "quick_log";

export type MealRating = "green" | "yellow" | "red";

export type MealCategory =
  | "light_meal"
  | "rice_noodle"
  | "fast_food"
  | "milk_tea"
  | "coffee"
  | "bbq_hotpot"
  | "convenience"
  | "general_takeaway";

export interface SwapTip {
  altOrder: string;
  caloriesSaved: number;
  proteinDeltaG: number;
  reason: string;
  alipayPerkTip: string;
}

export interface MealEntry {
  id: string;
  date: string;
  timeStr: string;
  merchant: string;
  item: string;
  amount: number;
  source: MealSource;
  dishName: string;
  category: MealCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  rating: MealRating;
  isLateNight: boolean;
  stepsEquivalent: number;
  swapTip: SwapTip;
}

export interface DailyCaloriePoint {
  date: string;
  totalCalories: number;
  budgetCalories: number;
  mealCount: number;
  rating: MealRating;
}

export interface FunInsights {
  latestOrderTime?: string;
  latestOrderDish?: string;
  latestOrderKcal?: number;
  topLoyaltyMerchant?: string;
  topLoyaltyCount?: number;
  totalStepsEquivalent: number;
  greenMealCount: number;
  totalMealCount: number;
}

export interface MacrosActualAvg {
  proteinG: number;
  carbsG: number;
  fatG: number;
  caloriesPerTakeawayDay: number;
}

export interface KsirSummary {
  completionScore: number;
  isAchieved: boolean;
  estimatedMonthlyWeightDeltaKg: number;
  trackedDays: number;
  dateRange: { start: string; end: string };
  totalTakeawayMeals: number;
  greenMeals: number;
  yellowMeals: number;
  redMeals: number;
  fuzzyMealsCount: number;
  lateNightMealsCount: number;
  totalTakeawaySpent: number;
  totalCaloriesTracked: number;
  potentialMonthlyKcalSaved: number;
  macrosActualAvg: MacrosActualAvg;
  nutritionVerdict: string;
}

export interface PlanStageItem {
  id: string;
  label: string;
  periodLabel: string;
  targetKcal: number;
  focusTitle: string;
  mealPlanSummary: string;
  actionTip: string;
  expectedWeightNote: string;
}

export interface BrandSwapFormulaItem {
  id: string;
  fromDish: string;
  toOrder: string;
  caloriesSaved: number;
  proteinDeltaG: number;
  alipayPerkTip: string;
}

export interface PlanCompletionAward {
  medalTitle: string;
  badgeText: string;
  celebrationCopy: string;
  rewardMealBudgetKcal: number;
  recommendedRewardDishes: string[];
  nextStepTip: string;
}

export interface CyclePlanDetail {
  period: PlanPeriod;
  title: string;
  durationDays: number;
  tagline: string;
  estimatedWeightDeltaKg: number;
  estimatedTotalKcalSaved: number;
  stages: PlanStageItem[];
  brandSwapFormula: BrandSwapFormulaItem[];
  completionAward: PlanCompletionAward;
}

export interface CyclePlanPreview {
  period: PlanPeriod;
  title: string;
  durationDays: number;
  tagline: string;
  estimatedWeightDeltaKg: number;
  stageCount: number;
  sampleFirstStage: PlanStageItem;
  highlights: string[];
}

export interface KsirAnalysisResult {
  profile: UserProfile;
  metabolism: MetabolismTarget;
  summary: KsirSummary;
  funInsights: FunInsights;
  meals: MealEntry[];
  dailyCalendar: DailyCaloriePoint[];
  cyclePlans: Record<PlanPeriod, CyclePlanDetail>;
}

export interface KsirTeaserResult {
  profile: UserProfile;
  metabolism: MetabolismTarget;
  summary: KsirSummary;
  funInsights: FunInsights;
  meals: MealEntry[];
  dailyCalendar: DailyCaloriePoint[];
  planPreviews: Record<PlanPeriod, CyclePlanPreview>;
}

export interface KsirReportApiResponse {
  outTradeNo: string;
  status: "PENDING" | "PAID" | "FAILED" | "CLOSED";
  amount: string;
  selectedPlanPeriod: PlanPeriod;
  createdAt: string;
  paidAt: string | null;
  teaser: KsirTeaserResult;
  analysisResult: KsirAnalysisResult | null;
  alipayConfigured: boolean;
  mockPayEnabled: boolean;
  paymentMode?: "vibe_webpay" | "mock" | "unconfigured";
}
