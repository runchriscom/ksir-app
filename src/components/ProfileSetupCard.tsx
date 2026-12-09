"use client";

import * as React from "react";
import {
  Activity,
  Armchair,
  Dumbbell,
  Flame,
  Footprints,
  Salad,
  Scale,
  Zap,
} from "lucide-react";
import {
  GOAL_LABELS,
  calculateMetabolism,
} from "@/lib/nutrition/metabolism";
import type { ActivityLevel, Gender, UserGoal, UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProfileSetupCardProps {
  profile: UserProfile;
  onChange: (next: UserProfile) => void;
  disabled?: boolean;
}

const GOALS: Array<{
  key: UserGoal;
  label: string;
  Icon: typeof Flame;
  activeIconClass: string;
}> = [
  {
    key: "fat_loss",
    label: "减脂瘦身",
    Icon: Flame,
    activeIconClass: "text-[#FF7D00]",
  },
  {
    key: "muscle_gain",
    label: "增肌塑形",
    Icon: Dumbbell,
    activeIconClass: "text-[#1677FF]",
  },
  {
    key: "balanced",
    label: "均衡膳食",
    Icon: Salad,
    activeIconClass: "text-[#00B42A]",
  },
];

const ACTIVITIES: Array<{
  key: ActivityLevel;
  label: string;
  Icon: typeof Armchair;
}> = [
  { key: "sedentary", label: "久坐", Icon: Armchair },
  { key: "light", label: "轻度活动", Icon: Footprints },
  { key: "moderate", label: "规律健身", Icon: Activity },
  { key: "active", label: "高强训练", Icon: Zap },
];

interface NumericDraftInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  allowDecimal?: boolean;
  disabled?: boolean;
  onCommit: (next: number) => void;
}

function NumericDraftInput({
  label,
  value,
  min,
  max,
  allowDecimal = false,
  disabled,
  onCommit,
}: NumericDraftInputProps) {
  const [draft, setDraft] = React.useState(String(value));
  const [focused, setFocused] = React.useState(false);

  React.useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const sanitize = (raw: string): string => {
    if (!allowDecimal) {
      return raw.replace(/\D+/g, "");
    }
    const cleaned = raw.replace(/[^0-9.]/g, "");
    const firstDot = cleaned.indexOf(".");
    if (firstDot === -1) return cleaned;
    return (
      cleaned.slice(0, firstDot + 1) +
      cleaned.slice(firstDot + 1).replace(/\./g, "")
    );
  };

  const commitDraft = (text: string) => {
    const parsed = Number(text);
    if (!text || !Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    const finalVal = allowDecimal ? Number(clamped.toFixed(1)) : Math.round(clamped);
    setDraft(String(finalVal));
    onCommit(finalVal);
  };

  return (
    <label className="rounded-2xl border border-[#E6ECF5] bg-[#F8FAFD] p-2.5 block">
      <span className="text-[11px] text-[#64748B] block mb-1">{label}</span>
      <input
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        disabled={disabled}
        value={draft}
        onFocus={(e) => {
          setFocused(true);
          e.currentTarget.select();
        }}
        onChange={(e) => {
          const next = sanitize(e.target.value);
          setDraft(next);
          if (next !== "" && !next.endsWith(".")) {
            const parsed = Number(next);
            if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
              onCommit(allowDecimal ? parsed : Math.round(parsed));
            }
          }
        }}
        onBlur={() => {
          setFocused(false);
          commitDraft(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          }
        }}
        className="w-full rounded-xl border border-[#E6ECF5] bg-white px-2.5 py-1 text-sm font-semibold text-[#0F172A] tabular-nums focus:border-[#1677FF] focus:outline-none"
      />
    </label>
  );
}

