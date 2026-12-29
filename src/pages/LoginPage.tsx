import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight, BookOpen, Brain, PenLine, Flower2, Sparkles, MapPin, Timer } from 'lucide-react';
import { apiPost, apiGet } from '../api';
import { useAuth } from '../auth';
import ReciteArt from '../components/ReciteArt';
import { PetAvatar } from '../components/PetDock';
import { REGION_LIST, PROVINCE_LIST, regionInfo, type RegionId } from '../regions';

export default function LoginPage() {
  const nav = useNavigate();
  const { setUser } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [region, setRegion] = useState<RegionId>('xkb1');
  const [province, setProvince] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const regInfo = regionInfo(region);

  const submit = async () => {
    setErr(''); setBusy(true);
    try {
      const path = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = tab === 'login'
        ? { username, password }
        : { username, password, displayName: displayName || username, region, province };
      const d = await apiPost(path, body);
      setUser(d.user);
      nav('/', { replace: true });
    } catch (e: any) { setErr(e.message || '登录失败'); }
    setBusy(false);
  };

  const pickProvince = (pid: string) => {
    if (!pid) { setProvince(''); return; }
    setProvince(pid);
    const p = PROVINCE_LIST.find((x) => x.id === pid);
    if (p) setRegion(p.region);
  };

  const fillDefault = async () => {
    try {
      const d = await apiGet('/api/auth/me');
      if (d.defaultAccount) { setUsername(d.defaultAccount.username); setPassword(d.defaultAccount.password); }
    } catch { /* ignore */ }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-left">
          <div className="login-art">
            <ReciteArt scene="moon-river" palette={['#0a1420', '#c53d2f', '#e2b45a']} glyph="文" showCaption={false} rounded={false} compact />
          </div>
          <div className="login-left-inner">
            <div className="row" style={{ gap: 11 }}>
              <div className="brand-mark login-mark">文</div>
              <div>
                <div className="login-brand">百日逆袭 · 高考语文</div>
                <div className="login-brand-sub">图景背诵 · 每日精读 · 题型攻略 · 作文工坊</div>
              </div>
            </div>
            <div className="login-tagline">把名句、文言、审美<br />读进心里，写进卷里。</div>
            <div className="login-features">
              <div><span className="login-dot" /><span><b>考区卷型</b>：注册时选择新课标Ⅰ/Ⅱ卷、北京卷、天津卷、上海卷，按本卷结构组卷与估分</span></div>
              <div><span className="login-dot" /><span><b>图景背记</b>：217 张背记卡（含课标 72 篇全部古诗文、文学常识、文化常识、字音字形、语用规则、成语、素材）</span></div>
              <div><span className="login-dot" /><span><b>每日精读</b>：古诗、文言、散文、时评、审美随笔，配导读、注释、赏析与检测题</span></div>
              <div><span className="login-dot" /><span><b>考点地图</b>：按考纲拆解 42 个考点，<b>人话解读</b> + 考频 + 掌握度 + 直达练习，通关线 80%</span></div>
              <div><span className="login-dot" /><span><b>题型攻略与作文</b>：17 份攻略模板、6 道历年审题、5 篇标杆范文、微写作与思辨写作专项</span></div>
            </div>
            <div className="login-badges">
              <span><BookOpen size={12} /> 72 篇全覆盖</span>
              <span><PenLine size={12} /> 217 张背记卡</span>
              <span><Brain size={12} /> 42 个考点</span>
              <span><Flower2 size={12} /> 飞花令</span>
              <span><Sparkles size={12} /> AI 助学</span>
              <span><Timer size={12} /> 番茄钟 · 小墨陪学</span>
            </div>
            <div className="login-pet">
              <PetAvatar stage={1} mood="happy" size={84} />
              <div className="login-pet-bubble">我是<b>小墨</b>，你的语文陪学宠物。开启番茄钟，每专注一分钟我就长大一点，一起把语文拿下！</div>
            </div>
          </div>
        </div>
        <div className="login-right">
          <div className="login-tabs">
            <button className={`login-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); setErr(''); }}>登录</button>
            <button className={`login-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => { setTab('register'); setErr(''); }}>注册新账号</button>
          </div>
          <div className="login-form">
            {tab === 'register' && (
              <>
                <div className="login-input-wrap">
                  <User size={16} />
                  <input className="input" placeholder="你的称呼（显示名，选填）" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </div>
                <div className="field">
                  <label><MapPin size={13} style={{ verticalAlign: -2 }} /> 你参加的高考语文卷型（注册后仍可在「设置」中修改）</label>
                  <div className="login-region-row">
                    {REGION_LIST.map((r) => (
                      <button key={r.id} type="button" className={`login-region ${region === r.id ? 'active' : ''}`} onClick={() => { setRegion(r.id); setProvince(''); }}>
                        <div className="lr-name">{r.label}</div>
                        <div className="lr-sub">{r.registerSub}</div>
                      </button>
                    ))}
                  </div>
                  <div className="login-province-row">
                    <span className="muted small">按所在省份自动匹配卷型：</span>
                    <select className="input" style={{ maxWidth: 150 }} value={province} onChange={(e) => pickProvince(e.target.value)}>
                      <option value="">选择省份（选填）</option>
                      {PROVINCE_LIST.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  </div>
                  <div className="hint">
                    当前选择：<b>{regInfo.label}</b> —— {regInfo.structureShort}。{regInfo.examTip}。各省份卷型参考 2025–2026 年安排，最终以当年省级考试院公布为准。
                  </div>
                </div>
              </>
            )}
            <div className="login-input-wrap">
              <User size={16} />
              <input className="input" placeholder="用户名（2–20 位字母/数字/中文）" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
            </div>
            <div className="login-input-wrap">
              <Lock size={16} />
              <input className="input" type="password" placeholder="密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
            </div>
            {err && <div className="login-err">{err}</div>}
            <button className="btn btn-primary login-submit" disabled={busy} onClick={submit}>
              {busy ? '请稍候…' : tab === 'login' ? '进入学习' : '创建账号并进入'} <ArrowRight size={16} />
            </button>
            {tab === 'login' && (
              <div className="login-hint">
                首次使用可直接登录默认本地账号：<b>student / 123456</b>（<button className="login-link" onClick={fillDefault}>一键填入</button>）。数据只保存在本机，登录后可在「设置」修改密码或注册独立账号。
              </div>
            )}
            {tab === 'register' && (
              <div className="login-hint">每个账号的背诵记忆、学习记录、计划与设置彼此隔离；注册后可随时在「设置」修改密码。</div>
            )}
          </div>
          <div className="login-foot">单机运行 · 数据留在本机 · AI 功能需系统注册码开启</div>
        </div>
      </div>
    </div>
  );
}
