import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createOrder } from "@/lib/db";
import {
  analyzeTakeawayBill,
  buildKsirTeaser,
} from "@/lib/nutrition/analyzer";
import { DEFAULT_USER_PROFILE } from "@/lib/nutrition/metabolism";
import {
  PrivacyParseReportSchema,
  QuickMealInputSchema,
  SanitizedTransactionSchema,
  UserProfileSchema,
} from "@/lib/types";

const AnalyzeRequestSchema = z.object({
  profile: UserProfileSchema.default(DEFAULT_USER_PROFILE),
  transactions: z.array(SanitizedTransactionSchema).max(15000).default([]),
  quickMeals: z.array(QuickMealInputSchema).max(50).default([]),
  privacyReport: PrivacyParseReportSchema.optional(),
});

function generateOutTradeNo(): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `KS${stamp}${rand}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "个人档案或账单数据格式不合法",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    if (
      parsed.data.transactions.length === 0 &&
      parsed.data.quickMeals.length === 0
    ) {
      return NextResponse.json(
        { error: "请先上传支付宝账单或输入一笔外卖套餐" },
        { status: 400 }
      );
    }

    const analysisResult = analyzeTakeawayBill({
      profile: parsed.data.profile,
      transactions: parsed.data.transactions,
      quickMeals: parsed.data.quickMeals,
    });

    if (analysisResult.meals.length === 0) {
      return NextResponse.json(
        {
          error:
            "在当前账单中暂未识别出餐饮或外卖记录，试试切换账单文件或直接快捷记一笔外卖",
        },
        { status: 400 }
      );
    }

    const teaser = buildKsirTeaser(analysisResult);
    const amount = process.env.KSIR_PRICE_YUAN?.trim() || "1.99";
    const outTradeNo = generateOutTradeNo();

    createOrder({
      outTradeNo,
      amount,
      teaserJson: JSON.stringify(teaser),
      analysisResultJson: JSON.stringify(analysisResult),
    });

    return NextResponse.json({
      outTradeNo,
      status: "PENDING",
      amount,
      teaser,
      meta: {
        totalTakeawayMeals: analysisResult.summary.totalTakeawayMeals,
        completionScore: analysisResult.summary.completionScore,
        privacyReport: parsed.data.privacyReport ?? null,
      },
    });
  } catch (error) {
    console.error("[POST /api/analyze] Error:", error);
    return NextResponse.json(
      { error: "Ksir 热量分析服务暂时异常，请稍后重试" },
      { status: 500 }
    );
  }
}
