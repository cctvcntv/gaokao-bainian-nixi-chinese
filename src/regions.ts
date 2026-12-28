// 考区（卷型）元数据（前端）：注册/设置展示、试卷结构、能力权重、省份映射
export type RegionId = 'xkb1' | 'xkb2' | 'bj' | 'tj' | 'sh';

export interface StructureRow { name: string; score: string; note?: string }
export interface RegionInfo {
  id: RegionId;
  label: string;
  full: string;
  registerSub: string;
  structure: StructureRow[];
  structureShort: string;
  features: string[];
  examTip: string;
  reciteNote: string;
  writingNote: string;
  weights: Record<'accum' | 'reading' | 'wenyan' | 'shige' | 'yuyong' | 'writing', number>;
}

export const REGION_LIST: RegionInfo[] = [
  {
    id: 'xkb1', label: '新课标Ⅰ卷', full: '新课标Ⅰ卷（全国一卷）',
    registerSub: '现代文 35 · 古诗文 35 · 语用 20 · 写作 60',
    structure: [
      { name: '现代文阅读', score: '35 分', note: '信息类文本 17–19 分 + 文学类文本 16–18 分' },
      { name: '古代诗文阅读', score: '35 分', note: '文言文 20 分 + 古代诗歌 9 分 + 名篇名句默写 6 分' },
      { name: '语言文字运用', score: '20 分', note: '成语、病句、补写、修辞、压缩、句式、连贯' },
      { name: '写作', score: '60 分', note: '材料作文 / 任务驱动型作文，重审题与思辨' },
    ],
    structureShort: '现代文 35 + 古诗文 35 + 语用 20 + 写作 60',
    features: ['信息类文本多为 2 则材料对比阅读', '语用常考语句补写、语段压缩、病句与修辞效果', '默写为情境理解型，6 分一分不能丢'],
    examTip: '默写 6 分必须拿满；作文 60 分决定上限',
    reciteNote: '默写 6 分，范围以统编教材及课标推荐 72 篇为主',
    writingNote: '60 分材料作文：先审题立意（约 8 分钟），再列提纲，最后成文 800 字以上',
    weights: { accum: 0.08, reading: 0.22, wenyan: 0.13, shige: 0.09, yuyong: 0.12, writing: 0.36 },
  },
  {
    id: 'xkb2', label: '新课标Ⅱ卷', full: '新课标Ⅱ卷（全国二卷）',
    registerSub: '现代文 35 · 古诗文 35 · 语用 20 · 写作 60',
    structure: [
      { name: '现代文阅读', score: '35 分', note: '信息类文本 17–19 分 + 文学类文本 16–18 分' },
      { name: '古代诗文阅读', score: '35 分', note: '文言文 20 分 + 古代诗歌 9 分 + 名篇名句默写 6 分' },
      { name: '语言文字运用', score: '20 分', note: '与Ⅰ卷同构，选材更偏向人文与生活情境' },
      { name: '写作', score: '60 分', note: '材料作文，重思辨与真实体验' },
    ],
    structureShort: '现代文 35 + 古诗文 35 + 语用 20 + 写作 60',
    features: ['与新课标Ⅰ卷同构，选材常偏文学、文化类', '文学类文本常考散文与小说交替', '作文贴近时代议题，重青年视角'],
    examTip: '与Ⅰ卷同一套方法：模板通用，材料不同',
    reciteNote: '默写 6 分，范围以统编教材及课标推荐 72 篇为主',
    writingNote: '60 分材料作文：审题抓关键词与关系，主体写 3 个分论点',
    weights: { accum: 0.08, reading: 0.22, wenyan: 0.13, shige: 0.09, yuyong: 0.12, writing: 0.36 },
  },
  {
    id: 'bj', label: '北京卷', full: '北京卷（自主命题）',
    registerSub: '多文本 18 · 古诗文 38 · 名著 10 · 散文 18 · 基础 6 · 写作 60',
    structure: [
      { name: '多文本阅读', score: '18 分', note: '5 题：4 选择 + 1 简答，科普 / 实用类 2 则材料' },
      { name: '文言文阅读', score: '18 分', note: '5 题：4 选择 + 1 简答，先秦说理 / 史传为主' },
      { name: '古诗鉴赏', score: '12 分', note: '2 选择 + 1 简答，常有比较阅读' },
      { name: '古诗文默写', score: '8 分', note: '4 小题情境默写' },
      { name: '名著阅读', score: '10 分', note: '《红楼梦》整本书阅读，2 道简答' },
      { name: '文学类文本（散文）', score: '18 分', note: '2 选择 + 2 简答，重语言、细节与意蕴' },
      { name: '语言基础运用', score: '6 分', note: '1 选择（词语/连贯）+ 1 主观（补写句子）' },
      { name: '微写作', score: '10 分', note: '三选一：宣传语 / 方案设计 / 小诗或抒情文字' },
      { name: '大作文', score: '50 分', note: '二选一：议论文或记叙文，不少于 700 字' },
    ],
    structureShort: '多文本18 + 文言18 + 古诗12 + 默写8 + 名著10 + 散文18 + 语言基础6 + 微写作10 + 大作文50',
    features: ['名著阅读专考《红楼梦》（10 分）', '微写作三选一（10 分）', '大作文二选一（50 分），可写记叙文', '文言文重论证思路与观点材料关系'],
    examTip: '微写作 10 分先保稳；大作文选自己擅长的文体',
    reciteNote: '默写 8 分（4 小题），并设名著阅读 10 分（《红楼梦》）',
    writingNote: '微写作 10 分（三选一）+ 大作文 50 分（二选一：议论文 / 记叙文，700 字以上）',
    weights: { accum: 0.12, reading: 0.22, wenyan: 0.12, shige: 0.08, yuyong: 0.06, writing: 0.40 },
  },
  {
    id: 'tj', label: '天津卷', full: '天津卷（自主命题）',
    registerSub: '第Ⅰ卷 33（语用 9 + 论述类 9 + 文言 15）+ 第Ⅱ卷 117',
    structure: [
      { name: '语言文字运用（语段综合）', score: '9 分', note: '第Ⅰ卷 3 题选择：字音字形 / 词语 / 病句等' },
      { name: '论述类文本阅读', score: '9 分', note: '第Ⅰ卷 3 题选择' },
      { name: '文言文阅读（选择）', score: '15 分', note: '第Ⅰ卷 5 题选择' },
      { name: '文言翻译与简答', score: '11 分', note: '第Ⅱ卷：翻译 8 分 + 简答 3 分' },
      { name: '古代诗歌鉴赏', score: '9 分', note: '选择 + 简答，常考炼字' },
      { name: '名句名篇默写', score: '6 分', note: '情境默写' },
      { name: '文学类文本阅读', score: '21 分', note: '双选 + 多道简答' },
      { name: '语言文字运用（主观）', score: '10 分', note: '补写、概括、图文转换等' },
      { name: '写作', score: '60 分', note: '材料作文，重思辨与生活体验' },
    ],
    structureShort: '第Ⅰ卷 33（语用9+论述9+文言15）+ 第Ⅱ卷 117（文言11+古诗9+默写6+文学21+语用10+写作60）',
    features: ['语用分两处考：语段综合（选择）+ 主观语用', '文言文共 26 分：选择 15 + 翻译 8 + 简答 3', '选择题共 11 题 33 分，第Ⅰ卷决定基础分'],
    examTip: '第Ⅰ卷 33 分选择题要稳；图文转换、补写别空',
    reciteNote: '默写 6 分；语用分两处考：语段综合 + 主观语用',
    writingNote: '60 分材料作文：从生活体验出发，写出思辨层次',
    weights: { accum: 0.06, reading: 0.19, wenyan: 0.17, shige: 0.08, yuyong: 0.12, writing: 0.38 },
  },
  {
    id: 'sh', label: '上海卷', full: '上海卷（自主命题）',
    registerSub: '积累运用 10 + 阅读 70 + 写作 70',
    structure: [
      { name: '积累运用', score: '10 分', note: '默写 5 分 + 语言运用 5 分' },
      { name: '现代文阅读', score: '32 分', note: '两篇：16 分 + 16 分，重思辨与论证分析' },
      { name: '古代诗歌鉴赏', score: '8 分', note: '1 篇，选择/简答结合' },
      { name: '文言文阅读', score: '30 分', note: '两篇：17 分 + 13 分（史传 / 论说）' },
      { name: '写作', score: '70 分', note: '材料作文，重思辨与哲学味，不少于 800 字' },
    ],
    structureShort: '积累运用 10（默写5+语用5）+ 阅读 70（现代文32+古诗8+文言30）+ 写作 70',
    features: ['写作 70 分，占比最高（46.7%）', '现代文阅读 32 分，双文本、思辨性强', '文言文 30 分，两篇连考', '没有单独的选择题板块，语用嵌在积累运用中'],
    examTip: '写作 70 分是胜负手：先过“思辨关”，再谈文采',
    reciteNote: '默写 5 分（积累运用）；写作 70 分，占比最高',
    writingNote: '70 分材料作文：先厘清概念与关系，再层层推进，800 字以上',
    weights: { accum: 0.07, reading: 0.21, wenyan: 0.18, shige: 0.05, yuyong: 0.04, writing: 0.45 },
  },
];

