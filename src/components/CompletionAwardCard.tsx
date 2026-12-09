"use client";

import * as React from "react";
import { toPng } from "html-to-image";
import { Award, Download, Share, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { GOAL_LABELS } from "@/lib/nutrition/metabolism";
import type { CyclePlanDetail, UserGoal } from "@/lib/types";

interface CompletionAwardCardProps {
  outTradeNo: string;
  goal: UserGoal;
  plan: CyclePlanDetail;
  dailyCalorieTarget: number;
}

export function CompletionAwardCard({
  outTradeNo,
  goal,
  plan,
  dailyCalorieTarget,
}: CompletionAwardCardProps) {
  const posterRef = React.useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = React.useState(false);
  const [posterUrl, setPosterUrl] = React.useState<string | null>(null);
  const [exportError, setExportError] = React.useState<string | null>(null);

  const { completionAward } = plan;

  const weightLabel =
    plan.estimatedWeightDeltaKg < 0
      ? `预计减重 ${Math.abs(plan.estimatedWeightDeltaKg)} kg`
      : plan.estimatedWeightDeltaKg > 0
        ? `预计增肌 +${plan.estimatedWeightDeltaKg} kg`
        : "体态稳态保持";

  const handleGeneratePoster = async () => {
    if (!posterRef.current || exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      const dataUrl = await toPng(posterRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#F5F7FA",
      });
      setPosterUrl(dataUrl);
    } catch (err) {
      console.error("Award poster export failed:", err);
      setExportError("生成失败，请直接截图留念");
    } finally {
      setExporting(false);
    }
  };

  const handleDownload = () => {
    if (!posterUrl) return;
    const link = document.createElement("a");
    link.download = `Ksir-${plan.period}-medal-${outTradeNo.slice(-6)}.png`;
    link.href = posterUrl;
    link.click();
  };

  return (
    <div className="space-y-3">
      <div
        ref={posterRef}
        className="overflow-hidden rounded-3xl border border-[#CBEAD7] bg-white shadow-[0_8px_30px_rgba(0,180,42,0.12)]"
      >
        <div className="bg-gradient-to-br from-[#1677FF] via-[#0B66E4] to-[#059669] p-6 text-white space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-white/85">
            <span className="font-semibold">Ksir 卡路里长官 · 周期结业认证</span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-mono">
              NO.{outTradeNo.slice(-6)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#00B42A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Award className="h-3 w-3" />
                {completionAward.badgeText}
              </span>
              <h3 className="text-2xl font-bold tracking-tight text-white">
                {completionAward.medalTitle}
              </h3>
              <p className="text-xs text-white/85">
                {GOAL_LABELS[goal].label} · {plan.title}
              </p>
            </div>

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/25 backdrop-blur-xs">
              <Award className="h-9 w-9 text-[#FDE047]" />
            </div>
          </div>

          <p className="rounded-2xl bg-white/12 p-4 text-xs leading-relaxed text-white/95 backdrop-blur-xs">
            {completionAward.celebrationCopy}
          </p>

          <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
            <div className="rounded-xl bg-white/12 py-2 px-1">
              <div className="text-[10px] text-white/75">执行周期</div>
              <div className="font-bold tabular-nums mt-0.5">
                {plan.durationDays} 天完成
              </div>
            </div>
            <div className="rounded-xl bg-white/12 py-2 px-1">
              <div className="text-[10px] text-white/75">阶段成果</div>
              <div className="font-bold tabular-nums mt-0.5">{weightLabel}</div>
            </div>
            <div className="rounded-xl bg-white/12 py-2 px-1">
              <div className="text-[10px] text-white/75">日标热量</div>
              <div className="font-bold tabular-nums mt-0.5">
                {dailyCalorieTarget} kcal
              </div>
            </div>
          </div>
        </div>

        {/* Reward Meal Allowance Section */}
        <div className="p-5 space-y-3 bg-white">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#065F46]">
              <Sparkles className="h-4 w-4 text-[#00B42A]" />
              无负担奖励餐额度（{completionAward.rewardMealBudgetKcal} kcal 内）
            </span>
            <span className="text-[11px] text-[#00B42A] font-medium">
              安心享用
            </span>
          </div>

          <ul className="space-y-1.5 text-xs text-[#334155] rounded-2xl bg-[#F8FAFD] border border-[#EEF2F7] p-3.5">
            {completionAward.recommendedRewardDishes.map((dish, idx) => (
              <li key={idx} className="leading-relaxed">
                {idx + 1}. {dish}
              </li>
            ))}
          </ul>

          <div className="text-[11px] text-[#64748B]">
            下一阶段建议：{completionAward.nextStepTip}
          </div>
        </div>
      </div>

      <Button
        type="button"
        variant="emerald"
        size="lg"
        className="w-full"
        disabled={exporting}
        onClick={handleGeneratePoster}
      >
        <Share className="h-4 w-4" />
        {exporting ? "生成结业战报中..." : "保存结业勋章战报海报"}
      </Button>

      {exportError && (
        <p className="text-xs text-[#F53F3F] text-center">{exportError}</p>
      )}

      <Dialog
        open={Boolean(posterUrl)}
        onClose={() => setPosterUrl(null)}
        title="周期计划结业勋章海报"
      >
        {posterUrl && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-[#E6ECF5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterUrl}
                alt="Ksir 结业勋章海报"
                className="w-full h-auto block"
              />
            </div>
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleDownload}
            >
              <Download className="h-4 w-4" />
              保存图片
            </Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
