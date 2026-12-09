import type { PrivacyParseReport, SanitizedTransaction } from "@/lib/types";

interface DemoBillBundle {
  transactions: SanitizedTransaction[];
  privacyReport: PrivacyParseReport;
}

function buildRecentDate(daysAgo: number, timeStr: string): string {
  const now = new Date();
  now.setDate(now.getDate() - daysAgo);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d} ${timeStr}`;
}

/**
 * 自律达标演示账单：含轻食沙拉、无糖美式、牛肉荞麦面、高蛋白便利店套餐与 1 杯少糖轻乳茶
 */
export function getDisciplinedDemoBill(): DemoBillBundle {
  const rows: Array<{
    daysAgo: number;
    time: string;
    category: string;
    merchant: string;
    item: string;
    amount: number;
  }> = [
    { daysAgo: 26, time: "12:12:00", category: "餐饮美食", merchant: "Wagas沃歌斯", item: "烤鸡胸牛油果能量沙拉碗", amount: 42 },
    { daysAgo: 25, time: "09:15:00", category: "饮品", merchant: "瑞幸咖啡", item: "冰美式（不另加糖）", amount: 13 },
    { daysAgo: 24, time: "18:40:00", category: "餐饮美食", merchant: "日式简餐", item: "三文鱼刺身能量沙拉", amount: 56 },
    { daysAgo: 22, time: "12:25:00", category: "餐饮美食", merchant: "超级碗", item: "烤鸡肉牛油果波奇碗", amount: 38 },
    { daysAgo: 20, time: "14:50:00", category: "饮品", merchant: "瑞幸咖啡", item: "冰美式黑咖啡", amount: 13 },
    { daysAgo: 18, time: "12:05:00", category: "餐饮美食", merchant: "罗森便利店", item: "即食鸡胸肉+溏心蛋", amount: 21 },
    { daysAgo: 15, time: "18:20:00", category: "餐饮美食", merchant: "超级碗", item: "经典夏威夷波奇碗", amount: 44 },
    { daysAgo: 13, time: "09:05:00", category: "饮品", merchant: "瑞幸咖啡", item: "零糖冰美式", amount: 13 },
    { daysAgo: 11, time: "12:30:00", category: "餐饮美食", merchant: "Wagas沃歌斯", item: "照烧鸡肉轻食碗", amount: 40 },
    { daysAgo: 8, time: "19:10:00", category: "餐饮美食", merchant: "全家便利店", item: "鸡胸肉高蛋白轻食", amount: 24 },
    { daysAgo: 5, time: "12:18:00", category: "餐饮美食", merchant: "gaga鲜语", item: "高蛋白烤鸡轻食沙拉", amount: 41 },
    { daysAgo: 3, time: "09:20:00", category: "饮品", merchant: "瑞幸咖啡", item: "冰美式黑咖啡", amount: 13 },
    { daysAgo: 1, time: "12:15:00", category: "餐饮美食", merchant: "Wagas沃歌斯", item: "能量烤鸡沙拉", amount: 39 },
    // Non-food normal expenses to show bill filtering accuracy
    { daysAgo: 10, time: "08:30:00", category: "交通出行", merchant: "支付宝地铁乘车码", item: "城市地铁通勤", amount: 5 },
    { daysAgo: 7, time: "10:00:00", category: "充值缴费", merchant: "中国移动", item: "手机话费充值", amount: 100 },
  ];

  const transactions: SanitizedTransaction[] = rows.map((r) => ({
    date: buildRecentDate(r.daysAgo, r.time),
    category: r.category,
    merchant: r.merchant,
    item: r.item,
    amount: r.amount,
    direction: "支出",
  }));

  return {
    transactions,
    privacyReport: {
      source: "demo",
      encoding: "DEMO",
      discardedHeaderRows: 24,
      strippedSensitiveColumns: [
        "交易订单号",
        "商家订单号",
        "收/付款方账号",
        "付款方式(银行卡尾号)",
      ],
      totalRawRows: transactions.length,
      keptTransactions: transactions.length,
      expenseCount: transactions.length,
      filteredInvalidRows: 0,
    },
  };
}

/**
 * 外卖控卡演示账单：含生椰拿铁、珍珠奶茶、猪脚饭、深夜炸鸡烧烤、以及 2 笔「饿了么外卖订单」模糊单
 */
export function getCravingDemoBill(): DemoBillBundle {
  const rows: Array<{
    daysAgo: number;
    time: string;
    category: string;
    merchant: string;
    item: string;
    amount: number;
  }> = [
    { daysAgo: 28, time: "12:20:00", category: "餐饮美食", merchant: "隆江猪脚饭", item: "招牌猪脚饭", amount: 28 },
    { daysAgo: 27, time: "15:10:00", category: "饮品", merchant: "瑞幸咖啡", item: "生椰拿铁大杯", amount: 16 },
    { daysAgo: 25, time: "22:48:00", category: "夜宵外卖", merchant: "韩国炸鸡", item: "香酥半半炸鸡套餐", amount: 52 },
    { daysAgo: 23, time: "12:15:00", category: "餐饮美食", merchant: "麦当劳", item: "巨无霸薯条可乐套餐", amount: 42 },
    { daysAgo: 21, time: "15:40:00", category: "饮品", merchant: "喜茶", item: "芝士波波黑糖奶茶", amount: 24 },
    { daysAgo: 19, time: "19:30:00", category: "餐饮美食", merchant: "杨国福麻辣烫", item: "自选麻辣烫加肥牛", amount: 36 },
    { daysAgo: 17, time: "12:35:00", category: "餐饮美食", merchant: "饿了么", item: "饿了么外卖订单", amount: 34 },
    { daysAgo: 15, time: "23:18:00", category: "夜宵外卖", merchant: "深夜烧烤大排档", item: "碳烤五花肉羊肉串拼盘", amount: 76 },
    { daysAgo: 13, time: "14:55:00", category: "饮品", merchant: "瑞幸咖啡", item: "生椰拿铁", amount: 16 },
    { daysAgo: 11, time: "12:10:00", category: "餐饮美食", merchant: "必胜客", item: "芝心超级至尊披萨", amount: 58 },
    { daysAgo: 9, time: "18:45:00", category: "餐饮美食", merchant: "Wagas沃歌斯", item: "能量烤鸡沙拉碗", amount: 40 },
    { daysAgo: 7, time: "15:25:00", category: "饮品", merchant: "霸王茶姬", item: "伯牙绝弦大杯", amount: 20 },
    { daysAgo: 5, time: "22:35:00", category: "夜宵外卖", merchant: "肯德基", item: "黄金脆皮鸡炸鸡桶", amount: 49 },
    { daysAgo: 3, time: "12:40:00", category: "餐饮美食", merchant: "美团外卖", item: "外卖订单", amount: 29 },
    { daysAgo: 1, time: "15:05:00", category: "饮品", merchant: "瑞幸咖啡", item: "生椰拿铁", amount: 16 },
    // Normal non-food expenses
    { daysAgo: 12, time: "09:10:00", category: "交通出行", merchant: "高德打车", item: "早高峰通勤打车", amount: 26 },
    { daysAgo: 6, time: "00:05:00", category: "数字生活", merchant: "iCloud", item: "Apple 云存储自动续费", amount: 21 },
  ];

  const transactions: SanitizedTransaction[] = rows.map((r) => ({
    date: buildRecentDate(r.daysAgo, r.time),
    category: r.category,
    merchant: r.merchant,
    item: r.item,
    amount: r.amount,
    direction: "支出",
  }));

  return {
    transactions,
    privacyReport: {
      source: "demo",
      encoding: "DEMO",
      discardedHeaderRows: 24,
      strippedSensitiveColumns: [
        "交易订单号",
        "商家订单号",
        "收/付款方账号",
        "付款方式(银行卡尾号)",
      ],
      totalRawRows: transactions.length,
      keptTransactions: transactions.length,
      expenseCount: transactions.length,
      filteredInvalidRows: 0,
    },
  };
}
