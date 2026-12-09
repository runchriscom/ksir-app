import { NextResponse } from "next/server";
import { z } from "zod";
import { closeAlipayTrade, isAlipayConfigured } from "@/lib/alipay";
import { getOrderByOutTradeNo, markOrderClosed } from "@/lib/db";

const CloseSchema = z.object({
  outTradeNo: z.string().min(6).max(64),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CloseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "订单号参数无效" }, { status: 400 });
    }

    const order = getOrderByOutTradeNo(parsed.data.outTradeNo);
    if (!order) {
      return NextResponse.json({ error: "订单不存在" }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json(
        { error: "已支付订单不可关单，如需退回请走退款接口" },
        { status: 400 }
      );
    }

    if (isAlipayConfigured()) {
      await closeAlipayTrade(order.out_trade_no);
    }

    const updated = markOrderClosed(order.out_trade_no);
    return NextResponse.json({
      ok: true,
      outTradeNo: updated?.out_trade_no,
      status: updated?.status,
    });
  } catch (error) {
    console.error("[POST /api/pay/close] Error:", error);
    return NextResponse.json({ error: "关闭交易失败" }, { status: 500 });
  }
}
