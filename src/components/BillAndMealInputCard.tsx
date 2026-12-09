"use client";

import * as React from "react";
import {
  Award,
  ChevronRight,
  Coffee,
  CupSoda,
  FileSpreadsheet,
  Flame,
  HelpCircle,
  Plus,
  Salad,
  Sandwich,
  Upload,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import type { MealCategory } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { QUICK_MEAL_PRESETS } from "@/lib/nutrition/takeaway-kb";
import type { QuickMealInput } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BillAndMealInputCardProps {
  onFileSelected: (file: File) => void;
  onDemoSelected: (mode: "disciplined" | "craving") => void;
  onQuickAnalyze: (quickMeals: QuickMealInput[]) => void;
  onQueuedMealsChange?: (quickMeals: QuickMealInput[]) => void;
  disabled?: boolean;
  errorMessage?: string | null;
}

function renderPresetIcon(category: MealCategory) {
  switch (category) {
    case "coffee":
      return <Coffee className="h-3 w-3 text-[#1677FF]" />;
    case "milk_tea":
      return <CupSoda className="h-3 w-3 text-[#EA580C]" />;
    case "light_meal":
      return <Salad className="h-3 w-3 text-[#00B42A]" />;
    default:
      return <Sandwich className="h-3 w-3 text-[#FF7D00]" />;
  }
}

export function BillAndMealInputCard({
  onFileSelected,
  onDemoSelected,
  onQuickAnalyze,
  onQueuedMealsChange,
  disabled,
  errorMessage,
}: BillAndMealInputCardProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = React.useState<"bill" | "quick">("bill");
  const [dragging, setDragging] = React.useState(false);
  const [guideOpen, setGuideOpen] = React.useState(false);
  const [mealText, setMealText] = React.useState("");
  const [queuedMeals, setQueuedMeals] = React.useState<QuickMealInput[]>([]);

  React.useEffect(() => {
    onQueuedMealsChange?.(queuedMeals);
  }, [queuedMeals, onQueuedMealsChange]);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    onFileSelected(files[0]);
  };

  const handleAddTextMeal = () => {
    const clean = mealText.trim();
    if (!clean) return;
    setQueuedMeals((prev) => [
      ...prev,
      { id: `qm_${Date.now()}_${prev.length}`, text: clean },
    ]);
    setMealText("");
  };

  const handleAddPreset = (presetId: string, label: string, amount: number) => {
    setQueuedMeals((prev) => [
      ...prev,
      {
        id: `qm_${Date.now()}_${prev.length}`,
        text: label,
        presetId,
        amount,
      },
    ]);
  };

  const handleStartQuickReport = () => {
    if (disabled) return;
    const clean = mealText.trim();
    const mealsToSend =
      clean && queuedMeals.length === 0
        ? [{ id: `qm_${Date.now()}`, text: clean }]
        : clean
          ? [...queuedMeals, { id: `qm_${Date.now()}`, text: clean }]
          : queuedMeals;
    if (mealsToSend.length === 0) return;
    onQuickAnalyze(mealsToSend);
  };

  return (
    <>
      <div
        className={cn(
          "h-full flex flex-col justify-between overflow-hidden rounded-3xl border bg-white shadow-[0_6px_24px_rgba(15,23,42,0.04)] transition-all",
          dragging
            ? "border-[#1677FF] bg-[#F5F9FF]"
            : "border-[#E6ECF5] hover:border-[#C7D7EE]"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <div className="p-6 space-y-5">
          {/* Card Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1677FF]">
                <Utensils className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                导入外卖数据
              </h2>
            </div>

            <span className="rounded-full bg-[#F2F7FF] px-2.5 py-0.5 text-[11px] font-medium text-[#1677FF] shrink-0">
              免手动记账
            </span>
          </div>

          {/* Alipay Segmented Tab Control */}
          <div className="grid grid-cols-2 rounded-full bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("bill")}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-all cursor-pointer",
                activeTab === "bill"
                  ? "bg-white text-[#1677FF] font-semibold shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              导入支付宝账单
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("quick")}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-all cursor-pointer",
                activeTab === "quick"
                  ? "bg-white text-[#1677FF] font-semibold shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              快捷记一餐
            </button>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />

          {activeTab === "bill" ? (
            <div className="space-y-4">
              {/* Crisp Dropzone */}
              <div className="rounded-2xl border border-dashed border-[#CBD8EC] bg-[#F8FAFD] p-5 text-center space-y-3.5">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white border border-[#E6ECF5] text-[#1677FF] shadow-xs">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-[#0F172A]">
                    拖入或选择支付宝账单
                  </div>
                  <div className="text-xs text-[#64748B]">
                    支持 CSV / XLSX · 原文件仅留本机
                  </div>
                </div>
                <Button
                  type="button"
                  size="lg"
                  variant="alipay"
                  disabled={disabled}
                  onClick={() => inputRef.current?.click()}
                  className="w-full"
                >
                  上传支付宝账单
                </Button>
              </div>

              {/* Clean 2-Demo Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  size="md"
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => onDemoSelected("disciplined")}
                  className="w-full"
                >
                  <Award className="h-3.5 w-3.5 text-[#00B42A]" />
                  试用自律达标账单
                </Button>
                <Button
                  type="button"
                  size="md"
                  variant="outline"
                  disabled={disabled}
                  onClick={() => onDemoSelected("craving")}
                  className="w-full"
                >
                  <Flame className="h-3.5 w-3.5 text-[#FF7D00]" />
                  试用外卖控卡账单
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={disabled}
                  value={mealText}
                  onChange={(e) => setMealText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTextMeal();
                    }
                  }}
                  placeholder="例：板烧鸡腿堡+无糖可乐 或 瑞幸冰美式"
                  className="flex-1 min-w-0 rounded-xl border border-[#E6ECF5] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1677FF] focus:bg-white focus:outline-none"
                />
                <Button
                  type="button"
                  size="md"
                  variant="secondary"
                  disabled={disabled || !mealText.trim()}
                  onClick={handleAddTextMeal}
                  className="shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  添加
                </Button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                  <span>点击常用外卖快速添加</span>
                  {queuedMeals.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQueuedMeals([])}
                      className="text-[#94A3B8] hover:text-[#64748B] cursor-pointer"
                    >
                      清空已选 ({queuedMeals.length})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_MEAL_PRESETS.slice(0, 6).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        handleAddPreset(
                          preset.id,
                          preset.dishName,
                          preset.defaultAmount
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[#E6ECF5] bg-[#F8FAFD] hover:border-[#1677FF] hover:text-[#1677FF] px-3 py-1.5 text-xs text-[#334155] transition-colors cursor-pointer"
                    >
                      {renderPresetIcon(preset.category)}
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                variant="alipay"
                disabled={
                  disabled ||
                  (queuedMeals.length === 0 && mealText.trim().length === 0)
                }
                onClick={handleStartQuickReport}
                className="w-full"
              >
                {queuedMeals.length > 0
                  ? `评估已选 ${queuedMeals.length} 餐`
                  : "评估该套餐热量"}
              </Button>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-2xl bg-[#FFF1F0] px-4 py-3 text-xs text-[#F53F3F]">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Symmetrical Footer Strip */}
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="w-full px-6 py-3.5 border-t border-[#F1F5F9] bg-[#F8FAFD] hover:bg-[#F0F6FF] flex items-center justify-between text-xs transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-[#64748B]">
            <HelpCircle className="h-3.5 w-3.5 text-[#1677FF]" />
            如何导出支付宝账单
          </span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-[#1677FF] shrink-0">
            查看教程
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>

      <Dialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="如何导出支付宝账单"
      >
        <div className="space-y-3 text-xs text-[#475569] leading-relaxed">
          <ol className="list-decimal list-inside space-y-2 rounded-2xl bg-[#F8FAFD] border border-[#E6ECF5] p-4">
            <li>打开支付宝 → 我的 → 账单</li>
            <li>右上角「···」→ 开具交易流水证明 → 用于个人对账</li>
            <li>解压邮箱下载的 CSV 文件，拖入上方即可</li>
          </ol>
          <p className="text-[11px] text-[#64748B]">
            提示：若聚合外卖单只显示订单号，可在解锁后的报告中一键补选具体菜品。
          </p>
        </div>
      </Dialog>
    </>
  );
}
