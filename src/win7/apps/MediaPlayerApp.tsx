import React, { useState, useEffect, useRef } from 'react';
import { WinWindow } from '../types';
import { WIN7_ICONS, WIN7_SOUNDS } from '../assets';
import { Win7Window } from '../Win7Window';
import { useOS } from '../OSContext';

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  size: string;
  rating: number;
  durationSec: number;
  kind: 'video' | 'audio';
  audioUrl?: string;
}

const TRACKS: Track[] = [
  {
    id: 'camera2014',
    title: 'MOV_20140819.MP4',
    artist: '本地视频 (MP4)',
    album: '家庭视频录像 (2014)',
    genre: '家庭视频',
    size: '42.6 MB',
    rating: 5,
    durationSec: 94,
    kind: 'video',
  },
  {
    id: 'win7_logon',
    title: 'Windows 7 启动音效.wav',
    artist: 'Microsoft Windows 7',
    album: 'Windows 7 系统声音',
    genre: '系统音效',
    size: '684 KB',
    rating: 4,
    durationSec: 4,
    kind: 'audio',
    audioUrl: WIN7_SOUNDS.logon,
  },
  {
    id: 'win7_notify',
    title: 'Windows 通知音.wav',
    artist: 'Microsoft Windows 7',
    album: 'Windows 7 系统声音',
    genre: '系统音效',
    size: '215 KB',
    rating: 4,
    durationSec: 3,
    kind: 'audio',
    audioUrl: WIN7_SOUNDS.notify,
  },
  {
    id: 'win7_startup',
    title: 'Windows 7 欢迎音效.wav',
    artist: 'Microsoft Windows 7',
    album: 'Windows 7 系统声音',
    genre: '系统音效',
    size: '712 KB',
    rating: 5,
    durationSec: 4,
    kind: 'audio',
    audioUrl: WIN7_SOUNDS.startup,
  },
];

type WmpMode = 'nowplaying' | 'library';
type LibraryCat = 'videos' | 'music' | 'playlists' | 'pictures';
type RightPaneTab = 'play' | 'burn' | 'sync';
type VizMode = 'bars' | 'alchemy' | 'album';

