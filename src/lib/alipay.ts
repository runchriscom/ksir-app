import fs from "node:fs";
import path from "node:path";
import { AlipaySdk } from "alipay-sdk";

export interface RuntimeAlipayConfig {
  appId: string;
  privateKey: string;
  alipayPublicKey: string;
  gateway: string;
  keyType: "PKCS1" | "PKCS8";
  sellerId?: string;
  sellerEmail?: string;
  source: "env" | "sandbox_file";
}

interface SandboxJsonFile {
  appIds?: Array<{
    appId?: string;
    appPrivateKey?: string;
    appPrivatePkcsKey?: string;
    alipayPublicKey?: string;
    pid?: string;
  }>;
  alipayPublicKey?: string;
  sandboxAccounts?: {
    partner?: { userId?: string };
  };
}

const SANDBOX_GATEWAY = "https://openapi-sandbox.dl.alipaydev.com/gateway.do";
const PROD_GATEWAY = "https://openapi.alipay.com/gateway.do";

function normalizePem(
  raw: string,
  kind: "PRIVATE" | "PUBLIC"
): { pem: string; keyType: "PKCS1" | "PKCS8" } {
  const unescaped = raw.replace(/\\n/g, "\n").trim();

  if (unescaped.includes("-----BEGIN RSA PRIVATE KEY-----")) {
    return { pem: unescaped, keyType: "PKCS1" };
  }
  if (unescaped.includes("-----BEGIN PRIVATE KEY-----")) {
    return { pem: unescaped, keyType: "PKCS8" };
  }
  if (unescaped.includes("-----BEGIN PUBLIC KEY-----")) {
    return { pem: unescaped, keyType: "PKCS8" };
  }

  const cleanBase64 = unescaped.replace(/\s+/g, "");
  const wrapped = cleanBase64.match(/.{1,64}/g)?.join("\n") ?? cleanBase64;

  if (kind === "PUBLIC") {
    return {
      pem: `-----BEGIN PUBLIC KEY-----\n${wrapped}\n-----END PUBLIC KEY-----`,
      keyType: "PKCS8",
    };
  }

  const isPkcs8 =
    cleanBase64.startsWith("MIIEv") || cleanBase64.startsWith("MIIEw");
  const header = isPkcs8 ? "PRIVATE KEY" : "RSA PRIVATE KEY";
  return {
    pem: `-----BEGIN ${header}-----\n${wrapped}\n-----END ${header}-----`,
    keyType: isPkcs8 ? "PKCS8" : "PKCS1",
  };
}

function loadFromSandboxJson(): RuntimeAlipayConfig | null {
  try {
    const sandboxPath = path.resolve(process.cwd(), ".alipay-sandbox.json");
    if (!fs.existsSync(sandboxPath)) return null;
    const stat = fs.lstatSync(sandboxPath);
    if (!stat.isFile() || stat.isSymbolicLink()) return null;

    const parsed = JSON.parse(
      fs.readFileSync(sandboxPath, "utf-8")
    ) as SandboxJsonFile;
    const app = parsed.appIds?.[0];
    const rawPriv = (app?.appPrivatePkcsKey || app?.appPrivateKey || "").trim();
    const rawPub = (app?.alipayPublicKey || parsed.alipayPublicKey || "").trim();
    const appId = (app?.appId || "").trim();

    if (!appId || !rawPriv || !rawPub) return null;

    const privInfo = app?.appPrivatePkcsKey
      ? {
          pem: rawPriv.includes("BEGIN")
            ? rawPriv
            : `-----BEGIN RSA PRIVATE KEY-----\n${rawPriv.replace(/\s+/g, "").match(/.{1,64}/g)?.join("\n")}\n-----END RSA PRIVATE KEY-----`,
          keyType: "PKCS1" as const,
        }
      : normalizePem(rawPriv, "PRIVATE");
    const pubInfo = normalizePem(rawPub, "PUBLIC");

    return {
      appId,
      privateKey: privInfo.pem,
      alipayPublicKey: pubInfo.pem,
      gateway: SANDBOX_GATEWAY,
      keyType: privInfo.keyType,
      sellerId:
        parsed.sandboxAccounts?.partner?.userId?.trim() ||
        app?.pid?.trim() ||
        undefined,
      source: "sandbox_file",
    };
  } catch {
    return null;
  }
}

