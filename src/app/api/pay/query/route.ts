import { NextResponse } from "next/server";
import {
  amountEquals,
  isAlipayConfigured,
  queryAlipayTrade,
} from "@/lib/alipay";
import {
  getOrderByOutTradeNo,
  markOrderClosed,
  markOrderPaid,
} from "@/lib/db";

const lastRemoteQueryMap = new Map<string, number>();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const outTradeNo = searchParams.get("outTradeNo")?.trim();

  if (!outTradeNo) {
    return NextResponse.json({ error: "缺少 outTradeNo 参数" }, { status: 400 });
  }

  let order = getOrderByOutTradeNo(outTradeNo);
  if (!order) {
    return NextResponse.json({ error: "订单不存在" }, { status: 404 });
  }

  let alipayState: string | undefined;

  if (order.status === "PENDING" && isAlipayConfigured()) {
    const now = Date.now();
    const last = lastRemoteQueryMap.get(outTradeNo) ?? 0;
    if (now - last >= 1500) {
      lastRemoteQueryMap.set(outTradeNo, now);
      try {
        const remote = await queryAlipayTrade(outTradeNo);
        alipayState = remote.businessState;
        if (
          remote.businessState === "PAID" &&
          amountEquals(order.amount, remote.totalAmount ?? order.amount)
        ) {
          order = markOrderPaid(outTradeNo, remote.tradeNo) ?? order;
        } else if (remote.businessState === "CLOSED") {
          order = markOrderClosed(outTradeNo) ?? order;
        }
      } catch (err) {
        // Never return HTTP 500 on transient query / WAIT_BUYER_PAY states
        console.warn("[GET /api/pay/query] Active Alipay query warning:", err);
      }
    }
  }

  return NextResponse.json({
    outTradeNo: order.out_trade_no,
    status: order.status,
    alipayState: alipayState ?? (order.status === "PAID" ? "PAID" : "PENDING_PAYMENT"),
    paidAt: order.paid_at,
    alipayConfigured: isAlipayConfigured(),
  });
}