export const MediaPlayerApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { activeWindowId, settings, openContextMenu, notify, toggleMaximizeWindow } = useOS();
  const initialTrack = (win.payload?.trackId as string) || 'camera2014';
  const [mode, setMode] = useState<WmpMode>(win.payload?.trackId ? 'nowplaying' : 'library');
  const [activeId, setActiveId] = useState(initialTrack);
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [vol, setVol] = useState(75);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [showListInNP, setShowListInNP] = useState(false);
  const [vizMode, setVizMode] = useState<VizMode>('bars');
  const [libCat, setLibCat] = useState<LibraryCat>('videos');
  const [rightTab, setRightTab] = useState<RightPaneTab>('play');
  const [libSearch, setLibSearch] = useState('');
  const [hoverSwitch, setHoverSwitch] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const track = TRACKS.find(t => t.id === activeId) || TRACKS[0];

  useEffect(() => {
    if (win.payload?.trackId) {
      setActiveId(win.payload.trackId);
      setElapsed(0);
      setPlaying(true);
      setMode('nowplaying');
    }
  }, [win.payload?.trackId]);

  useEffect(()=>{
    if(!track.audioUrl)return
    const audio=new Audio(track.audioUrl)
    audioRef.current=audio
    return ()=>{audio.pause();audioRef.current=null}
  },[track.id])
  useEffect(()=>{
    const audio=audioRef.current
    if(!audio)return
    audio.muted=muted||settings.muted
    audio.volume=Math.min(1,vol*settings.volume/10000)
  },[track.id,muted,vol,settings.muted,settings.volume])
  useEffect(()=>{
    const audio=audioRef.current
    if (playing) audio?.play().catch(()=>{}); else audio?.pause();
  },[track.id,playing]);
  useEffect(()=>{
    if(!playing)return;
    const audio=audioRef.current;
    const timer=window.setInterval(()=>{
      const time=audio&&!audio.paused?Math.floor(audio.currentTime):elapsed+1
      if(audio?.ended||time>=track.durationSec){
        if(repeat){setElapsed(0);if(audio){audio.currentTime=0;audio.play().catch(()=>{})}}
        else playNext()
      }else setElapsed(time)
    },1000)
    return ()=>window.clearInterval(timer)
  },[track.id,playing,elapsed,repeat,shuffle])
  function seekTo(value:number){
    const next=Math.max(0,Math.min(track.durationSec,value))
    if(audioRef.current)audioRef.current.currentTime=next
    setElapsed(next)
  }
  useEffect(()=>{
    if(activeWindowId!==win.id||win.isMinimized)return
    const keyboard=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||(e.target as HTMLElement).closest('input,textarea,[contenteditable=true]')||document.querySelector('.fd-cover'))return
      const key=e.key.toLowerCase()
      if(key===" "||(e.ctrlKey&&key==="p"))setPlaying(v=>!v)
      else if(e.ctrlKey&&key==="s"){setPlaying(false);seekTo(0)}
      else if(e.ctrlKey&&key==="f")playNext()
      else if(e.ctrlKey&&key==="b")playPrev()
      else if(key==="arrowleft"||key==="arrowright")seekTo(elapsed+(key==="arrowright"?5:-5))
      else if(key==="f8")setMuted(v=>!v)
      else if(key==="f9"||key==="f10")setVol(v=>Math.max(0,Math.min(100,v+(key==="f9"?-5:5))))
      else return
      e.preventDefault()
    }
    window.addEventListener("keydown",keyboard)
    return ()=>window.removeEventListener("keydown",keyboard)
  })
  // Real-time 2014 DV Video / Authentic WMP 12 Visualizer Canvas
  useEffect(() => {
    if (mode !== 'nowplaying') return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let frame = 0;

    let lastDraw = 0;
    const render = (ts = 0) => {
      if (win.isMinimized) {
        raf = requestAnimationFrame(render);
        return;
      }
      if (frame > 0 && !playing) return;
      if (ts - lastDraw < 42 && frame > 0) {
        raf = requestAnimationFrame(render);
        return;
      }
      lastDraw = ts;
      frame++;
      const w = c.width;
      const h = c.height;
      if (track.kind === 'video') {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#2a1e2e');
        grad.addColorStop(0.45, '#7a4538');
        grad.addColorStop(0.75, '#c9824b');
        grad.addColorStop(1, '#1d191c');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        const drift = playing ? Math.sin(frame * 0.015) * 18 : 0;
        ctx.fillStyle = 'rgba(20, 14, 18, 0.72)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.64);
        ctx.lineTo(w * 0.22 + drift, h * 0.56);
        ctx.lineTo(w * 0.24 + drift, h * 0.68);
        ctx.lineTo(w * 0.58 + drift, h * 0.6);
        ctx.lineTo(w * 0.62 + drift, h * 0.48);
        ctx.lineTo(w * 0.85 + drift, h * 0.52);
        ctx.lineTo(w, h * 0.62);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(15, 10, 12, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.32);
        ctx.quadraticCurveTo(w * 0.5, h * 0.44 + drift * 0.2, w, h * 0.28);
        ctx.stroke();

        const sun = ctx.createRadialGradient(w * 0.72, h * 0.36, 4, w * 0.72, h * 0.36, 110);
        sun.addColorStop(0, 'rgba(255, 232, 165, 0.88)');
        sun.addColorStop(1, 'rgba(255, 150, 70, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        for (let y = 0; y < h; y += 3) {
          ctx.fillRect(0, y, w, 1);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 13px Consolas, monospace';
        ctx.fillText(playing ? '● PLAY  SP' : '❚❚ PAUSE', 18, 28);
        ctx.fillText('2014.08.19  17:42:' + String((12 + elapsed) % 60).padStart(2, '0'), w - 190, 28);
      } else if (vizMode === 'alchemy') {
        ctx.fillStyle = '#030812';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          const cx = w * 0.5 + Math.cos(frame * 0.02 + i * 1.1) * 140;
          const cy = h * 0.5 + Math.sin(frame * 0.025 + i * 1.3) * 90;
          const r = 70 + Math.sin(frame * 0.04 + i) * 30;
          const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
          rg.addColorStop(0, i % 2 === 0 ? 'rgba(72, 215, 255, 0.45)' : 'rgba(62, 128, 255, 0.45)');
          rg.addColorStop(1, 'rgba(0, 20, 60, 0)');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, w, h);
        }
      } else {
        // WMP 12 Ocean Mist / Bars and Waves
        ctx.fillStyle = '#050b16';
        ctx.fillRect(0, 0, w, h);
        const bars = 36;
        const bw = (w - 80) / bars;
        for (let i = 0; i < bars; i++) {
          const amp = playing
            ? 26 + Math.abs(Math.sin(frame * 0.08 + i * 0.4)) * 130 + Math.abs(Math.cos(frame * 0.05 + i)) * 38
            : 14;
          const g = ctx.createLinearGradient(0, h - 40 - amp, 0, h - 40);
          g.addColorStop(0, '#85edff');
          g.addColorStop(0.45, '#1c8ce8');
          g.addColorStop(1, '#082c5e');
          ctx.fillStyle = g;
          ctx.fillRect(40 + i * bw, h - 40 - amp, bw - 3, amp);
          // Classic WMP floating peak cap
          ctx.fillStyle = '#d4f7ff';
          ctx.fillRect(40 + i * bw, h - 46 - amp, bw - 3, 2);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [track.kind, playing, elapsed, mode, vizMode]);

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const playPrev = () => {
    const idx = TRACKS.findIndex(t => t.id === activeId);
    setActiveId(TRACKS[(idx - 1 + TRACKS.length) % TRACKS.length].id);
    setElapsed(0);
    setPlaying(true);
  };

  const playNext = () => {
    const idx = TRACKS.findIndex(t => t.id === activeId);
    const nextIdx = shuffle ? Math.floor(Math.random() * TRACKS.length) : (idx + 1) % TRACKS.length;
    setActiveId(TRACKS[nextIdx].id);
    setElapsed(0);
    setPlaying(true);
  };

  const volIcon =
    muted || vol === 0
      ? '/win7/wmp/vol_muted.png'
      : vol < 34
      ? '/win7/wmp/vol_low.png'
      : vol < 68
      ? '/win7/wmp/vol_mid.png'
      : '/win7/wmp/vol_high.png';

  const progressPct = track.durationSec > 0 ? Math.min(100, (elapsed / track.durationSec) * 100) : 0;

  const filteredLibTracks = TRACKS.filter(t => {
    if (libCat === 'videos' && t.kind !== 'video') return false;
    if (libCat === 'music' && t.kind !== 'audio') return false;
    if (!libSearch.trim()) return true;
    const q = libSearch.toLowerCase();
    return t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.album.toLowerCase().includes(q);
  });

  const libCatLabels: Record<LibraryCat, string> = {
    videos: '视频',
    music: '音乐',
    playlists: '播放列表',
    pictures: '图片',
  };

  const handleStageContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(e.clientX, e.clientY, [
      { label: playing ? '暂停(P)' : '播放(P)', bold: true, onClick: () => setPlaying(p => !p) },
      { label: '停止(S)', onClick: () => { setPlaying(false); seekTo(0); } },
      { label: '上一项', onClick: playPrev },
      { label: '下一项', dividerAfter: true, onClick: playNext },
      { label: '显示列表窗格', checked: showListInNP, onClick: () => setShowListInNP(v => !v) },
      { label: '可视化：条形和波形', checked: vizMode === 'bars', onClick: () => setVizMode('bars') },
      { label: '可视化：炼金术', checked: vizMode === 'alchemy', onClick: () => setVizMode('alchemy') },
      { label: '可视化：专辑封面', checked: vizMode === 'album', dividerAfter: true, onClick: () => setVizMode('album') },
      { label: mode === 'nowplaying' ? '切换到媒体库(L)' : '切换到正在播放(N)', onClick: () => setMode(m => (m === 'nowplaying' ? 'library' : 'nowplaying')) },
    ]);
  };

  // Authentic WMP 12 Library DWM Extended Aero Glass Header (matches wmp12_lib_wiki.png!)
  const libraryGlassHeader =
    mode === 'library' ? (
      <div className="flex items-end justify-between gap-2 pt-0.5 -mb-[6px]">
        <div className="flex items-center gap-2 min-w-0 pb-1.5">
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              type="button"
              className="win7-nav-orb"
              onClick={() => setLibCat('videos')}
              title="后退"
            />
            <button type="button" className="win7-nav-orb is-forward" disabled title="前进" />
          </div>
          <div className="flex items-center gap-1 text-[12px] text-[#0c2340] drop-shadow-[0_0_6px_rgba(255,255,255,0.92)] truncate">
            <span className="text-[9px] opacity-70">▸</span>
            <span className="hover:underline cursor-pointer" onClick={() => setLibCat('playlists')}>
              媒体库
            </span>
            <span className="text-[9px] opacity-70">▸</span>
            <span className="hover:underline cursor-pointer">{libCatLabels[libCat]}</span>
            <span className="text-[9px] opacity-70">▸</span>
            <span className="font-semibold">所有{libCatLabels[libCat]}</span>
          </div>
        </div>

        {/* Authentic WMP 12 Top-Right Play / Burn / Sync Glass Tabs (flush with command bar!) */}
        <div className="flex items-end gap-0.5 flex-shrink-0 win7-no-drag">
          {(
            [
              { id: 'play', label: '播放' },
              { id: 'burn', label: '刻录' },
              { id: 'sync', label: '同步' },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRightTab(tab.id)}
              className={`wmp12-mode-tab ${rightTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    ) : undefined;

  // Shared Genuine WMP 12 Aero Transport Bar (pixel-locked to 404x51 bg_large.png cutout at x=202, y=25.5!)
  const renderTransportBar = (isDarkStage: boolean) => (
    <div
      className={`flex-shrink-0 flex flex-col select-none relative ${
        isDarkStage ? 'border-t border-white/15' : 'border-t border-[#9fb5cd]'
      }`}
      style={{
        height: '64px',
        background: isDarkStage
          ? 'linear-gradient(180deg, rgba(16, 36, 62, 0.88) 0%, rgba(10, 24, 44, 0.94) 50%, rgba(18, 42, 74, 0.92) 100%)'
          : 'linear-gradient(180deg, #eff5fc 0%, #dbe8f7 48%, #c9dcf1 52%, #e0ecfa 100%)',
      }}
    >
      {/* Top Full-Width Slim Glossy WMP 12 Seek Bar */}
      <div className="relative h-[11px] px-2 flex items-center">
        <div
          className="relative w-full h-[5px] rounded-[2px] overflow-visible"
          style={{
            background: isDarkStage ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.65)',
            border: '1px solid rgba(92, 92, 92, 0.5)',
            boxShadow: isDarkStage ? 'none' : '0 0 0 1px rgba(255,255,255,0.5)',
          }}
        >
          <div
            className="h-[3px] relative"
            style={{
              width: `${progressPct}%`,
              background: 'linear-gradient(180deg, #74caff 0%, #2488e8 55%, #1662b8 100%)',
            }}
          >
            <img
              src="/win7/wmp/pbfillend.png"
              alt=""
              className="absolute right-0 top-0 w-[15px] h-[3px] pointer-events-none"
              draggable={false}
            />
          </div>
          <input
            type="range"
            min={0}
            max={track.durationSec}
            value={elapsed}
            onChange={e => seekTo(Number(e.target.value))}
            className="wmp12-seek-range absolute -top-[3px] left-0 right-0"
            title={`跳转进度 (${fmt(elapsed)} / ${fmt(track.durationSec)})`}
          />
        </div>
      </div>

      {/* Main Transport Row: Left Track/Art | Center Exact-Locked bg_large.png Pill | Right Switch Button */}
      <div className="flex-1 flex items-center justify-between px-2.5 pb-0.5 min-w-0">
        {/* Left: Mini Cover + Track Name & Time */}
        <div className="flex items-center gap-2 min-w-0 flex-1 max-w-[210px]">
          <div
            className="w-[34px] h-[34px] rounded-[2px] overflow-hidden border border-black/30 shadow-sm flex-shrink-0"
            style={
              track.kind === 'video'
                ? { background: 'linear-gradient(180deg, #2a1e2e 0%, #7a4538 50%, #d49052 82%, #1d191c 100%)' }
                : { background: '#0b1f38' }
            }
          >
            {track.kind === 'audio' && (
              <img src="/win7/wmp/noart.png" alt="" className="w-full h-full object-cover" draggable={false} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div
              className={`text-[11.5px] font-medium truncate ${
                isDarkStage ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : 'text-[#0e2948]'
              }`}
            >
              {track.title}
            </div>
            <div className={`text-[10.5px] font-mono ${isDarkStage ? 'text-[#b7d6f7]' : 'text-[#4c6786]'}`}>
              {fmt(elapsed)} / {fmt(track.durationSec)}
            </div>
          </div>
        </div>

        {/* Center: Authentic 404x51 bg_large.png Glass Transport Pill (exact pixel cutout alignment!) */}
        <div className="wmp12-pill-deck">
          <button
            type="button"
            className={`wmp12-btn-shuffle ${shuffle ? 'active' : ''}`}
            style={{ position: 'absolute', left: '34px', top: '13px' }}
            onClick={() => setShuffle(v => !v)}
            title={shuffle ? '关闭随机播放 (Ctrl+H)' : '开启随机播放 (Ctrl+H)'}
          />
          <button
            type="button"
            className={`wmp12-btn-repeat ${repeat ? 'active' : ''}`}
            style={{ position: 'absolute', left: '61px', top: '13px' }}
            onClick={() => setRepeat(v => !v)}
            title={repeat ? '关闭重复播放 (Ctrl+T)' : '开启重复播放 (Ctrl+T)'}
          />
          <button
            type="button"
            className="wmp12-btn-stop"
            style={{ position: 'absolute', left: '98px', top: '13px' }}
            onClick={() => {
              setPlaying(false);
              seekTo(0);
            }}
            title="停止 (Ctrl+S)"
          />

          {/* Center Core: Concave Prev + Glowing Blue Play/Pause Orb (center x=202, y=25.5) + Concave Next */}
          <button
            type="button"
            className="wmp12-btn-prev"
            style={{ position: 'absolute', left: '130px', top: '13px' }}
            onClick={playPrev}
            title="上一项 (Ctrl+B)"
          />
          <button
            type="button"
            className={`wmp12-btn-playpause ${playing ? 'is-playing' : ''}`}
            style={{ position: 'absolute', left: '181px', top: '4px' }}
            onClick={() => setPlaying(p => !p)}
            title={playing ? '暂停 (Ctrl+P)' : '播放 (Ctrl+P)'}
          />
          <button
            type="button"
            className="wmp12-btn-next"
            style={{ position: 'absolute', left: '222px', top: '13px' }}
            onClick={playNext}
            title="下一项 (Ctrl+F)"
          />

          {/* Right group inside pill: Mute + Authentic Slim Volume Slider */}
          <button
            type="button"
            onClick={() => setMuted(m => !m)}
            style={{ position: 'absolute', left: '284px', top: '14px' }}
            className="w-[24px] h-[24px] flex items-center justify-center border-none bg-transparent p-0"
            title={muted ? '取消静音 (F7)' : '静音 (F7)'}
          >
            <img src={volIcon} alt="音量" className="w-[22px] h-[22px] object-contain" draggable={false} />
          </button>
          <div
            style={{ position: 'absolute', left: '312px', top: '19px' }}
            className="w-[72px] h-[14px] flex items-center"
          >
            <div
              className="w-full h-[4px] rounded-[2px] overflow-hidden"
              style={{
                background: 'rgba(130, 150, 175, 0.35)',
                border: '1px solid rgba(70, 90, 115, 0.45)',
              }}
            >
              <div
                className="h-full"
                style={{
                  width: `${muted ? 0 : vol}%`,
                  background: 'linear-gradient(180deg, #74caff, #1d80df)',
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : vol}
              onChange={e => {
                const v = Number(e.target.value);
                setVol(v);
                if (v > 0 && muted) setMuted(false);
              }}
              className="wmp12-vol-range absolute left-0 top-0"
              title={`音量: ${muted ? 0 : vol}%`}
            />
          </div>
        </div>

        {/* Far Right: Playlist toggle / Fullscreen / Authentic Switch-to-Library or Switch-to-NowPlaying Button */}
        <div className="flex items-center justify-end gap-1.5 flex-1 max-w-[225px]">
          {mode === 'nowplaying' && (
            <>
              <button
                type="button"
                onClick={() => setShowListInNP(v => !v)}
                className={`w-[24px] h-[24px] rounded-[2px] flex items-center justify-center border border-transparent hover:border-white/35 hover:bg-white/15 p-0 ${
                  showListInNP ? 'bg-white/20 border-white/40' : 'bg-transparent'
                }`}
                title="显示/隐藏播放列表"
              >
                <img src="/win7/wmp/queue.png" alt="列表" className="w-[18px] h-[18px] object-contain" draggable={false} />
              </button>
              <button
                type="button"
                onClick={() => toggleMaximizeWindow(win.id)}
                className="w-[24px] h-[24px] rounded-[2px] flex items-center justify-center border border-transparent hover:border-white/35 hover:bg-white/15 bg-transparent p-0"
                title="全屏查看 (Alt+Enter)"
              >
                <img src="/win7/wmp/fullscreen.png" alt="全屏" className="w-[18px] h-[18px] object-contain" draggable={false} />
              </button>
            </>
          )}

          {/* Genuine WMP 12 Switch Mode Corner Button */}
          <button
            type="button"
            id="wmp12-switch-mode-btn"
            onClick={() => setMode(m => (m === 'nowplaying' ? 'library' : 'nowplaying'))}
            onMouseEnter={() => setHoverSwitch(true)}
            onMouseLeave={() => setHoverSwitch(false)}
            className="w-[25px] h-[25px] flex items-center justify-center border-none bg-transparent p-0"
            title={mode === 'nowplaying' ? '切换到媒体库 (Ctrl+1)' : '切换到正在播放 (Ctrl+3)'}
          >
            <img
              src={
                mode === 'nowplaying'
                  ? hoverSwitch
                    ? '/win7/wmp/switch_to_library_hover.png'
                    : '/win7/wmp/switch_to_library_normal.png'
                  : hoverSwitch
                  ? '/win7/wmp/switch_to_nowplaying_hover.png'
                  : '/win7/wmp/switch_to_nowplaying_normal.png'
              }
              alt={mode === 'nowplaying' ? '切换到媒体库' : '切换到正在播放'}
              className="w-[23px] h-[23px] object-contain"
              draggable={false}
            />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <Win7Window win={win} glassHeader={libraryGlassHeader}>
      <div className="flex flex-col w-full h-full select-none overflow-hidden text-[12px]">
        {mode === 'nowplaying' ? (
          /* ===================== WMP 12 NOW PLAYING MODE (正在播放) ===================== */
          <div className="flex-1 flex flex-col min-h-0 bg-[#040912] text-white relative">
            {/* Top-Right Floating Switch-to-Library Overlay Button (authentic WMP 12 signature!) */}
            <button
              type="button"
              onClick={() => setMode('library')}
              className="absolute top-2.5 right-3 z-20 flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-[#0e2038]/75 hover:bg-[#1a3c66]/90 border border-white/25 text-white/95 text-[11px] backdrop-blur-sm shadow-md"
              title="切换到媒体库"
            >
              <img src="/win7/wmp/switch_to_library_normal.png" alt="" className="w-[17px] h-[17px] object-contain" draggable={false} />
              <span>切换到媒体库</span>
            </button>

            {/* Stage + Optional Playlist Sidebar */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <div
                className="flex-1 relative bg-black flex items-center justify-center overflow-hidden"
                onContextMenu={handleStageContextMenu}
                onDoubleClick={() => toggleMaximizeWindow(win.id)}
              >
                {track.kind === 'audio' && vizMode === 'album' ? (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center relative"
                    style={{
                      backgroundImage: 'url("/win7/wmp/aurora_bg.png")',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                  >
                    <img
                      src="/win7/wmp/noart.png"
                      alt=""
                      className="w-[180px] h-[180px] rounded-[2px] shadow-[0_12px_32px_rgba(0,0,0,0.65)] border border-white/20"
                      draggable={false}
                    />
                    <div className="mt-4 text-[16px] font-light text-white drop-shadow">{track.title}</div>
                    <div className="text-[12px] text-[#a9c8ea] mt-0.5">{track.artist}</div>
                  </div>
                ) : (
                  <canvas ref={canvasRef} width={640} height={380} className="w-full h-full object-cover" />
                )}

                {/* Subtle WMP 12 Now Playing Info Overlay */}
                <div className="absolute bottom-3 left-3.5 px-2.5 py-1 rounded-[2px] bg-black/55 border border-white/15 text-[11.5px] text-[#e8f2ff] backdrop-blur-xs pointer-events-none">
                  {track.kind === 'video' ? '正在播放：MOV_20140819.MP4 (720p H.264 / 29.97fps)' : `正在播放：${track.title}`}
                </div>
              </div>

              {/* Optional Toggleable WMP 12 Play List Pane */}
              {showListInNP && (
                <div className="w-[218px] flex-shrink-0 bg-[#f6f9fd] text-[#111] border-l border-[#8ea7c4] flex flex-col">
                  <div className="px-2.5 py-1.5 bg-gradient-to-b from-[#ffffff] to-[#e4eef9] border-b border-[#c2d2e5] flex items-center justify-between">
                    <span className="font-semibold text-[11.5px] text-[#1e395b]">未保存的列表</span>
                    <button
                      type="button"
                      onClick={() => notify('Windows Media Player', '当前播放列表包含 4 个媒体项目。', WIN7_ICONS.wmp)}
                      className="p-0.5 rounded hover:bg-[#dcebfc] border-none bg-transparent"
                      title="清除列表"
                    >
                      <img src="/win7/wmp/clear_list.png" alt="清除" className="w-3.5 h-3.5 object-contain" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto has-scrollbar p-1 space-y-0.5">
                    {TRACKS.map(t => (
                      <div
                        key={t.id}
                        onClick={() => {
                          setActiveId(t.id);
                          setElapsed(0);
                          setPlaying(true);
                        }}
                        className={`px-2 py-1.5 rounded-[2px] cursor-pointer flex items-center gap-1.5 text-[11.5px] ${
                          activeId === t.id
                            ? 'bg-[#d4e9fa] border border-[#84acd4] font-semibold text-[#0c315d]'
                            : 'hover:bg-[#eaf3fc] border border-transparent text-[#222]'
                        }`}
                      >
                        <img
                          src={t.kind === 'video' ? WIN7_ICONS.fileVideo : '/win7/wmp/lib_song.png'}
                          alt=""
                          className="w-3.5 h-3.5 object-contain flex-shrink-0"
                        />
                        <span className="flex-1 truncate">{t.title}</span>
                        <span className="text-[10.5px] text-gray-500 font-mono">{fmt(t.durationSec)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {renderTransportBar(true)}
          </div>
        ) : (
          /* ===================== WMP 12 LIBRARY MODE (媒体库 — matches wmp12_lib_wiki.png!) ===================== */
          <div className="flex-1 flex flex-col min-h-0 bg-white text-[#111]">
            {/* Light Ice-Blue Command Bar: Organize | Stream | Create playlist | Search | Help */}
            <div
              className="h-[27px] flex-shrink-0 flex items-center justify-between px-2 border-b border-[#b9cde2]"
              style={{
                background: 'linear-gradient(180deg, #f3f8fe 0%, #e1edf9 48%, #d4e4f5 52%, #e6f0fb 100%)',
              }}
            >
              <div className="flex items-center gap-0.5">
                {[
                  { label: '组织 ▾', msg: '管理媒体库：已监视“视频”、“音乐”与“图片”库。' },
                  { label: '流 ▾', msg: '家庭组媒体流已启用（允许远程控制我的播放器）。' },
                  { label: '创建播放列表 ▾', msg: '已将当前队列另存为本地播放列表。' },
                ].map(cmd => (
                  <button
                    key={cmd.label}
                    type="button"
                    onClick={() => notify('Windows Media Player', cmd.msg, WIN7_ICONS.wmp)}
                    className="px-2.5 h-[21px] rounded-[2px] border border-transparent hover:border-[#89add4] hover:bg-white/65 text-[11.5px] text-[#17365d] bg-transparent"
                  >
                    {cmd.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => notify('视图选项', '当前视图：详细信息', WIN7_ICONS.wmp)}
                  className="w-[22px] h-[20px] rounded-[2px] hover:bg-white/70 border border-transparent hover:border-[#9eb9d6] flex items-center justify-center bg-transparent p-0"
                  title="查看选项"
                >
                  <img src="/win7/wmp/view_list.png" alt="" className="w-3.5 h-3.5 object-contain" />
                </button>
                <div className="flex items-center bg-white border border-[#9eb5cc] focus-within:border-[#3c7fb1] rounded-[2px] px-1.5 h-[20px] w-[165px]">
                  <input
                    type="text"
                    value={libSearch}
                    onChange={e => setLibSearch(e.target.value)}
                    placeholder="搜索"
                    className="flex-1 bg-transparent border-none outline-none text-[11.5px] text-black italic focus:not-italic"
                  />
                  <img src="/win7/wmp/search.png" alt="" className="w-3.5 h-3.5 object-contain opacity-80" />
                </div>
                <button
                  type="button"
                  onClick={() => notify('Windows Media Player 12', '版本：12.0.7601.18840\n© Microsoft Corporation', WIN7_ICONS.wmp)}
                  className="w-[20px] h-[20px] rounded-[2px] hover:bg-white/70 border-none bg-transparent flex items-center justify-center p-0"
                  title="查看帮助 (F1)"
                >
                  <img src="/win7/wmp/help.png" alt="帮助" className="w-4 h-4 object-contain" />
                </button>
              </div>
            </div>

            {/* 3-Column Library Body */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              {/* Left Navigation Tree */}
              <div
                className="w-[154px] flex-shrink-0 border-r border-[#d1dfee] py-2 px-1.5 flex flex-col gap-0.5 text-[11.5px]"
                style={{ background: 'linear-gradient(180deg, #f5f9fe 0%, #ebf2fa 100%)' }}
              >
                <div className="flex items-center gap-1.5 px-1.5 py-1 text-[#1c4b85] font-semibold">
                  <img src="/win7/wmp/lib_library.png" alt="" className="w-4 h-4 object-contain" />
                  <span>媒体库</span>
                </div>
                {(
                  [
                    { id: 'playlists', label: '播放列表', icon: '/win7/wmp/lib_playlist.png' },
                    { id: 'music', label: '音乐', icon: '/win7/wmp/lib_music.png' },
                    { id: 'videos', label: '视频', icon: WIN7_ICONS.folderVideos },
                    { id: 'pictures', label: '图片', icon: WIN7_ICONS.folderPictures },
                  ] as const
                ).map(item => (
                  <React.Fragment key={item.id}>
                    <div
                      onClick={() => setLibCat(item.id)}
                      className={`flex items-center gap-1.5 pl-3 pr-2 h-[22px] rounded-[2px] cursor-pointer ${
                        libCat === item.id
                          ? 'bg-[#d5e8fa] border border-[#8bb4dc] font-semibold text-[#0c315d]'
                          : 'hover:bg-[#e5f1fc] border border-transparent text-[#222]'
                      }`}
                    >
                      <img src={item.icon} alt="" className="w-4 h-4 object-contain flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.id === 'music' && (
                      <div className="pl-7 space-y-0.5 text-[11px] text-[#3a4f66]">
                        <div className="flex items-center gap-1.5 py-0.5 cursor-pointer hover:text-[#0055aa]" onClick={() => setLibCat('music')}>
                          <img src="/win7/wmp/lib_artist.png" alt="" className="w-3.5 h-3.5" />
                          <span>艺术家</span>
                        </div>
                        <div className="flex items-center gap-1.5 py-0.5 cursor-pointer hover:text-[#0055aa]" onClick={() => setLibCat('music')}>
                          <img src="/win7/wmp/lib_album.png" alt="" className="w-3.5 h-3.5" />
                          <span>专辑</span>
                        </div>
                        <div className="flex items-center gap-1.5 py-0.5 cursor-pointer hover:text-[#0055aa]" onClick={() => setLibCat('music')}>
                          <img src="/win7/wmp/lib_song.png" alt="" className="w-3.5 h-3.5" />
                          <span>流派</span>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Center Media Details List with Authentic Win7 Diagonal Light-Blue Sheen */}
              <div
                className="flex-1 flex flex-col min-w-0 overflow-hidden"
                style={{
                  background:
                    'linear-gradient(122deg, #ffffff 0%, #f5f9fe 36%, #e9f2fb 50%, #f7fafe 66%, #ffffff 100%)',
                }}
              >
                {/* Column Header — shared exact pixel column tracks with rows below */}
                <div
                  className="h-[22px] border-b border-[#d6e0ec] bg-gradient-to-b from-[#ffffff] to-[#f1f5fa] grid items-center px-3 text-[11px] text-[#4c607a] flex-shrink-0"
                  style={{ gridTemplateColumns: '98px minmax(110px, 1fr) 56px 76px 66px' }}
                >
                  <span className="border-r border-[#dde5ef] pr-2 truncate">专辑</span>
                  <span className="border-r border-[#dde5ef] px-2 truncate">标题</span>
                  <span className="border-r border-[#dde5ef] px-2 truncate">长度</span>
                  <span className="border-r border-[#dde5ef] px-2 truncate">分级</span>
                  <span className="pl-2 truncate">大小</span>
                </div>

                {/* Album/Group Header + Track Rows */}
                <div className="flex-1 overflow-y-auto has-scrollbar px-3 py-2.5">
                  <div
                    className="grid items-start"
                    style={{ gridTemplateColumns: '98px minmax(110px, 1fr) 56px 76px 66px' }}
                  >
                    {/* Column 1 (exact 98px): Group Cover Art */}
                    <div className="pr-3 flex flex-col items-center">
                      <img
                        src={libCat === 'videos' ? '/win7/wmp/aurora_bg.png' : '/win7/wmp/noart.png'}
                        alt=""
                        className="w-[78px] h-[78px] object-cover border border-[#9fb5cd] shadow-sm rounded-[1px]"
                        draggable={false}
                      />
                      <span className="text-[11px] text-[#1c4b85] font-semibold mt-1.5 text-center leading-tight">
                        {libCat === 'videos' ? '家庭视频录像' : 'Windows 7 媒体'}
                      </span>
                      <span className="text-[10px] text-[#667a90]">2014 - 2016</span>
                    </div>

                    {/* Columns 2..5: Group Header + Pixel-Aligned Track Table */}
                    <div className="col-span-4 min-w-0">
                      <div className="text-[12px] font-semibold text-[#1e4a84] border-b border-[#d4e1f0] pb-1 mb-1 px-2">
                        {libCatLabels[libCat]} ({filteredLibTracks.length} 项)
                      </div>
                      {filteredLibTracks.length === 0 ? (
                        <div className="py-8 text-center text-[#667a90]">此分类中暂无本地媒体项目。</div>
                      ) : (
                        filteredLibTracks.map(t => {
                          const isCur = t.id === activeId;
                          return (
                            <div
                              key={t.id}
                              onClick={() => setActiveId(t.id)}
                              onDoubleClick={() => {
                                setActiveId(t.id);
                                setElapsed(0);
                                setPlaying(true);
                                setMode('nowplaying');
                              }}
                              className={`grid items-center h-[23px] rounded-[2px] cursor-pointer text-[11.5px] ${
                                isCur
                                  ? 'bg-[#d5e8fa] text-[#004c99] font-semibold'
                                  : 'hover:bg-[#eaf4fd] text-[#222]'
                              }`}
                              style={{ gridTemplateColumns: 'minmax(110px, 1fr) 56px 76px 66px' }}
                            >
                              <div className="flex items-center gap-1.5 truncate px-2">
                                <span className="text-[9px] text-[#0066cc] w-2 flex-shrink-0">{isCur ? '▶' : ''}</span>
                                <span className="truncate">{t.title}</span>
                              </div>
                              <div className="px-2 font-mono text-[11px] text-[#556] truncate">{fmt(t.durationSec)}</div>
                              <div className="px-2 text-[#f0a800] text-[10.5px] tracking-tighter whitespace-nowrap">
                                {'★'.repeat(t.rating)}
                                <span className="text-[#ccd6e2]">{'★'.repeat(5 - t.rating)}</span>
                              </div>
                              <div className="pl-2 text-[11px] text-[#556] truncate">{t.size}</div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Play / Burn / Sync Basket Pane */}
              <div className="w-[205px] flex-shrink-0 border-l border-[#cad8e8] bg-[#f8fbff] flex flex-col">
                <div className="px-2.5 py-1.5 bg-gradient-to-b from-[#ffffff] to-[#e9f1fa] border-b border-[#ccd9e8] flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold text-[#1e395b]">
                    {rightTab === 'play' ? '未保存的列表' : rightTab === 'burn' ? '刻录列表' : '同步列表'}
                  </span>
                  <button
                    type="button"
                    onClick={() => notify('Windows Media Player', '已准备就绪。', WIN7_ICONS.wmp)}
                    className="p-0.5 rounded hover:bg-[#dcebfc] border-none bg-transparent"
                    title="清除列表"
                  >
                    <img src="/win7/wmp/clear_list.png" alt="清除" className="w-3.5 h-3.5 object-contain" />
                  </button>
                </div>

                {rightTab === 'play' ? (
                  <div className="flex-1 flex flex-col min-h-0">
                    <div className="p-2 flex flex-col items-center border-b border-[#e3ecf6] bg-white/70">
                      <img
                        src={track.kind === 'video' ? '/win7/wmp/aurora_bg.png' : '/win7/wmp/noart.png'}
                        alt=""
                        className="w-[68px] h-[68px] object-cover border border-[#a9bfd6] shadow-xs"
                        draggable={false}
                      />
                      <div className="text-[11px] text-[#0055aa] mt-1 truncate max-w-full font-medium">
                        {track.title}
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto has-scrollbar p-1 space-y-0.5">
                      {TRACKS.map(t => (
                        <div
                          key={t.id}
                          onClick={() => {
                            setActiveId(t.id);
                            setElapsed(0);
                            setPlaying(true);
                          }}
                          onDoubleClick={() => {
                            setActiveId(t.id);
                            setElapsed(0);
                            setPlaying(true);
                            setMode('nowplaying');
                          }}
                          className={`px-2 py-1 rounded-[2px] cursor-pointer flex items-center justify-between gap-1 text-[11px] ${
                            t.id === activeId
                              ? 'bg-[#d5e8fa] text-[#004499] font-semibold'
                              : 'hover:bg-[#eaf3fc] text-[#222]'
                          }`}
                        >
                          <span className="truncate">{t.title}</span>
                          <span className="text-[10px] text-[#66788d] font-mono flex-shrink-0">{fmt(t.durationSec)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-[#5c728a] text-[11.5px] gap-2">
                    <img src={WIN7_ICONS.driveDvd} alt="" className="w-9 h-9 opacity-75" />
                    <span>
                      {rightTab === 'burn'
                        ? '请将空白光盘插入 CD/DVD 驱动器以开始刻录。'
                        : '请连接便携式媒体设备以同步您的媒体库。'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {renderTransportBar(false)}
          </div>
        )}
      </div>
    </Win7Window>
  );
};
