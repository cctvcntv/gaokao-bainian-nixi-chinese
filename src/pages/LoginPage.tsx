import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight, BookOpen, Brain, PenLine, Flower2, Sparkles } from 'lucide-react';
import { apiPost, apiGet } from '../api';
import { useAuth } from '../auth';
import ReciteArt from '../components/ReciteArt';

export default function LoginPage() {
  const nav = useNavigate();
  const { setUser } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr(''); setBusy(true);
    try {
      const path = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = tab === 'login' ? { username, password } : { username, password, displayName: displayName || username };
      const d = await apiPost(path, body);
      setUser(d.user);
      nav('/', { replace: true });
    } catch (e: any) { setErr(e.message || '登录失败'); }
    setBusy(false);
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
              <div><span className="login-dot" /><span><b>图景背记</b>：99 张原创高冲击力画面，记忆钩子（画面·故事·口诀·考点）四维助记 + FSRS 间隔遗忘曲线</span></div>
              <div><span className="login-dot" /><span><b>每日精读</b>：古诗、文言、散文、时评、审美随笔，配导读、注释、赏析与检测题</span></div>
              <div><span className="login-dot" /><span><b>题型攻略</b>：10 大题型出题规律、可照做的答题模板、易错点与随堂例题</span></div>
              <div><span className="login-dot" /><span><b>作文工坊</b>：历年作文题审题立意 + 原创标杆范文拆解 + AI 作文点评</span></div>
              <div><span className="login-dot" /><span><b>更懂你的计划</b>：按到期量、正确率、每日时长动态调节，六维学情画像与百日作战三阶段</span></div>
            </div>
            <div className="login-badges">
              <span><BookOpen size={12} /> 10 篇精读</span>
              <span><PenLine size={12} /> 5 篇范文</span>
              <span><Brain size={12} /> 遗忘曲线</span>
              <span><Flower2 size={12} /> 飞花令</span>
              <span><Sparkles size={12} /> AI 助学</span>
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
              <div className="login-input-wrap">
                <User size={16} />
                <input className="input" placeholder="你的称呼（显示名，选填）" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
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
