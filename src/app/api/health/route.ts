import { NextResponse } from "next/server";
import { getRuntimeAlipayConfig } from "@/lib/alipay";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getRuntimeAlipayConfig();
  const gatewayMode = !cfg
    ? "unconfigured"
    : cfg.gateway.includes("sandbox")
      ? "sandbox"
      : "production";

  return NextResponse.json({
    ok: true,
    alipayConfigured: Boolean(cfg),
    gatewayMode,
    appIdSuffix: cfg ? cfg.appId.slice(-6) : null,
    priceYuan: process.env.KSIR_PRICE_YUAN?.trim() || "1.99",
  });
}