export function getRuntimeAlipayConfig(): RuntimeAlipayConfig | null {
  const appId =
    process.env.ALIPAY_APP_ID?.trim() ||
    process.env.AIPAY_APP_ID?.trim() ||
    "";
  const rawPriv =
    process.env.ALIPAY_PRIVATE_KEY?.trim() ||
    process.env.AIPAY_PRIVATE_PKCS_KEY?.trim() ||
    process.env.AIPAY_PRIVATE_KEY?.trim() ||
    "";
  const rawPub =
    process.env.ALIPAY_PUBLIC_KEY?.trim() ||
    process.env.AIPAY_ALIPAY_PUBLIC_KEY?.trim() ||
    "";

  const envReady =
    Boolean(appId && rawPriv && rawPub) &&
    !appId.includes("xxxx") &&
    !rawPriv.includes("...") &&
    !rawPub.includes("...") &&
    rawPriv.length > 64 &&
    rawPub.length > 64;

  if (envReady) {
    const privInfo = normalizePem(rawPriv, "PRIVATE");
    const pubInfo = normalizePem(rawPub, "PUBLIC");
    const explicitGateway =
      process.env.ALIPAY_GATEWAY?.trim() ||
      process.env.AIPAY_GATEWAY?.trim() ||
      "";
    const gateway =
      explicitGateway ||
      (appId.startsWith("9021") ? SANDBOX_GATEWAY : PROD_GATEWAY);

    return {
      appId,
      privateKey: privInfo.pem,
      alipayPublicKey: pubInfo.pem,
      gateway,
      keyType: privInfo.keyType,
      sellerId: process.env.ALIPAY_SELLER_ID?.trim() || undefined,
      sellerEmail: process.env.ALIPAY_SELLER_EMAIL?.trim() || undefined,
      source: "env",
    };
  }

  return loadFromSandboxJson();
}

export function isAlipayConfigured(): boolean {
  return getRuntimeAlipayConfig() !== null;
}

export function isMockPayEnabled(): boolean {
  return process.env.ENABLE_MOCK_PAY === "true" && !isAlipayConfigured();
}

let cachedSdk: AlipaySdk | null = null;
let cachedSignature = "";

export function getAlipaySdk(): {
  sdk: AlipaySdk;
  config: RuntimeAlipayConfig;
} {
  const config = getRuntimeAlipayConfig();
  if (!config) {
    throw new Error(
      "未检测到支付宝 Vibe Pay 凭据（请配置 .env 中的 ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY 或项目根 .alipay-sandbox.json）"
    );
  }

  const sig = `${config.appId}:${config.privateKey.slice(0, 24)}:${config.gateway}`;
  if (cachedSdk && cachedSignature === sig) {
    return { sdk: cachedSdk, config };
  }

  cachedSdk = new AlipaySdk({
    appId: config.appId,
    privateKey: config.privateKey,
    alipayPublicKey: config.alipayPublicKey,
    keyType: config.keyType,
    signType: "RSA2",
    gateway: config.gateway,
    camelcase: true,
    timeout: 8000,
  });
  cachedSignature = sig;
  return { sdk: cachedSdk, config };
}

export function normalizeAmountText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  const match = text.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  return `${BigInt(match[1]).toString()}.${(match[2] || "").padEnd(2, "0")}`;
}

export function amountEquals(expected: unknown, actual: unknown): boolean {
  const e = normalizeAmountText(expected);
  const a = normalizeAmountText(actual);
  return e !== null && e === a;
}

export function resolveOptionalNotifyUrl(fallbackOrigin?: string): string | undefined {
  const explicit = (process.env.ALIPAY_NOTIFY_URL || "").trim();
  if (explicit && /^https?:\/\//i.test(explicit)) {
    return explicit;
  }
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "").trim();
  if (
    appUrl &&
    /^https?:\/\//i.test(appUrl) &&
    !appUrl.includes("localhost") &&
    !appUrl.includes("127.0.0.1")
  ) {
    return `${appUrl.replace(/\/+$/, "")}/api/pay/notify`;
  }
  if (
    fallbackOrigin &&
    /^https:\/\//i.test(fallbackOrigin) &&
    !fallbackOrigin.includes("localhost") &&
    !fallbackOrigin.includes("127.0.0.1") &&
    !fallbackOrigin.includes("0.0.0.0")
  ) {
    return `${fallbackOrigin.replace(/\/+$/, "")}/api/pay/notify`;
  }
  // Per official Vibe Pay contract: omit notifyUrl cleanly when no public HTTP/HTTPS address is configured
  return undefined;
}

export function resolveReturnUrl(origin: string, outTradeNo: string): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim();
  const originIsLocal =
    origin.includes("localhost") || origin.includes("127.0.0.1");
  const configuredIsLocal =
    configured.includes("localhost") || configured.includes("127.0.0.1");

  const base =
    configured && (!configuredIsLocal || originIsLocal) ? configured : origin;
  return `${base.replace(/\/+$/, "")}/report/${encodeURIComponent(outTradeNo)}`;
}

/**
 * Vibe Pay · AI 网页应用收款 (alipay.trade.page.pay, POST HTML form)
 * Covers both PC web and mobile H5 browsers per official @alipay/alipay-aipay contract.
 */
