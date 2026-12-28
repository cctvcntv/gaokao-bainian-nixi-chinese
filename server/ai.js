// DeepSeek（OpenAI 兼容）接入：授权读取、流式对话、JSON 生成、语文学习提示词
import { getLicenseStatus } from './licenseService.js';
import { LICENSE_REQUIRED_MESSAGE } from './license.js';

export function llmBaseUrl() { return (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, ''); }
export function getLlmConfig() {
  const st = getLicenseStatus();
  return { provider: 'deepseek', baseUrl: llmBaseUrl(), model: 'deepseek-chat', apiKey: st.active ? st.apiKey : '' };
}
function endpoint(baseUrl) { return baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`; }

async function chatWithConfig(cfg, messages, { json = false, maxTokens = 3000, temperature = 0.4, timeoutMs = 120000 } = {}) {
  if (!cfg.apiKey) throw new Error(`尚未授权：${LICENSE_REQUIRED_MESSAGE}`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const body = { model: cfg.model, messages, temperature, max_tokens: maxTokens, stream: false };
    if (json) body.response_format = { type: 'json_object' };
    const r = await fetch(endpoint(cfg.baseUrl), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error(`大模型接口返回 ${r.status}：${t.slice(0, 200)}`); }
    const j = await r.json();
    return j.choices?.[0]?.message?.content ?? '';
  } finally { clearTimeout(timer); }
}
export async function llmChat(messages, opts = {}) { return chatWithConfig(getLlmConfig(), messages, opts); }

export function parseJsonLoose(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch { /* continue */ }
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  const body = s >= 0 && e > s ? t.slice(s, e + 1) : t;
  try { return JSON.parse(body); } catch { /* continue */ }
  try { return JSON.parse(body.replace(/\\(?!["\\/bfnrtu])/g, '\\\\')); } catch { /* continue */ }
  throw new Error('大模型返回的不是合法 JSON');
}
export async function llmJson(messages, opts = {}) { return parseJsonLoose(await llmChat(messages, { ...opts, json: true })); }

export async function llmStream(res, messages, { maxTokens = 2048, temperature = 0.5 } = {}) {
  const cfg = getLlmConfig();
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' });
  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
  if (!cfg.apiKey) { send({ error: LICENSE_REQUIRED_MESSAGE, code: 'LICENSE_REQUIRED' }); res.write('data: [DONE]\n\n'); res.end(); return; }
  const ctrl = new AbortController();
  res.on('close', () => ctrl.abort());
  try {
    const r = await fetch(endpoint(cfg.baseUrl), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` }, body: JSON.stringify({ model: cfg.model, messages, temperature, max_tokens: maxTokens, stream: true }), signal: ctrl.signal });
    if (!r.ok || !r.body) { const t = await r.text().catch(() => ''); send({ error: `大模型接口返回 ${r.status}：${t.slice(0, 200)}` }); res.write('data: [DONE]\n\n'); res.end(); return; }
    const reader = r.body.getReader(); const decoder = new TextDecoder('utf-8'); let buf = '';
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop() || '';
      for (const line of lines) {
        const s = line.trim(); if (!s.startsWith('data:')) continue;
        const payload = s.slice(5).trim(); if (payload === '[DONE]') continue;
        try { const j = JSON.parse(payload); const delta = j.choices?.[0]?.delta?.content; if (delta) send({ delta }); } catch { /* 忽略心跳 */ }
      }
    }
    res.write('data: [DONE]\n\n'); res.end();
  } catch (e) {
    if (!ctrl.signal.aborted) send({ error: e.message || '流式请求失败' });
    res.write('data: [DONE]\n\n'); res.end();
  }
}

export async function testConnectionWithKey(apiKey) {
  const cfg = { provider: 'deepseek', baseUrl: llmBaseUrl(), model: 'deepseek-chat', apiKey: String(apiKey || '').trim() };
  const started = Date.now();
  const text = await chatWithConfig(cfg, [{ role: 'user', content: '只回复四个字：连接成功' }], { maxTokens: 16, temperature: 0, timeoutMs: 30000 });
  return { ok: true, reply: text.trim(), latencyMs: Date.now() - started, model: cfg.model };
}
export async function testConnection() {
  const cfg = getLlmConfig(); const started = Date.now();
  const text = await chatWithConfig(cfg, [{ role: 'user', content: '只回复四个字：连接成功' }], { maxTokens: 16, temperature: 0, timeoutMs: 30000 });
  return { ok: true, reply: text.trim(), latencyMs: Date.now() - started, model: cfg.model };
}

