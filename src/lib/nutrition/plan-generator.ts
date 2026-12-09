import type {
  BrandSwapFormulaItem,
  CyclePlanDetail,
  CyclePlanPreview,
  KsirSummary,
  MealEntry,
  MetabolismTarget,
  PlanCompletionAward,
  PlanPeriod,
  PlanStageItem,
  UserGoal,
  UserProfile,
} from "@/lib/types";

export const PLAN_PERIOD_META: Record<
  PlanPeriod,
  { title: string; shortTitle: string; durationDays: number; tagline: string }
> = {
  weekly: {
    title: "周计划（7 天）",
    shortTitle: "周计划",
    durationDays: 7,
    tagline: "轻快上手 · 7 天逐日外卖搭配与减糖控卡",
  },
  monthly: {
    title: "月计划（30 天）",
    shortTitle: "月计划",
    durationDays: 30,
    tagline: "习惯养成 · 4 周阶梯热量路线与周末奖励餐",
  },
  quarterly: {
    title: "季度计划（90 天）",
    shortTitle: "季度计划",
    durationDays: 90,
    tagline: "深度重塑 · 适应、突破、防反弹三阶段",
  },
};

function buildBrandSwaps(
  meals: MealEntry[],
  goal: UserGoal
): BrandSwapFormulaItem[] {
  const seen = new Set<string>();
  const items: BrandSwapFormulaItem[] = [];

  const sorted = [...meals].sort(
    (a, b) =>
      b.swapTip.caloriesSaved +
      b.swapTip.proteinDeltaG * 8 -
      (a.swapTip.caloriesSaved + a.swapTip.proteinDeltaG * 8)
  );

  for (const m of sorted) {
    if (m.swapTip.caloriesSaved <= 0 && m.swapTip.proteinDeltaG <= 0) continue;
    const key = `${m.dishName}::${m.swapTip.altOrder}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      id: `swap_${m.id}`,
      fromDish: m.dishName,
      toOrder: m.swapTip.altOrder,
      caloriesSaved: m.swapTip.caloriesSaved,
      proteinDeltaG: m.swapTip.proteinDeltaG,
      alipayPerkTip: m.swapTip.alipayPerkTip,
    });
    if (items.length >= 6) break;
  }

  // Provide practical goal defaults if the user only logged 1~2 clean meals
  const fallbacks: BrandSwapFormulaItem[] =
    goal === "muscle_gain"
      ? [
          {
            id: "swap_fb_1",
            fromDish: "常规快餐汉堡套餐",
            toOrder: "双层板烧鸡腿堡 + 玉米杯 + 零度可乐",
            caloriesSaved: 180,
            proteinDeltaG: 16,
            alipayPerkTip: "支付宝小程序领麦当劳随心配优惠",
          },
          {
            id: "swap_fb_2",
            fromDish: "含糖风味拿铁",
            toOrder: "脱脂冰拿铁（无糖）+ 茶叶蛋 1 颗",
            caloriesSaved: 70,
            proteinDeltaG: 8,
            alipayPerkTip: "支付宝会员每日积分可兑咖啡券",
          },
        ]
      : [
          {
            id: "swap_fb_1",
            fromDish: "含糖椰乳/芝士茶饮",
            toOrder: "不另加糖鲜萃茶 / 零糖冰美式",
            caloriesSaved: 210,
            proteinDeltaG: 0,
            alipayPerkTip: "支付宝会员积分可兑瑞幸/茶饮代金券",
          },
          {
            id: "swap_fb_2",
            fromDish: "重油盖浇拌饭",
            toOrder: "去皮鸡腿/烤鸡能量碗（酱料分装）",
            caloriesSaved: 280,
            proteinDeltaG: 10,
            alipayPerkTip: "点单前领支付宝/饿了么轻食神券",
          },
        ];

  for (const fb of fallbacks) {
    if (items.length >= 4) break;
    if (!seen.has(fb.fromDish)) {
      items.push(fb);
    }
  }

  return items;
}

function buildCompletionAward(input: {
  period: PlanPeriod;
  goal: UserGoal;
  weightDeltaKg: number;
  dailyCalorieTarget: number;
}): PlanCompletionAward {
  const periodWord =
    input.period === "weekly"
      ? "7 天周计划"
      : input.period === "monthly"
        ? "30 天月计划"
        : "90 天季度计划";

  const rewardBudget =
    input.goal === "muscle_gain"
      ? 720
      : input.goal === "balanced"
        ? 640
        : 560;

  if (input.goal === "fat_loss") {
    return {
      medalTitle: "轻盈自律勋章",
      badgeText: `${periodWord}达成`,
      celebrationCopy: `恭喜完成${periodWord}！你证明了不用节食、每天点外卖也能稳稳把热量控制在目标线内（预计减重约 ${Math.abs(
        input.weightDeltaKg
      )} kg），这份自控力值得好好犒劳自己。`,
      rewardMealBudgetKcal: rewardBudget,
      recommendedRewardDishes: [
        "三文鱼刺身拼盘 + 温泉蛋 + 味噌汤（约 490 kcal）",
        "烤鸡胸轻食能量碗 + 中杯不另加糖鲜奶茶（约 540 kcal）",
      ],
      nextStepTip:
        input.period === "weekly"
          ? "周习惯已打通！下周可继续切到「月计划」稳步巩固。"
          : "进入巩固节奏，日常保持 80% 绿灯外食即可稳住体重不反弹。",
    };
  }

  if (input.goal === "muscle_gain") {
    return {
      medalTitle: "高蛋白充能勋章",
      badgeText: `${periodWord}达成`,
      celebrationCopy: `完成${periodWord}全部高蛋白补给！热量精准盈余、优质蛋白持续在线（预计增长优质体重约 +${Math.abs(
        input.weightDeltaKg
      )} kg），训练与恢复效率拉满。`,
      rewardMealBudgetKcal: rewardBudget,
      recommendedRewardDishes: [
        "鲜切潮汕牛肉火锅（吊龙/匙仁+玉米萝卜，约 680 kcal · 55g 蛋白）",
        "黑椒牛排意面配双份烤鸡胸（约 700 kcal）",
      ],
      nextStepTip: "继续维持每餐至少 25g+ 优质蛋白，搭配渐进训练效果更显著。",
    };
  }

  return {
    medalTitle: "稳态膳食勋章",
    badgeText: `${periodWord}达成`,
    celebrationCopy: `顺利完成${periodWord}！三大营养素结构稳定，既享受了外卖美味，又守住了全天 ${input.dailyCalorieTarget} kcal 的舒适代谢区间。`,
    rewardMealBudgetKcal: rewardBudget,
    recommendedRewardDishes: [
      "日式寿喜锅单人餐 + 无糖乌龙茶（约 610 kcal）",
      "烤鸡牛油果能量碗 + 鲜果茶三分糖（约 590 kcal）",
    ],
    nextStepTip: "保持「午餐多蛋白+饮品少糖+少夜宵」三原则，生活会一直轻盈。",
  };
}

function buildWeeklyStages(
  goal: UserGoal,
  kcal: number,
  proteinG: number,
  primarySwapOrder: string
): PlanStageItem[] {
  const days = [
    {
      focus: "启动日 · 清除含糖饮品",
      meal: "午餐正常蛋白主食，下午把含糖奶茶/拿铁换成冰美式或纯茶",
      tip: "第一天重点只改饮品，几乎无痛直接少 180~260 kcal",
      note: "减少身体多余水钠负担",
    },
    {
      focus: "蛋白日 · 提升午餐饱腹感",
      meal: `重点尝试「${primarySwapOrder}」，保证本餐蛋白达到 ${Math.round(proteinG * 0.35)}g`,
      tip: "吃够蛋白质，下午 4 点不容易犯困想点甜食",
      note: "稳住下午食欲",
    },
    {
      focus: "轻盐日 · 少浇汁与酱料分装",
      meal: "盖浇饭/沙拉外卖备注「酱汁分装 / 少淋卤汁」",
      tip: "外卖隐藏热量有一半在汤汁里，涮一下或分装立省 150 kcal",
      note: "次日晨起不水肿",
    },
    {
      focus: "防夜宵日 · 21 点前收口",
      meal: "晚餐提前在 19:30 前完成，21:00 后若饿选溏心蛋/热豆浆",
      tip: "绕开深夜烧烤炸鸡，一天预算立刻宽裕出一大截",
      note: "热量缺口最明显的一天",
    },
    {
      focus: "周五微奖励 · 聪明解馋日",
      meal:
        goal === "muscle_gain"
          ? "点瘦牛肉/烤鸡拼盘 + 充足主食，放心吃饱"
          : "烤串选瘦牛筋/生蚝/拍黄瓜，配无糖茶解腻",
      tip: "用支付宝领餐饮优惠券，吃得好还不贵",
      note: "快乐不内疚，拒绝报复性进食",
    },
    {
      focus: "周末平衡日 · 轻食 + 步数打卡",
      meal: "日料刺身、波奇碗或清汤麻辣烫，晚饭后散步 6000 步",
      tip: "攒支付宝步数与蚂蚁森林能量，一举两得",
      note: "全周均值拉回最佳区间",
    },
    {
      focus: "第 7 天 · 复盘验收与称重",
      meal: "延续本周最顺手的 2 款绿灯外卖，早晨空腹称重记录",
      tip: "勾选完成 7 天，解锁「周计划结业勋章」奖励！",
      note:
        goal === "fat_loss"
          ? "预计减脂约 0.3~0.5 kg"
          : goal === "muscle_gain"
            ? "训练能量充足"
            : "精力明显更清爽",
    },
  ];

  return days.map((d, idx) => ({
    id: `w_d${idx + 1}`,
    label: `第 ${idx + 1} 天`,
    periodLabel: `Day ${idx + 1}`,
    targetKcal: kcal,
    focusTitle: d.focus,
    mealPlanSummary: d.meal,
    actionTip: d.tip,
    expectedWeightNote: d.note,
  }));
}

function buildMonthlyStages(
  goal: UserGoal,
  kcal: number,
  proteinG: number,
  primarySwapOrder: string,
  monthlyDelta: number
): PlanStageItem[] {
  const weeks = [
    {
      focus: "第 1 周 · 外卖去糖去酱适应期",
      targetKcal: goal === "fat_loss" ? kcal + 80 : kcal,
      meal: `保留喜爱餐厅，把高热量配餐改为「${primarySwapOrder}」`,
      tip: "不急着猛砍主食，先把饮品含糖量和拌饭重油减半，零痛苦上手",
      note: "体重微调 -0.2~0.4 kg（去水肿）",
    },
    {
      focus: "第 2 周 · 固定 3 款高蛋白主力外卖",
      targetKcal: kcal,
      meal: `每日保证至少 1 顿高蛋白外卖（轻食碗/去皮鸡腿/清汤肉菜），日均蛋白 ${proteinG}g`,
      tip: "点单前用支付宝会员/饿了么领神券，把常用绿灯菜单固定下来省心省钱",
      note:
        goal === "fat_loss"
          ? "腰腹开始感觉得出变轻松"
          : "训练后恢复明显变快",
    },
    {
      focus: "第 3 周 · 控夜宵与碳水配比升级",
      targetKcal: goal === "fat_loss" ? Math.max(1250, kcal - 60) : kcal + 40,
      meal: "工作日 21:00 后停用重油夜宵，周末可安心安排 1 顿 550 kcal 内轻奢日料/牛肉餐",
      tip: "把省下的奶茶夜宵花销顺手攒进余额宝，身材钱包双丰收",
      note:
        goal === "fat_loss"
          ? `累计进度向 ${monthlyDelta} kg 冲刺`
          : "维度与肌肉饱满度推进",
    },
    {
      focus: "第 4 周 · 稳态巩固与结业验收",
      targetKcal: kcal,
      meal: "把本月最顺手的 4 套外卖搭配写成常点清单，养成无痛控卡习惯",
      tip: "完成第 4 周打卡，点亮「月计划专属荣誉勋章」并解锁奖励餐海报！",
      note:
        goal === "fat_loss"
          ? `预计本月达成约 ${monthlyDelta} kg`
          : goal === "muscle_gain"
            ? `预计优质增重约 +${Math.abs(monthlyDelta)} kg`
            : "代谢与精力稳居最佳状态",
    },
  ];

  return weeks.map((w, idx) => ({
    id: `m_w${idx + 1}`,
    label: `第 ${idx + 1} 周`,
    periodLabel: `Week ${idx + 1}`,
    targetKcal: w.targetKcal,
    focusTitle: w.focus,
    mealPlanSummary: w.meal,
    actionTip: w.tip,
    expectedWeightNote: w.note,
  }));
}

function buildQuarterlyStages(
  goal: UserGoal,
  kcal: number,
  proteinG: number,
  quarterlyDelta: number
): PlanStageItem[] {
  const months = [
    {
      focus: "第 1 月 · 习惯重构期（替换高热惯性）",
      targetKcal: goal === "fat_loss" ? kcal + 50 : kcal,
      meal: "用 30 天替换掉最常点的 3 项高糖饮品和重油套餐，建立固定绿灯菜单库",
      tip: "先求不断档，把「偶尔破戒」变成「随时用同店低卡款平替」",
      note:
        goal === "fat_loss"
          ? "第 1 月预计 -1.0 ~ -1.5 kg"
          : goal === "muscle_gain"
            ? "第 1 月干净储备约 +0.7 kg"
            : "作息与三餐规律建立",
    },
    {
      focus: "第 2 月 · 营养精细期（蛋白质与平台突破）",
      targetKcal: kcal,
      meal: `强化蛋白质配比（约 ${proteinG}g/天），每周结合 2~3 次支付宝步数/有氧或力量训练`,
      tip: "遇到体重平台期不慌不乱减食，通过吃饱高蛋白食物保持基础代谢",
      note:
        goal === "fat_loss"
          ? "体型围度明显收缩，进入稳定掉秤区"
          : goal === "muscle_gain"
            ? "肌肉量稳步上涨"
            : "体脂与精神状态同步走高",
    },
    {
      focus: "第 3 月 · 长效防反弹与结业巩固期",
      targetKcal: goal === "fat_loss" ? kcal + 120 : kcal,
      meal: "热量逐步平滑过渡到日常维持区间，保留每周 1~2 顿社交聚餐空间",
      tip: "完成后颁发「90 天季度结业最高荣誉勋章」，从此彻底告别反复反弹！",
      note:
        goal === "fat_loss"
          ? `90 天累计预计优化约 ${quarterlyDelta} kg`
          : goal === "muscle_gain"
            ? `90 天累计预计净增约 +${Math.abs(quarterlyDelta)} kg`
            : "长期健康饮食节奏彻底稳固",
    },
  ];

  return months.map((m, idx) => ({
    id: `q_m${idx + 1}`,
    label: `第 ${idx + 1} 月`,
    periodLabel: `Month ${idx + 1}`,
    targetKcal: m.targetKcal,
    focusTitle: m.focus,
    mealPlanSummary: m.meal,
    actionTip: m.tip,
    expectedWeightNote: m.note,
  }));
}

export function buildCyclePlans(input: {
  profile: UserProfile;
  metabolism: MetabolismTarget;
  meals: MealEntry[];
  summary: KsirSummary;
}): Record<PlanPeriod, CyclePlanDetail> {
  const swaps = buildBrandSwaps(input.meals, input.profile.goal);
  const primarySwapOrder = swaps[0]?.toOrder || "烤鸡能量碗（酱汁分装）";
  const dailySavedKcal = Math.max(
    180,
    Math.round(
      input.summary.potentialMonthlyKcalSaved /
        Math.max(5, input.summary.trackedDays)
    )
  );

  const weeklyDelta =
    input.profile.goal === "fat_loss"
      ? -0.4
      : input.profile.goal === "muscle_gain"
        ? 0.2
        : 0;
  const monthlyDelta =
    input.profile.goal === "fat_loss"
      ? Math.min(-0.8, input.summary.estimatedMonthlyWeightDeltaKg || -1.4)
      : input.profile.goal === "muscle_gain"
        ? Math.max(0.6, input.summary.estimatedMonthlyWeightDeltaKg || 0.8)
        : 0;
  const quarterlyDelta = Number((monthlyDelta * 2.7).toFixed(1));

  const weekly: CyclePlanDetail = {
    period: "weekly",
    ...PLAN_PERIOD_META.weekly,
    estimatedWeightDeltaKg: weeklyDelta,
    estimatedTotalKcalSaved: dailySavedKcal * 7,
    stages: buildWeeklyStages(
      input.profile.goal,
      input.metabolism.dailyCalorieTarget,
      input.metabolism.macrosTarget.proteinG,
      primarySwapOrder
    ),
    brandSwapFormula: swaps,
    completionAward: buildCompletionAward({
      period: "weekly",
      goal: input.profile.goal,
      weightDeltaKg: weeklyDelta,
      dailyCalorieTarget: input.metabolism.dailyCalorieTarget,
    }),
  };

  const monthly: CyclePlanDetail = {
    period: "monthly",
    ...PLAN_PERIOD_META.monthly,
    estimatedWeightDeltaKg: monthlyDelta,
    estimatedTotalKcalSaved: dailySavedKcal * 30,
    stages: buildMonthlyStages(
      input.profile.goal,
      input.metabolism.dailyCalorieTarget,
      input.metabolism.macrosTarget.proteinG,
      primarySwapOrder,
      monthlyDelta
    ),
    brandSwapFormula: swaps,
    completionAward: buildCompletionAward({
      period: "monthly",
      goal: input.profile.goal,
      weightDeltaKg: monthlyDelta,
      dailyCalorieTarget: input.metabolism.dailyCalorieTarget,
    }),
  };

  const quarterly: CyclePlanDetail = {
    period: "quarterly",
    ...PLAN_PERIOD_META.quarterly,
    estimatedWeightDeltaKg: quarterlyDelta,
    estimatedTotalKcalSaved: dailySavedKcal * 90,
    stages: buildQuarterlyStages(
      input.profile.goal,
      input.metabolism.dailyCalorieTarget,
      input.metabolism.macrosTarget.proteinG,
      quarterlyDelta
    ),
    brandSwapFormula: swaps,
    completionAward: buildCompletionAward({
      period: "quarterly",
      goal: input.profile.goal,
      weightDeltaKg: quarterlyDelta,
      dailyCalorieTarget: input.metabolism.dailyCalorieTarget,
    }),
  };

  return { weekly, monthly, quarterly };
}

export function buildCyclePlanPreviews(
  plans: Record<PlanPeriod, CyclePlanDetail>
): Record<PlanPeriod, CyclePlanPreview> {
  const makePreview = (plan: CyclePlanDetail): CyclePlanPreview => ({
    period: plan.period,
    title: plan.title,
    durationDays: plan.durationDays,
    tagline: plan.tagline,
    estimatedWeightDeltaKg: plan.estimatedWeightDeltaKg,
    stageCount: plan.stages.length,
    sampleFirstStage: plan.stages[0],
    highlights: [
      `${plan.stages.length} 个分阶段执行节点与饮食安排`,
      `${plan.brandSwapFormula.length} 条基于你账单商户的低卡平替公式`,
      `完成后颁发「${plan.completionAward.medalTitle}」与奖励餐战报`,
      "支持一键导出周期手机日历 (.ics) 防忘打卡",
    ],
  });

  return {
    weekly: makePreview(plans.weekly),
    monthly: makePreview(plans.monthly),
    quarterly: makePreview(plans.quarterly),
  };
}