export function ProfileSetupCard({
  profile,
  onChange,
  disabled,
}: ProfileSetupCardProps) {
  const metabolism = React.useMemo(
    () => calculateMetabolism(profile),
    [profile]
  );

  const updateField = <K extends keyof UserProfile>(
    key: K,
    value: UserProfile[K]
  ) => {
    onChange({ ...profile, [key]: value });
  };

  const bmiBadgeClass =
    metabolism.bmiStatus === "normal"
      ? "bg-[#ECFDF5] text-[#00B42A]"
      : metabolism.bmiStatus === "under"
        ? "bg-[#EFF6FF] text-[#1677FF]"
        : "bg-[#FFF7ED] text-[#EA580C]";

  return (
    <div className="h-full flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E6ECF5] bg-white shadow-[0_6px_24px_rgba(15,23,42,0.04)]">
      <div className="p-6 space-y-5">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1677FF]">
              <Scale className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              身体档案与目标
            </h2>
          </div>

          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums shrink-0",
              bmiBadgeClass
            )}
          >
            BMI {metabolism.bmi} · {metabolism.bmiLabel}
          </span>
        </div>

        {/* Clean Alipay Segmented Goal Switcher */}
        <div className="space-y-1.5">
          <div className="text-xs text-[#64748B]">当月目标</div>
          <div className="grid grid-cols-3 rounded-full bg-[#F1F5F9] p-1">
            {GOALS.map((g) => {
              const active = profile.goal === g.key;
              const GoalIcon = g.Icon;
              return (
                <button
                  key={g.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField("goal", g.key)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-full py-2 px-1 text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
                    active
                      ? "bg-white text-[#1677FF] font-semibold shadow-xs"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  )}
                >
                  <GoalIcon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      active ? g.activeIconClass : "text-[#94A3B8]"
                    )}
                  />
                  <span>{g.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gender + Age + Height + Weight */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-[#E6ECF5] bg-[#F8FAFD] p-2.5">
            <div className="text-[11px] text-[#64748B] mb-1">性别</div>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-0.5 border border-[#E6ECF5]">
              {(["male", "female"] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField("gender", g)}
                  className={cn(
                    "rounded-lg py-1 text-xs font-medium transition-colors cursor-pointer",
                    profile.gender === g
                      ? "bg-[#1677FF] text-white"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  )}
                >
                  {g === "male" ? "男" : "女"}
                </button>
              ))}
            </div>
          </div>

          <NumericDraftInput
            label="年龄"
            value={profile.age}
            min={14}
            max={90}
            disabled={disabled}
            onCommit={(v) => updateField("age", v)}
          />

          <NumericDraftInput
            label="身高 cm"
            value={profile.heightCm}
            min={120}
            max={230}
            disabled={disabled}
            onCommit={(v) => updateField("heightCm", v)}
          />

          <NumericDraftInput
            label="体重 kg"
            value={profile.weightKg}
            min={30}
            max={220}
            allowDecimal
            disabled={disabled}
            onCommit={(v) => updateField("weightKg", v)}
          />
        </div>

        {/* Compact Activity Pills */}
        <div className="space-y-1.5">
          <div className="text-xs text-[#64748B]">每日运动量</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ACTIVITIES.map((act) => {
              const active = profile.activityLevel === act.key;
              const ActIcon = act.Icon;
              return (
                <button
                  key={act.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField("activityLevel", act.key)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-full border px-2 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap",
                    active
                      ? "border-[#1677FF] bg-[#EFF6FF] text-[#1677FF]"
                      : "border-[#E6ECF5] bg-[#F8FAFD] text-[#64748B] hover:text-[#0F172A]"
                  )}
                >
                  <ActIcon className="h-3 w-3 shrink-0" />
                  <span>{act.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Alipay Ice-Blue Summary Box */}
        <div className="rounded-2xl bg-[#F2F7FF] border border-[#DCE8FA] px-4 py-3.5 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#334155]">
              <Flame className="h-3.5 w-3.5 text-[#FF7D00]" />
              每日建议摄入（{GOAL_LABELS[profile.goal].shortLabel}）
            </span>
            <span className="text-xl font-bold text-[#1677FF] tabular-nums">
              {metabolism.dailyCalorieTarget} kcal
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center pt-2 border-t border-[#DCE8FA]/70 text-[11px]">
            <div>
              <span className="text-[#64748B] block">基础代谢</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {metabolism.bmr}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block">蛋白</span>
              <span className="font-semibold text-[#00B42A] tabular-nums">
                {metabolism.macrosTarget.proteinG}g
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block">碳水</span>
              <span className="font-semibold text-[#1677FF] tabular-nums">
                {metabolism.macrosTarget.carbsG}g
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block">脂肪</span>
              <span className="font-semibold text-[#EA580C] tabular-nums">
                {metabolism.macrosTarget.fatG}g
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Symmetrical Footer Strip */}
      <div className="px-6 py-3.5 border-t border-[#F1F5F9] bg-[#F8FAFD] flex items-center justify-between text-xs text-[#64748B]">
        <span>外食参考预算</span>
        <span className="font-semibold text-[#1677FF] tabular-nums">
          约 {metabolism.dailyTakeawayBudget} kcal / 天
        </span>
      </div>
    </div>
  );
}