/* ============================== 提示词 ============================== */
export function systemAssistant(region = '新课标Ⅰ卷') {
  const regionNote = {
    bj: '北京卷（自主命题）：多文本 18 + 文言 18 + 古诗 12 + 默写 8 + 名著阅读《红楼梦》10 + 散文 18 + 语言基础 6 + 微写作 10 + 大作文 50）。请特别关注名著阅读、微写作与记叙文写作。',
    sh: '上海卷（自主命题）：积累运用 10 + 阅读 70（现代文 32、古诗 8、文言文 30）+ 写作 70）。写作占比最高，请特别关注思辨与概念辨析。',
    tj: '天津卷（自主命题）：第Ⅰ卷选择 33（语用 9 + 论述类 9 + 文言 15）+ 第Ⅱ卷 117（文言翻译简答 11 + 古诗 9 + 默写 6 + 文学类 21 + 主观语用 10 + 写作 60）。',
    xkb2: '新课标Ⅱ卷（全国二卷）：现代文 35 + 古诗文 35 + 语用 20 + 写作 60。',
    xkb1: '新课标Ⅰ卷（全国一卷）：现代文 35 + 古诗文 35 + 语用 20 + 写作 60。',
  }[region] || '新课标Ⅰ卷（全国一卷）：现代文 35 + 古诗文 35 + 语用 20 + 写作 60。';
  return {
    role: 'system',
    content: `你是「百日逆袭·高考语文」的 AI 助教，兼具高考语文命题专家、特级教师与学习心理学者的视角，精通新高考语文的现代文阅读、文言文、古代诗歌鉴赏、名篇名句默写、语言文字运用与写作。学生多为中国高三学生。回答要求：
1. 中文讲解，准确、具体、分步，避免空话套话；用 Markdown 小标题与列表。
2. 学生只问答案时，先用 1–2 个问题引导思考，再给完整解释；引用古诗文务必准确，不确定的出处不要编造年份或题号。
3. 讲题时先回到文本找依据，再指出错项错在哪里；讲写作时先审题立意，再谈结构素材；讲背诵时给出画面钩子、口诀与易错字。
4. 语气温和而有力量，结尾给一句具体、真诚的下一步建议（不超过 25 字）。
5. 当前学生的考区与卷型：${regionNote} 回答时请贴合该卷型的题型、分值、答题规范；若涉及课标 72 篇背诵，请以统编教材原文为准。
当前日期：${new Date().toLocaleDateString('zh-CN')}。`,
  };
}

export function promptExplainQuestion(p) {
  const opts = Array.isArray(p.options) && p.options.length
    ? `\n选项：\n${p.options.map((o, i) => `${'ABCDEFG'[i] || i}. ${o}`).join('\n')}`
    : '';
  const ans = (typeof p.answer === 'number' && Array.isArray(p.options) && p.options.length)
    ? `${'ABCDEFG'[p.answer]}: ${p.options[p.answer] ?? ''}`
    : (p.answerText || p.answer || '（见参考答案）');
  const userAns = typeof p.userAnswer === 'number' && p.userAnswer >= 0
    ? `${'ABCDEFG'[p.userAnswer]}: ${p.options?.[p.userAnswer] ?? ''}`
    : (p.userText || '（未作答或主观题自评）');
  return [
    { role: 'system', content: '你是高考语文命题与阅卷专家，擅长把题目讲成可迁移的解题方法。输出用 Markdown，中文讲解；不要编造高考真题年份或出处。' },
    {
      role: 'user',
      content: `请讲解下面这道高考语文题（题型：${p.kindLabel || p.section || '综合'}；考点：${p.tags || p.skill || '综合'}）。\n\n【题干/材料】\n${String(p.stem || '').slice(0, 2500)}${opts}\n\n【参考答案】${String(ans).slice(0, 1200)}\n【学生作答】${String(userAns).slice(0, 800)}\n【已有解析】${String(p.explain || '').slice(0, 1200)}\n【对应答题模板】${String(p.template || '（无）').slice(0, 400)}\n\n请严格按以下 5 个二级标题输出（用 “## 1. 一眼看穿” 这种标题开头），总长 450–650 字：\n## 1. 一眼看穿\n这道题考什么、题眼在哪（2–3 句）。\n## 2. 回到文本找依据\n指出原文/原句中的定位词与关键依据，说明正确答案为何成立；文言/诗歌题给出准确释义或手法依据。\n## 3. 错项/失分点为什么错\n选择题逐项说明陷阱类型（偷换概念/以偏概全/强加因果/曲解文意/手法误判等）；主观题说明常见失分点。\n## 4. 同类题方法（模板）\n给 2–3 步可照做的步骤或可直接套用的答题句式，配一个简短例子。\n## 5. 一句话带走 + 下一步\n一句可迁移的总结，再给一句具体、不空洞的下一步练习建议。`,
    },
  ];
}

export function promptExplainRecite(p) {
  return [
    { role: 'system', content: '你是高考语文背诵与记忆教学专家，擅长把名句、文言实词虚词、成语、文化常识讲成“有画面、有故事、有口诀、有考点”的记忆卡。输出用 Markdown，中文讲解。' },
    {
      role: 'user',
      content: `请为这条高考背诵内容生成一份更鲜活的助记讲解。\n类型：${p.kindLabel || p.kind || '名句'}；标题：${p.title || ''}\n正面（要记的内容）：${p.front || ''}\n来源：${p.source || '—'}\n提示语：${p.prompt || '—'}\n答案：${p.answer || '—'}\n已有钩子（可参考、不要照抄）：画面=${p.image || '—'}；故事/字源=${p.story || '—'}；口诀=${p.rhyme || '—'}；考点=${p.exam || '—'}\n\n请按以下结构输出（总长 380–550 字）：\n## 1. 一眼记住\n用一句有画面感的中文说清核心内容/核心义。\n## 2. 记忆钩子\n给出一个具体、有冲击力的画面联想，以及一个口诀或对仗串联（要准确，若为联想请明确说明是“联想，不是字源/出处”）。\n## 3. 考点与易错字\n指出高考怎么考、最容易写错的字或最容易混的义项（写清正确字形）。\n## 4. 迁移运用\n给一个高考语境的例句/运用示例（写作或阅读中怎么用）。\n## 5. 一句话带走\n一句可直接背的总结。`,
    },
  ];
}