export const REGION_IDS: RegionId[] = REGION_LIST.map((r) => r.id);

export function regionInfo(id?: string): RegionInfo {
  return REGION_LIST.find((r) => r.id === id) || REGION_LIST[0];
}

/** 省份 → 默认卷型（参考 2025–2026 年，最终以当年省级考试院公布为准） */
export interface ProvinceInfo { id: string; label: string; region: RegionId }
export const PROVINCE_LIST: ProvinceInfo[] = [
  { id: 'beijing', label: '北京', region: 'bj' }, { id: 'tianjin', label: '天津', region: 'tj' }, { id: 'shanghai', label: '上海', region: 'sh' },
  { id: 'hebei', label: '河北', region: 'xkb1' }, { id: 'shandong', label: '山东', region: 'xkb1' }, { id: 'jiangsu', label: '江苏', region: 'xkb1' },
  { id: 'zhejiang', label: '浙江', region: 'xkb1' }, { id: 'anhui', label: '安徽', region: 'xkb1' }, { id: 'fujian', label: '福建', region: 'xkb1' },
  { id: 'jiangxi', label: '江西', region: 'xkb1' }, { id: 'henan', label: '河南', region: 'xkb1' }, { id: 'hubei', label: '湖北', region: 'xkb1' },
  { id: 'hunan', label: '湖南', region: 'xkb1' }, { id: 'guangdong', label: '广东', region: 'xkb1' }, { id: 'shanxi', label: '山西', region: 'xkb1' },
  { id: 'liaoning', label: '辽宁', region: 'xkb2' }, { id: 'jilin', label: '吉林', region: 'xkb2' }, { id: 'heilongjiang', label: '黑龙江', region: 'xkb2' },
  { id: 'guangxi', label: '广西', region: 'xkb2' }, { id: 'hainan', label: '海南', region: 'xkb2' }, { id: 'chongqing', label: '重庆', region: 'xkb2' },
  { id: 'sichuan', label: '四川', region: 'xkb2' }, { id: 'guizhou', label: '贵州', region: 'xkb2' }, { id: 'yunnan', label: '云南', region: 'xkb2' },
  { id: 'shaanxi', label: '陕西', region: 'xkb2' }, { id: 'gansu', label: '甘肃', region: 'xkb2' }, { id: 'qinghai', label: '青海', region: 'xkb2' },
  { id: 'neimenggu', label: '内蒙古', region: 'xkb2' }, { id: 'ningxia', label: '宁夏', region: 'xkb2' }, { id: 'xinjiang', label: '新疆', region: 'xkb2' },
  { id: 'xizang', label: '西藏', region: 'xkb2' },
];

export function provinceLabel(id?: string): string {
  return PROVINCE_LIST.find((p) => p.id === id)?.label || '';
}
export function regionLabelWithProvince(region?: string, province?: string): string {
  const prov = provinceLabel(province);
  const base = regionInfo(region).label;
  return prov ? `${prov} · ${base}` : base;
}
