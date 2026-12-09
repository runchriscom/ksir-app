import type { KsirAnalysisResult, PlanPeriod } from "@/lib/types";
import { GOAL_LABELS } from "@/lib/nutrition/metabolism";

function formatIcsDate(date: Date, hour: number, minute: number): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}00`;
}

function formatIcsUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Generates an RFC 5545 compliant .ics file tailored to the user's selected Weekly / Monthly / Quarterly plan.
 */
export function generateKsirCalendarIcs(
  result: KsirAnalysisResult,
  period: PlanPeriod = "monthly"
): string {
  const now = new Date();
  const stamp = formatIcsUtcStamp(now);
  const goalLabel = GOAL_LABELS[result.profile.goal].label;
  const plan = result.cyclePlans[period];
  const reminderDays =
    period === "weekly" ? 7 : period === "monthly" ? 14 : 21;

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ksir Calorie Commander//Alipay Payathon 2026//ZH",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (let dayOffset = 1; dayOffset <= reminderDays; dayOffset++) {
    const eventDate = new Date(now);
    eventDate.setDate(now.getDate() + dayOffset);

    const swap =
      plan.brandSwapFormula[
        (dayOffset - 1) % Math.max(1, plan.brandSwapFormula.length)
      ];
    const stageIndex = Math.min(
      plan.stages.length - 1,
      Math.floor(((dayOffset - 1) / reminderDays) * plan.stages.length)
    );
    const stage = plan.stages[stageIndex];

    const lunchTitle = swap
      ? `Ksir ${plan.title} · 试试「${swap.toOrder.slice(0, 22)}」`
      : `Ksir ${plan.title} · 今日参考 ${stage.targetKcal} kcal`;

    const lunchDesc = swap
      ? `阶段重点：${stage.focusTitle}\\n推荐平替：${swap.toOrder}（约省 ${swap.caloriesSaved} kcal）\\n支付宝优惠：${swap.alipayPerkTip}`
      : `阶段重点：${stage.focusTitle}\\n计划建议：${stage.mealPlanSummary}`;

    const lunchStart = formatIcsDate(eventDate, 11, 30);
    const lunchEnd = formatIcsDate(eventDate, 11, 45);

    lines.push(
      "BEGIN:VEVENT",
      `UID:ksir-${period}-lunch-${dayOffset}-${now.getTime()}@ksir.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${lunchStart}`,
      `DTEND:${lunchEnd}`,
      `SUMMARY:${escapeIcsText(lunchTitle)}`,
      `DESCRIPTION:${escapeIcsText(lunchDesc)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT10M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Ksir ${goalLabel}${plan.title}点单提醒`)}`,
      "END:VALARM",
      "END:VEVENT"
    );

    // Final day milestone celebration reminder
    if (dayOffset === reminderDays) {
      const awardStart = formatIcsDate(eventDate, 20, 0);
      const awardEnd = formatIcsDate(eventDate, 20, 15);
      const awardTitle = `🏅 Ksir ${plan.completionAward.medalTitle}验收日！`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:ksir-${period}-award-${now.getTime()}@ksir.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${awardStart}`,
        `DTEND:${awardEnd}`,
        `SUMMARY:${escapeIcsText(awardTitle)}`,
        `DESCRIPTION:${escapeIcsText(
          `${plan.completionAward.celebrationCopy}\\n奖励餐额度：约 ${plan.completionAward.rewardMealBudgetKcal} kcal`
        )}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT5M",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeIcsText(awardTitle)}`,
        "END:VALARM",
        "END:VEVENT"
      );
    }
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function generateActionChecklist(
  result: KsirAnalysisResult,
  period: PlanPeriod = "monthly"
): string {
  const goalLabel = GOAL_LABELS[result.profile.goal].label;
  const plan = result.cyclePlans[period];
  const lines: string[] = [
    `【Ksir 卡路里长官 · 我的${goalLabel}${plan.title}】`,
    `身体指标：BMI ${result.metabolism.bmi} (${result.metabolism.bmiLabel}) · 每日参考 ${result.metabolism.dailyCalorieTarget} kcal`,
    `营养目标：蛋白 ${result.metabolism.macrosTarget.proteinG}g / 碳水 ${result.metabolism.macrosTarget.carbsG}g / 脂肪 ${result.metabolism.macrosTarget.fatG}g`,
    "",
    "📅 阶段执行路线：",
  ];

  for (const st of plan.stages) {
    lines.push(`• ${st.label}｜${st.focusTitle}（${st.targetKcal} kcal/天）`);
    lines.push(`  安排：${st.mealPlanSummary}`);
  }

  if (plan.brandSwapFormula.length > 0) {
    lines.push("");
    lines.push("🥗 常用外卖不挨饿平替单：");
    for (const sw of plan.brandSwapFormula) {
      lines.push(
        `• ${sw.fromDish} → 改点「${sw.toOrder}」（省 ${sw.caloriesSaved} kcal${
          sw.proteinDeltaG > 0 ? `，+${sw.proteinDeltaG}g 蛋白` : ""
        }）`
      );
    }
  }

  lines.push("");
  lines.push(
    `🏅 完成本周期全部打卡即可解锁「${plan.completionAward.medalTitle}」（奖励餐预算 ${plan.completionAward.rewardMealBudgetKcal} kcal）`
  );
  return lines.join("\n");
}
