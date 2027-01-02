'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, ExternalLink, Home, LockKeyhole, Music, RotateCcw, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { CITY_URL, COLLECTION_URL, buildFigure, buildSyncUrl, attachFigure, createOrReuseCompletion, resolveLaunch, type FigurePayload, type LaunchPayload, type SyncPayload } from '../lib/cityIntegration';

type Screen = 'intro' | 'home' | 'map' | 'act' | 'lights' | 'result';
type QA = { q: string; a: string[]; correct: number; why: string };
type LocalGachaResult = {
  playerKey: string;
  figureId: string;
  figureIndex: number;
  duplicateCount: number;
  drawnAt: string;
  art: string;
  payload: FigurePayload;
};
type LocalCollection = Record<string, { figure: FigurePayload; duplicateCount: number; art: string }>;
const topics = ['背景', '問題', '解決', '情感', '結尾'];
const actData = [
  { title: '寒冬裡的家庭背景', sub: '四姐妹一家與父親從軍未歸', image: '/assets/art/scene-01-background.png', clues: ['馬區夫人和四姐妹一起生活。', '父親因戰爭從軍，無法陪家人過耶誕節。', '家中生活不富裕，姐妹們帶著思念與等待。', '這些背景成為後面情節的起點。'], qa: { q: '父親從軍未歸，最可能讓一家人產生什麼感受？', a: ['思念與牽掛', '興奮地旅行', '完全不在意', '害怕收到禮物'], correct: 0, why: '父親不在家，家人因此在耶誕前夕帶著思念與等待。' } },
  { title: '沒有禮物的耶誕節', sub: '抱怨、委屈與失望', image: '/assets/art/scene-02-no-gifts.png', clues: ['今年沒有錢買耶誕禮物。', '姐妹們說出自己的失望與委屈。', '生活困苦使她們不能像有錢人家過節。', '節日將近，家中氣氛反而低落。'], qa: { q: '姐妹們抱怨沒有禮物，主要是因為她們感到什麼？', a: ['失望又委屈', '想離家出走', '開心不用整理', '害怕母親回家'], correct: 0, why: '沒有禮物造成的失望與委屈，是故事問題的起點。' } },
  { title: '喬的提醒與姐妹們的轉念', sub: '從抱怨走向體諒', image: '/assets/art/scene-03-turning-point.png', clues: ['喬替父親辯護，提醒大家想想父親的辛勞。', '姐妹們不再只在意自己沒有禮物。', '她們開始理解貧窮不等於沒有幸福。', '抱怨與失望逐漸轉成體諒與感謝。'], qa: { q: '喬的提醒為什麼能讓姐妹們改變想法？', a: ['讓大家想到父親的辛勞與愛', '答應送每人禮物', '宣布父親立刻回家', '責備大家不能過節'], correct: 0, why: '喬讓姐妹們從沒有禮物，想到父親從軍的辛苦與愛。' } },
  { title: '給母親的耶誕驚喜', sub: '姐妹們用行動表達關心', image: '/assets/art/scene-04-gifts.png', clues: ['姐妹們準備送給母親的禮物。', '她們一起整理家中，期待母親回家。', '各種細小動作都表現真誠的關心。', '家庭氣氛從抱怨轉為溫暖。'], qa: { q: '姐妹們準備禮物給母親，最能看出她們怎樣的心意？', a: ['體貼並且願意付出', '只想換取昂貴禮物', '不想和母親說話', '只是模仿別人過節'], correct: 0, why: '她們把對母親的關心化成準備、整理與等待等行動。' } },
  { title: '父親的信與溫暖晚安曲', sub: '情感轉折與文章結尾', image: '/assets/art/scene-05-letter-song.png', clues: ['父親的信表達對家人的想念與體貼。', '姐妹們不再抱怨，開始珍惜家人的愛。', '晚安曲營造溫暖安詳的氣氛。', '故事說明家人相愛就是幸福。'], qa: { q: '晚安曲在結尾最主要的作用是什麼？', a: ['營造溫馨氣氛並收束主旨', '增加新的衝突', '介紹戰爭細節', '說明禮物價格'], correct: 0, why: '晚安曲讓故事在溫暖幸福中收束，也呼應家人相愛的主旨。' } },
];
const lightData: QA[] = [
  { q: '故事中的家庭溫暖主要來自什麼？', a: ['昂貴禮物', '家人彼此關心', '華麗房子', '遠方旅行'], correct: 1, why: '文章重點是家人彼此關心與體諒。' },
  { q: '哪一項代表姐妹們共同迎接耶誕節？', a: ['互相抱怨', '各自離開', '準備給母親的心意', '等待別人送禮'], correct: 2, why: '姐妹們把心意化成送給母親的禮物。' },
  { q: '喬的提醒讓姐妹們產生哪個改變？', a: ['更在意價格', '開始體諒父親', '決定不過節', '責怪母親'], correct: 1, why: '喬引導大家想起父親從軍的辛勞。' },
  { q: '父親的信帶來什麼情感？', a: ['冷漠', '緊張', '體貼與安慰', '恐懼'], correct: 2, why: '信件讓家人感受到遠方父親的愛。' },
  { q: '晚安曲營造出怎樣的氣氛？', a: ['溫馨安詳', '吵鬧混亂', '悲傷絕望', '緊張急促'], correct: 0, why: '晚安曲讓結尾充滿溫暖。' },
  { q: '故事開頭姐妹們的主要心情是什麼？', a: ['失望與抱怨', '驚喜與滿足', '驕傲與炫耀', '害怕與逃跑'], correct: 0, why: '沒有禮物造成失望與抱怨。' },
  { q: '姐妹們的轉念表示她們學會了什麼？', a: ['只看外表', '理解與感謝', '逃避問題', '追求比較'], correct: 1, why: '她們開始體諒家人並感謝擁有的愛。' },
  { q: '文章如何表現對母親的關心？', a: ['準備禮物、整理家中並迎接她', '只在口頭抱怨', '拒絕回家', '要求父親寄錢'], correct: 0, why: '關心透過具體行動呈現。' },
  { q: '全文想告訴我們，幸福和什麼最有關？', a: ['物質多寡', '家人相愛與體諒', '房子大小', '禮物價格'], correct: 1, why: '文章主旨是家人相愛即使貧窮也能幸福。' },
  { q: '下列哪個順序最符合故事發展？', a: ['抱怨→背景→信件→禮物', '背景→抱怨→轉念→驚喜與溫暖', '信件→戰爭→抱怨→離家', '禮物→背景→晚安曲→抱怨'], correct: 1, why: '五幕依序呈現背景、問題、轉念、行動與溫暖結尾。' },
];
const figures = [
  { id: 1, name: '梅格', role: '溫柔的大姊', personality: '體貼穩重', talent: '願意照顧家人', art: '/assets/art/gacha/gacha-meg-intro.png' },
  { id: 2, name: '喬', role: '勇敢的二姊', personality: '直率有想法', talent: '能換個角度思考', art: '/assets/art/gacha/gacha-jo-intro.png' },
  { id: 3, name: '貝絲', role: '安靜的三妹', personality: '溫柔善良', talent: '用音樂傳達感情', art: '/assets/art/gacha/gacha-beth-intro.png' },
  { id: 4, name: '艾美', role: '活潑的么妹', personality: '天真有創意', talent: '欣賞生活中的美', art: '/assets/art/gacha/gacha-amy-intro.png' },
  { id: 5, name: '馬區夫人', role: '四姐妹的母親', personality: '慈愛堅強', talent: '給家人安定支持', art: '/assets/art/gacha/gacha-marmae-intro.png' },
];
const lightProps = [
  { src: '/assets/art/light-prop-stockings.png', alt: '手作耶誕襪', label: '手作耶誕襪' },
  { src: '/assets/art/light-prop-garland.png', alt: '常青與冬青花環串飾', label: '常青花環串飾' },
  { src: '/assets/art/light-prop-wreath.png', alt: '冬青耶誕花圈', label: '冬青耶誕花圈' },
  { src: '/assets/art/light-prop-letter.png', alt: '父親寄來的信', label: '父親的信' },
  { src: '/assets/art/light-prop-music-book.png', alt: '晚安曲樂譜', label: '晚安曲樂譜' },
];
const lightCharacters = [
  { src: '/assets/art/light-character-meg.png', alt: '梅格', label: '梅格' },
  { src: '/assets/art/light-character-jo.png', alt: '喬', label: '喬' },
  { src: '/assets/art/light-character-beth.png', alt: '貝絲', label: '貝絲' },
  { src: '/assets/art/light-character-amy.png', alt: '艾美', label: '艾美' },
  { src: '/assets/art/light-character-marmae.png', alt: '馬區夫人', label: '馬區夫人' },
];
const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - .5);
const soundFiles = {
  correct: '/sound/correct.mp3',
  wrong: '/sound/wrong.mp3',
  clue: '/sound/clue-bell.mp3',
  sparkle: '/sound/sparkle.mp3',
  appear: '/sound/appear.mp3',
  complete: '/sound/complete.mp3',
  click: '/sound/click.mp3',
} as const;
const musicTracks: Record<string, string> = {
  intro: '/sound/Snow_on_the_Threshold.mp3',
  home: '/sound/A_Seat_By_the_Fire.mp3',
  map: '/sound/The_Geometry_of_Thought.mp3',
  'act-0': '/sound/For_the_Absent_Seat.mp3',
  'act-1': '/sound/The_Unlit_Hearth.mp3',
  'act-2': '/sound/Afternoons_in_the_Stacks.mp3',
  'act-3': '/sound/Ribbons_on_the_Hearth.mp3',
  'act-4': '/sound/Letters_By_The_Fire.mp3',
  lights: '/sound/The_Year_s_Final_Light.mp3',
  result: '/sound/The_Hearth_Before_Morning.mp3',
};
const localPlayerKey = (launch: LaunchPayload | null, playerName: string) => launch?.playerId ? `city:${launch.playerId}` : `local:${playerName.trim().toLowerCase()}`;
const localGachaKey = (playerKey: string, runId: string) => `little-women:gacha:v1:${encodeURIComponent(playerKey)}:${encodeURIComponent(runId)}`;
const localCollectionKey = (playerKey: string) => `little-women:collection:v1:${encodeURIComponent(playerKey)}`;

