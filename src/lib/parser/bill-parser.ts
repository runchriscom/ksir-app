import Papa from "papaparse";
import * as XLSX from "xlsx";
import type {
  PrivacyParseReport,
  SanitizedTransaction,
  TransactionDirection,
} from "@/lib/types";

const SENSITIVE_COLUMN_HINTS = [
  "交易订单号",
  "商家订单号",
  "交易号",
  "交易单号",
  "商户单号",
  "收/付款方式",
  "支付方式",
  "对方账号",
  "备注",
  "交易状态",
  "资金状态",
];

const INVALID_STATUS_KEYWORDS = [
  "交易关闭",
  "已全额退款",
  "已退款",
  "退款成功",
  "支付失败",
  "交易失败",
];

const BILL_HINTS = ["交易时间", "付款时间", "交易创建时间", "金额", "支付宝"];

export function decodeBillBytes(buffer: ArrayBuffer): {
  text: string;
  encoding: "UTF-8" | "GB18030/GBK";
} {
  const bytes = new Uint8Array(buffer);
  const hasUtf8Bom =
    bytes.length >= 3 &&
    bytes[0] === 0xef &&
    bytes[1] === 0xbb &&
    bytes[2] === 0xbf;

  if (hasUtf8Bom) {
    return {
      text: new TextDecoder("utf-8").decode(bytes),
      encoding: "UTF-8",
    };
  }

  try {
    const utf8Text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (BILL_HINTS.some((hint) => utf8Text.includes(hint))) {
      return { text: utf8Text, encoding: "UTF-8" };
    }
  } catch {
    // Non-UTF-8 stream (standard Alipay CSV exported in GBK/GB2312)
  }

  return {
    text: new TextDecoder("gb18030").decode(bytes),
    encoding: "GB18030/GBK",
  };
}

function cleanCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[\uFEFF\u00A0]/g, "")
    .replace(/^'+/, "")
    .trim();
}

function isHeaderTokens(cells: string[]): boolean {
  const hasTime = cells.some(
    (c) =>
      c.includes("交易时间") ||
      c.includes("付款时间") ||
      c.includes("交易创建时间") ||
      c === "创建时间"
  );
  const hasAmount = cells.some(
    (c) =>
      c === "金额" ||
      c === "交易金额" ||
      c === "订单金额" ||
      c.startsWith("金额(") ||
      c.startsWith("金额（")
  );
  const hasPeerOrItem = cells.some(
    (c) =>
      c.includes("交易对方") ||
      c.includes("对方名称") ||
      c.includes("商户名称") ||
      c.includes("商品")
  );
  return hasTime && hasAmount && hasPeerOrItem;
}

