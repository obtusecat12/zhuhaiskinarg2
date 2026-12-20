import React from 'react';
import { useOS } from './OSContext';

export const Win7AltTab: React.FC = () => {
  const { altTabOpen, setAltTabOpen, windows, focusWindow, activeWindowId } = useOS();
  if (!altTabOpen || windows.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[15000] flex items-center justify-center bg-black/20"
      onClick={() => setAltTabOpen(false)}
    >
      <div
        className="window glass active p-4 max-w-[80vw]"
        style={{ margin: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="text-center text-[13px] font-semibold text-black mb-3" style={{ textShadow: '0 0 8px #fff' }}>
          切换窗口 (Alt+Tab)
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {windows.map(w => {
            const isCur = w.id === activeWindowId;
            return (
              <div
                key={w.id}
                onClick={() => {
                  focusWindow(w.id);
                  setAltTabOpen(false);
                }}
                className={`w-[144px] p-2 rounded-[4px] border cursor-pointer flex flex-col items-center gap-1.5 transition-all ${
                  isCur
                    ? 'bg-white/65 border-white shadow-md'
                    : 'bg-white/25 border-white/40 hover:bg-white/50'
                }`}
              >
                <div className="w-full h-[68px] bg-white/90 rounded-[2px] border border-black/25 flex items-center justify-center">
                  <img src={w.icon} alt="" className="w-9 h-9 object-contain" />
                </div>
                <span className="text-[11px] text-black truncate w-full text-center font-medium">
                  {w.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