export default function Page() {
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<Screen>('intro');
  const [name, setName] = useState('');
  const [launch, setLaunch] = useState<LaunchPayload | null>(null);
  const [sound, setSound] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [done, setDone] = useState<boolean[]>([false, false, false, false, false]);
  const [act, setAct] = useState(0);
  const [clues, setClues] = useState(0);
  const [choiceOrder, setChoiceOrder] = useState<string[]>([]);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [lightsIndex, setLightsIndex] = useState(0);
  const [litStage, setLitStage] = useState(0);
  const [lightsScore, setLightsScore] = useState(0);
  const [lightOrder, setLightOrder] = useState<string[]>([]);
  const [examDone, setExamDone] = useState(false);
  const [misses, setMisses] = useState(0);
  const [settlement, setSettlement] = useState<SyncPayload | null>(null);
  const [gachaResult, setGachaResult] = useState<LocalGachaResult | null>(null);
  const [gachaSpinning, setGachaSpinning] = useState(false);
  const [localCollection, setLocalCollection] = useState<LocalCollection>({});
  const [runId, setRunId] = useState('');
  const cityMode = !!launch;
  const completed = done.filter(Boolean).length;
  const current = actData[act];
  const currentQA = current.qa;
  const currentLight = lightData[lightsIndex];
  const playSound = (name: keyof typeof soundFiles) => {
    if (!sound || typeof window === 'undefined') return;
    const audio = new Audio(soundFiles[name]);
    audio.volume = name === 'wrong' ? 0.42 : 0.58;
    void audio.play().catch(() => {});
  };
  const toggleMusic = () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    const audio = musicRef.current;
    if (next) void audio?.play().catch(() => {});
    else audio?.pause();
  };
  const enableIntroAudio = () => {
    setMusicEnabled(true);
    const audio = musicRef.current;
    if (audio) void audio.play().catch(() => {});
    const video = introVideoRef.current;
    if (video) {
      video.muted = false;
      void video.play().catch(() => {});
    }
  };

  useEffect(() => {
    const l = resolveLaunch(window.location.hash, window.sessionStorage);
    if (l) { setLaunch(l); setName(l.playerName); }
    else setName(window.localStorage.getItem('little-women-name') || '');
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined' || !name.trim()) return;
    const playerKey = localPlayerKey(launch, name);
    try {
      const savedCollection = JSON.parse(window.localStorage.getItem(localCollectionKey(playerKey)) || '{}') as LocalCollection;
      setLocalCollection(savedCollection && typeof savedCollection === 'object' ? savedCollection : {});
    } catch {
      setLocalCollection({});
    }
  }, [hydrated, launch, name]);
  useEffect(() => {
    const audio = musicRef.current;
    if (!audio || typeof window === 'undefined') return;
    const track = screen === 'act' ? musicTracks['act-' + act] : musicTracks[screen];
    if (!track) return;
    const nextSrc = new URL(track, window.location.href).href;
    audio.loop = true;
    audio.volume = 0.24;
    if (audio.src !== nextSrc) {
      audio.src = track;
      audio.load();
    }
    if (musicEnabled) void audio.play().catch(() => {});
    else audio.pause();
  }, [screen, act, musicEnabled]);
  useEffect(() => { if (screen === 'act') { setClues(0); setMessage(null); setChoiceOrder(shuffle(currentQA.a)); } }, [screen, act, currentQA]);
  useEffect(() => { if (screen === 'lights') { setMessage(null); setLightOrder(shuffle(currentLight.a)); } }, [screen, lightsIndex, currentLight]);

  const restart = () => {
    if (!window.confirm('確定要重新開始嗎？目前的本機遊戲進度會被清除。')) return;
    window.localStorage.removeItem('little-women-name'); setName(''); setRunId(''); setGachaResult(null); setDone([false, false, false, false, false]); setExamDone(false); setLightsIndex(0); setLitStage(0); setLightsScore(0); setSettlement(null); setScreen('home');
  };
  const chooseAct = (index: number) => { if (index > 0 && !done[index - 1]) return; playSound('click'); setAct(index); setScreen('act'); };
  const answerAct = (value: string) => {
    if (message) return;
    const ok = value === currentQA.a[currentQA.correct];
    if (ok) { playSound('correct'); setMessage({ good: true, text: currentQA.why }); window.setTimeout(() => { setDone(prev => prev.map((v, i) => i === act ? true : v)); setScreen('map'); }, 700); }
    else { playSound('wrong'); setMisses(v => v + 1); setMessage({ good: false, text: '請回到主圖中的課文證據，再選一次；答對後才能繼續。' }); }
  };
  const spinGacha = () => {
    if (screen !== 'result' || gachaResult || gachaSpinning || !name.trim() || !runId || typeof window === 'undefined') return;
    const playerKey = localPlayerKey(launch, name);
    const saved = window.localStorage.getItem(localGachaKey(playerKey, runId));
    if (saved) {
      try { setGachaResult(JSON.parse(saved) as LocalGachaResult); return; } catch { window.localStorage.removeItem(localGachaKey(playerKey, runId)); }
    }
    setGachaSpinning(true);
    playSound('appear');
    window.setTimeout(() => {
      const figureIndex = Math.floor(Math.random() * figures.length);
      const definition = figures[figureIndex];
      const payload = buildFigure(definition);
      const oldCollection = (() => {
        try { return JSON.parse(window.localStorage.getItem(localCollectionKey(playerKey)) || '{}') as LocalCollection; } catch { return {}; }
      })();
      const duplicateCount = (oldCollection[payload.figureId]?.duplicateCount || 0) + 1;
      const result: LocalGachaResult = { playerKey, figureId: payload.figureId, figureIndex, duplicateCount, drawnAt: new Date().toISOString(), art: definition.art, payload };
      const nextCollection: LocalCollection = { ...oldCollection, [payload.figureId]: { figure: payload, duplicateCount, art: definition.art } };
      window.localStorage.setItem(localGachaKey(playerKey, runId), JSON.stringify(result));
      window.localStorage.setItem(localCollectionKey(playerKey), JSON.stringify(nextCollection));
      setGachaResult(result);
      setLocalCollection(nextCollection);
      if (launch && settlement) setSettlement(attachFigure(window.sessionStorage, settlement, payload));
      setGachaSpinning(false);
      playSound('complete');
    }, 1150);
  };
  const finish = (score: number) => {
    playSound('complete');
    const finalScore = Math.min(100, completed * 14 + (examDone ? 20 : 0) + score * 3 + Math.max(0, 10 - misses * 2));
    if (launch) {
      const base = createOrReuseCompletion(window.sessionStorage, launch, finalScore);
      setSettlement(base);
    }
    setScreen('result');
  };
  const startGame = () => {
    if (!name.trim()) return;
    if (!cityMode) window.localStorage.setItem('little-women-name', name.trim());
    const nextRunId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    setRunId(nextRunId);
    setGachaResult(null);
    setScreen('map');
  };
  const answerLight = (value: string) => {
    if (message) return;
    const ok = value === currentLight.a[currentLight.correct];
    if (ok) {
      const score = lightsScore + 1; const nextStage = lightsIndex + 1; setLightsScore(score); setLitStage(nextStage); playSound('correct'); playSound(nextStage > 5 ? 'appear' : 'sparkle'); setMessage({ good: true, text: currentLight.why });
      window.setTimeout(() => { setMessage(null); if (lightsIndex === lightData.length - 1) finish(score); else setLightsIndex(v => v + 1); }, 900);
    } else { playSound('wrong'); setMisses(v => v + 1); setMessage({ good: false, text: '再想想課文中的人物行動與情緒轉折，答對後才能點亮下一處。' }); }
  };
  const header = <header className="topbar"><button className="brand" onClick={() => setScreen('home')}><span className="brand-mark">❄</span><span><strong>小婦人的耶誕節・馬區家暖心屋</strong><small>康軒六年級｜閱讀理解與情感推論</small></span></button><div className="top-actions"><button className="icon-btn" onClick={toggleMusic}>{musicEnabled ? <Music size={16} /> : <VolumeX size={16} />}<span className="top-label">音樂</span></button><button className="icon-btn" onClick={() => setSound(!sound)}>{sound ? <Volume2 size={16} /> : <VolumeX size={16} />}<span className="top-label">音效</span></button><button className="ghost-btn" onClick={restart}><RotateCcw size={14} />重新開始</button></div></header>;
  const home = <section className="home-screen home-layout"><div className="home-intro"><p className="eyebrow">六年級閱讀理解 × 情感與人物推論</p><h1>沒有昂貴禮物，<br /><em>也能擁有溫暖的耶誕節嗎？</em></h1><p className="hero-text">走進馬區家的耶誕前夕，陪伴四姐妹從失望與抱怨，逐步理解關懷、體諒與家人的愛。</p><div className="home-collection"><div><span>居民收藏館</span><strong>{Object.keys(localCollection).length}/{figures.length}</strong></div><small>完成遊戲後，課文角色將同步到拾光學城收藏館</small></div><div className="city-actions"><a className="secondary-btn" href={CITY_URL} target="_blank" rel="noreferrer">回到拾光學城 <ExternalLink size={15} /></a><a className="secondary-btn" href={COLLECTION_URL} target="_blank" rel="noreferrer">公仔收藏館 <ExternalLink size={15} /></a></div><div className="home-stats">{[[5,'故事任務'],[20,'閱讀情報'],[5,'總考驗'],[10,'點燈挑戰']].map(([v,l]) => <div key={String(l)}><strong>{v}</strong><span>{l}</span></div>)}</div></div><div className="home-card"><div className="home-card-art"><img src="/assets/art/scene-lights-room.png" alt="馬區家的冬日客廳" /><div className="home-art-caption"><span>耶誕故事場景</span><strong>馬區家的冬日客廳</strong></div></div><div className="home-card-info"><div><span>家庭成員</span><strong>母親與四姐妹</strong></div><div><span>閱讀任務</span><strong>5 幕</strong></div><div><span>最終挑戰</span><strong>點亮 10 盞燈</strong></div></div><div className="player-panel"><label htmlFor="player">玩家姓名</label><input id="player" value={name} readOnly={cityMode} onChange={e => setName(e.target.value)} placeholder="請輸入姓名" /><p className="launch-status">{cityMode ? '拾光學城玩家：' + name : '單機模式：姓名與進度只會儲存在這台裝置。'}</p><button className="primary-btn full-btn" disabled={!name.trim()} onClick={startGame}>進入馬區家暖心屋 <ChevronRight /></button></div></div></section>;
  const map = <section><div className="section-head"><div><p className="eyebrow">耶誕閱讀地圖</p><h2>馬區家的暖心屋</h2><p>五份禮物依序打開，完成背景、問題、解決、情感與結尾。</p></div><div className="progress-pill"><span>{completed}/5</span> 幕完成</div></div><div className="map-layout"><div className="mission-list">{actData.map((item, i) => <button className={'mission-card ' + (done[i] ? 'done' : '')} disabled={i > 0 && !done[i - 1]} onClick={() => chooseAct(i)} key={item.title}><span className={'mission-num ' + ['red','gold','orange','blue','red'][i]}>{done[i] ? <Check /> : i + 1}</span><span className={'mission-gift gift-' + i} /><span><b>第{i + 1}幕｜{item.title}</b><small>{done[i] ? '已完成，故事細節已解鎖' : i > 0 && !done[i - 1] ? '完成前一幕後解鎖' : item.sub}</small></span><ChevronRight /></button>)}<button className="final-unlock" disabled={completed < 5} onClick={() => { setLightsIndex(0); setLitStage(0); setLightsScore(0); setScreen('lights'); }}><Trophy /><span><b>總考驗</b><small>{completed < 5 ? '完成五幕後解鎖' : '開始點亮耶誕夜'}</small></span><ChevronRight /></button></div><div className="mind-card story-map-card"><div className="card-kicker">故事心智圖<span>{completed}/5</span></div><div className="story-map"><svg className="mindmap-branches" viewBox="0 0 1000 800" preserveAspectRatio="none" aria-hidden="true"><path className={'mind-branch branch-0 ' + (done[0] ? 'open' : 'locked')} d="M570 300 C660 245 735 180 820 140" /><path className={'mind-branch branch-1 ' + (done[1] ? 'open' : 'locked')} d="M580 350 C690 350 765 335 850 330" /><path className={'mind-branch branch-2 ' + (done[2] ? 'open' : 'locked')} d="M500 405 C500 480 500 555 500 635" /><path className={'mind-branch branch-3 ' + (done[3] ? 'open' : 'locked')} d="M430 350 C330 350 260 350 180 350" /><path className={'mind-branch branch-4 ' + (done[4] ? 'open' : 'locked')} d="M430 300 C340 245 265 180 180 140" /></svg><div className="mind-root story-center"><strong>小婦人的<br />耶誕節</strong><small>馬區家的故事</small></div>{actData.map((item, i) => <div className={'mind-node node-' + i + (done[i] ? ' open' : '')} key={item.title}><span className="mind-node-icon">{done[i] ? '✦' : <LockKeyhole size={16} />}</span><b>{topics[i]}</b><p>{done[i] ? item.sub : '完成這一幕後解鎖'}</p>{done[i] && <div className="mind-node-branches">{item.clues.map(c => <span key={c}>{c}</span>)}</div>}</div>)}</div></div></div></section>;
  const actScreen = <section><button className="back-link" onClick={() => setScreen('map')}><ArrowLeft size={14} />返回閱讀地圖</button><div className="mission-hero"><div className="mission-copy"><p className="eyebrow">第 {act + 1} 幕閱讀任務</p><h2>{current.title}</h2><p>{current.sub}</p></div><div className="mission-art"><img src={current.image} alt={current.title} /><div className={'clue-hotspots act-hotspots-' + act}>{current.clues.map((c, i) => <div className={'clue-hotspot clue-hotspot-' + i} key={c}><button className="snowflake-btn" disabled={i !== clues} onClick={() => { if (i === clues) { playSound('clue'); setClues(v => v + 1); } }} aria-label={'第' + (i + 1) + '個關鍵情報'}>{i < clues ? '✦' : i === clues ? '❄' : '·'}</button>{i < clues && <div className="clue-popover"><b>關鍵情報 {i + 1}</b><p>{c}</p></div>}</div>)}</div></div></div>{clues < 4 ? <div className="clue-note"><b>依序點開主圖中的雪花</b><p>還有 {4 - clues} 個關鍵情報等待發現。</p></div> : <div className="question-card"><div className="question-meta"><span>閱讀推理題</span><span>答對後完成本幕</span></div><h3>{currentQA.q}</h3><div className="options">{choiceOrder.map((value, i) => <button className="option" disabled={!!message} onClick={() => answerAct(value)} key={value}><span>{String.fromCharCode(65 + i)}</span>{value}</button>)}</div>{message && <div className={'feedback ' + (message.good ? 'good' : 'bad')}><p>{message.text}</p></div>}{message && !message.good && <button className="retry-btn" onClick={() => setMessage(null)}>重新作答</button>}</div>}</section>;
  const lightsScreen = <section><button className="back-link" onClick={() => setScreen('map')}><ArrowLeft size={14} />返回閱讀地圖</button><div className="section-head"><div><p className="eyebrow">課文複習小遊戲</p><h2>點亮耶誕夜</h2><p>答對十題，讓馬區家的客廳逐步恢復溫暖氣氛。</p></div><div className="light-score"><span>{lightsScore}/10</span> 盞燈</div></div><div className="lights-layout"><div className={'warm-room stage-' + litStage}><img className="room-art" src="/assets/art/scene-lights-room.png" alt="馬區家的耶誕客廳" /><div className="room-snow lit">❄　✦　❄</div><div className="room-props">{lightProps.map((prop, i) => <div className={'room-prop prop-' + i + (litStage > i ? ' visible' : '')} key={prop.src}><img src={prop.src} alt={prop.alt} /><span>{prop.label}</span></div>)}</div><div className="room-characters">{lightCharacters.map((character, i) => <div className={'room-character character-' + i + (litStage > i + 4 ? ' visible' : '')} key={character.src}><img src={character.src} alt={character.alt} /><span>{character.label}</span></div>)}</div><div className="room-family">答對問題，讓家裡重新亮起來</div></div><div className="question-card"><div className="question-meta"><span>第 {lightsIndex + 1} 題</span><span>點燈挑戰</span></div><h3>{currentLight.q}</h3><div className="options">{lightOrder.map((v, i) => <button className="option" disabled={!!message} onClick={() => answerLight(v)} key={v}><span>{String.fromCharCode(65 + i)}</span>{v}</button>)}</div>{message && <div className={'feedback ' + (message.good ? 'good' : 'bad')}><p>{message.text}</p></div>}{message && !message.good && <button className="retry-btn" onClick={() => setMessage(null)}>重新作答</button>}</div></div></section>;
  const gachaPanel = <div className="gacha-panel"><div className="gacha-panel-head"><div><p className="eyebrow">完成獎勵</p><h3>驚喜扭蛋</h3><p>恭喜完成全部閱讀任務！每位玩家在本次過關後只能扭一次。</p></div></div>{!gachaResult ? <div className="gacha-machine-wrap"><div className={'gacha-machine ' + (gachaSpinning ? 'spinning' : '')}><img className="gacha-machine-art" src="/assets/art/gacha/surprise-gacha-machine.png" alt="耶誕驚喜扭蛋機" /></div><button className="primary-btn gacha-spin-btn" disabled={gachaSpinning} onClick={spinGacha}><Sparkles size={16} />{gachaSpinning ? '扭蛋轉動中…' : '扭出本次耶誕公仔'}</button><small className="gacha-once-note">扭蛋結果會保存在這台裝置，不能重新抽取。</small></div> : <div className="gacha-reveal"><div className="gacha-figure-stage"><div className="gacha-burst">✦　❄　✦</div><img src={gachaResult.art} alt={gachaResult.payload.name + '公仔介紹圖'} /></div><div className="gacha-intro"><span className="gacha-reveal-label">本次扭出</span><h4>{gachaResult.payload.name}</h4><strong>{figures[gachaResult.figureIndex].role}</strong><p>{gachaResult.payload.description}</p><div className="gacha-duplicate">已加入本機角色收藏{gachaResult.duplicateCount > 1 ? '（重複公仔）' : ''}</div><small>已完成一次扭蛋，本次過關不再重抽。</small></div></div>}</div>;
  const result = <section className="result-screen"><div className="certificate-wrap"><div className="certificate"><img className="certificate-emblem" src="/assets/art/certificate-emblem.png" alt="耶誕閱讀徽章" /><div className="cert-top">馬區家暖心屋・完成證書</div><h2>小婦人的耶誕節</h2><h3>{name}</h3><p>你讀懂了沒有昂貴禮物，卻充滿關懷的耶誕故事。</p><div className="cert-score">完成分數 {Math.min(100, completed * 14 + (examDone ? 20 : 0) + lightsScore * 3 + Math.max(0, 10 - misses * 2))}</div><div className="cert-rank">暖心閱讀理解家</div><div className="badges"><span>情節整理</span><span>人物推論</span><span>情感理解</span><span>結構摘要</span></div><footer>家人的愛就是最溫暖的耶誕禮物。</footer></div>{gachaPanel}<div className="result-actions"><a className="primary-btn" href={settlement && launch ? buildSyncUrl(launch.cityReturnUrl, settlement) : CITY_URL}>帶著學習紀錄回到拾光學城 <ExternalLink size={15} /></a><button className="secondary-btn" onClick={() => setScreen('home')}><Home size={15} />回到首頁</button></div></div></section>;
  if (!hydrated) return <main className="site-shell intro-mode"><div className="content" /></main>;
  return <main className={'site-shell ' + (screen === 'intro' ? 'intro-mode' : '')}><audio ref={musicRef} preload="auto" aria-hidden="true" />{screen !== 'intro' && header}<div className="content">{screen === 'intro' && <section className="intro-video-screen"><div className="intro-video-frame"><video ref={introVideoRef} className="intro-video" autoPlay muted playsInline preload="auto" poster="/assets/video/intro-01-snowy-march-house.png" onEnded={() => setScreen('home')}><source src="/assets/video/intro-little-women-caption-up10.webm" type="video/webm" /></video><button className="intro-audio-btn" onClick={enableIntroAudio} aria-label="開啟片頭聲音">{musicEnabled ? '♫ 片頭聲音播放中' : '♫ 開啟片頭聲音'}</button></div></section>}{screen === 'home' && home}{screen === 'map' && map}{screen === 'act' && actScreen}{screen === 'lights' && lightsScreen}{screen === 'result' && result}</div></main>;
}