export function createVibeWebPayForm(input: {
  outTradeNo: string;
  amount: string;
  subject: string;
  returnUrl: string;
  notifyOrigin?: string;
}): string {
  const { sdk } = getAlipaySdk();
  const totalAmount = normalizeAmountText(input.amount) || "1.99";
  const notifyUrl = resolveOptionalNotifyUrl(input.notifyOrigin);

  const requestOptions: {
    returnUrl: string;
    notifyUrl?: string;
    bizContent: Record<string, string>;
  } = {
    returnUrl: input.returnUrl,
    bizContent: {
      out_trade_no: input.outTradeNo,
      total_amount: totalAmount,
      subject: input.subject,
      product_code: "FAST_INSTANT_TRADE_PAY",
    },
  };

  if (notifyUrl) {
    requestOptions.notifyUrl = notifyUrl;
  }

  // Must use pageExec(..., "POST", ...) so browser renders and auto-submits the form
  return sdk.pageExec("alipay.trade.page.pay", "POST", requestOptions);
}

export type MappedTradeState =
  | "PAID"
  | "PENDING_PAYMENT"
  | "CLOSED"
  | "UNKNOWN";

export async function queryAlipayTrade(outTradeNo: string): Promise<{
  businessState: MappedTradeState;
  tradeStatus?: string;
  tradeNo?: string;
  totalAmount?: string;
}> {
  const { sdk } = getAlipaySdk();
  const res = await sdk.exec("alipay.trade.query", {
    bizContent: { out_trade_no: outTradeNo },
  });

  if (res.code !== "10000") {
    return { businessState: "UNKNOWN" };
  }

  const tradeStatus = (res.tradeStatus || res.trade_status) as
    | string
    | undefined;
  const businessState: MappedTradeState =
    tradeStatus === "TRADE_SUCCESS" || tradeStatus === "TRADE_FINISHED"
      ? "PAID"
      : tradeStatus === "WAIT_BUYER_PAY"
        ? "PENDING_PAYMENT"
        : tradeStatus === "TRADE_CLOSED"
          ? "CLOSED"
          : "UNKNOWN";

  return {
    businessState,
    tradeStatus,
    tradeNo: (res.tradeNo || res.trade_no) as string | undefined,
    totalAmount: (res.totalAmount || res.total_amount) as string | undefined,
  };
}

export async function closeAlipayTrade(outTradeNo: string): Promise<boolean> {
  const { sdk } = getAlipaySdk();
  const res = await sdk.exec("alipay.trade.close", {
    bizContent: { out_trade_no: outTradeNo },
  });
  return res.code === "10000";
}

export async function refundAlipayTrade(input: {
  outTradeNo: string;
  refundAmount: string;
  outRequestNo: string;
  refundReason?: string;
}): Promise<{
  accepted: boolean;
  fundChange: boolean;
  refundFee?: string;
  subMsg?: string;
}> {
  const { sdk } = getAlipaySdk();
  const res = await sdk.exec("alipay.trade.refund", {
    bizContent: {
      out_trade_no: input.outTradeNo,
      refund_amount: input.refundAmount,
      out_request_no: input.outRequestNo,
      refund_reason: input.refundReason || "用户申请退款",
    },
  });
  const fundChange = (res.fundChange || res.fund_change) === "Y";
  return {
    accepted: res.code === "10000",
    fundChange,
    refundFee: (res.refundFee || res.refund_fee) as string | undefined,
    subMsg: (res.subMsg || res.sub_msg || res.msg) as string | undefined,
  };
}

export async function queryAlipayRefund(input: {
  outTradeNo: string;
  outRequestNo: string;
}): Promise<{
  refundSuccess: boolean;
  refundStatus?: string;
  refundAmount?: string;
}> {
  const { sdk } = getAlipaySdk();
  const res = await sdk.exec("alipay.trade.fastpay.refund.query", {
    bizContent: {
      out_trade_no: input.outTradeNo,
      out_request_no: input.outRequestNo,
    },
  });
  const refundStatus = (res.refundStatus || res.refund_status) as
    | string
    | undefined;
  return {
    refundSuccess: res.code === "10000" && refundStatus === "REFUND_SUCCESS",
    refundStatus,
    refundAmount: (res.refundAmount || res.refund_amount) as string | undefined,
  };
}

export function verifyAlipayNotify(params: Record<string, string>): boolean {
  if (!isAlipayConfigured()) return false;
  const { sdk } = getAlipaySdk();
  try {
    if (typeof sdk.checkNotifySignV2 === "function") {
      if (sdk.checkNotifySignV2(params)) return true;
    }
    return sdk.checkNotifySign(params);
  } catch {
    return false;
  }
}

export function isPaidTradeNotification(params: Record<string, string>): boolean {
  const paidStatus =
    params.trade_status === "TRADE_SUCCESS" ||
    params.trade_status === "TRADE_FINISHED";
  return (
    paidStatus &&
    !params.out_biz_no &&
    !params.gmt_refund &&
    !params.refund_fee
  );
}

export function businessFieldsMatch(
  orderAmount: string,
  params: Record<string, string>,
  config: RuntimeAlipayConfig
): boolean {
  if (params.app_id !== config.appId) return false;
  if (!amountEquals(orderAmount, params.total_amount)) return false;

  if (config.sellerId && params.seller_id !== config.sellerId) return false;
  if (config.sellerEmail && params.seller_email !== config.sellerEmail) {
    return false;
  }
  return true;
}
