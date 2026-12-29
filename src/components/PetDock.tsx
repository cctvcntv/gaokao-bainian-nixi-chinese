import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, SkipForward, X, Timer, Volume2, VolumeX, Pencil, Check } from 'lucide-react';
import { apiGet, apiPost, apiPut, fmtMinutes } from '../api';
import { useAuth } from '../auth';
import { useToast } from './ui';

type Mode = 'focus' | 'short' | 'long';
const MODES: Record<Mode, { label: string; minutes: number; color: string }> = {
  focus: { label: '专注', minutes: 25, color: '#c53d2f' },
  short: { label: '小憩', minutes: 5, color: '#24786c' },
  long: { label: '长休', minutes: 15, color: '#4659a8' },
};
const REFS = [
  { id: '', label: '自由专注' },
  { id: 'recite', label: '背诵馆 · 名句与文言' },
  { id: 'reading', label: '每日精读 · 一篇' },
  { id: 'playbook', label: '题型攻略 · 看模板' },
  { id: 'essay', label: '作文工坊 · 审题与范文' },
  { id: 'practice', label: '每日一练 · 做题' },
  { id: 'review', label: '到期复习 · 间隔巩固' },
];
const CHEERS = [
  '答对啦！小墨给你盖一枚朱砂印，继续～',
  '漂亮！这一笔稳稳写进卷里了。',
  '思路很清晰嘛，奖励你一个小墨的眯眼笑！',
  '又对了一道，我的墨色都在发亮哦～',
  '稳住，就是这个节奏，我们一题一题拿下。',
];

