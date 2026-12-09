import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isAlipayConfigured,
  normalizeAmountText,
  queryAlipayRefund,
  refundAlipayTrade,
} from "@/lib/alipay";
import { getOrderByOutTradeNo } from "@/lib/db";

const RefundSchema = z.object({
  outTradeNo: z.string().min(6).max(64),
  refundAmount: z.string().optional(),
  outRequestNo: z.string().min(4).max(64).optional(),
  refundReason: z.string().max(128).optional(),
});

export async function POST(request: Request) {
  try {
    if (!isAlipayConfigured()) {
      return NextResponse.json(
        { error: "未配置支付宝凭据，无法发起真实退款" },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = RefundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "退款参数无效" }, { status: 400 });
    }

    const order = getOrderByOutTradeNo(parsed.data.outTradeNo);
    if (!order || order.status !== "PAID") {
      return NextResponse.json(
        { error: "仅支持对已支付订单发起退款" },
        { status: 400 }
      );
    }

    const orderTotal = normalizeAmountText(order.amount) || "1.99";
    const refundAmount = normalizeAmountText(
      parsed.data.refundAmount ?? orderTotal
    );
    if (!refundAmount || Number(refundAmount) <= 0 || Number(refundAmount) > Number(orderTotal)) {
      return NextResponse.json(
        { error: "退款金额超出订单实付范围" },
        { status: 400 }
      );
    }

    const outRequestNo =
      parsed.data.outRequestNo ||
      `RF${Date.now()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const result = await refundAlipayTrade({
      outTradeNo: order.out_trade_no,
      refundAmount,
      outRequestNo,
      refundReason: parsed.data.refundReason,
    });

    return NextResponse.json({
      outTradeNo: order.out_trade_no,
      outRequestNo,
      accepted: result.accepted,
      fundChange: result.fundChange,
      refundFee: result.refundFee,
      message: result.fundChange
        ? "退款资金已退回"
        : "退款受理成功，可通过同一 outRequestNo 查询状态",
      subMsg: result.subMsg,
    });
  } catch (error) {
    console.error("[POST /api/pay/refund] Error:", error);
    return NextResponse.json({ error: "退款请求失败" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const outTradeNo = searchParams.get("outTradeNo")?.trim();
  const outRequestNo = searchParams.get("outRequestNo")?.trim();

  if (!outTradeNo || !outRequestNo) {
    return NextResponse.json(
      { error: "缺少 outTradeNo 或 outRequestNo 参数" },
      { status: 400 }
    );
  }

  if (!isAlipayConfigured()) {
    return NextResponse.json(
      { error: "未配置支付宝凭据" },
      { status: 503 }
    );
  }

  try {
    const res = await queryAlipayRefund({ outTradeNo, outRequestNo });
    return NextResponse.json({
      outTradeNo,
      outRequestNo,
      ...res,
    });
  } catch (error) {
    console.error("[GET /api/pay/refund] Error:", error);
    return NextResponse.json({ error: "查询退款失败" }, { status: 500 });
  }
}
