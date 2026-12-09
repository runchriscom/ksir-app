import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import {
  getRuntimeAlipayConfig,
  resolveOptionalNotifyUrl,
  resolveReturnUrl,
} from "../src/lib/alipay";

const ENV_KEYS = [
  "ALIPAY_APP_ID",
  "ALIPAY_PRIVATE_KEY",
  "ALIPAY_PUBLIC_KEY",
  "ALIPAY_GATEWAY",
  "ALIPAY_NOTIFY_URL",
  "NEXT_PUBLIC_APP_URL",
  "AIPAY_APP_ID",
  "AIPAY_PRIVATE_KEY",
  "AIPAY_PRIVATE_PKCS_KEY",
  "AIPAY_ALIPAY_PUBLIC_KEY",
  "AIPAY_GATEWAY",
] as const;

const ORIGINAL_ENV: Record<string, string | undefined> = Object.fromEntries(
  ENV_KEYS.map((k) => [k, process.env[k]])
);

function clearAlipayEnv() {
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
}

afterEach(() => {
  for (const key of ENV_KEYS) {
    const original = ORIGINAL_ENV[key];
    if (original === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = original;
    }
  }
});

describe("getRuntimeAlipayConfig console AIPAY_*, ALIPAY_*, and .alipay-sandbox.json compatibility", () => {
  it("resolves AIPAY_* sandbox env vars with 9021 prefix to SANDBOX_GATEWAY and PKCS1", () => {
    clearAlipayEnv();
    process.env.AIPAY_APP_ID = "9021000172622812";
    process.env.AIPAY_PRIVATE_PKCS_KEY = "MIIEpA" + "A".repeat(90);
    process.env.AIPAY_PRIVATE_KEY = "MIIEvg" + "B".repeat(90);
    process.env.AIPAY_ALIPAY_PUBLIC_KEY = "MIIBIj" + "C".repeat(90);

    const cfg = getRuntimeAlipayConfig();
    assert.ok(cfg);
    assert.equal(cfg.appId, "9021000172622812");
    assert.equal(
      cfg.gateway,
      "https://openapi-sandbox.dl.alipaydev.com/gateway.do"
    );
    assert.equal(cfg.keyType, "PKCS1");
    assert.equal(cfg.source, "env");
    assert.ok(cfg.privateKey.includes("BEGIN RSA PRIVATE KEY"));
    assert.ok(cfg.alipayPublicKey.includes("BEGIN PUBLIC KEY"));
  });

  it("resolves ALIPAY_* production env vars to PROD_GATEWAY and PKCS8", () => {
    clearAlipayEnv();
    process.env.ALIPAY_APP_ID = "2021001234567890";
    process.env.ALIPAY_PRIVATE_KEY = "MIIEvg" + "D".repeat(90);
    process.env.ALIPAY_PUBLIC_KEY = "MIIBIj" + "E".repeat(90);

    const cfg = getRuntimeAlipayConfig();
    assert.ok(cfg);
    assert.equal(cfg.appId, "2021001234567890");
    assert.equal(cfg.gateway, "https://openapi.alipay.com/gateway.do");
    assert.equal(cfg.keyType, "PKCS8");
    assert.equal(cfg.source, "env");
    assert.ok(cfg.privateKey.includes("BEGIN PRIVATE KEY"));
  });

  it("rejects placeholder env values as source='env' and loads .alipay-sandbox.json cleanly when present", () => {
    clearAlipayEnv();
    process.env.ALIPAY_APP_ID = "202100xxxx";
    process.env.ALIPAY_PRIVATE_KEY = "MIIEpA...";
    process.env.ALIPAY_PUBLIC_KEY = "MIIBIj...";

    const origCwd = process.cwd();
    const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), "subhunter-empty-"));
    const sandboxDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "subhunter-sandbox-")
    );

    try {
      process.chdir(emptyDir);
      assert.equal(getRuntimeAlipayConfig(), null);

      fs.writeFileSync(
        path.join(sandboxDir, ".alipay-sandbox.json"),
        JSON.stringify({
          appIds: [
            {
              appId: "9021000173699855",
              appPrivateKey: "MIIEvg" + "F".repeat(90),
              appPrivatePkcsKey: "MIIEpA" + "G".repeat(90),
              alipayPublicKey: "MIIBIj" + "H".repeat(90),
              pid: "2088721000000001",
            },
          ],
          sandboxAccounts: {
            partner: { userId: "2088721000000001" },
          },
        })
      );

      process.chdir(sandboxDir);
      const cfg = getRuntimeAlipayConfig();
      assert.ok(cfg);
      assert.equal(cfg.source, "sandbox_file");
      assert.equal(cfg.appId, "9021000173699855");
      assert.equal(
        cfg.gateway,
        "https://openapi-sandbox.dl.alipaydev.com/gateway.do"
      );
      assert.equal(cfg.keyType, "PKCS1");
      assert.equal(cfg.sellerId, "2088721000000001");
      assert.ok(cfg.privateKey.includes("BEGIN RSA PRIVATE KEY"));
      assert.ok(cfg.alipayPublicKey.includes("BEGIN PUBLIC KEY"));
    } finally {
      process.chdir(origCwd);
      fs.rmSync(emptyDir, { recursive: true, force: true });
      fs.rmSync(sandboxDir, { recursive: true, force: true });
    }
  });

  it("derives public notifyUrl and returnUrl from reverse-proxy origin when env is localhost", () => {
    clearAlipayEnv();
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

    assert.equal(resolveOptionalNotifyUrl("http://localhost:3000"), undefined);
    assert.equal(
      resolveOptionalNotifyUrl("https://ksir.zeabur.app"),
      "https://ksir.zeabur.app/api/pay/notify"
    );
    assert.equal(
      resolveReturnUrl("https://ksir.zeabur.app", "KS123"),
      "https://ksir.zeabur.app/report/KS123"
    );
    assert.equal(
      resolveReturnUrl("http://localhost:3000", "KS123"),
      "http://localhost:3000/report/KS123"
    );

    process.env.NEXT_PUBLIC_APP_URL = "https://custom.ksir.app/";
    assert.equal(
      resolveOptionalNotifyUrl("https://ksir.zeabur.app"),
      "https://custom.ksir.app/api/pay/notify"
    );
    assert.equal(
      resolveReturnUrl("https://ksir.zeabur.app", "KS123"),
      "https://custom.ksir.app/report/KS123"
    );
  });
});
