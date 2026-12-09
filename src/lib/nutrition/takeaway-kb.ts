import type {
  MealCategory,
  MealEntry,
  MealRating,
  MealSource,
  SwapTip,
  UserGoal,
} from "@/lib/types";
import { stepsFromCalories } from "@/lib/nutrition/metabolism";

export interface DishKbItem {
  id: string;
  patterns: string[];
  dishName: string;
  category: MealCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  swapByGoal: Record<UserGoal, SwapTip>;
}

const DEFAULT_ALIPAY_PERK =
  "点单前领支付宝/饿了么「天天神券」或支付宝会员积分兑 3~5 元餐饮红包";

export const TAKEAWAY_KB: DishKbItem[] = [
  {
    id: "luckin_americano",
    patterns: ["冰美式", "美式咖啡", "美式", "黑咖啡", "美式黑咖", "纯美式"],
    dishName: "瑞幸/星巴克 · 冰美式（无糖）",
    category: "coffee",
    calories: 15,
    proteinG: 1,
    carbsG: 2,
    fatG: 0,
    swapByGoal: {
      fat_loss: {
        altOrder: "保持零糖冰美式（完美打卡）",
        caloriesSaved: 0,
        proteinDeltaG: 0,
        reason: "几乎零负担的提神利器，运动前 30 分钟喝还有助燃脂代谢。",
        alipayPerkTip: "可用支付宝会员积分兑换周卡，日均省 4 元",
      },
      muscle_gain: {
        altOrder: "美式咖啡 + 鲜牛奶小盒（补蛋白）",
        caloriesSaved: 0,
        proteinDeltaG: 6,
        reason: "训练前黑咖啡提神状态拉满，加奶可微补蛋白质。",
        alipayPerkTip: "支付宝卡包领每日瑞幸/库迪优惠券",
      },
      balanced: {
        altOrder: "保持纯美式或无糖澳白",
        caloriesSaved: 0,
        proteinDeltaG: 0,
        reason: "低卡纯萃无额外添加糖，属于非常清爽的日常饮品选择。",
        alipayPerkTip: "支付宝积分可兑品牌咖啡代金券",
      },
    },
  },
  {
    id: "luckin_coconut",
    patterns: ["生椰拿铁", "瑞幸", "luckin", "厚乳拿铁"],
    dishName: "瑞幸 · 生椰拿铁（大杯）",
    category: "coffee",
    calories: 255,
    proteinG: 4,
    carbsG: 26,
    fatG: 14,
    swapByGoal: {
      fat_loss: {
        altOrder: "冰美式 / 轻乳茶不另加糖",
        caloriesSaved: 185,
        proteinDeltaG: 0,
        reason: "椰浆+糖浆隐形热量接近半碗米饭，改成不另加糖美式或脱脂拿铁风味在线且直降约 185 kcal。",
        alipayPerkTip: "支付宝会员每日积分可兑瑞幸 3 元/5 元代金券",
      },
      muscle_gain: {
        altOrder: "脱脂冰拿铁（无糖）+ 茶叶蛋 1 颗",
        caloriesSaved: 70,
        proteinDeltaG: 8,
        reason: "把椰浆植物脂肪换成脱脂奶+鸡蛋，同等口感多补 8g 优质蛋白。",
        alipayPerkTip: "支付宝小程序下单瑞幸周卡更划算",
      },
      balanced: {
        altOrder: "瑞幸 · 少甜/不另加糖标准拿铁",
        caloriesSaved: 110,
        proteinDeltaG: 2,
        reason: "选择不另加糖，既留住咖啡香气又减少游离糖波动。",
        alipayPerkTip: "支付宝搜索「咖啡立减」叠加消费券",
      },
    },
  },
  {
    id: "starbucks_frap",
    patterns: ["星冰乐", "摩卡", "焦糖玛奇朵", "星巴克"],
    dishName: "星巴克 · 风味拿铁/星冰乐",
    category: "coffee",
    calories: 360,
    proteinG: 8,
    carbsG: 48,
    fatG: 14,
    swapByGoal: {
      fat_loss: {
        altOrder: "星巴克 · 脱脂冰馥芮白 / 无糖冰美式",
        caloriesSaved: 260,
        proteinDeltaG: 2,
        reason: "奶油顶+风味糖浆等于一份正餐热量，换脱脂馥芮白保留绵密口感且狂省 260 kcal。",
        alipayPerkTip: "支付宝搜索「星巴克优惠」领周三买一赠一/立减券",
      },
      muscle_gain: {
        altOrder: "星巴克 · 脱脂大杯冰拿铁 + 火鸡胸三明治",
        caloriesSaved: 140,
        proteinDeltaG: 18,
        reason: "把糖浆热量换成真蛋白质，训练日饱腹感翻倍。",
        alipayPerkTip: "支付宝积分兑换星巴克满减券",
      },
      balanced: {
        altOrder: "星巴克 · 去奶油半糖拿铁",
        caloriesSaved: 165,
        proteinDeltaG: 0,
        reason: "去掉稀奶油顶和一半糖浆，减少饱和脂肪与添加糖负担。",
        alipayPerkTip: "使用支付宝星享卡立减活动更划算",
      },
    },
  },
  {
    id: "chagee_tea",
    patterns: ["伯牙绝弦", "霸王茶姬", "花田乌龙", "轻乳茶"],
    dishName: "霸王茶姬 · 原叶鲜奶茶（大杯少糖）",
    category: "milk_tea",
    calories: 270,
    proteinG: 5,
    carbsG: 31,
    fatG: 13,
    swapByGoal: {
      fat_loss: {
        altOrder: "伯牙绝弦 · 中杯 + 不另加糖（≈145 kcal）",
        caloriesSaved: 125,
        proteinDeltaG: 0,
        reason: "改中杯且选「不另加糖」，茶奶原味一样香，直接少摄入 125 kcal。",
        alipayPerkTip: "支付宝小程序领茶姬周五免单券/积分减 3 元",
      },
      muscle_gain: {
        altOrder: "不另加糖鲜奶茶（中杯）+ 牛肉干/鸡胸小食",
        caloriesSaved: 90,
        proteinDeltaG: 12,
        reason: "控住多余糖浆后补一点纯蛋白，解馋不掉肌肉。",
        alipayPerkTip: "用支付宝积分兑饮品通用立减券",
      },
      balanced: {
        altOrder: "霸王茶姬 · 不另加糖（三分糖以内）",
        caloriesSaved: 100,
        proteinDeltaG: 0,
        reason: "使用真牛乳本身已有微甜，不另加糖刚好达到低 GI 平衡。",
        alipayPerkTip: "支付宝搜索「奶茶红包」再点单",
      },
    },
  },
  {
    id: "milktea_boba",
    patterns: ["喜茶", "奈雪", "茶百道", "蜜雪", "一点点", "奶茶", "珍珠", "波波", "芝士"],
    dishName: "招牌芝士/珍珠奶茶（大杯）",
    category: "milk_tea",
    calories: 440,
    proteinG: 4,
    carbsG: 66,
    fatG: 17,
    swapByGoal: {
      fat_loss: {
        altOrder: "纯茶 / 鲜果茶无糖（去奶盖、去珍珠）",
        caloriesSaved: 310,
        proteinDeltaG: 0,
        reason: "奶盖与黑糖珍珠占了一杯奶茶 65% 热量，换成无糖鸭屎香纯茶直接省下 1 顿轻食额度。",
        alipayPerkTip: "饿了么叠加支付宝会员红包领纯茶 5 折券",
      },
      muscle_gain: {
        altOrder: "纯牛乳轻茶底无糖 + 蛋白棒",
        caloriesSaved: 210,
        proteinDeltaG: 14,
        reason: "用纯蛋白代替植脂末和粉圆糖浆，增肌更干净。",
        alipayPerkTip: "支付宝领饮品神券再下单",
      },
      balanced: {
        altOrder: "三分糖鲜果茶（少小料或换寒天冻）",
        caloriesSaved: 220,
        proteinDeltaG: 0,
        reason: "寒天/椰果脆波比黑糖珍珠热量低一大半，口感依然在线。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "mcd_chicken_burger",
    patterns: ["板烧鸡腿堡", "麦当劳", "金拱门", "双层吉士", "巨无霸"],
    dishName: "麦当劳 · 汉堡可乐快餐套餐",
    category: "fast_food",
    calories: 820,
    proteinG: 29,
    carbsG: 86,
    fatG: 38,
    swapByGoal: {
      fat_loss: {
        altOrder: "单点板烧鸡腿堡（去酱）+ 零度可乐",
        caloriesSaved: 390,
        proteinDeltaG: 0,
        reason: "省掉中薯+含糖可乐立刻减掉 390 kcal！板烧鸡腿去沙拉酱本身蛋白质很优秀。",
        alipayPerkTip: "支付宝麦当劳小程序 1+1 随心配立省又控量",
      },
      muscle_gain: {
        altOrder: "双层板烧鸡腿堡 + 玉米杯 + 无糖可乐",
        caloriesSaved: 180,
        proteinDeltaG: 16,
        reason: "去掉油炸薯条换双份烤鸡肉，蛋白质直接拉到 45g！",
        alipayPerkTip: "支付宝会员可领麦当劳满减代金券",
      },
      balanced: {
        altOrder: "板烧鸡腿堡 + 小份蔬菜/玉米杯 + 无糖茶",
        caloriesSaved: 310,
        proteinDeltaG: 2,
        reason: "用玉米蔬菜替代油炸薯条，补充膳食纤维、少摄入反式油脂。",
        alipayPerkTip: "打开支付宝搜「麦当劳神券」领立减",
      },
    },
  },
  {
    id: "kfc_fried",
    patterns: ["肯德基", "kfc", "汉堡王", "华莱士", "炸鸡", "鸡排", "脆皮鸡", "韩式炸鸡"],
    dishName: "香酥炸鸡 / 快餐炸物套餐",
    category: "fast_food",
    calories: 910,
    proteinG: 32,
    carbsG: 72,
    fatG: 54,
    swapByGoal: {
      fat_loss: {
        altOrder: "新奥尔良烤鸡腿堡 / 烤翅（不带炸皮）+ 无糖可乐",
        caloriesSaved: 430,
        proteinDeltaG: 4,
        reason: "裹粉油炸吸油量极高，改点奥尔良烘烤系列，吃肉满足感不变但少吃 40g 油脂。",
        alipayPerkTip: "支付宝肯德基大神卡/周四优惠券省更多",
      },
      muscle_gain: {
        altOrder: "嫩牛五方（少酱）+ 烤鸡胸/鸡腿肉 + 无糖茶",
        caloriesSaved: 260,
        proteinDeltaG: 14,
        reason: "选择非油炸烤肉品，降低饱和脂肪占比、留出更多蛋白质空间。",
        alipayPerkTip: "支付宝卡包领肯德基早餐/正餐满减券",
      },
      balanced: {
        altOrder: "烤鸡肉卷/帕尼尼 + 芙蓉鲜蔬汤",
        caloriesSaved: 360,
        proteinDeltaG: 0,
        reason: "热汤配烤肉卷有菜有肉，比炸鸡配可乐温和均衡得多。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "wagas_light",
    patterns: ["wagas", "沃歌斯", "gaga", "超级碗", "poke", "波奇", "轻食", "沙拉", "鸡胸"],
    dishName: "能量碗 / 轻食烤鸡沙拉",
    category: "light_meal",
    calories: 440,
    proteinG: 34,
    carbsG: 42,
    fatG: 14,
    swapByGoal: {
      fat_loss: {
        altOrder: "油醋汁减半或分装（完美绿灯餐）",
        caloriesSaved: 75,
        proteinDeltaG: 0,
        reason: "高蛋白低负担典范！唯一隐藏热量在芝麻酱/凯撒酱，酱料分装蘸着吃就完美。",
        alipayPerkTip: "支付宝饿了么领轻食品牌满 35 减 8 元券",
      },
      muscle_gain: {
        altOrder: "轻食能量碗 + 额外加一份牛肉/双份鸡胸",
        caloriesSaved: 0,
        proteinDeltaG: 18,
        reason: "底盘非常干净，增肌期只需多加一倍优质肉蛋即可轻松冲到 50g 蛋白。",
        alipayPerkTip: "用支付宝外卖红包加肉不心疼",
      },
      balanced: {
        altOrder: "保持当前轻食能量碗（搭配粗粮糙米）",
        caloriesSaved: 0,
        proteinDeltaG: 0,
        reason: "蔬果、优质蛋白和复合碳水比例俱佳，继续保持！",
        alipayPerkTip: "支付宝健康饮食商户常有专属满减券",
      },
    },
  },
  {
    id: "pork_trotter_rice",
    patterns: ["猪脚饭", "隆江", "卤肉饭", "扣肉", "红烧肉", "黄焖鸡", "煲仔饭"],
    dishName: "猪脚饭 / 重油卤肉焖鸡饭",
    category: "rice_noodle",
    calories: 860,
    proteinG: 28,
    carbsG: 94,
    fatG: 41,
    swapByGoal: {
      fat_loss: {
        altOrder: "去皮白切鸡腿饭（米饭减半 + 加青菜、汤汁少浇）",
        caloriesSaved: 340,
        proteinDeltaG: 6,
        reason: "猪脚肥皮和浓油卤汁拌饭热量爆炸，换成白切鸡/瘦卤牛肉且少浇汁，同样下饭但少摄入 340 kcal。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      muscle_gain: {
        altOrder: "去皮鸡腿拼瘦牛腱饭 + 加 1 个卤蛋 + 清炒时蔬",
        caloriesSaved: 170,
        proteinDeltaG: 18,
        reason: "减掉多余猪油皮，把预算换成双份瘦肉和蛋，合成效率大增。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "瘦肉双拼饭（少淋汁 + 多一份白灼青菜）",
        caloriesSaved: 230,
        proteinDeltaG: 4,
        reason: "一碗菜肉搭配均衡，把米饭量微降到拳头大小刚刚好。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "malatang",
    patterns: ["麻辣烫", "杨国福", "张亮", "冒菜", "串串"],
    dishName: "自选麻辣烫 / 冒菜",
    category: "rice_noodle",
    calories: 690,
    proteinG: 26,
    carbsG: 62,
    fatG: 36,
    swapByGoal: {
      fat_loss: {
        altOrder: "番茄/骨汤底 + 少麻酱，多拿虾滑/豆腐/牛肉卷/绿叶菜，避开炸响铃",
        caloriesSaved: 260,
        proteinDeltaG: 10,
        reason: "麻辣烫本身其实能很瘦！热量主要在红油汤、麻酱和油面筋炸豆皮，换清汤+虾滑瞬间变优质减脂餐。",
        alipayPerkTip: "支付宝领饿了么餐券点单更划算",
      },
      muscle_gain: {
        altOrder: "高蛋白麻辣烫（牛肉卷+巴沙鱼+鸡蛋+乌冬面）",
        caloriesSaved: 90,
        proteinDeltaG: 20,
        reason: "精准夹取肉蛋豆制品+干净碳水，一碗能干下 45g 蛋白质。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "菌菇番茄汤 + 3 荤 4 素 1 主食搭配",
        caloriesSaved: 180,
        proteinDeltaG: 6,
        reason: "不喝重油汤底、调料只放醋蒜香菜，暖胃又清爽。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "noodle_beef",
    patterns: ["牛肉面", "拉面", "荞麦面", "意面", "米粉", "过桥米线", "螺蛳粉"],
    dishName: "面条 / 米粉 / 螺蛳粉",
    category: "rice_noodle",
    calories: 620,
    proteinG: 22,
    carbsG: 86,
    fatG: 20,
    swapByGoal: {
      fat_loss: {
        altOrder: "荞麦面/番茄牛肉面（不喝汤 + 额外加蛋或牛肉）",
        caloriesSaved: 210,
        proteinDeltaG: 12,
        reason: "粉面容易碳水超标且易饿，加一份鸡蛋/牛肉并少喝红油高钠汤底最顶饿。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      muscle_gain: {
        altOrder: "大片牛肉面（加双份牛肉 + 2 颗卤蛋）",
        caloriesSaved: 0,
        proteinDeltaG: 22,
        reason: "碳水很适合训后补充糖原，只需多补两份牛肉和鸡蛋就能撑起增肌需求。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "少放一半辣油包 + 多加一份绿叶青菜",
        caloriesSaved: 130,
        proteinDeltaG: 2,
        reason: "减盐少辣油，补充蔬菜纤维防止饭后犯困。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "bbq_night",
    patterns: ["烧烤", "烤肉", "火锅", "海底捞", "小龙虾", "烤鱼", "串儿"],
    dishName: "深夜烧烤 / 火锅 / 烤肉大餐",
    category: "bbq_hotpot",
    calories: 1080,
    proteinG: 48,
    carbsG: 52,
    fatG: 72,
    swapByGoal: {
      fat_loss: {
        altOrder: "点瘦牛舌/鸡脆骨/烤生蚝/拍黄瓜，少五花肥牛，配无糖乌龙茶",
        caloriesSaved: 420,
        proteinDeltaG: 6,
        reason: "烧烤火锅解馋优先选海鲜贝类、瘦牛肉、烤韭菜，省掉刷油馒头和肥牛能少 420 kcal。",
        alipayPerkTip: "用支付宝无糖饮品优惠券代替啤酒/甜饮料，次日不水肿",
      },
      muscle_gain: {
        altOrder: "鲜切吊龙/嫩牛肉/虾仁 + 玉米蔬菜拼盘",
        caloriesSaved: 220,
        proteinDeltaG: 18,
        reason: "瘦牛羊肉与海鲜是顶级增肌食材，控住蘸料香油碟即可。",
        alipayPerkTip: "支付宝口碑/饿了么领餐前折扣券",
      },
      balanced: {
        altOrder: "清汤锅底/少油烧烤 + 先吃蔬菜菌菇垫底",
        caloriesSaved: 310,
        proteinDeltaG: 0,
        reason: "先吃高纤维蔬菜垫肚子，放慢进食节奏更护胃。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "pizza_pasta",
    patterns: ["必胜客", "达美乐", "披萨", "pizza", "意面"],
    dishName: "芝士披萨 / 西式简餐",
    category: "fast_food",
    calories: 780,
    proteinG: 27,
    carbsG: 84,
    fatG: 36,
    swapByGoal: {
      fat_loss: {
        altOrder: "薄底海鲜/照烧鸡肉披萨吃 2 块 + 田园沙拉",
        caloriesSaved: 350,
        proteinDeltaG: 4,
        reason: "薄脆底比厚芝心边少一半精制面粉与油脂，搭配沙拉分食最惬意。",
        alipayPerkTip: "支付宝搜索必胜客/达美乐优惠券后再下单",
      },
      muscle_gain: {
        altOrder: "黑椒牛排意面 / 烤鸡拼盘",
        caloriesSaved: 120,
        proteinDeltaG: 16,
        reason: "整块牛排和鸡肉蛋白密度更高，适合高强度训练日。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "薄底披萨 + 蔬菜浓汤（少吃芝心饼边）",
        caloriesSaved: 240,
        proteinDeltaG: 2,
        reason: "降低精碳与芝士饱和脂肪集中摄入。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "sushi_japanese",
    patterns: ["日料", "寿司", "三文鱼", "刺身", "寿喜烧", "吉野家", "牛丼", "食其家"],
    dishName: "日式简餐 / 牛肉饭 / 寿司",
    category: "light_meal",
    calories: 560,
    proteinG: 26,
    carbsG: 72,
    fatG: 17,
    swapByGoal: {
      fat_loss: {
        altOrder: "三文鱼刺身/金枪鱼手卷 + 温泉蛋 + 味噌汤（少肥牛浇汁）",
        caloriesSaved: 190,
        proteinDeltaG: 8,
        reason: "刺身和日式茶碗蒸脂肪极低；若点牛丼饭只需请商家「少饭少汁」就立减近 200 kcal。",
        alipayPerkTip: "支付宝积分常可兑日式简餐立减券",
      },
      muscle_gain: {
        altOrder: "双倍牛肉丼饭 + 温泉蛋 + 毛豆",
        caloriesSaved: 0,
        proteinDeltaG: 18,
        reason: "米饭配瘦牛肉与鸡蛋是最经典的东方干净增肌组合。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "刺身寿司拼盘 + 海草沙拉",
        caloriesSaved: 110,
        proteinDeltaG: 4,
        reason: "优质深海鱼 Omega-3 丰富，配海草蔬菜非常均衡。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "convenience_meal",
    patterns: ["罗森", "全家", "7-eleven", "711", "便利蜂", "便利店"],
    dishName: "便利店 · 三明治 / 便当组合",
    category: "convenience",
    calories: 390,
    proteinG: 22,
    carbsG: 45,
    fatG: 13,
    swapByGoal: {
      fat_loss: {
        altOrder: "即食鸡胸肉 + 溏心蛋 2 个 + 无糖乌龙茶（自带清晰营养标签）",
        caloriesSaved: 130,
        proteinDeltaG: 14,
        reason: "便利店每样都有精确营养成分表！少拿奶油面包，多挑关东煮白萝卜+鸡胸+黑咖啡。",
        alipayPerkTip: "便利店使用支付宝付款常享周二/周五立减金",
      },
      muscle_gain: {
        altOrder: "鸡肉饭团 + 即食鸡胸 + 高蛋白牛奶",
        caloriesSaved: 0,
        proteinDeltaG: 18,
        reason: "方便高效，一次凑齐 40g 优质蛋白和干净米饭碳水。",
        alipayPerkTip: "绑定便利店支付宝小程序会员积分兑礼",
      },
      balanced: {
        altOrder: "全麦鸡蛋三明治 + 鲜牛奶 + 切盒水果",
        caloriesSaved: 80,
        proteinDeltaG: 4,
        reason: "营养标签透明，上班族急救三餐很稳。",
        alipayPerkTip: "支付宝门店支付随机立减",
      },
    },
  },
  {
    id: "chicken_leg_rice",
    patterns: [
      "沙县鸡腿饭",
      "卤鸡腿饭",
      "鸡腿饭",
      "鸭腿饭",
      "白切鸡饭",
      "烧鸭饭",
      "叉烧饭",
      "烧腊饭",
    ],
    dishName: "卤鸡腿饭 / 烧腊快餐饭",
    category: "rice_noodle",
    calories: 680,
    proteinG: 34,
    carbsG: 78,
    fatG: 24,
    swapByGoal: {
      fat_loss: {
        altOrder: "鸡腿去皮 + 米饭减半 + 加一份清烫青菜或卤豆干",
        caloriesSaved: 220,
        proteinDeltaG: 4,
        reason: "卤鸡腿本身蛋白质高达 30g+，主要多余热量在鸡皮、浇汁和满碗白米饭，去皮少饭立刻变身优质减脂餐。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      muscle_gain: {
        altOrder: "鸡腿饭加 1 颗卤蛋 + 豆腐干 + 清烫青菜",
        caloriesSaved: 0,
        proteinDeltaG: 14,
        reason: "碳水和蛋白质配比很适合增肌期，再补一颗卤蛋和豆干，一顿轻松冲到 48g 蛋白。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "少淋汁 + 多一份清烫绿叶菜",
        caloriesSaved: 140,
        proteinDeltaG: 2,
        reason: "保留完整鸡腿蛋白，用青菜补足膳食纤维并少摄入高钠卤汁。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "stir_fry_rice",
    patterns: [
      "盖浇饭",
      "木桶饭",
      "辣椒炒肉",
      "番茄炒蛋",
      "鱼香肉丝",
      "宫保鸡丁",
      "小炒黄牛肉",
      "炒饭",
      "炒粉",
      "炒面",
    ],
    dishName: "中式小炒 / 盖浇饭",
    category: "rice_noodle",
    calories: 720,
    proteinG: 26,
    carbsG: 86,
    fatG: 29,
    swapByGoal: {
      fat_loss: {
        altOrder: "点小炒瘦牛肉/青椒鸡丝，备注「少油」且菜汤分开装",
        caloriesSaved: 230,
        proteinDeltaG: 6,
        reason: "盖浇饭过油宽汁让米饭吸满油脂，把菜汁分开、留 1/3 米饭立刻少吃约 230 kcal。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      muscle_gain: {
        altOrder: "小炒瘦牛肉饭 + 加炒蛋/煎蛋（少油）",
        caloriesSaved: 40,
        proteinDeltaG: 14,
        reason: "选择牛肉/鸡肉做主料的小炒盖饭，补蛋后蛋白和碳水都很充足。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "家常小炒（少油盐）+ 拼一份清炒时蔬",
        caloriesSaved: 150,
        proteinDeltaG: 2,
        reason: "用清炒蔬菜平衡荤菜油脂，口感依然下饭。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "dumpling_wonton",
    patterns: ["饺子", "水饺", "蒸饺", "馄饨", "云吞", "袁记", "抄手"],
    dishName: "鲜肉饺子 / 云吞馄饨",
    category: "rice_noodle",
    calories: 540,
    proteinG: 22,
    carbsG: 68,
    fatG: 19,
    swapByGoal: {
      fat_loss: {
        altOrder: "玉米鲜肉/鲜虾蟹籽云吞（10~12只，少喝香油汤 + 加白灼青菜）",
        caloriesSaved: 165,
        proteinDeltaG: 4,
        reason: "避免红油拌饺/麻酱馅料，选择清汤鲜虾或蔬菜馅并控制份数（12只左右），热量很友好。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      muscle_gain: {
        altOrder: "牛肉/鲜虾云吞 + 1 份茶叶蛋或卤鸭翅根",
        caloriesSaved: 0,
        proteinDeltaG: 14,
        reason: "皮薄馅足的纯肉云吞搭配卤蛋，补充蛋白质不臃肿。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "清汤小馄饨 + 清烫青菜 + 鸡蛋",
        caloriesSaved: 120,
        proteinDeltaG: 4,
        reason: "汤清少油，配青菜与鸡蛋更均衡。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "shaxian_noodle",
    patterns: ["沙县拌面", "花生酱拌面", "沙县小吃", "拌面", "沙县"],
    dishName: "沙县拌面 / 传统小吃",
    category: "rice_noodle",
    calories: 560,
    proteinG: 16,
    carbsG: 78,
    fatG: 20,
    swapByGoal: {
      fat_loss: {
        altOrder: "沙县卤鸡腿饭（去皮少饭）或 飘香拌面减半花生酱 + 炖罐汤",
        caloriesSaved: 190,
        proteinDeltaG: 14,
        reason: "花生酱拌面碳水油脂偏高、蛋白偏少，换成沙县鸡腿饭（去皮少饭）或加卤蛋炖汤更扛饿。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      muscle_gain: {
        altOrder: "沙县鸡腿拼牛肉 + 乌鸡炖罐 + 2 颗卤蛋",
        caloriesSaved: 0,
        proteinDeltaG: 22,
        reason: "沙县其实藏着性价比最高的干净蛋白组合（卤鸡腿+卤蛋+清炖罐）。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "拌面（花生酱减半）+ 蒸饺 1 笼分享 + 清汤",
        caloriesSaved: 130,
        proteinDeltaG: 6,
        reason: "减少浓厚麻酱拌料，用清汤配蛋白更轻松。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "bun_congee_breakfast",
    patterns: ["包子", "豆浆", "油条", "煎饼果子", "手抓饼", "肠粉", "粥", "早餐"],
    dishName: "中式早餐 / 包子粥粉",
    category: "rice_noodle",
    calories: 420,
    proteinG: 14,
    carbsG: 58,
    fatG: 14,
    swapByGoal: {
      fat_loss: {
        altOrder: "瘦肉鲜虾肠粉 / 菜肉包 2 个 + 无糖豆浆 + 茶叶蛋",
        caloriesSaved: 150,
        proteinDeltaG: 8,
        reason: "绕开油条、酥皮手抓饼和薄脆，换成鸡蛋+无糖豆浆+蒸包子立刻稳定早间血糖。",
        alipayPerkTip: "支付宝早间扫码领早餐便利店/小吃立减券",
      },
      muscle_gain: {
        altOrder: "牛肉肠粉加双蛋 + 鲜牛奶",
        caloriesSaved: 0,
        proteinDeltaG: 16,
        reason: "早起第一餐保证 25g+ 蛋白，全天肌肉合成状态更好。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "全麦包/菜包 + 鸡蛋 + 无糖豆浆",
        caloriesSaved: 110,
        proteinDeltaG: 6,
        reason: "少油炸多粗粮豆奶，上午精力更集中。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
  {
    id: "fruit_tea_light",
    patterns: ["冰鲜柠檬水", "柠檬水", "生打椰", "纯茶", "鸭屎香", "栀子绿茶", "果茶"],
    dishName: "清爽柠檬水 / 纯茶饮",
    category: "milk_tea",
    calories: 120,
    proteinG: 1,
    carbsG: 28,
    fatG: 0,
    swapByGoal: {
      fat_loss: {
        altOrder: "柠檬水 / 果茶点少糖或无糖纯茶（低卡优等生）",
        caloriesSaved: 65,
        proteinDeltaG: 0,
        reason: "不含奶盖与植脂末，只需选少糖/无糖即可将热量压在 60 kcal 以内。",
        alipayPerkTip: "支付宝领饮品优惠券",
      },
      muscle_gain: {
        altOrder: "无糖纯茶 + 独立鸡胸肉肠/蛋白棒",
        caloriesSaved: 40,
        proteinDeltaG: 10,
        reason: "茶饮解腻零脂肪，适合搭配高蛋白零食。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
      balanced: {
        altOrder: "少糖鲜果茶或无糖乌龙茶",
        caloriesSaved: 50,
        proteinDeltaG: 0,
        reason: "清爽解渴，添加糖极低。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      },
    },
  },
];

export interface QuickMealPreset {
  id: string;
  label: string;
  merchant: string;
  dishName: string;
  category: MealCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  defaultAmount: number;
}

export const QUICK_MEAL_PRESETS: QuickMealPreset[] = [
  {
    id: "preset_luckin_coconut",
    label: "瑞幸生椰拿铁",
    merchant: "瑞幸咖啡",
    dishName: "瑞幸 · 生椰拿铁（大杯）",
    category: "coffee",
    calories: 255,
    proteinG: 4,
    carbsG: 26,
    fatG: 14,
    defaultAmount: 16,
  },
  {
    id: "preset_luckin_americano",
    label: "冰美式(无糖)",
    merchant: "瑞幸咖啡",
    dishName: "瑞幸 · 冰美式（无糖）",
    category: "coffee",
    calories: 15,
    proteinG: 1,
    carbsG: 2,
    fatG: 0,
    defaultAmount: 13,
  },
  {
    id: "preset_chagee",
    label: "霸王茶姬伯牙绝弦",
    merchant: "霸王茶姬",
    dishName: "霸王茶姬 · 伯牙绝弦（大杯少糖）",
    category: "milk_tea",
    calories: 270,
    proteinG: 5,
    carbsG: 31,
    fatG: 13,
    defaultAmount: 20,
  },
  {
    id: "preset_wagas",
    label: "轻食烤鸡沙拉碗",
    merchant: "Wagas轻食",
    dishName: "烤鸡胸能量沙拉碗（油醋汁）",
    category: "light_meal",
    calories: 440,
    proteinG: 34,
    carbsG: 42,
    fatG: 14,
    defaultAmount: 38,
  },
  {
    id: "preset_mcd_meal",
    label: "麦当劳汉堡可乐套餐",
    merchant: "麦当劳",
    dishName: "麦当劳 · 汉堡中薯可乐套餐",
    category: "fast_food",
    calories: 820,
    proteinG: 29,
    carbsG: 86,
    fatG: 38,
    defaultAmount: 39,
  },
  {
    id: "preset_mcd_lite",
    label: "单点板烧堡+零度",
    merchant: "麦当劳",
    dishName: "麦当劳 · 板烧鸡腿堡+零度可乐",
    category: "fast_food",
    calories: 430,
    proteinG: 26,
    carbsG: 44,
    fatG: 16,
    defaultAmount: 26,
  },
  {
    id: "preset_pork_rice",
    label: "隆江猪脚饭",
    merchant: "猪脚饭",
    dishName: "隆江猪脚饭（常规份）",
    category: "rice_noodle",
    calories: 860,
    proteinG: 28,
    carbsG: 94,
    fatG: 41,
    defaultAmount: 28,
  },
  {
    id: "preset_malatang",
    label: "自选麻辣烫",
    merchant: "杨国福麻辣烫",
    dishName: "麻辣烫（荤素常规配比）",
    category: "rice_noodle",
    calories: 690,
    proteinG: 26,
    carbsG: 62,
    fatG: 36,
    defaultAmount: 32,
  },
  {
    id: "preset_fried_chicken",
    label: "韩式/香酥炸鸡",
    merchant: "炸鸡外卖",
    dishName: "香酥炸鸡配饮品",
    category: "fast_food",
    calories: 910,
    proteinG: 32,
    carbsG: 72,
    fatG: 54,
    defaultAmount: 48,
  },
  {
    id: "preset_convenience",
    label: "便利店鸡胸蛋白餐",
    merchant: "罗森便利店",
    dishName: "便利店 · 鸡胸肉+溏心蛋+乌龙茶",
    category: "convenience",
    calories: 280,
    proteinG: 34,
    carbsG: 8,
    fatG: 11,
    defaultAmount: 22,
  },
];

const NON_FOOD_EXCLUDE = [
  "话费",
  "充值",
  "水费",
  "电费",
  "燃气",
  "房租",
  "物业",
  "地铁",
  "公交",
  "打车",
  "滴滴",
  "高德",
  "哈啰",
  "机票",
  "火车",
  "icloud",
  "apple",
  "百度网盘",
  "夸克",
  "爱奇艺",
  "腾讯视频",
  "优酷",
  "芒果",
  "哔哩哔哩",
  "网易云",
  "qq音乐",
  "wps",
  "保险",
  "扫描全能王",
  "转账",
  "红包",
  "基金",
  "理财",
];

const FOOD_POSITIVE_HINTS = [
  "餐饮",
  "美食",
  "外卖",
  "饿了么",
  "美团",
  "咖啡",
  "奶茶",
  "茶饮",
  "饮品",
  "麦当劳",
  "肯德基",
  "瑞幸",
  "星巴克",
  "霸王茶姬",
  "喜茶",
  "奈雪",
  "库迪",
  "蜜雪",
  "便利店",
  "罗森",
  "全家",
  "7-eleven",
  "wagas",
  "沙拉",
  "轻食",
  "炸鸡",
  "烧烤",
  "火锅",
  "麻辣烫",
  "猪脚饭",
  "面",
  "饭",
  "粉",
  "饺",
  "寿司",
  "日料",
  "披萨",
  "汉堡",
  "沙县",
  "鸡腿饭",
  "鸭腿饭",
  "盖浇饭",
  "拌面",
  "云吞",
  "混沌",
  "柠檬水",
  "果茶",
  "早餐",
  "夜宵",
];

export function isFoodOrDrinkTransaction(
  merchant: string,
  item: string,
  category: string
): boolean {
  const hay = `${merchant} ${item} ${category}`.toLowerCase();
  if (NON_FOOD_EXCLUDE.some((kw) => hay.includes(kw))) {
    return false;
  }
  if (TAKEAWAY_KB.some((k) => k.patterns.some((p) => hay.includes(p.toLowerCase())))) {
    return true;
  }
  return FOOD_POSITIVE_HINTS.some((kw) => hay.includes(kw.toLowerCase()));
}

export function isFuzzyAggregatorOrder(merchant: string, item: string): boolean {
  const m = merchant.toLowerCase();
  const i = item.toLowerCase();
  const isAgg = m.includes("饿了么") || m.includes("美团");
  if (!isAgg) return false;
  const hasSpecificKb = TAKEAWAY_KB.some((k) =>
    k.patterns.some((p) => `${m} ${i}`.includes(p.toLowerCase()))
  );
  if (hasSpecificKb) return false;
  return (
    !i ||
    i.includes("外卖") ||
    i.includes("订单") ||
    i.includes("配送") ||
    i.includes("美食") ||
    i.length <= 16
  );
}

export function rateMealForGoal(
  calories: number,
  proteinG: number,
  category: MealCategory,
  isLateNight: boolean,
  goal: UserGoal
): MealRating {
  const isDrink = category === "coffee" || category === "milk_tea";
  if (isLateNight && calories >= 550) return "red";

  if (goal === "fat_loss") {
    if (isDrink) {
      if (calories <= 160) return "green";
      if (calories <= 300) return "yellow";
      return "red";
    }
    if (calories <= 520 || (calories <= 600 && proteinG >= 30)) return "green";
    if (calories <= 740) return "yellow";
    return "red";
  }

  if (goal === "muscle_gain") {
    if (isDrink) {
      if (calories <= 220) return "green";
      if (calories <= 340) return "yellow";
      return "red";
    }
    if (proteinG >= 28 && calories <= 920) return "green";
    if (proteinG >= 20 && calories <= 980) return "yellow";
    return "red";
  }

  // balanced
  if (isDrink) {
    if (calories <= 180) return "green";
    if (calories <= 320) return "yellow";
    return "red";
  }
  if (calories <= 620 && proteinG >= 20) return "green";
  if (calories <= 800) return "yellow";
  return "red";
}

function findBestKbMatch(
  merchant: string,
  item: string
): { entry: DishKbItem; matchedInItem: boolean } | null {
  const m = merchant.toLowerCase();
  const i = item.toLowerCase();
  const hay = `${m} ${i}`;

  let bestEntry: DishKbItem | null = null;
  let bestScore = -1;
  let bestInItem = false;

  for (const entry of TAKEAWAY_KB) {
    for (const rawPattern of entry.patterns) {
      const p = rawPattern.toLowerCase();
      const inItem = i.includes(p);
      const inHay = inItem || hay.includes(p);
      if (!inHay) continue;

      // Longer pattern wins decisively (e.g. "沙县鸡腿饭" 5+20=25 > "沙县" 2+20=22; "柠檬水" > "蜜雪")
      const score = p.length + (inItem ? 20 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
        bestInItem = inItem;
      }
    }
  }

  return bestEntry ? { entry: bestEntry, matchedInItem: bestInItem } : null;
}

function estimateGenericTakeaway(
  merchant: string,
  item: string,
  amount: number,
  isLateNight: boolean,
  isQuickLog: boolean
): {
  dishName: string;
  category: MealCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: MealSource;
} {
  const fuzzy = !isQuickLog && isFuzzyAggregatorOrder(merchant, item);
  const text = `${merchant} ${item}`.toLowerCase();

  let baseCal =
    amount <= 18
      ? 320
      : amount <= 32
        ? 640
        : amount <= 55
          ? 780
          : 920;

  if (isQuickLog) {
    baseCal = 560;
    if (/沙拉|水煮|清蒸|鸡胸|低卡|轻食|无糖/.test(text)) baseCal = 380;
    else if (/炸|烤|芝士|奶油|肥牛|猪脚|五花/.test(text)) baseCal = 780;
    else if (/拿铁|奶茶|饮品|果汁/.test(text)) baseCal = 240;
    else if (/美式|纯茶|乌龙|无糖/.test(text)) baseCal = 25;
  }

  let proteinRatio = 0.17;
  if (/鸡|牛|鱼|虾|蛋|肉|豆|奶/.test(text)) proteinRatio = 0.22;
  let fatRatio = 0.32;
  if (/炸|五花|芝士|油|奶油|烧烤/.test(text)) fatRatio = 0.44;
  else if (/水煮|清蒸|沙拉|轻食|鸡胸/.test(text)) fatRatio = 0.22;

  const calories = isLateNight ? Math.round(baseCal * 1.1) : baseCal;
  const proteinG = Math.round((calories * proteinRatio) / 4);
  const fatG = Math.round((calories * fatRatio) / 9);
  const carbsG = Math.max(
    6,
    Math.round((calories - proteinG * 4 - fatG * 9) / 4)
  );

  const cleanLabel = isQuickLog
    ? item.trim()
    : item && !fuzzy
      ? `${merchant} · ${item.slice(0, 16)}`
      : `${merchant || "外卖"} 订单（约 ¥${Math.round(amount)}）`;

  return {
    dishName: cleanLabel,
    category: "general_takeaway",
    calories,
    proteinG,
    carbsG,
    fatG,
    source: isQuickLog ? "quick_log" : fuzzy ? "bill_fuzzy" : "bill_estimated",
  };
}

export function resolveTransactionToMeal(input: {
  id: string;
  date: string;
  merchant: string;
  item: string;
  amount: number;
  goal: UserGoal;
  presetOverrideId?: string;
  sourceOverride?: MealSource;
}): MealEntry {
  const hourMatch = input.date.match(/\b(\d{1,2}):(\d{2})/);
  const hour = hourMatch ? Number.parseInt(hourMatch[1], 10) : 12;
  const timeStr = hourMatch
    ? `${hourMatch[1].padStart(2, "0")}:${hourMatch[2]}`
    : "12:30";
  const isLateNight = hour >= 21 || hour <= 3;

  if (input.presetOverrideId) {
    const preset = QUICK_MEAL_PRESETS.find(
      (p) => p.id === input.presetOverrideId
    );
    if (preset) {
      const kbMatch = findBestKbMatch(preset.merchant, preset.dishName)?.entry;
      const swapTip = kbMatch?.swapByGoal[input.goal] ?? {
        altOrder: "优先选非油炸肉蛋类 + 半份主食 + 无糖茶饮",
        caloriesSaved: Math.round(preset.calories * 0.25),
        proteinDeltaG: 8,
        reason: "用优质蛋白和清蒸/烤制替代重油酱汁，饱腹感更持久。",
        alipayPerkTip: DEFAULT_ALIPAY_PERK,
      };
      return {
        id: input.id,
        date: input.date.slice(0, 10),
        timeStr,
        merchant: input.merchant,
        item: preset.label,
        amount: input.amount,
        source: input.sourceOverride || "bill_exact",
        dishName: preset.dishName,
        category: preset.category,
        calories: preset.calories,
        proteinG: preset.proteinG,
        carbsG: preset.carbsG,
        fatG: preset.fatG,
        rating: rateMealForGoal(
          preset.calories,
          preset.proteinG,
          preset.category,
          isLateNight,
          input.goal
        ),
        isLateNight,
        stepsEquivalent: stepsFromCalories(preset.calories),
        swapTip,
      };
    }
  }

  const isQuickLog = input.sourceOverride === "quick_log";
  const bestMatch = findBestKbMatch(input.merchant, input.item);

  if (bestMatch) {
    const { entry: matchedKb, matchedInItem } = bestMatch;
    const scale =
      !isQuickLog && input.amount >= 95 && matchedKb.category !== "bbq_hotpot"
        ? 1.25
        : !isQuickLog &&
            input.amount > 0 &&
            input.amount <= 14 &&
            matchedKb.calories > 500
          ? 0.72
          : 1;
    const calories = Math.round(matchedKb.calories * scale);
    const proteinG = Math.round(matchedKb.proteinG * scale);
    const carbsG = Math.round(matchedKb.carbsG * scale);
    const fatG = Math.round(matchedKb.fatG * scale);

    // Always preserve user's typed dish name for quick_log, or specific bill item names when present
    const cleanItem = input.item.trim();
    const isGenericItem =
      !cleanItem || /^(外卖|外卖订单|订单|餐饮消费|美食)$/.test(cleanItem);
    const resolvedDishName = isQuickLog
      ? cleanItem
      : !isGenericItem && cleanItem.length >= 2
        ? input.merchant &&
          !cleanItem.includes(input.merchant) &&
          !input.merchant.includes(cleanItem)
          ? `${input.merchant} · ${cleanItem.slice(0, 18)}`
          : cleanItem.slice(0, 22)
        : matchedKb.dishName;

    return {
      id: input.id,
      date: input.date.slice(0, 10),
      timeStr,
      merchant: input.merchant,
      item: input.item,
      amount: input.amount,
      source:
        input.sourceOverride ||
        (matchedInItem ? "bill_exact" : "bill_estimated"),
      dishName: resolvedDishName,
      category: matchedKb.category,
      calories,
      proteinG,
      carbsG,
      fatG,
      rating: rateMealForGoal(
        calories,
        proteinG,
        matchedKb.category,
        isLateNight,
        input.goal
      ),
      isLateNight,
      stepsEquivalent: stepsFromCalories(calories),
      swapTip: matchedKb.swapByGoal[input.goal],
    };
  }

  const generic = estimateGenericTakeaway(
    input.merchant,
    input.item,
    input.amount,
    isLateNight,
    isQuickLog
  );
  const swapTip: SwapTip =
    input.goal === "muscle_gain"
      ? {
          altOrder: "外卖备注「少油少汁」，单加 1 份鸡胸/卤蛋/瘦牛肉",
          caloriesSaved: Math.round(generic.calories * 0.15),
          proteinDeltaG: 14,
          reason: "常规外卖碳水偏多、蛋白质偏少，加份纯肉蛋即可迅速拉高营养密度。",
          alipayPerkTip: DEFAULT_ALIPAY_PERK,
        }
      : {
          altOrder: "选择清蒸/烤制主菜 + 半份米饭 + 额外白灼青菜",
          caloriesSaved: Math.round(generic.calories * 0.28),
          proteinDeltaG: 4,
          reason: "外食重油浓汁热量常常翻倍，避开浓汤拌饭就能轻松少摄入约 28% 热量。",
          alipayPerkTip: DEFAULT_ALIPAY_PERK,
        };

  return {
    id: input.id,
    date: input.date.slice(0, 10),
    timeStr,
    merchant: input.merchant,
    item: input.item,
    amount: input.amount,
    source: input.sourceOverride || generic.source,
    dishName: generic.dishName,
    category: generic.category,
    calories: generic.calories,
    proteinG: generic.proteinG,
    carbsG: generic.carbsG,
    fatG: generic.fatG,
    rating: rateMealForGoal(
      generic.calories,
      generic.proteinG,
      generic.category,
      isLateNight,
      input.goal
    ),
    isLateNight,
    stepsEquivalent: stepsFromCalories(generic.calories),
    swapTip,
  };
}

export function parseQuickMealText(input: {
  id: string;
  text: string;
  presetId?: string;
  date?: string;
  amount?: number;
  goal: UserGoal;
}): MealEntry {
  const now = new Date();
  const defaultDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}:00`;
  const dateStr = input.date?.trim() || defaultDate;

  if (input.presetId) {
    const preset = QUICK_MEAL_PRESETS.find((p) => p.id === input.presetId);
    if (preset) {
      return resolveTransactionToMeal({
        id: input.id,
        date: dateStr,
        merchant: preset.merchant,
        item: preset.dishName,
        amount: input.amount ?? preset.defaultAmount,
        goal: input.goal,
        presetOverrideId: preset.id,
        sourceOverride: "quick_log",
      });
    }
  }

  // Support compound meals joined with +, 和, 配, 空格
  const parts = input.text
    .split(/[+＋&和配,，]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length > 1) {
    let totalCal = 0;
    let totalP = 0;
    let totalC = 0;
    let totalF = 0;
    let primaryCategory: MealCategory = "general_takeaway";
    let primarySwap: SwapTip | null = null;

    for (const part of parts) {
      const lower = part.toLowerCase();
      if (
        lower.includes("无糖可乐") ||
        lower.includes("零度") ||
        lower.includes("气泡水") ||
        lower.includes("乌龙茶")
      ) {
        totalCal += 0;
        continue;
      }
      if (lower.includes("薯条")) {
        totalCal += 320;
        totalP += 4;
        totalC += 41;
        totalF += 15;
        continue;
      }
      if (lower.includes("茶叶蛋") || lower.includes("卤蛋") || lower.includes("鸡蛋")) {
        totalCal += 75;
        totalP += 7;
        totalC += 1;
        totalF += 5;
        continue;
      }
      const matched = findBestKbMatch(part, part)?.entry;
      if (matched) {
        const isFastCombo = matched.category === "fast_food";
        const scale = isFastCombo && !lower.includes("套餐") ? 0.68 : 1;
        totalCal += Math.round(matched.calories * scale);
        totalP += Math.round(matched.proteinG * scale);
        totalC += Math.round(matched.carbsG * scale);
        totalF += Math.round(matched.fatG * scale);
        primaryCategory = matched.category;
        primarySwap = primarySwap || matched.swapByGoal[input.goal];
      } else {
        totalCal += 280;
        totalP += 12;
        totalC += 32;
        totalF += 11;
      }
    }

    if (totalCal > 0) {
      const hourMatch = dateStr.match(/\b(\d{1,2}):(\d{2})/);
      const hour = hourMatch ? Number.parseInt(hourMatch[1], 10) : 12;
      const timeStr = hourMatch
        ? `${hourMatch[1].padStart(2, "0")}:${hourMatch[2]}`
        : "12:30";
      const isLateNight = hour >= 21 || hour <= 3;

      return {
        id: input.id,
        date: dateStr.slice(0, 10),
        timeStr,
        merchant: "快捷记餐",
        item: input.text,
        amount: input.amount ?? 32,
        source: "quick_log",
        dishName: input.text,
        category: primaryCategory,
        calories: totalCal,
        proteinG: totalP,
        carbsG: totalC,
        fatG: totalF,
        rating: rateMealForGoal(
          totalCal,
          totalP,
          primaryCategory,
          isLateNight,
          input.goal
        ),
        isLateNight,
        stepsEquivalent: stepsFromCalories(totalCal),
        swapTip: primarySwap || {
          altOrder: "保留主菜蛋白，去掉含糖饮料与油炸小食",
          caloriesSaved: Math.round(totalCal * 0.25),
          proteinDeltaG: 4,
          reason: "组合套餐中的配餐小食与饮料往往占总热量 35%~45%。",
          alipayPerkTip: DEFAULT_ALIPAY_PERK,
        },
      };
    }
  }

  return resolveTransactionToMeal({
    id: input.id,
    date: dateStr,
    merchant: input.text,
    item: input.text,
    amount: input.amount ?? 28,
    goal: input.goal,
    sourceOverride: "quick_log",
  });
}
