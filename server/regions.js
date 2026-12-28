// 考区（卷型）元数据（服务端）：试卷结构、能力权重、每日一练组卷桶、专属题组
export const REGIONS = ['xkb1', 'xkb2', 'bj', 'tj', 'sh'];

export const REGION_META = {
  xkb1: {
    label: '新课标Ⅰ卷', full: '新课标Ⅰ卷（全国一卷）', order: 1,
    structureText: '现代文阅读 35 + 古代诗文阅读 35 + 语言文字运用 20 + 写作 60',
    reciteNote: '默写 6 分，范围以统编教材及课标推荐 72 篇为主',
    weights: { accum: 0.08, reading: 0.22, wenyan: 0.13, shige: 0.09, yuyong: 0.12, writing: 0.36 },
    buckets: [['pb-xinxi', 2], ['pb-xiaoshuo', 1], ['pb-wenyan', 2], ['pb-shige', 1], ['pb-moju', 2], ['pb-yuyong1', 1], ['pb-xiezuo', 1]],
  },
  xkb2: {
    label: '新课标Ⅱ卷', full: '新课标Ⅱ卷（全国二卷）', order: 2,
    structureText: '现代文阅读 35 + 古代诗文阅读 35 + 语言文字运用 20 + 写作 60',
    reciteNote: '默写 6 分，范围以统编教材及课标推荐 72 篇为主',
    weights: { accum: 0.08, reading: 0.22, wenyan: 0.13, shige: 0.09, yuyong: 0.12, writing: 0.36 },
    buckets: [['pb-xinxi', 2], ['pb-sanwen', 1], ['pb-wenyan', 2], ['pb-shige', 1], ['pb-moju', 2], ['pb-yuyong2', 1], ['pb-xiezuo', 1]],
  },
  bj: {
    label: '北京卷', full: '北京卷（自主命题）', order: 3,
    structureText: '多文本 18 + 文言文 18 + 古诗 12 + 默写 8 + 名著 10 + 散文 18 + 语言基础 6 + 微写作 10 + 大作文 50',
    reciteNote: '默写 8 分（4 小题），并设名著阅读 10 分（《红楼梦》）',
    weights: { accum: 0.12, reading: 0.22, wenyan: 0.12, shige: 0.08, yuyong: 0.06, writing: 0.40 },
    buckets: [['pb-xinxi', 2], ['pb-wenyan', 2], ['pb-shige', 1], ['pb-moju', 1], ['pb-bj-jichu', 1], ['pb-bj-mingzhu', 1], ['pb-bj-weixie', 1], ['pb-xiezuo', 1]],
  },
  tj: {
    label: '天津卷', full: '天津卷（自主命题）', order: 4,
    structureText: '第Ⅰ卷 33（语用 9 + 论述类 9 + 文言选择 15）+ 第Ⅱ卷 117（文言翻译简答 11 + 古诗 9 + 默写 6 + 文学类 21 + 语用主观 10 + 写作 60）',
    reciteNote: '默写 6 分；语用分两处考：语段综合（选择）+ 主观语用',
    weights: { accum: 0.06, reading: 0.19, wenyan: 0.17, shige: 0.08, yuyong: 0.12, writing: 0.38 },
    buckets: [['pb-xinxi', 1], ['pb-wenyan', 2], ['pb-shige', 1], ['pb-moju', 2], ['pb-sanwen', 1], ['pb-yuyong1', 1], ['pb-yuyong2', 2]],
  },
  sh: {
    label: '上海卷', full: '上海卷（自主命题）', order: 5,
    structureText: '积累运用 10（默写 5 + 语言运用 5）+ 阅读 70（现代文 16+16、古诗 8、文言文 17+13）+ 写作 70',
    reciteNote: '默写 5 分（积累运用）；写作 70 分，占比最高',
    weights: { accum: 0.07, reading: 0.21, wenyan: 0.18, shige: 0.05, yuyong: 0.04, writing: 0.45 },
    buckets: [['pb-sh-jilei', 2], ['pb-xinxi', 1], ['pb-sanwen', 1], ['pb-wenyan', 2], ['pb-shige', 1], ['pb-moju', 1], ['pb-sh-xiezuo', 1], ['pb-xiezuo', 1]],
  },
};

/** 各省份默认卷型（参考 2025–2026 年，最终以当年省级考试院公布为准） */
export const PROVINCES = [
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

/** 各卷型专属题组（其他卷型账号不可见） */
export const EXCLUSIVE_SETS = {
  xkb1: [], xkb2: [],
  bj: ['pb-bj-jichu', 'pb-bj-mingzhu', 'pb-bj-weixie'],
  tj: ['pb-tj-yuyan'],
  sh: ['pb-sh-jilei', 'pb-sh-xiezuo'],
};

export function normalizeRegion(r) { return REGIONS.includes(r) ? r : 'xkb1'; }
export function regionMeta(r) { return REGION_META[normalizeRegion(r)]; }
export function regionLabel(r) { return regionMeta(r).label; }
export function provinceById(id) { return PROVINCES.find((p) => p.id === id) || null; }
export function defaultRegionOfProvince(provinceId) { return provinceById(provinceId)?.region || ''; }
export function regionWeights(r) { return regionMeta(r).weights; }

/** 某卷型可用的全部题组：通用题组 + 本卷专属题组 */
export function allowedSetIds(region, allSetIds = []) {
  const reg = normalizeRegion(region);
  const exclusive = new Set(Object.values(EXCLUSIVE_SETS).flat());
  return allSetIds.filter((id) => !exclusive.has(id) || EXCLUSIVE_SETS[reg].includes(id));
}
export function setAllowedForRegion(setId, region) {
  const reg = normalizeRegion(region);
  const exclusive = Object.values(EXCLUSIVE_SETS).flat();
  if (!exclusive.includes(setId)) return true;
  return EXCLUSIVE_SETS[reg].includes(setId);
}
export function setOwnerRegion(setId) {
  for (const [reg, list] of Object.entries(EXCLUSIVE_SETS)) if (list.includes(setId)) return reg;
  return '';
}