/** 陪学宠物「小墨」：墨滴初醒 → 墨团书童 → 墨韵书生 → 文曲星 */
export function PetAvatar({ stage = 0, mood = 'study', size = 96, animate = true }: { stage?: number; mood?: string; size?: number; animate?: boolean }) {
  const cap = stage >= 3;
  const glasses = stage >= 2;
  const seal = stage >= 1;
  const book = stage >= 2;
  const happy = mood === 'happy';
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ink = `petInk${uid}`; const face = `petFace${uid}`; const capG = `petCap${uid}`; const capeG = `petCape${uid}`; const sealG = `petSeal${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={animate ? 'pet-svg' : ''} aria-hidden="true">
      <defs>
        <radialGradient id={ink} cx="36%" cy="26%" r="86%">
          <stop offset="0" stopColor="#5F908A" /><stop offset=".55" stopColor="#2E5B57" /><stop offset="1" stopColor="#183531" />
        </radialGradient>
        <linearGradient id={face} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFDF6" /><stop offset="1" stopColor="#F5EAD2" />
        </linearGradient>
        <linearGradient id={capG} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#31424C" /><stop offset="1" stopColor="#16222A" /></linearGradient>
        <linearGradient id={capeG} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9584A" /><stop offset="1" stopColor="#9E2E22" /></linearGradient>
        <linearGradient id={sealG} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#D9534A" /><stop offset="1" stopColor="#A83024" /></linearGradient>
      </defs>
      <ellipse cx="60" cy="110" rx="30" ry="5.5" fill="#1b1f2c" opacity=".1" />
      {cap && <path d="M27 78 Q19 102 31 107 L89 107 Q101 102 93 78 Z" fill={`url(#${capeG})`} opacity=".95" />}
      <g className="pet-body">
        {/* 朱砂墨滴小髻：低阶段悬浮在头顶 */}
        {!cap && (
          <g className="pet-drop">
            <path d="M60 8 C63.5 15 66 19 66 23.5 C66 27.8 63.3 31 60 31 C56.7 31 54 27.8 54 23.5 C54 19 56.5 15 60 8 Z" fill="#C53D2F" stroke="#8E2A1F" strokeWidth="1.6" />
            <ellipse cx="57.6" cy="22.5" rx="1.6" ry="2.6" fill="#fff" opacity=".72" transform="rotate(-16 57.6 22.5)" />
          </g>
        )}
        {/* 小手臂 */}
        <ellipse cx="26" cy="84" rx="6.5" ry="9.5" fill="#2E5B57" stroke="#17312E" strokeWidth="2.2" transform="rotate(-24 26 84)" />
        <ellipse cx="94" cy="84" rx="6.5" ry="9.5" fill="#2E5B57" stroke="#17312E" strokeWidth="2.2" transform="rotate(24 94 84)" />
        {/* 墨团身体 */}
        <path d="M60 38 C63.5 38 66 45 72 51 C86 62 94 73 94 84 C94 98 79 106 60 106 C41 106 26 98 26 84 C26 73 34 62 48 51 C54 45 56.5 38 60 38 Z" fill={`url(#${ink})`} stroke="#17312E" strokeWidth="3" strokeLinejoin="round" />
        {/* 宣纸小脸 */}
        <ellipse cx="60" cy="81" rx="26" ry="23" fill={`url(#${face})`} stroke="#17312E" strokeWidth="1.8" />
        {/* 腮红 */}
        <ellipse cx="42" cy="87" rx="6" ry="3.6" fill="#F2A79E" opacity=".72" />
        <ellipse cx="78" cy="87" rx="6" ry="3.6" fill="#F2A79E" opacity=".72" />
        {/* 眼睛 */}
        {happy ? (
          <g stroke="#1b2430" strokeWidth="3.2" fill="none" strokeLinecap="round">
            <path d="M44 77 Q49 71 54 77" /><path d="M66 77 Q71 71 76 77" />
          </g>
        ) : (
          <g>
            <ellipse cx="49" cy="77" rx="4.2" ry="5.4" fill="#1b2430" /><ellipse cx="71" cy="77" rx="4.2" ry="5.4" fill="#1b2430" />
            <circle cx="50.4" cy="75" r="1.5" fill="#fff" /><circle cx="72.4" cy="75" r="1.5" fill="#fff" />
          </g>
        )}
        {/* 嘴 */}
        {happy ? <path d="M53 89 Q60 98 67 89" stroke="#1b2430" strokeWidth="3" fill="none" strokeLinecap="round" /> : <path d="M55 90 Q60 94 65 90" stroke="#1b2430" strokeWidth="2.8" fill="none" strokeLinecap="round" />}
        {/* 书生的圆框眼镜 */}
        {glasses && (
          <g stroke="#26403F" strokeWidth="2.4" fill="rgba(255,255,255,.34)">
            <circle cx="49" cy="77" r="9" /><circle cx="71" cy="77" r="9" /><path d="M58 77 L62 77" fill="none" />
          </g>
        )}
        {/* 书童起：身上盖着朱砂「文」印 */}
        {seal && (
          <g transform={book ? 'rotate(-9 43 60)' : 'rotate(8 84 100)'}>
            <rect x={book ? 35 : 76} y={book ? 52 : 92} width="16" height="16" rx="3.2" fill={`url(#${sealG})`} stroke="#8E2A1F" strokeWidth="1.4" />
            <text x={book ? 43 : 84} y={book ? 64.5 : 104.5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#FFF4E4" fontFamily="'Noto Serif SC', serif">文</text>
          </g>
        )}
        {/* 书生起：手捧书卷 */}
        {book && (
          <g>
            <path d="M41 100 Q60 94 79 100 L79 106 Q60 100 41 106 Z" fill="#FFF7E6" stroke="#C99B4A" strokeWidth="2" />
            <path d="M60 97 L60 103" stroke="#C99B4A" strokeWidth="2" />
          </g>
        )}
      </g>
      {/* 文曲星：状元帽 + 朱红帽带 + 金穗 */}
      {cap && (
        <g>
          <polygon points="60,15 98,31 60,45 22,31" fill={`url(#${capG})`} />
          <rect x="45" y="40" width="30" height="10" rx="4" fill="#1B2730" />
          <rect x="48" y="33" width="24" height="6" rx="3" fill="#C53D2F" />
          <path d="M95 33 L95 53" stroke="#E0A83C" strokeWidth="3" strokeLinecap="round" />
          <circle cx="95" cy="56" r="3.6" fill="#E0A83C" />
        </g>
      )}
    </svg>
  );
}

function chime() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    // 五声音阶（宫商角徵羽）收尾，贴合语文气质
    const notes: [number, number][] = [[523.25, 0], [659.25, 0.16], [783.99, 0.32]];
    notes.forEach(([freq, delay]) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + delay + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.55);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay); osc.stop(ctx.currentTime + delay + 0.6);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1500);
  } catch { /* 音频不可用时静默 */ }
}

