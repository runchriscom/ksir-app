import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createVibeWebPayForm,
  isAlipayConfigured,
  isMockPayEnabled,
  resolveReturnUrl,
} from "@/lib/alipay";
import { getOrderByOutTradeNo, updateOrderPlanPeriod } from "@/lib/db";
import { PLAN_PERIOD_META } from "@/lib/nutrition/plan-generator";
import { PlanPeriodSchema } from "@/lib/types";

const CreatePaySchema = z.object({
  outTradeNo: z.string().min(6).max(64),
  planPeriod: PlanPeriodSchema.optional(),
});

function resolvePublicOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || request.headers.get("host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (host) {
    const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
    const proto = forwardedProto || (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CreatePaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "订单参数无效" }, { status: 400 });
    }

    const order = getOrderByOutTradeNo(parsed.data.outTradeNo);
    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 });
    }

    const planPeriod = parsed.data.planPeriod ?? order.plan_period ?? "monthly";
    if (parsed.data.planPeriod && parsed.data.planPeriod !== order.plan_period) {
      updateOrderPlanPeriod(order.out_trade_no, planPeriod);
    }

    if (order.status === "PAID") {
      return NextResponse.json({
        alreadyPaid: true,
        outTradeNo: order.out_trade_no,
        amount: order.amount,
        planPeriod,
      });
    }

    if (!isAlipayConfigured()) {
      if (isMockPayEnabled()) {
        return NextResponse.json({
          mode: "mock",
          outTradeNo: order.out_trade_no,
          amount: order.amount,
          planPeriod,
        });
      }
      return NextResponse.json(
        {
          error:
            "尚未配置支付宝 Vibe Pay 凭据（请配置 .env 中的 ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY 或项目根 .alipay-sandbox.json）",
        },
        { status: 503 }
      );
    }

    const origin = resolvePublicOrigin(request);
    const periodLabel = PLAN_PERIOD_META[planPeriod].title;
    const paymentHtml = createVibeWebPayForm({
      outTradeNo: order.out_trade_no,
      amount: order.amount,
      subject: `Ksir 卡路里长官 - ${periodLabel}定制解锁`,
      returnUrl: resolveReturnUrl(origin, order.out_trade_no),
      notifyOrigin: origin,
    });

    return NextResponse.json({
      mode: "vibepay_form",
      paymentHtml,
      outTradeNo: order.out_trade_no,
      amount: order.amount,
      planPeriod,
    });
  } catch (error) {
    console.error("[POST /api/pay/create] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "创建支付宝 Vibe Pay 收款单失败",
      },
      { status: 500 }
    );
  }
}
