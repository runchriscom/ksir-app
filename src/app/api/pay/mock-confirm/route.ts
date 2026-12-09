import { NextResponse } from "next/server";
import { z } from "zod";
import { isMockPayEnabled } from "@/lib/alipay";
import { getOrderByOutTradeNo, markOrderPaid } from "@/lib/db";

const MockConfirmSchema = z.object({
  outTradeNo: z.string().min(6).max(64),
});

export async function POST(request: Request) {
  if (!isMockPayEnabled()) {
    return NextResponse.json(
      { error: "生产环境或已配置真实支付宝密钥时禁止模拟支付" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = MockConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "订单号无效" }, { status: 400 });
    }

    const existing = getOrderByOutTradeNo(parsed.data.outTradeNo);
    if (!existing) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 });
    }

    const updated = markOrderPaid(
      existing.out_trade_no,
      `MOCK_${Date.now()}`
    );

    return NextResponse.json({
      ok: true,
      outTradeNo: updated?.out_trade_no,
      status: updated?.status,
      paidAt: updated?.paid_at,
    });
  } catch (error) {
    console.error("[POST /api/pay/mock-confirm] Error:", error);
    return NextResponse.json({ error: "模拟确认失败" }, { status: 500 });
  }
}
