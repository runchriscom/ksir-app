"use client";

import { Check, Loader2, ShieldCheck } from "lucide-react";
import type { PrivacyParseReport } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PrivacySanitizerModalProps {
  open: boolean;
  stage: 1 | 2 | 3 | 4;
  privacyReport: PrivacyParseReport | null;
}

const STAGES = [
  { id: 1, label: "本机读取并剔除订单号与银行卡字段" },
  { id: 2, label: "筛出外卖、饮品与餐饮消费记录" },
  { id: 3, label: "结合 BMI 与目标核算热量与营养" },
  { id: 4, label: "生成考核战报与平替点单方案" },
] as const;

export function PrivacySanitizerModal({
  open,
  stage,
  privacyReport,
}: PrivacySanitizerModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-[#E6ECF5] bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1677FF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              本机脱敏 · 热量核算中
            </h3>
            <p className="text-xs text-[#64748B]">
              敏感列仅留本机，不上传任何隐私账户信息
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {STAGES.map((item) => {
            const done = stage > item.id;
            const active = stage === item.id;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-all",
                  done
                    ? "bg-[#ECFDF5] text-[#065F46]"
                    : active
                      ? "bg-[#EFF6FF] text-[#1677FF] font-medium"
                      : "bg-[#F8FAFD] text-[#94A3B8]"
                )}
              >
                <div className="flex h-5 w-5 shrink-0 items-center justify-center">
                  {done ? (
                    <Check className="h-4 w-4 text-[#00B42A]" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#1677FF]" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#CBD5E1]" />
                  )}
                </div>
                <span className="text-xs">{item.label}</span>
              </div>
            );
          })}
        </div>

        {privacyReport && (
          <div className="rounded-2xl bg-[#F8FAFD] border border-[#E6ECF5] px-4 py-3 text-xs text-[#475569] flex items-center justify-between gap-2">
            <span>
              本机处理 {privacyReport.keptTransactions} 条 · 剥离{" "}
              {privacyReport.strippedSensitiveColumns.length} 个隐私列
            </span>
            <span className="font-medium text-[#1677FF] shrink-0">
              {privacyReport.encoding}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
