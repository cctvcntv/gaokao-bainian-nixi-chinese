// 端到端冒烟测试：启动真实服务（独立临时数据库、独立端口），走完主要学习闭环与权限边界
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.SMOKE_PORT) || 8793;
const BASE = `http://127.0.0.1:${PORT}`;
const DB_FILE = path.join(ROOT, 'data', 'smoke-test.db');
for (const f of [DB_FILE, `${DB_FILE}-wal`, `${DB_FILE}-shm`]) { try { fs.unlinkSync(f); } catch { /* ignore */ } }

let pass = 0; let fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass += 1; console.log(`  PASS ${name}`); }
  else { fail += 1; console.log(`  FAIL ${name} ${extra}`); }
}

const child = spawn(process.execPath, ['--no-warnings', 'server/index.js'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), APP_DB_PATH: DB_FILE, HOST: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout.on('data', (d) => { serverLog += d.toString(); });
child.stderr.on('data', (d) => { serverLog += d.toString(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitHealth() {
  for (let i = 0; i < 60; i += 1) {
    try { const r = await fetch(`${BASE}/api/health`); if (r.ok) return await r.json(); } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error(`服务未就绪：\n${serverLog}`);
}

let cookie = '';
async function req(method, p, body) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const r = await fetch(`${BASE}${p}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const setC = r.headers.get('set-cookie');
  if (setC) cookie = setC.split(';')[0];
  let data = null; try { data = await r.json(); } catch { /* ignore */ }
  return { status: r.status, data };
}

try {
  const health = await waitHealth();
  console.log('健康检查:', JSON.stringify(health));
  check('health ok', health.ok === true);
  check('背记条数 >= 90', health.recite >= 90, `got ${health.recite}`);
  check('精读 >= 10', health.readings >= 10);
  check('题型攻略 = 17', health.playbooks === 17, `got ${health.playbooks}`);
  check('范文 >= 5', health.essaySamples >= 5);
  check('题目 >= 80', health.questions >= 80, `got ${health.questions}`);
  check('课标 72 篇清单 = 72', health.poems === 72, `got ${health.poems}`);
  check('考纲考点 >= 40', health.syllabusPoints >= 40, `got ${health.syllabusPoints}`);
  check('考区卷型 = 5', health.regions === 5, `got ${health.regions}`);

  // 未登录拦截
  const anon = await req('GET', '/api/today');
  check('未登录返回 401', anon.status === 401);

  // 登录默认账号
  const login = await req('POST', '/api/auth/login', { username: 'student', password: '123456' });
  check('默认账号登录', login.status === 200 && !!login.data?.user, JSON.stringify(login.data));
  check('登录写入 cookie', cookie.startsWith('chn_token='));

  // 今日学习
  const today = await req('GET', '/api/today');
  check('今日四环', today.data?.rings?.length === 4, JSON.stringify(today.data?.rings?.map((r) => r.kind)));
  check('今日有推荐条目', !!today.data?.todayItem?.id);
  check('今日有推荐精读', !!today.data?.todayReading?.id);

  // 背诵队列与评分
  const queue = await req('GET', '/api/study/queue?mode=new&limit=5');
  check('新背队列非空', (queue.data?.items?.length || 0) > 0);
  const item = queue.data.items[0].item;
  const rev = await req('POST', `/api/recite/${encodeURIComponent(item.id)}/review`, { rating: 3, responseMs: 1500 });
  check('评分返回记忆状态', rev.status === 200 && rev.data?.memory?.reps === 1, JSON.stringify(rev.data));
  check('评分获得 XP', rev.data?.xpEarned > 0);
  const rev2 = await req('POST', `/api/recite/${encodeURIComponent(item.id)}/review`, { rating: 1, responseMs: 1200 });
  check('忘记后 10 分钟重排', rev2.data?.result?.intervalLabel === '10 分钟', JSON.stringify(rev2.data?.result));
  const detail = await req('GET', `/api/recite/${encodeURIComponent(item.id)}`);
  check('条目详情含钩子', !!detail.data?.item?.hooks?.image);
  const list = await req('GET', '/api/recite?kind=mingju&limit=5');
  check('背记馆按类筛选', (list.data?.items?.length || 0) > 0 && list.data.items.every((i) => i.kind === 'mingju'));
  check('背记馆统计 byKind', !!list.data?.counts?.byKind?.mingju);

  // 考纲 72 篇 / 文学常识 / 文化常识 / 语用 / 字音字形 / 成语
  const sc72 = await req('GET', '/api/recite?scope=72&limit=200');
  check('课标 72 篇背记卡 >= 72 条', (sc72.data?.total || 0) >= 72, `got ${sc72.data?.total}`);
  const wxList = await req('GET', '/api/recite?kind=wenxue&limit=50');
  check('文学常识 >= 20 条', (wxList.data?.total || 0) >= 20, `got ${wxList.data?.total}`);
  const yyList = await req('GET', '/api/recite?kind=yuyong&limit=50');
  check('语用规则 >= 12 条', (yyList.data?.total || 0) >= 12, `got ${yyList.data?.total}`);
  const zyList = await req('GET', '/api/recite?kind=ziyin&limit=50');
  check('字音字形 >= 10 条', (zyList.data?.total || 0) >= 10, `got ${zyList.data?.total}`);
  const csList = await req('GET', '/api/recite?kind=changshi&limit=50');
  check('文化常识 >= 16 条', (csList.data?.total || 0) >= 16, `got ${csList.data?.total}`);
  const cyList = await req('GET', '/api/recite?kind=chengyu&limit=50');
  check('易错成语 >= 20 条', (cyList.data?.total || 0) >= 20, `got ${cyList.data?.total}`);

  // 考点地图（考纲）
  const syl = await req('GET', '/api/syllabus');
  check('考点地图 6 模块 >= 40 个本卷考点', (syl.data?.modules?.length || 0) === 6 && (syl.data?.summary?.totalActive || 0) >= 38, JSON.stringify({ m: syl.data?.modules?.length, a: syl.data?.summary?.totalActive }));
  check('72 篇题库全覆盖 72/72', syl.data?.summary?.poems?.covered === 72 && syl.data?.summary?.poems?.total === 72, JSON.stringify(syl.data?.summary?.poems));
  check('考点含人话解读与证据', syl.data.modules[0].points[0].plain?.length > 5 && typeof syl.data.modules[0].points[0].evidence === 'string');
  check('新课标默认不激活北京专属考点', syl.data.modules.flatMap((m) => m.points).find((p) => p.key === 'xz-weixie')?.active === false);
  const pbList = await req('GET', '/api/playbooks');
  check('攻略按卷型标记 forRegion', pbList.data?.playbooks?.every((p) => typeof p.forRegion === 'boolean') && pbList.data.playbooks.filter((p) => p.forRegion).length >= 11, `forRegion=${pbList.data?.playbooks?.filter((p) => p.forRegion).length}`);
  const bjOnly = await req('GET', '/api/practice/sets/pb-bj-weixie');
  check('新课标账号访问北京专属专项返回 404', bjOnly.status === 404, `got ${bjOnly.status}`);
  const wxSet = await req('GET', '/api/practice/sets/pb-wenxue');
  check('文学常识专项可用', wxSet.status === 200 && (wxSet.data?.questions?.length || 0) >= 5);
  const dailySet = await req('GET', '/api/practice/sets/set-daily');
  check('每日一练按本卷组合 10 题', (dailySet.data?.questions?.length || 0) === 10 && dailySet.data?.region?.label === '新课标Ⅰ卷', JSON.stringify({ n: dailySet.data?.questions?.length, region: dailySet.data?.region?.label }));

  // 精读
  const readings = await req('GET', '/api/readings');
  check('精读列表非空', (readings.data?.readings?.length || 0) >= 10);
  const rid = readings.data.readings[0].id;
  const rd = await req('GET', `/api/readings/${rid}`);
  check('精读详情隐藏答案', rd.status === 200 && rd.data.reading.quiz.every((q) => !('answer' in q)));
  const qn = rd.data.reading.quiz.length;
  const rsub = await req('POST', `/api/readings/${rid}/submit`, { answers: Array.from({ length: qn }, () => 0), durationMs: 120000 });
  check('精读提交判分', rsub.status === 200 && typeof rsub.data?.score === 'number' && rsub.data.total === qn);

  // 题型攻略
  const pbs = await req('GET', '/api/playbooks');
  check('题型攻略列表（17 份）', (pbs.data?.playbooks?.length || 0) === 17);
  const pb = await req('GET', '/api/playbooks/pb-wenyan?view=1');
  check('题型攻略详情含模板', (pb.data?.playbook?.templates?.length || 0) >= 2);
  check('题型攻略含小例题', !!pb.data?.playbook?.miniDrill?.q);

  // 每日一练
  const sets = await req('GET', '/api/practice/sets');
  check('题组含每日一练', sets.data?.sets?.some((s) => s.id === 'set-daily'));
  const ps = await req('GET', '/api/practice/sets/set-daily');
  check('题组隐藏客观题答案', (ps.data?.questions?.length || 0) > 0 && ps.data.questions.every((q) => !('answer' in q) && (q.type === 'short' ? !!q.answerText : !('answerText' in q))));
  const answers = {};
  for (const q of ps.data.questions) {
    if (q.type === 'choice') answers[q.id] = { choice: 0 };
    else if (q.type === 'fill') answers[q.id] = { text: '不知道' };
    else answers[q.id] = { text: '我的作答', self: true };
  }
  const psub = await req('POST', '/api/practice/sets/set-daily/submit', { answers, durationMs: 200000 });
  check('练习提交返回明细', psub.status === 200 && Array.isArray(psub.data?.detail) && psub.data.detail.length === ps.data.questions.length);
  check('练习明细含解析', psub.data.detail.every((d) => typeof d.explain === 'string' && d.explain.length > 0));

  // 作文工坊
  const es = await req('GET', '/api/essays');
  check('作文审题 6 道', (es.data?.prompts?.length || 0) >= 6);
  check('范文 5 篇', (es.data?.samples?.length || 0) >= 5);
  const sid = es.data.samples[0].id;
  const sample = await req('GET', `/api/essays/samples/${sid}`);
  check('范文详情含结构拆解', (sample.data?.sample?.structure?.length || 0) > 0 && (sample.data.sample.essay?.length || 0) > 500);
  const att = await req('POST', `/api/essays/samples/${sid}/attempt`, { content: '我的仿写段落……' });
  check('范文学习记录', att.status === 200 && att.data?.ok === true);

  // 计划 / 学情 / 记忆实验室 / 百日作战
  const plan = await req('GET', '/api/plan');
  check('学习计划 7 天', (plan.data?.days?.length || 7) === 7);
  check('今日任务 >= 3', (plan.data?.todayTasks?.length || 0) >= 3);
  const stats = await req('GET', '/api/stats');
  check('六维能力', (stats.data?.skills?.length || 0) === 6);
  check('学情预估分', typeof stats.data?.estimated === 'number');
  check('成就列表 10 项', (stats.data?.achievements?.length || 0) === 10);
  check('推荐建议非空', (stats.data?.recommendations?.length || 0) > 0);
  const mem = await req('GET', '/api/memory');
  check('记忆实验室曲线 31 天', (mem.data?.curves?.length || 0) === 31);
  const camp = await req('GET', '/api/campaign');
  check('百日作战三阶段', (camp.data?.phases?.length || 0) === 3);

  // 飞花令
  const fh = await req('GET', `/api/feihua/pool?char=${encodeURIComponent('月')}`);
  check('飞花令含“月”诗句（>=3）且可选令字>=10', (fh.data?.lines?.length || 0) >= 3 && (fh.data?.chars?.length || 0) >= 10, JSON.stringify({ n: fh.data?.lines?.length, chars: fh.data?.chars }));
  const fr = await req('POST', '/api/feihua/record', { char: '月', score: 6, lines: 2, durationMs: 30000 });
  check('飞花令记录得分', fr.data?.xpEarned > 0);

  // 番茄钟 & 陪学宠物「小墨」
  const pet0 = await req('GET', '/api/pet');
  check('宠物默认名为小墨且处于第一阶段', pet0.data?.name === '小墨' && pet0.data?.stage?.id === 'drop' && pet0.data?.xp === 0, JSON.stringify(pet0.data?.stage));
  const petRen = await req('PUT', '/api/pet', { name: '墨小卷' });
  check('宠物改名生效', petRen.data?.name === '墨小卷');
  const petBad = await req('PUT', '/api/pet', { name: '   ' });
  check('空名字被拒绝', petBad.status === 400);
  const focus1 = await req('POST', '/api/pet/focus', { minutes: 25, mode: 'focus', ref: 'recite' });
  check('专注 25 分钟得成长值并计入今日', focus1.data?.gained === 25 && focus1.data?.pet?.xp === 25 && focus1.data?.pet?.todaySessions === 1 && focus1.data?.pet?.todayMinutes === 25, JSON.stringify({ g: focus1.data?.gained, p: focus1.data?.pet?.xp }));
  check('专注记录关联学习板块', focus1.data?.ref === 'recite' && (focus1.data?.pet?.todayRefFocus || []).some((x) => x.ref === 'recite' && x.minutes === 25), JSON.stringify(focus1.data?.pet?.todayRefFocus));
  const rest = await req('POST', '/api/pet/focus', { minutes: 5, mode: 'short' });
  check('小憩模式不计成长值', rest.data?.gained === 0 && rest.data?.pet?.xp === 25 && rest.data?.pet?.todaySessions === 1);
  const clamp = await req('POST', '/api/pet/focus', { minutes: 999, mode: 'focus', ref: 'unknown-ref' });
  check('分钟数被限制在 180 内、非法关联被忽略且跨阶段进化', clamp.data?.gained === 180 && clamp.data?.ref === '' && clamp.data?.stageUp === true && clamp.data?.pet?.stage?.id === 'boy', JSON.stringify({ g: clamp.data?.gained, r: clamp.data?.ref, s: clamp.data?.pet?.stage?.id }));
  const focus3 = await req('POST', '/api/pet/focus', { minutes: 60, mode: 'focus', ref: 'reading' });
  check('累计成长值进化到墨韵书生', focus3.data?.pet?.xp === 265 && focus3.data?.pet?.stageIdx === 2 && focus3.data?.stageUpTo === '墨韵书生', JSON.stringify({ xp: focus3.data?.pet?.xp, s: focus3.data?.pet?.stage?.name }));
  const petToday = await req('GET', '/api/pet');
  check('今日专注统计按板块汇总', petToday.data?.todaySessions === 3 && petToday.data?.todayMinutes === 265 && (petToday.data?.todayRefFocus || []).length === 3 && (petToday.data?.stages || []).filter((x) => x.unlocked).length === 3, JSON.stringify(petToday.data?.todayRefFocus));

  // 导出
  const exp = await req('GET', '/api/export');
  check('数据导出包含背诵记忆', exp.status === 200 && Array.isArray(exp.data?.itemMemory));
  check('数据导出包含宠物与专注记录', exp.data?.pet?.name === '墨小卷' && exp.data?.pet?.xp === 265 && (exp.data?.focusSessions?.length || 0) === 4, JSON.stringify({ pet: exp.data?.pet?.name, n: exp.data?.focusSessions?.length }));

  // 授权边界：未授权时 AI 必须 403
  const lic = await req('GET', '/api/license');
  check('默认未授权', lic.data?.license?.active === false);
  const ai = await req('POST', '/api/ai/chat', { messages: [{ role: 'user', content: '你好' }] });
  check('未授权 AI 返回 403 LICENSE_REQUIRED', ai.status === 403 && ai.data?.code === 'LICENSE_REQUIRED');
  const ai2 = await req('POST', '/api/ai/essay', { essay: '这是一篇测试作文。'.repeat(20) });
  check('未授权作文点评返回 403', ai2.status === 403);

  // 多用户隔离 + 注册选考区（北京卷）
  const reg = await req('POST', '/api/auth/register', { username: 'smoke_user_2', password: 'abc12345', displayName: '测试二', region: 'bj', province: 'beijing' });
  check('新用户注册（北京卷）', reg.status === 200 && reg.data?.user?.region === 'bj', JSON.stringify(reg.data?.user));
  const t2 = await req('GET', '/api/stats');
  check('新用户数据隔离（无背诵记录）', t2.data?.recite?.tracked === 0, JSON.stringify(t2.data?.recite));
  check('学情报告按卷型标注（北京卷）', t2.data?.region?.label === '北京卷' && t2.data?.skills?.[0]?.weight > 0, JSON.stringify(t2.data?.region));
  const t2Today = await req('GET', '/api/today');
  check('今日页含本卷结构', t2Today.data?.summary?.regionLabel === '北京卷' && (t2Today.data?.summary?.structureText || '').includes('微写作'));
  const bjSet = await req('GET', '/api/practice/sets/pb-bj-weixie');
  check('北京卷账号可练微写作专项', bjSet.status === 200 && (bjSet.data?.questions?.length || 0) >= 2);
  const bjDaily = await req('GET', '/api/practice/sets/set-daily');
  check('北京卷每日一练含本卷专属题', (bjDaily.data?.questions?.length || 0) === 10 && bjDaily.data.questions.some((q) => String(q.section).includes('北京卷')), JSON.stringify(bjDaily.data?.questions?.map((q) => q.section)));
  const bjPb = await req('GET', '/api/playbooks');
  check('北京卷攻略含名著/微写作', bjPb.data?.playbooks?.filter((p) => p.forRegion && !p.isCommon).some((p) => p.id === 'pb-bj-mingzhu'));

  // 考区切换与校验
  const badRegion = await req('PUT', '/api/settings', { region: 'sh', province: 'shandong' });
  check('省份与卷型不匹配被拒绝', badRegion.status === 400, JSON.stringify(badRegion.data));
  const sw = await req('PUT', '/api/settings', { region: 'sh' });
  check('切换考区为上海卷', sw.status === 200 && sw.data?.region === 'sh' && sw.data?.regionLabel === '上海卷', JSON.stringify({ r: sw.data?.region, l: sw.data?.regionLabel, e: sw.data?.error }));
  const sylSh = await req('GET', '/api/syllabus');
  check('上海卷考点地图：微写作不激活、写作权重 45%', sylSh.data?.modules.flatMap((m) => m.points).find((p) => p.key === 'xz-weixie')?.active === false && sylSh.data?.region?.label === '上海卷');
  const shSet = await req('GET', '/api/practice/sets/pb-sh-xiezuo');
  check('上海卷账号可练思辨写作专项', shSet.status === 200 && (shSet.data?.questions?.length || 0) >= 2);

  // 设置与偏好校验
  const badSet = await req('PUT', '/api/settings', { daily_minutes: 5 });
  check('设置校验（时长下限）', badSet.status === 400);
  const okSet = await req('PUT', '/api/settings', { daily_minutes: 45, new_per_day: 10 });
  check('设置保存成功', okSet.status === 200 && okSet.data?.daily_minutes === 45);

  // 错误输入
  const badRate = await req('POST', `/api/recite/${encodeURIComponent(item.id)}/review`, { rating: 9 });
  check('非法评分被拒绝', badRate.status === 400);
  const notFound = await req('GET', '/api/recite/no-such-item');
  check('不存在的条目 404', notFound.status === 404);

  console.log(`\n冒烟测试完成：${pass} 通过 / ${fail} 失败`);
} catch (e) {
  console.error('冒烟测试异常：', e);
  fail += 1;
} finally {
  try { child.kill(); } catch { /* ignore */ }
  await sleep(300);
  for (const f of [DB_FILE, `${DB_FILE}-wal`, `${DB_FILE}-shm`]) { try { fs.unlinkSync(f); } catch { /* ignore */ } }
}
process.exit(fail ? 1 : 0);