export function findHeaderRow(rows: unknown[][]): number {
  const limit = Math.min(rows.length, 80);
  for (let i = 0; i < limit; i++) {
    const normalized = (rows[i] || []).map(cleanCell);
    if (isHeaderTokens(normalized)) {
      return i;
    }
  }
  return -1;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateParts(
  year: number,
  month: number,
  day: number,
  hour = 12,
  minute = 0,
  second = 0
): string | null {
  if (
    year < 2000 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`;
}

export function normalizeDateValue(raw: unknown): string | null {
  if (raw instanceof Date && Number.isFinite(raw.getTime())) {
    return formatDateParts(
      raw.getFullYear(),
      raw.getMonth() + 1,
      raw.getDate(),
      raw.getHours(),
      raw.getMinutes(),
      raw.getSeconds()
    );
  }

  if (typeof raw === "number" && Number.isFinite(raw) && raw > 30000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return formatDateParts(
        parsed.y,
        parsed.m,
        parsed.d,
        parsed.H || 12,
        parsed.M || 0,
        Math.floor(parsed.S || 0)
      );
    }
  }

  const s = cleanCell(raw);
  if (!s || s.startsWith("---") || s.startsWith("特别提示")) {
    return null;
  }

  // 1. YYYY-MM-DD, YYYY/M/D, YYYY.M.D, YYYY年M月D日 (+ optional HH:mm[:ss])
  let m = s.match(
    /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/
  );
  if (m) {
    return formatDateParts(
      Number(m[1]),
      Number(m[2]),
      Number(m[3]),
      m[4] ? Number(m[4]) : 12,
      m[5] ? Number(m[5]) : 0,
      m[6] ? Number(m[6]) : 0
    );
  }

  // 2. Excel / SheetJS M/D/YYYY or MM/DD/YYYY
  m = s.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/
  );
  if (m) {
    return formatDateParts(
      Number(m[3]),
      Number(m[1]),
      Number(m[2]),
      m[4] ? Number(m[4]) : 12,
      m[5] ? Number(m[5]) : 0,
      m[6] ? Number(m[6]) : 0
    );
  }

  // 3. Excel / SheetJS short US date M/D/YY (e.g. 10/5/26 8:12) or YY-MM-DD
  m = s.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/
  );
  if (m) {
    const first = Number(m[1]);
    const second = Number(m[2]);
    const third = Number(m[3]);
    // Heuristic: if third >= 20 and first <= 12, treat as M/D/YY (SheetJS default); else YY/M/D
    const isMonthFirst = third >= 20 && first <= 12;
    const year = 2000 + (isMonthFirst ? third : first);
    const month = isMonthFirst ? first : second;
    const day = isMonthFirst ? second : third;
    return formatDateParts(
      year,
      month,
      day,
      m[4] ? Number(m[4]) : 12,
      m[5] ? Number(m[5]) : 0,
      m[6] ? Number(m[6]) : 0
    );
  }

  return null;
}

function parseAmount(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.abs(raw) : 0;
  }
  const s = cleanCell(raw);
  if (!s) return 0;
  const match = s.match(/[+-]?\d+(?:,\d{3})*(?:\.\d+)?/);
  if (!match) return 0;
  const num = Number.parseFloat(match[0].replace(/,/g, ""));
  return Number.isFinite(num) ? Math.abs(num) : 0;
}

function normalizeDirection(raw: string, fundStatus: string): TransactionDirection {
  const v = raw.trim();
  if (v.includes("支出")) return "支出";
  if (v.includes("收入")) return "收入";
  if (v.includes("不计收支")) return "不计收支";

  const f = fundStatus.trim();
  if (f.includes("已支出") || f.includes("支出")) return "支出";
  if (f.includes("已收入") || f.includes("收入")) return "收入";
  if (f.includes("资金转移")) return "不计收支";
  return v ? "不计收支" : "支出";
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const exact = headers.findIndex((h) => h === cand);
    if (exact !== -1) return exact;
  }
  for (const cand of candidates) {
    const partial = headers.findIndex((h) => h.includes(cand));
    if (partial !== -1) return partial;
  }
  return -1;
}

export function parseBillMatrix(
  rows: unknown[][],
  encoding: "UTF-8" | "GB18030/GBK" | "XLSX",
  presetHeaderIdx?: number
): {
  transactions: SanitizedTransaction[];
  privacyReport: PrivacyParseReport;
} {
  const headerIdx =
    typeof presetHeaderIdx === "number" ? presetHeaderIdx : findHeaderRow(rows);

  if (headerIdx < 0 || !rows[headerIdx]) {
    throw new Error(
      "未能识别支付宝账单表头（未找到「交易时间」与「金额」列），请确认上传的是支付宝导出的原始账单文件。"
    );
  }

  const headers = rows[headerIdx].map(cleanCell);

  const idxDate = findColumnIndex(headers, [
    "交易时间",
    "付款时间",
    "交易创建时间",
    "创建时间",
  ]);
  const idxCategory = findColumnIndex(headers, ["交易分类", "交易类型", "类型"]);
  const idxMerchant = findColumnIndex(headers, [
    "交易对方",
    "对方名称",
    "商户名称",
  ]);
  const idxItem = findColumnIndex(headers, ["商品说明", "商品名称", "商品"]);
  const idxDirection = findColumnIndex(headers, ["收/支"]);
  const idxFundStatus = findColumnIndex(headers, ["资金状态"]);
  const idxAmount = findColumnIndex(headers, [
    "金额",
    "金额(元)",
    "金额（元）",
    "交易金额",
    "订单金额",
  ]);
  const idxStatus = findColumnIndex(headers, ["交易状态", "当前状态"]);

  if (idxDate === -1 || idxAmount === -1) {
    throw new Error("账单缺少核心「交易时间」或「金额」列，无法继续诊断。");
  }

  const strippedSensitiveColumns = headers.filter((h) =>
    SENSITIVE_COLUMN_HINTS.some((hint) => h.includes(hint))
  );

  const dataRows = rows.slice(headerIdx + 1);
  const transactions: SanitizedTransaction[] = [];
  let filteredInvalidRows = 0;
  let unparsedDateRows = 0;
  let zeroAmountRows = 0;

  for (const rawRow of dataRows) {
    if (!rawRow || rawRow.length === 0) continue;

    const firstCell = cleanCell(rawRow[0]);
    if (
      firstCell.startsWith("---") ||
      firstCell.startsWith("特别提示") ||
      firstCell.startsWith("导出时间")
    ) {
      continue;
    }

    const normalizedDate = normalizeDateValue(rawRow[idxDate]);
    if (!normalizedDate) {
      unparsedDateRows++;
      continue;
    }

    const statusVal = idxStatus !== -1 ? cleanCell(rawRow[idxStatus]) : "";
    if (
      statusVal &&
      INVALID_STATUS_KEYWORDS.some((kw) => statusVal.includes(kw))
    ) {
      filteredInvalidRows++;
      continue;
    }

    const amount = parseAmount(rawRow[idxAmount]);
    if (amount <= 0) {
      zeroAmountRows++;
      filteredInvalidRows++;
      continue;
    }

    const merchant =
      idxMerchant !== -1 ? cleanCell(rawRow[idxMerchant]) || "未知商户" : "未知商户";
    const item = idxItem !== -1 ? cleanCell(rawRow[idxItem]) : "";
    const category =
      idxCategory !== -1 ? cleanCell(rawRow[idxCategory]) || "其他" : "其他";
    const directionRaw =
      idxDirection !== -1 ? cleanCell(rawRow[idxDirection]) : "";
    const fundStatusRaw =
      idxFundStatus !== -1 ? cleanCell(rawRow[idxFundStatus]) : "";
    const direction = normalizeDirection(directionRaw, fundStatusRaw);

    transactions.push({
      date: normalizedDate,
      category,
      merchant,
      item: item === "/" ? "" : item,
      amount: Number(amount.toFixed(2)),
      direction,
    });
  }

  if (transactions.length === 0) {
    throw new Error(
      `账单表头已定位，但未解析到有效消费流水（共扫描 ${dataRows.length} 行，日期未识别 ${unparsedDateRows} 行，零金额 ${zeroAmountRows} 行，退款/关闭 ${
        filteredInvalidRows - zeroAmountRows
      } 行）。`
    );
  }

  const expenseCount = transactions.filter((t) => t.direction === "支出").length;

  return {
    transactions,
    privacyReport: {
      source: "alipay",
      encoding,
      discardedHeaderRows: headerIdx,
      strippedSensitiveColumns,
      totalRawRows: dataRows.length,
      keptTransactions: transactions.length,
      expenseCount,
      filteredInvalidRows,
    },
  };
}

function parseAlipayCsvText(
  text: string,
  encoding: "UTF-8" | "GB18030/GBK"
) {
  const lines = text.split(/\r?\n/);
  const searchLimit = Math.min(lines.length, 80);

  let headerLineIdx = -1;
  let delimiter = ",";

  for (let i = 0; i < searchLimit; i++) {
    const line = lines[i].replace(/^\uFEFF/, "").trim();
    if (!line) continue;
    const candidateDelimiters = line.includes("\t") && !line.includes(",")
      ? ["\t", ","]
      : [",", "\t"];
    for (const delim of candidateDelimiters) {
      const cells = line.split(delim).map(cleanCell);
      if (isHeaderTokens(cells)) {
        headerLineIdx = i;
        delimiter = delim;
        break;
      }
    }
    if (headerLineIdx !== -1) break;
  }

  if (headerLineIdx !== -1) {
    const discardedNonEmpty = lines
      .slice(0, headerLineIdx)
      .filter((l) => l.trim().length > 0).length;
    const bodyCsv = lines.slice(headerLineIdx).join("\n");
    const parsed = Papa.parse<string[]>(bodyCsv, {
      header: false,
      delimiter,
      skipEmptyLines: true,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error("支付宝 CSV 文件格式损坏，无法解析。");
    }

    const result = parseBillMatrix(parsed.data, encoding, 0);
    result.privacyReport.discardedHeaderRows = discardedNonEmpty;
    return result;
  }

  // Fallback full-file parse for edge cases like quoted multi-line headers
  const parsed = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: true,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error("CSV 文件格式损坏，无法解析。");
  }

  return parseBillMatrix(parsed.data, encoding);
}

export async function parseBillFile(file: File): Promise<{
  transactions: SanitizedTransaction[];
  privacyReport: PrivacyParseReport;
}> {
  const lower = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("Excel 账单中未找到有效工作表。");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: true,
      defval: "",
    });
    return parseBillMatrix(rows, "XLSX");
  }

  const { text, encoding } = decodeBillBytes(buffer);
  return parseAlipayCsvText(text, encoding);
}
