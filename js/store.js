/* ============ 本地数据层 ============ */
const Store = (() => {
  const KEY = 'green_workbench_v1';
  const today = () => new Date().toISOString().slice(0, 10);

  const blank = () => ({
    mode: 'cumulative',          // 'daily' | 'cumulative'
    checkin: {},                 // 'YYYY-MM-DD': true
    flash: [],                   // {id,text,tags:[],ts}
    tagPages: [],                // 设为独立页面的标签名
    fitness: {},                 // '1'..'7': {focus, items:[{name,sets,reps}]}
    food: [],                    // {id,img,label,kcal,ts}
    body: [],                    // {date,weight,fat}
    movies: []                   // {id,title,note,img,ts}
  });

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      return Object.assign(blank(), JSON.parse(raw));
    } catch (e) { return blank(); }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

  return {
    get: () => data,
    set: (patch) => { Object.assign(data, patch); save(); },
    save,
    today,
    /* 双模式：每日重置时清空当天产生的“每日型”记录 */
    resetDailyIfNeeded() {
      const t = today();
      if (data.mode === 'daily' && data._lastDaily !== t) {
        data.flash = [];
        data.food = [];
        data._lastDaily = t;
        save();
      }
    }
  };
})();

/* ============ 每日励志语（中英双语，按日期轮换） ============ */
const QUOTES = [
  { cn: '把今天过好，就是对未来最好的交代。', en: 'Living well today is the best preparation for tomorrow.', tag: '# 日更' },
  { cn: '慢一点，也可以抵达。', en: 'Going slow is still a way to arrive.', tag: '# 治愈' },
  { cn: '你不需要很厉害才能开始，但你需要开始才能很厉害。', en: 'You don’t have to be great to start, but you have to start to be great.', tag: '# 行动' },
  { cn: '照顾好自己，是终身浪漫的开始。', en: 'Taking care of yourself is the beginning of a lifelong romance.', tag: '# 自爱' },
  { cn: '小步前进，也是前进。', en: 'A small step is still a step forward.', tag: '# 坚持' },
  { cn: '允许自己偶尔停下来，歇口气。', en: 'It’s okay to pause and catch your breath.', tag: '# 松弛' },
  { cn: '身体知道答案，倾听它。', en: 'Your body knows the answer—listen to it.', tag: '# 身心' }
];

/* ============ 健身动作库（按部位） ============ */
const EXERCISE_DB = {
  '肩部': [
    { name: '哑铃推举', meta: '三角肌' }, { name: '侧平举', meta: '中束' },
    { name: '前平举', meta: '前束' }, { name: '俯身飞鸟', meta: '后束' },
    { name: '杠铃推举', meta: '整体' }, { name: '面拉', meta: '后束/肩袖' }
  ],
  '胸部': [
    { name: '平板卧推', meta: '胸大肌' }, { name: '上斜哑铃推', meta: '上胸' },
    { name: '双杠臂屈伸', meta: '下胸' }, { name: '器械夹胸', meta: '中缝' },
    { name: '俯卧撑', meta: '整体' }
  ],
  '背部': [
    { name: '引体向上', meta: '背阔肌' }, { name: '高位下拉', meta: '背阔肌' },
    { name: '杠铃划船', meta: '中背' }, { name: '坐姿划船', meta: '中背' },
    { name: '硬拉', meta: '整体' }, { name: '直臂下压', meta: '下背' }
  ],
  '腿部': [
    { name: '深蹲', meta: '股四头' }, { name: '腿举', meta: '整体' },
    { name: '罗马尼亚硬拉', meta: '腘绳肌' }, { name: '箭步蹲', meta: '整体' },
    { name: '提踵', meta: '小腿' }, { name: '臀桥', meta: '臀部' }
  ],
  '手臂': [
    { name: '哑铃弯举', meta: '二头' }, { name: '锤式弯举', meta: '肱肌' },
    { name: '窄距卧推', meta: '三头' }, { name: '绳索下压', meta: '三头' },
    { name: '牧师凳弯举', meta: '二头' }
  ],
  '核心': [
    { name: '平板支撑', meta: '腹肌' }, { name: '卷腹', meta: '腹直肌' },
    { name: '俄罗斯转体', meta: '腹斜' }, { name: '悬垂举腿', meta: '下腹' },
    { name: '死虫', meta: '核心稳定' }
  ],
  '休息': [{ name: '散步 30 分钟', meta: '放松' }, { name: '拉伸放松', meta: '恢复' }]
};

/* ============ 食物热量库（每份近似 kcal） ============ */
const FOOD_DB = [
  { label: '米饭 1 碗', kcal: 230 }, { label: '全麦面包 2 片', kcal: 160 },
  { label: '鸡胸肉 100g', kcal: 165 }, { label: '鸡蛋 1 个', kcal: 70 },
  { label: '牛奶 250ml', kcal: 150 }, { label: '西兰花 100g', kcal: 35 },
  { label: '牛肉 100g', kcal: 250 }, { label: '三文鱼 100g', kcal: 208 },
  { label: '苹果 1 个', kcal: 95 }, { label: '香蕉 1 根', kcal: 105 },
  { label: '燕麦 50g', kcal: 190 }, { label: '豆腐 100g', kcal: 80 },
  { label: '酸奶 1 杯', kcal: 100 }, { label: '面条 1 碗', kcal: 280 },
  { label: '沙拉 1 份', kcal: 120 }, { label: '坚果 1 把', kcal: 170 }
];
