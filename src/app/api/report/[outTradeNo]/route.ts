import { NextResponse } from "next/server";
import { isAlipayConfigured, isMockPayEnabled } from "@/lib/alipay";
import { getOrderByOutTradeNo } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ outTradeNo: string }> }
) {
  const { outTradeNo } = await context.params;
  const order = getOrderByOutTradeNo(outTradeNo);

  if (!order) {
    return NextResponse.json({ error: "诊断报告不存在" }, { status: 404 });
  }

  const isPaid = order.status === "PAID";

  return NextResponse.json({
    outTradeNo: order.out_trade_no,
    status: order.status,
    amount: order.amount,
    selectedPlanPeriod: order.plan_period || "monthly",
    createdAt: order.created_at,
    paidAt: order.paid_at,
    teaser: JSON.parse(order.teaser_json),
    // Strict server-side paywall: cyclePlans & execution playbook are only returned when PAID
    analysisResult: isPaid ? JSON.parse(order.analysis_result_json) : null,
    alipayConfigured: isAlipayConfigured(),
    mockPayEnabled: isMockPayEnabled(),
    paymentMode: isAlipayConfigured()
      ? "vibe_webpay"
      : isMockPayEnabled()
        ? "mock"
        : "unconfigured",
  });
}