export default function PetDock() {
  const toast = useToast();
  const { user } = useAuth();
  // 计时状态按账号隔离保存，切换用户不会带入上一位用户的计时
  const storeKey = `pet_timer_zh_${user?.username || 'guest'}`;
  const [open, setOpen] = useState(false);
  const [pet, setPet] = useState<any>(null);
  const [mode, setMode] = useState<Mode>('focus');
  const [remaining, setRemaining] = useState(MODES.focus.minutes * 60);
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [refId, setRefId] = useState('');
  const [cheer, setCheer] = useState('');
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const endRef = useRef(0);
  const finishingRef = useRef(false);
  const cheerTimer = useRef<any>(null);

  // 初始化：读取宠物 + 恢复计时器
  useEffect(() => {
    apiGet('/api/pet').then((p) => { setPet(p); setNameDraft(p.name); }).catch(() => {});
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
      if (saved && saved.mode && MODES[saved.mode as Mode]) {
        const m = saved.mode as Mode;
        setMode(m);
        if (saved.running && saved.endAt > Date.now()) {
          endRef.current = saved.endAt;
          setRemaining(Math.max(1, Math.round((saved.endAt - Date.now()) / 1000)));
          setRunning(true);
        } else {
          setRemaining(MODES[m].minutes * 60);
        }
        if (typeof saved.refId === 'string' && REFS.some((r) => r.id === saved.refId)) setRefId(saved.refId);
      }
    } catch { /* ignore */ }
  }, [storeKey]);

  // 持久化计时器
  useEffect(() => {
    try { localStorage.setItem(storeKey, JSON.stringify({ mode, running, endAt: endRef.current, remaining, refId })); } catch { /* ignore */ }
  }, [mode, running, remaining, refId, storeKey]);

  const refreshPet = useCallback(() => { apiGet('/api/pet').then(setPet).catch(() => {}); }, []);

  const complete = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const finishedMode = mode;
    setRunning(false);
    endRef.current = 0;
    if (soundOn) chime();
    try {
      const mins = MODES[finishedMode].minutes;
      const r = await apiPost('/api/pet/focus', { minutes: mins, mode: finishedMode, ref: finishedMode === 'focus' ? refId : undefined });
      setPet(r.pet);
      if (finishedMode === 'focus') toast(r.message, 'success');
      else toast('休息结束，准备好就开始下一轮专注吧', 'info');
    } catch (e: any) { toast(e.message); }
    if (finishedMode === 'focus') { setMode('short'); setRemaining(MODES.short.minutes * 60); }
    else { setMode('focus'); setRemaining(MODES.focus.minutes * 60); }
    finishingRef.current = false;
  }, [mode, soundOn, refId, toast]);

  // 倒计时
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) { clearInterval(t); complete(); }
    }, 500);
    return () => clearInterval(t);
  }, [running, complete]);

  // 答对题 / 完成任务时宠物欢呼
  useEffect(() => {
    const fn = () => {
      setCheer(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
      if (cheerTimer.current) clearTimeout(cheerTimer.current);
      cheerTimer.current = setTimeout(() => setCheer(''), 4200);
    };
    window.addEventListener('pet:cheer', fn);
    return () => window.removeEventListener('pet:cheer', fn);
  }, []);

  const switchMode = (m: Mode) => {
    if (running && !window.confirm('正在计时中，切换模式会重置本次计时，确定吗？')) return;
    setMode(m); setRunning(false); endRef.current = 0; setRemaining(MODES[m].minutes * 60);
  };
  const toggle = () => {
    if (running) { setRunning(false); endRef.current = 0; }
    else { endRef.current = Date.now() + remaining * 1000; setRunning(true); }
  };
  const reset = () => { setRunning(false); endRef.current = 0; setRemaining(MODES[mode].minutes * 60); };
  const skip = async () => {
    if (mode === 'focus') {
      if (!window.confirm('跳过本次专注不会获得成长值，确定跳过吗？')) return;
      setRunning(false); endRef.current = 0; setMode('short'); setRemaining(MODES.short.minutes * 60);
    } else { setRunning(false); endRef.current = 0; setMode('focus'); setRemaining(MODES.focus.minutes * 60); }
  };
  const saveName = async () => {
    const n = nameDraft.trim();
    if (!n) { setEditing(false); return; }
    try { const p = await apiPut('/api/pet', { name: n }); setPet(p); setEditing(false); toast('名字已更新', 'success'); } catch (e: any) { toast(e.message); }
  };

  const stageIdx = pet?.stageIdx ?? 0;
  const mood = cheer ? 'happy' : (pet?.mood || 'study');
  const petName = pet?.name || '小墨';
  const refs: { id: string; label: string }[] = pet?.refs?.length ? pet.refs : REFS;
  const total = MODES[mode].minutes * 60;
  const pct = Math.max(0, Math.min(1, 1 - remaining / total));
  const R = 50; const C = 2 * Math.PI * R;
  const m = Math.floor(remaining / 60); const s = remaining % 60;

  return (
    <>
      {!open && (
        <button className={`pet-fab ${running ? 'running' : ''}`} onClick={() => { setOpen(true); refreshPet(); }} title="番茄时钟 · 陪学宠物小墨" aria-label="打开番茄时钟与陪学宠物">
          <PetAvatar stage={stageIdx} mood={mood} size={44} animate={false} />
          {running
            ? <span className="pet-fab-time">{fmtMinutes(remaining)}</span>
            : <span className="pet-fab-dot" />}
        </button>
      )}
      {open && (
        <div className="pet-panel" role="dialog" aria-label="番茄时钟与陪学宠物">
          <div className="pet-head">
            <div className="row" style={{ gap: 8, minWidth: 0 }}>
              {editing ? (
                <>
                  <input className="input pet-name-input" value={nameDraft} maxLength={10} onChange={(e) => setNameDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} autoFocus />
                  <button className="icon-btn" onClick={saveName} aria-label="保存名字"><Check size={15} /></button>
                </>
              ) : (
                <>
                  <span className="pet-name">{petName}</span>
                  <span className="badge badge-coral">{pet?.stage?.emoji} {pet?.stage?.name || '墨滴初醒'}</span>
                  <button className="icon-btn" onClick={() => setEditing(true)} title="给宠物改名" aria-label="改名"><Pencil size={13} /></button>
                </>
              )}
            </div>
            <div className="row" style={{ gap: 2 }}>
              <button className="icon-btn" onClick={() => setSoundOn((v) => !v)} title={soundOn ? '关闭提示音' : '开启提示音'} aria-label="提示音开关">{soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
              <button className="icon-btn" onClick={() => setOpen(false)} title="收起" aria-label="收起"><X size={17} /></button>
            </div>
          </div>

          <div className="pet-stage-row">
            <div className="pet-stage-avatar"><PetAvatar stage={stageIdx} mood={mood} size={92} /></div>
            <div className="pet-speech">
              <div className="pet-bubble">{cheer || pet?.line || '今天也一起加油吧～'}</div>
              <div className="pet-xp-row">
                <span className="tiny muted">成长值 {pet?.xp ?? 0}{pet?.nextStage ? ` / ${pet.nextStage.minXp}` : '（已满级）'}</span>
                <span className="tiny strong" style={{ color: 'var(--coral-dark)' }}>Lv.{pet?.level ?? 1}</span>
              </div>
              <div className="mt-1"><div className="bar" style={{ height: 6 }}><div className="bar-fill" style={{ width: `${Math.round((pet?.progress || 0) * 100)}%`, background: 'linear-gradient(90deg,#d9584a,#9e2a1e)' }} /></div></div>
              {pet?.nextStage && <div className="tiny muted" style={{ marginTop: 4 }}>再专注 {pet.xpToNext} 分钟，进化为「{pet.nextStage.name}」</div>}
            </div>
          </div>

          <div className="pet-timer-card">
            <div className="pet-modes">
              {(Object.keys(MODES) as Mode[]).map((k) => (
                <button key={k} className={`pet-mode ${mode === k ? 'active' : ''}`} onClick={() => switchMode(k)}>
                  {MODES[k].label} {MODES[k].minutes}′
                </button>
              ))}
            </div>
            <div className="pet-kp-row">
              <span className="tiny muted">本次专注关联</span>
              <select className="input pet-kp-select" value={refId} onChange={(e) => setRefId(e.target.value)} aria-label="专注关联的学习板块">
                {refs.map((r) => <option key={r.id} value={r.id}>{r.id ? r.label : '不关联（自由专注）'}</option>)}
              </select>
            </div>
            <div className="pet-timer-body">
              <div className="pet-ring">
                <svg width="118" height="118" viewBox="0 0 118 118">
                  <circle cx="59" cy="59" r={R} fill="none" stroke="#ece3cf" strokeWidth="9" />
                  <circle cx="59" cy="59" r={R} fill="none" stroke={MODES[mode].color} strokeWidth="9" strokeLinecap="round"
                    strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 59 59)" style={{ transition: 'stroke-dashoffset .5s linear' }} />
                </svg>
                <div className="pet-time">
                  <div className="pet-time-num">{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</div>
                  <div className="tiny muted">{running ? (mode === 'focus' ? '专注中…' : '休息中…') : '准备开始'}</div>
                </div>
              </div>
              <div className="pet-controls">
                <button className={`btn ${running ? 'btn-ghost' : 'btn-primary'} btn-sm`} onClick={toggle} style={{ minWidth: 84, justifyContent: 'center' }}>
                  {running ? <><Pause size={14} /> 暂停</> : <><Play size={14} /> 开始</>}
                </button>
                <div className="row" style={{ gap: 6 }}>
                  <button className="btn btn-ghost btn-sm" onClick={reset} title="重置"><RotateCcw size={14} /> 重置</button>
                  <button className="btn btn-ghost btn-sm" onClick={skip} title="跳过当前阶段"><SkipForward size={14} /> 跳过</button>
                </div>
              </div>
            </div>
            <div className="pet-foot">
              <span><Timer size={12} style={{ verticalAlign: -2 }} /> 今日专注 {pet?.todaySessions ?? 0} 次 · {pet?.todayMinutes ?? 0} 分钟</span>
              <span>每专注 1 分钟，{petName} +1 成长值</span>
            </div>
            {pet?.todayRefFocus?.length > 0 && (
              <div className="pet-kp-today tiny muted">
                今日已记入：
                {pet.todayRefFocus.map((x: any) => <span key={x.ref} className="chip tiny">{x.label.split(' · ')[0]} {x.minutes}′</span>)}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