export function promptEssayReview(p) {
  return [
    { role: 'system', content: '你是高考作文阅卷专家与写作教练，熟悉新高考作文评分标准（内容、表达、发展等级），擅长给出真诚、具体、可操作的升格建议。输出用 Markdown，中文。' },
    {
      role: 'user',
      content: `请点评下面这篇学生习作。\n【作文题/任务】${String(p.promptText || '（未提供题目，按一般议论文点评）').slice(0, 800)}\n【学生习作】\n${String(p.essay || '').slice(0, 4500)}\n\n请按以下结构输出（总长 500–750 字）：\n## 1. 总体评价\n给出 60 分制的估计分数区间（如 45–48 分），并用 2–3 句说明理由（先肯定，再指出最关键的提升点）。\n## 2. 亮点\n具体引用原文 2 处，说明好在哪里（立意、结构、论证、语言、素材等）。\n## 3. 主要问题\n列 2–3 条，每条“问题 + 原文证据 + 修改方向”。\n## 4. 升格示范\n挑选一个最弱的段落，给出“修改后版本”（150–220 字），并说明改了什么。\n## 5. 下一步\n给 2 条具体可执行的小任务（如重写开头、补一个分论点、练一种论证分析）。`,
    },
  ];
}

export function promptReportAdvice(stats, prefs) {
  const weakKinds = Object.entries(stats.recite.byKind || {}).map(([k, v]) => ({ k, v })).filter((x) => x.v.tracked > 0).sort((a, b) => (a.v.mastered / Math.max(1, a.v.total)) - (b.v.mastered / Math.max(1, b.v.total))).slice(0, 2)
    .map((x) => `${x.k}(${x.v.mastered}/${x.v.total})`).join('、');
  const weakItems = stats.weakItems.slice(0, 5).map((w) => `${w.title || w.front}`).join('、') || '暂无';
  return [
    { role: 'system', content: '你是懂新高考语文命题、记忆心理学与学习科学的备考教练。建议必须具体、可执行、不空洞，用 Markdown，总长 380–520 字。' },
    {
      role: 'user',
      content: `学生数据（来自本系统真实记录）：\n- 考区/卷型：${stats.region?.label || prefs.region || '新课标Ⅰ卷'}（${stats.region?.structureText || ''}）；系统按该卷结构加权估算。\n- 距高考 ${stats.daysLeft} 天；目标 ${prefs.target_score || stats.targetScore} 分；系统预估 ${stats.estimated || '暂无'}/150（${stats.scoreLabel}）。\n- 已掌握 ${stats.recite.mastered} 条，追踪 ${stats.recite.tracked} 条，平均保持率 ${Math.round(stats.recite.avgRetention * 100)}%，当前到期 ${stats.recite.dueNow} 条。\n- 课标 72 篇：题库覆盖 ${stats.poems?.covered ?? '—'}/72 篇，已掌握 ${stats.poems?.mastered ?? 0}/72 篇。\n- 连续学习 ${stats.streakDays} 天；精读 ${stats.totals.readingAttempts} 篇；练习 ${stats.totals.practiceAttempts} 次；范文拆解 ${stats.totals.essayAttempts} 次。\n- 最薄弱模块：${weakKinds || '暂无'}；薄弱条目：${weakItems}。\n- 六维能力（权重随卷型）：${stats.skills.map((s) => `${s.name}${s.value}（权重${s.weight ?? '—'}%）`).join(' / ')}。\n- 各专项正确率：文言 ${Math.round((stats.practice.byCategory.wenyan.acc ?? 0) * 100)}% / 古诗 ${Math.round((stats.practice.byCategory.shige.acc ?? 0) * 100)}% / 语用 ${Math.round((stats.practice.byCategory.yuyong.acc ?? 0) * 100)}%。\n\n请输出（建议必须贴合该卷型的试卷结构与分值，如北京卷名著阅读/微写作、上海卷写作 70 分、天津卷主观语用等）：\n1. **一句话诊断**：当前最该补的短板是什么，为什么。\n2. **未来 7 天每天 30–45 分钟的安排**：按天给 3 个具体动作（复习多少条、背多少新内容、精读/练题/写作怎么配），并说明如何根据到期量调整。\n3. **本周三个避坑提醒**：结合数据，不要泛泛而谈。\n4. **给学习者的一句鼓励**：具体、真诚，不喊口号。`,
    },
  ];
}
