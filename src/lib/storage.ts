import type { PlanPeriod, UserGoal, UserProfile } from "@/lib/types";
import { DEFAULT_USER_PROFILE } from "@/lib/nutrition/metabolism";

export interface SavedKsirOrder {
  outTradeNo: string;
  title: string;
  mealCount: number;
  goal: UserGoal;
  planPeriod?: PlanPeriod;
  status: "PENDING" | "PAID";
  createdAt: string;
  intakeSnapshot?: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
}

const PROFILE_KEY = "ksir_profile_v1";
const ORDERS_KEY = "ksir_orders_v2";

export function loadUserProfile(): UserProfile {
  if (typeof window === "undefined") return DEFAULT_USER_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_USER_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_USER_PROFILE,
      ...parsed,
    };
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function getOrderHistory(): SavedKsirOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrderHistory(entry: SavedKsirOrder): void {
  if (typeof window === "undefined") return;
  try {
    const current = getOrderHistory().filter(
      (o) => o.outTradeNo !== entry.outTradeNo
    );
    const updated = [entry, ...current].slice(0, 6);
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export function updateOrderStatusInHistory(
  outTradeNo: string,
  status: "PENDING" | "PAID",
  planPeriod?: PlanPeriod
): void {
  if (typeof window === "undefined") return;
  try {
    const current = getOrderHistory();
    const updated = current.map((o) =>
      o.outTradeNo === outTradeNo
        ? { ...o, status, ...(planPeriod ? { planPeriod } : {}) }
        : o
    );
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export function updateOrderIntakeSnapshot(
  outTradeNo: string,
  intakeSnapshot: NonNullable<SavedKsirOrder["intakeSnapshot"]>
): void {
  if (typeof window === "undefined") return;
  try {
    const current = getOrderHistory();
    const updated = current.map((o) =>
      o.outTradeNo === outTradeNo ? { ...o, intakeSnapshot } : o
    );
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export function clearOrderHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ORDERS_KEY);
  } catch {
    // Ignore
  }
}

export function getCompletedStageIds(
  outTradeNo: string,
  period: PlanPeriod
): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      `ksir_stages_${outTradeNo}_${period}`
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletedStageIds(
  outTradeNo: string,
  period: PlanPeriod,
  ids: string[]
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `ksir_stages_${outTradeNo}_${period}`,
      JSON.stringify(ids)
    );
  } catch {
    // Ignore
  }
}
