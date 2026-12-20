import React, { useState, useEffect, useRef } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { win7Sound } from '../sounds';

export const SoundRecorderApp: React.FC = () => {
  const { notify, openApp } = useOS();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [hasClip, setHasClip] = useState(false);
  const [playingClip, setPlayingClip] = useState(false);

  const audioUrlRef = useRef<string | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recording) {
      setLevel(0);
      return;
    }
    const tSec = window.setInterval(() => setSeconds(s => s + 1), 1000);
    const tLvl = window.setInterval(() => {
      setLevel(Math.min(100, Math.max(8, Math.round(28 + Math.random() * 58))));
    }, 120);
    return () => {
      window.clearInterval(tSec);
      window.clearInterval(tLvl);
    };
  }, [recording]);

  const startRec = async () => {
    setSeconds(0);
    setHasClip(false);
    setRecording(true);
    chunksRef.current = [];
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        mr.onstop = () => {
          stream.getTracks().forEach(tr => tr.stop());
          if (chunksRef.current.length > 0) {
            const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
            audioUrlRef.current = URL.createObjectURL(blob);
          }
        };
        mediaRecRef.current = mr;
        mr.start();
      }
    } catch {
      // Fallback cleanly to simulated recording when microphone permission is unavailable
    }
  };

  const stopRec = () => {
    setRecording(false);
    setHasClip(true);
    try {
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
        mediaRecRef.current.stop();
      }
    } catch {
      // ignore
    }
    win7Sound.play('ding');
  };

  const playClip = () => {
    if (audioUrlRef.current) {
      const a = new Audio(audioUrlRef.current);
      setPlayingClip(true);
      a.onended = () => setPlayingClip(false);
      a.play().catch(() => setPlayingClip(false));
    } else {
      win7Sound.play('notify');
      notify('录音机', `正在播放已录制音频 (${fmtTime(seconds)})。`, WIN7_ICONS.soundRecorder);
    }
  };

  const fmtTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  return (
    <div
      className="flex flex-col w-full h-full select-none text-[12px] text-[#111] px-2.5 py-2 justify-between"
      style={{ background: 'linear-gradient(180deg, #f5f9fe 0%, #e4eef9 100%)' }}
    >
      {/* Authentic Compact Windows 7 SoundRecorder.exe Bar */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="h-[26px] px-2.5 rounded-[2px] border border-[#8da3bc] bg-gradient-to-b from-[#ffffff] via-[#edf4fc] to-[#d7e5f5] hover:border-[#3c7fb1] hover:from-[#ffffff] hover:to-[#cde6fe] flex items-center gap-1.5 text-[#1e395b] font-normal shadow-[inset_0_1px_0_#fff] cursor-pointer flex-shrink-0"
          onClick={recording ? stopRec : startRec}
        >
          {recording ? (
            <span className="w-[10px] h-[10px] bg-[#1e5cb3] border border-[#0f3670] inline-block rounded-[1px]" />
          ) : (
            <span className="w-[11px] h-[11px] rounded-full bg-gradient-to-br from-[#ff6a6a] via-[#e31b1b] to-[#9b0808] border border-[#7c0c0c] inline-block shadow-[0_0_2px_rgba(220,20,20,0.6)]" />
          )}
          <span>{recording ? '停止录制(S)' : '开始录制(S)'}</span>
        </button>

        {/* Monospace Timer */}
        <span
          className="text-[13px] font-semibold text-[#1c324d] w-[58px] text-center tabular-nums"
          style={{ fontFamily: 'Consolas, "Courier New", monospace' }}
        >
          {fmtTime(seconds)}
        </span>

        {/* Authentic Windows 7 Glowing Green Audio Level Meter */}
        <div
          className="flex-1 h-[18px] rounded-[2px] border border-[#96a9be] bg-[#edf3fa] p-[2px] shadow-inner flex items-center gap-[1.5px] overflow-hidden"
          title="麦克风输入电平"
        >
          {Array.from({ length: 18 }).map((_, i) => {
            const pct = ((i + 1) / 18) * 100;
            const lit = recording && level >= pct - 5;
            const col = i >= 15 ? '#e6a800' : '#28c744';
            return (
              <div
                key={i}
                className="flex-1 h-full rounded-[1px]"
                style={{
                  background: lit
                    ? `linear-gradient(180deg, #98f7a6 0%, ${col} 55%, #168a2b 100%)`
                    : '#d7e2ee',
                }}
              />
            );
          })}
        </div>

        {/* Help ? Icon */}
        <button
          type="button"
          className="w-[20px] h-[20px] rounded-[2px] hover:bg-[#dcebfc] flex items-center justify-center flex-shrink-0"
          title="录音机帮助 (F1)"
          onClick={() => openApp('help')}
        >
          <img src="/win7/photoviewer/help_16.png" alt="?" className="w-4 h-4 object-contain" draggable={false} />
        </button>
      </div>

      {/* Post-recording Save / Replay Strip */}
      <div className="flex items-center justify-between text-[11px] text-[#455e7c] pt-1 border-t border-[#cdd9e8]">
        <span>
          {recording
            ? '正在录制音频 (Windows Media 音频 .wma)...'
            : hasClip
            ? `已捕获音频片段 (${fmtTime(seconds)})`
            : '就绪 — 单击“开始录制”录制声音'}
        </span>
        {hasClip && !recording && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="px-2 py-0.5 bg-white border border-[#8da3bc] rounded-[2px] hover:bg-[#e5f1fd] text-[#1e395b]"
              onClick={playClip}
            >
              {playingClip ? '播放中...' : '▶ 试听'}
            </button>
            <button
              type="button"
              className="px-2 py-0.5 bg-white border border-[#8da3bc] rounded-[2px] hover:bg-[#e5f1fd] text-[#1e395b]"
              onClick={() => notify('保存为', '已将录音保存为 无标题.wma（音乐库）。', WIN7_ICONS.soundRecorder)}
            >
              保存(WMA)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
