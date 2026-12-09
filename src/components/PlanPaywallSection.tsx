"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Award, CalendarCheck, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import type { KsirTeaserResult, PlanPeriod } from "@/lib/types";
import { updateOrderStatusInHistory } from "@/lib/storage";

interface PlanPaywallSectionProps {
  outTradeNo: string;
  amount: string;
  initialPeriod?: PlanPeriod;
  teaser: KsirTeaserResult;
  alipayConfigured: boolean;
  mockPayEnabled: boolean;
  onUnlocked: () => void;
}

const PERIOD_TABS: { key: PlanPeriod; label: string }[] = [
  { key: "weekly", label: "周计划 7天" },
  { key: "monthly", label: "月计划 30天" },
  { key: "quarterly", label: "季度 90天" },
];

export function PlanPaywallSection({
  outTradeNo,
  amount,
  initialPeriod = "monthly",
  teaser,
  alipayConfigured,
  mockPayEnabled,
  onUnlocked,
}: PlanPaywallSectionProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<PlanPeriod>(initialPeriod);
  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const preview = teaser.planPreviews[selectedPeriod] ?? teaser.planPreviews.monthly;

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setPolling(false);
  }, []);

  const queryOrderStatus = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/pay/query?outTradeNo=${encodeURIComponent(outTradeNo)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return false;
      const data = await res.json();
      if (data.status === "PAID") {
        stopPolling();
        updateOrderStatusInHistory(outTradeNo, "PAID", selectedPeriod);
        onUnlocked();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [onUnlocked, outTradeNo, selectedPeriod, stopPolling]);

  const startPolling = useCallback(() => {
    stopPolling();
    setPolling(true);
    pollTimerRef.current = setInterval(() => {
      void queryOrderStatus();
    }, 2000);
  }, [queryOrderStatus, stopPolling]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("trade_no") || params.has("out_trade_no") || params.has("sign")) {
      void queryOrderStatus();
    }
  }, [queryOrderStatus]);

  const submitVibePayForm = (paymentHtml: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(paymentHtml, "text/html");
    const parsedForm = doc.querySelector("form");

    if (parsedForm) {
      const form = document.createElement("form");
      form.method = parsedForm.getAttribute("method") || "POST";
      form.action = parsedForm.getAttribute("action") || "";
      form.style.display = "none";

      parsedForm.querySelectorAll("input").forEach((inp) => {
        const clone = document.createElement("input");
        clone.type = "hidden";
        clone.name = inp.getAttribute("name") || "";
        clone.value = inp.getAttribute("value") || "";
        form.appendChild(clone);
      });

      document.body.appendChild(form);
      form.submit();
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.style.display = "none";
    wrapper.innerHTML = paymentHtml;
    document.body.appendChild(wrapper);
    const fallbackForm = wrapper.querySelector("form");
    if (fallbackForm) {
      fallbackForm.submit();
    }
  };

  const handleMockConfirm = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/pay/mock-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outTradeNo, planPeriod: selectedPeriod }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "模拟支付失败");
      }
      updateOrderStatusInHistory(outTradeNo, "PAID", selectedPeriod);
      onUnlocked();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "模拟支付失败");
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/pay/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outTradeNo, planPeriod: selectedPeriod }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "创建收款订单失败");
      }

      if (data.alreadyPaid) {
        updateOrderStatusInHistory(outTradeNo, "PAID", selectedPeriod);
        onUnlocked();
        return;
      }

      if (data.mode === "mock") {
        await handleMockConfirm();
        return;
      }

      if (data.mode === "vibepay_form" && data.paymentHtml) {
        startPolling();
        submitVibePayForm(data.paymentHtml);
        return;
      }

      throw new Error("未收到有效支付表单");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "发起支付失败");
      setLoading(false);
    }
  };

  const weightText =
    preview.estimatedWeightDeltaKg < 0
      ? `预计减重 ${Math.abs(preview.estimatedWeightDeltaKg)} kg`
      : preview.estimatedWeightDeltaKg > 0
        ? `预计增肌 +${preview.estimatedWeightDeltaKg} kg`
        : "体态稳态优化";

  return (
    <section className="rounded-3xl border border-[#E6ECF5] bg-white p-5 shadow-sm">
      {/* 标题与统一定价 */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1677FF]">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">定制执行计划</h2>
            <p className="text-xs text-[#64748B]">选定周期一次解锁完整方案</p>
          </div>
        </div>

        <div className="text-right">
          <div className="flex items-baseline justify-end gap-0.5 text-[#1677FF]">
            <span className="text-xs font-semibold">¥</span>
            <span className="text-2xl font-bold tracking-tight">{amount}</span>
          </div>
          <p className="text-[11px] text-[#94A3B8]">周 / 月 / 季通用</p>
        </div>
      </div>

      {/* 3 档周期胶囊切换 */}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-[#F1F5F9] p-1">
        {PERIOD_TABS.map((tab) => {
          const active = selectedPeriod === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedPeriod(tab.key)}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                active
                  ? "bg-white text-[#1677FF] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 一句话摘要 + 3 个权益胶囊 */}
      <p className="mt-3.5 text-center text-xs text-[#475569]">
        {preview.stageCount} 阶段路线 · {weightText}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-3 py-1 text-[11px] font-medium text-[#334155]">
          <CalendarCheck className="h-3.5 w-3.5 text-[#1677FF]" />
          分阶段路线
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-3 py-1 text-[11px] font-medium text-[#334155]">
          <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
          外卖平替单
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-3 py-1 text-[11px] font-medium text-[#334155]">
          <Award className="h-3.5 w-3.5 text-[#F59E0B]" />
          结业勋章
        </span>
      </div>

      {errorMsg && (
        <div className="mt-3 rounded-2xl bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#DC2626]">
          {errorMsg}
        </div>
      )}

      {/* 主支付按钮 */}
      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={handleUnlock}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1677FF] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E5CE5] disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              正在拉起支付宝收银台…
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              支付宝 Vibe Pay 解锁 ¥{amount}
            </>
          )}
        </button>

        {!alipayConfigured && mockPayEnabled && (
          <button
            type="button"
            onClick={handleMockConfirm}
            disabled={loading}
            className="w-full rounded-2xl border border-[#DCE5F2] bg-[#F8FAFC] py-2.5 text-xs font-medium text-[#475569] transition hover:bg-[#F1F5F9]"
          >
            沙箱 / 演示环境一键模拟付款
          </button>
        )}

        {polling && (
          <div className="flex items-center justify-between px-1 text-[11px] text-[#64748B]">
            <span>正在同步支付结果…</span>
            <button
              type="button"
              onClick={() => void queryOrderStatus()}
              className="font-medium text-[#1677FF] hover:underline"
            >
              我已完成支付，刷新状态
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
