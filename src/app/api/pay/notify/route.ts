import {
  businessFieldsMatch,
  getAlipaySdk,
  isAlipayConfigured,
  isPaidTradeNotification,
  verifyAlipayNotify,
} from "@/lib/alipay";
import {
  getOrderByOutTradeNo,
  markOrderClosed,
  markOrderPaid,
  recordNotifyEventOnce,
} from "@/lib/db";

function textResponse(body: "success" | "fail", status = 200) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const searchParams = new URLSearchParams(rawBody);
    const params: Record<string, string> = {};
    for (const [k, v] of searchParams.entries()) {
      params[k] = v;
    }

    if (!params.sign || !params.out_trade_no || !isAlipayConfigured()) {
      return textResponse("fail", 400);
    }

    const { config } = getAlipaySdk();
    if (!verifyAlipayNotify(params)) {
      console.warn("[Alipay Notify] Signature verification failed");
      return textResponse("fail", 400);
    }

    const order = getOrderByOutTradeNo(params.out_trade_no);
    if (!order || !businessFieldsMatch(order.amount, params, config)) {
      console.warn("[Alipay Notify] Business fields mismatch:", params.out_trade_no);
      return textResponse("fail", 400);
    }

    const inserted = recordNotifyEventOnce({
      notifyId: params.notify_id,
      tradeNo: params.trade_no,
      outTradeNo: params.out_trade_no,
      tradeStatus: params.trade_status,
      rawParams: params,
    });

    if (!inserted) {
      return textResponse("success", 200);
    }

    if (isPaidTradeNotification(params)) {
      markOrderPaid(order.out_trade_no, params.trade_no || null);
    } else if (params.trade_status === "TRADE_CLOSED") {
      markOrderClosed(order.out_trade_no);
    }

    return textResponse("success", 200);
  } catch (error) {
    console.error("[POST /api/pay/notify] Error:", error);
    return textResponse("fail", 500);
  }
}
