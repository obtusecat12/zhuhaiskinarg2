import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';
import { win7Sound } from '../sounds';

// Sprite sheet layout (public/win7/solitaire/spritesheet.png — 949x490, 13 cols x 5 rows of 73x98):
// Row 0: Clubs (♣), Row 1: Diamonds (♦), Row 2: Hearts (♥), Row 3: Spades (♠), Cols 0..12 = A..K
// Row 4: Col 0 = Classic Blue Back, Col 1 = Classic Red Back, Col 2 = Crimson Hearts Back, Col 3 = Green Redeal O
const CARD_W = 73;
const CARD_H = 98;

type Suit = 0 | 1 | 2 | 3; // 0=♣ (black), 1=♦ (red), 2=♥ (red), 3=♠ (black)
type ScoringMode = 'standard' | 'vegas' | 'none';
type FeltTheme = 'green' | 'blue' | 'crimson';

interface Card {
  id: string;
  suit: Suit;
  rank: number; // 1 (A) .. 13 (K)
  faceUp: boolean;
}

interface GameState {
  stock: Card[];
  waste: Card[];
  foundations: Card[][];
  tableau: Card[][];
  score: number;
  moves: number;
}

interface DragInfo {
  source: { type: 'waste' } | { type: 'tableau'; col: number; cardIdx: number } | { type: 'foundation'; idx: number };
  cards: Card[];
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  curX: number;
  curY: number;
  moved: boolean;
}

const isRed = (suit: Suit) => suit === 1 || suit === 2;

function createShuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (let s = 0; s < 4; s++) {
    for (let r = 1; r <= 13; r++) {
      deck.push({ id: `${s}-${r}`, suit: s as Suit, rank: r, faceUp: false });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function dealNewGame(scoring: ScoringMode): GameState {
  const deck = createShuffledDeck();
  const tableau: Card[][] = Array.from({ length: 7 }, () => []);
  let idx = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const c = { ...deck[idx++], faceUp: row === col };
      tableau[col].push(c);
    }
  }
  const stock = deck.slice(idx).map(c => ({ ...c, faceUp: false }));
  return {
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    score: scoring === 'vegas' ? -52 : 0,
    moves: 0,
  };
}

function cloneState(s: GameState): GameState {
  return {
    stock: s.stock.map(c => ({ ...c })),
    waste: s.waste.map(c => ({ ...c })),
    foundations: s.foundations.map(p => p.map(c => ({ ...c }))),
    tableau: s.tableau.map(p => p.map(c => ({ ...c }))),
    score: s.score,
    moves: s.moves,
  };
}

function canPlaceOnTableau(card: Card, pile: Card[]): boolean {
  if (pile.length === 0) return card.rank === 13; // Only King on empty column
  const top = pile[pile.length - 1];
  return top.faceUp && isRed(card.suit) !== isRed(top.suit) && card.rank === top.rank - 1;
}

function canPlaceOnFoundation(card: Card, pile: Card[]): boolean {
  if (pile.length === 0) return card.rank === 1;
  const top = pile[pile.length - 1];
  return top.suit === card.suit && card.rank === top.rank + 1;
}

const CARD_BACKS = [
  { id: 0, name: '经典蓝色花纹' },
  { id: 1, name: '经典红色花纹' },
  { id: 2, name: '红心皇冠' },
];

const FELT_THEMES: { id: FeltTheme; name: string; style: React.CSSProperties }[] = [
  {
    id: 'green',
    name: '经典翡翠绿呢绒',
    style: {
      backgroundImage: 'url("/win7/solitaire/bg.jpg")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    },
  },
  {
    id: 'blue',
    name: '午夜蓝绒布',
    style: {
      background: 'radial-gradient(ellipse at 50% 42%, #1d5d96 0%, #103a66 65%, #071e38 100%)',
    },
  },
  {
    id: 'crimson',
    name: '皇家深红绒布',
    style: {
      background: 'radial-gradient(ellipse at 50% 42%, #8e1f2d 0%, #5b101b 65%, #34070d 100%)',
    },
  },
];

export const SolitaireApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { closeWindow, openApp, openContextMenu } = useOS();

  const [drawCount, setDrawCount] = useState<1 | 3>(1);
  const [scoring, setScoring] = useState<ScoringMode>('standard');
  const [cardBack, setCardBack] = useState<number>(0);
  const [feltTheme, setFeltTheme] = useState<FeltTheme>('green');

  const [game, setGame] = useState<GameState>(() => dealNewGame('standard'));
  const [undoStack, setUndoStack] = useState<GameState[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);

  const [selected, setSelected] = useState<DragInfo['source'] | null>(null);
  const [hintCardId, setHintCardId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragInfo | null>(null);

  const [optionsOpen, setOptionsOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [stats, setStats] = useState({ played: 1, won: 0, bestScore: 0 });

  const boardRef = useRef<HTMLDivElement>(null);
  const foundationRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tableauRefs = useRef<(HTMLDivElement | null)[]>([]);
  const winCanvasRef = useRef<HTMLCanvasElement>(null);

  // Game timer (only ticks while playing and not won)
  useEffect(() => {
    if (!started || won) return;
    const t = window.setInterval(() => setElapsed(s => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [started, won]);

  // Check victory
  useEffect(() => {
    const total = game.foundations.reduce((acc, f) => acc + f.length, 0);
    if (total === 52 && !won) {
      setWon(true);
      win7Sound.play('notify');
      setStats(st => ({
        played: st.played,
        won: st.won + 1,
        bestScore: Math.max(st.bestScore, game.score),
      }));
    }
  }, [game.foundations, game.score, won]);

  // Classic Windows Solitaire Bouncing-Card Victory Waterfall Canvas (capped 30fps for zero lag!)
  useEffect(() => {
    if (!won || !winCanvasRef.current) return;
    const canvas = winCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.src = '/win7/solitaire/spritesheet.png';

    let raf = 0;
    let lastTs = 0;
    let cardRank = 13;
    let cardSuit = 3;
    let x = canvas.width - 105;
    let y = 24;
    let vx = -(3 + Math.random() * 4);
    let vy = -(2 + Math.random() * 4);

    const step = (ts: number) => {
      if (ts - lastTs >= 30 && img.complete && img.naturalWidth > 0) {
        lastTs = ts;
        vy += 0.65;
        x += vx;
        y += vy;
        if (y + CARD_H >= canvas.height) {
          y = canvas.height - CARD_H;
          vy = -Math.abs(vy) * 0.82;
        }
        ctx.drawImage(
          img,
          (cardRank - 1) * CARD_W,
          cardSuit * CARD_H,
          CARD_W,
          CARD_H,
          Math.round(x),
          Math.round(y),
          CARD_W,
          CARD_H
        );
        if (x < -CARD_W || x > canvas.width + CARD_W) {
          cardSuit--;
          if (cardSuit < 0) {
            cardSuit = 3;
            cardRank--;
            if (cardRank < 1) cardRank = 13;
          }
          x = canvas.width - 105 - (3 - cardSuit) * 92;
          y = 24;
          vx = (Math.random() > 0.5 ? 1 : -1) * (3 + Math.random() * 4.5);
          vy = -(2 + Math.random() * 5);
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [won]);

  const startNewGame = useCallback(
    (nextScoring?: ScoringMode) => {
      const sc = nextScoring ?? scoring;
      setGame(dealNewGame(sc));
      setUndoStack([]);
      setElapsed(0);
      setStarted(false);
      setWon(false);
      setSelected(null);
      setHintCardId(null);
      setStats(st => ({ ...st, played: st.played + 1 }));
    },
    [scoring]
  );

  const commitState = useCallback(
    (updater: (draft: GameState) => boolean) => {
      setGame(prev => {
        const draft = cloneState(prev);
        const changed = updater(draft);
        if (!changed) return prev;
        setUndoStack(u => [...u.slice(-30), prev]);
        if (!started) setStarted(true);
        setHintCardId(null);
        return draft;
      });
    },
    [started]
  );

  const handleUndo = useCallback(() => {
    setUndoStack(prev => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setGame(last);
      setSelected(null);
      setHintCardId(null);
      return prev.slice(0, -1);
    });
  }, []);

  const handleStockClick = () => {
    setSelected(null);
    commitState(d => {
      if (d.stock.length > 0) {
        const n = Math.min(drawCount, d.stock.length);
        for (let i = 0; i < n; i++) {
          const c = d.stock.pop()!;
          c.faceUp = true;
          d.waste.push(c);
        }
        d.moves += 1;
        return true;
      } else if (d.waste.length > 0) {
        while (d.waste.length > 0) {
          const c = d.waste.pop()!;
          c.faceUp = false;
          d.stock.push(c);
        }
        if (scoring === 'standard') d.score = Math.max(0, d.score - (drawCount === 1 ? 100 : 20));
        d.moves += 1;
        return true;
      }
      return false;
    });
  };

  const tryMove = useCallback(
    (
      source: DragInfo['source'],
      target: { type: 'foundation'; idx: number } | { type: 'tableau'; col: number }
    ): boolean => {
      let success = false;
      commitState(d => {
        let moving: Card[] = [];
        if (source.type === 'waste') {
          if (d.waste.length === 0) return false;
          moving = [d.waste[d.waste.length - 1]];
        } else if (source.type === 'foundation') {
          const fp = d.foundations[source.idx];
          if (fp.length === 0) return false;
          moving = [fp[fp.length - 1]];
        } else {
          const tp = d.tableau[source.col];
          if (source.cardIdx >= tp.length || !tp[source.cardIdx].faceUp) return false;
          moving = tp.slice(source.cardIdx);
        }

        if (target.type === 'foundation') {
          if (moving.length !== 1) return false;
          const dest = d.foundations[target.idx];
          if (!canPlaceOnFoundation(moving[0], dest)) return false;
          // Remove from source
          if (source.type === 'waste') d.waste.pop();
          else if (source.type === 'foundation') d.foundations[source.idx].pop();
          else {
            d.tableau[source.col].splice(source.cardIdx);
            const rem = d.tableau[source.col];
            if (rem.length > 0 && !rem[rem.length - 1].faceUp) {
              rem[rem.length - 1].faceUp = true;
              if (scoring === 'standard') d.score += 5;
            }
          }
          dest.push(moving[0]);
          if (scoring === 'standard') d.score += 10;
          else if (scoring === 'vegas') d.score += 5;
          d.moves += 1;
          success = true;
          return true;
        } else {
          if (source.type === 'tableau' && source.col === target.col) return false;
          const dest = d.tableau[target.col];
          if (!canPlaceOnTableau(moving[0], dest)) return false;
          if (source.type === 'waste') {
            d.waste.pop();
            if (scoring === 'standard') d.score += 5;
          } else if (source.type === 'foundation') {
            d.foundations[source.idx].pop();
            if (scoring === 'standard') d.score = Math.max(0, d.score - 15);
          } else {
            d.tableau[source.col].splice(source.cardIdx);
            const rem = d.tableau[source.col];
            if (rem.length > 0 && !rem[rem.length - 1].faceUp) {
              rem[rem.length - 1].faceUp = true;
              if (scoring === 'standard') d.score += 5;
            }
          }
          dest.push(...moving);
          d.moves += 1;
          success = true;
          return true;
        }
      });
      if (success) setSelected(null);
      return success;
    },
    [commitState, scoring]
  );

  // Double-click any eligible card to send directly to Foundation
  const tryAutoFoundation = (source: DragInfo['source']) => {
    for (let f = 0; f < 4; f++) {
      if (tryMove(source, { type: 'foundation', idx: f })) return;
    }
  };

  // Hint Finder
  const showHint = () => {
    // 1. Waste -> Foundation or Tableau
    if (game.waste.length > 0) {
      const top = game.waste[game.waste.length - 1];
      for (let f = 0; f < 4; f++) {
        if (canPlaceOnFoundation(top, game.foundations[f])) { setHintCardId(top.id); return; }
      }
      for (let c = 0; c < 7; c++) {
        if (canPlaceOnTableau(top, game.tableau[c])) { setHintCardId(top.id); return; }
      }
    }
    // 2. Tableau top -> Foundation
    for (let c = 0; c < 7; c++) {
      const pile = game.tableau[c];
      if (pile.length > 0) {
        const top = pile[pile.length - 1];
        for (let f = 0; f < 4; f++) {
          if (canPlaceOnFoundation(top, game.foundations[f])) { setHintCardId(top.id); return; }
        }
      }
    }
    // 3. Tableau stack -> another Tableau (only if exposes hidden card or empties col)
    for (let c = 0; c < 7; c++) {
      const pile = game.tableau[c];
      const firstFaceUp = pile.findIndex(x => x.faceUp);
      if (firstFaceUp === -1) continue;
      const card = pile[firstFaceUp];
      for (let t = 0; t < 7; t++) {
        if (t === c) continue;
        if (firstFaceUp === 0 && game.tableau[t].length === 0) continue; // avoid pointless K move
        if (canPlaceOnTableau(card, game.tableau[t])) { setHintCardId(card.id); return; }
      }
    }
    if (game.stock.length > 0 || game.waste.length > 0) setHintCardId('STOCK');
  };

  // Can auto-complete? (All tableau cards face-up and stock/waste empty)
  const canAutoComplete =
    !won &&
    game.stock.length === 0 &&
    game.waste.length === 0 &&
    game.tableau.every(p => p.every(c => c.faceUp)) &&
    game.foundations.reduce((s, f) => s + f.length, 0) < 52;

  const runAutoComplete = () => {
    const stepOnce = () => {
      let moved = false;
      commitState(d => {
        for (let c = 0; c < 7; c++) {
          const pile = d.tableau[c];
          if (pile.length === 0) continue;
          const top = pile[pile.length - 1];
          for (let f = 0; f < 4; f++) {
            if (canPlaceOnFoundation(top, d.foundations[f])) {
              pile.pop();
              d.foundations[f].push(top);
              if (scoring === 'standard') d.score += 10;
              d.moves += 1;
              moved = true;
              return true;
            }
          }
        }
        return false;
      });
      if (moved) window.setTimeout(stepOnce, 70);
    };
    stepOnce();
  };

  // Pointer drag handlers for silky-smooth card dragging
  const startCardDrag = (
    e: React.PointerEvent,
    source: DragInfo['source'],
    cards: Card[]
  ) => {
    if (e.button !== 0 || won) return;
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDrag({
      source,
      cards,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      curX: e.clientX,
      curY: e.clientY,
      moved: false,
    });
  };

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const moved = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5;
      setDrag(prev => (prev ? { ...prev, curX: e.clientX, curY: e.clientY, moved } : null));
    };
    const onUp = (e: PointerEvent) => {
      if (drag.moved) {
        // Hit-test foundations first, then tableau columns
        let placed = false;
        const dropX = e.clientX;
        const dropY = e.clientY;
        for (let f = 0; f < 4; f++) {
          const el = foundationRefs.current[f];
          if (!el) continue;
          const r = el.getBoundingClientRect();
          if (dropX >= r.left - 18 && dropX <= r.right + 18 && dropY >= r.top - 18 && dropY <= r.bottom + 18) {
            if (tryMove(drag.source, { type: 'foundation', idx: f })) {
              placed = true;
              break;
            }
          }
        }
        if (!placed) {
          for (let c = 0; c < 7; c++) {
            const el = tableauRefs.current[c];
            if (!el) continue;
            const r = el.getBoundingClientRect();
            if (dropX >= r.left - 16 && dropX <= r.right + 16 && dropY >= r.top - 20 && dropY <= r.bottom + 180) {
              if (tryMove(drag.source, { type: 'tableau', col: c })) {
                placed = true;
                break;
              }
            }
          }
        }
      } else {
        // Click-to-select / click-to-move fallback
        if (selected) {
          if (drag.source.type === 'tableau') {
            if (!tryMove(selected, { type: 'tableau', col: drag.source.col })) {
              setSelected(drag.source);
            }
          } else if (drag.source.type === 'foundation') {
            if (!tryMove(selected, { type: 'foundation', idx: drag.source.idx })) {
              setSelected(drag.source);
            }
          } else {
            setSelected(drag.source);
          }
        } else {
          setSelected(drag.source);
        }
      }
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drag, selected, tryMove]);

  const cardSpriteStyle = (card: Card): React.CSSProperties => ({
    width: `${CARD_W}px`,
    height: `${CARD_H}px`,
    backgroundImage: 'url("/win7/solitaire/spritesheet.png")',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: card.faceUp
      ? `${-(card.rank - 1) * CARD_W}px ${-card.suit * CARD_H}px`
      : `${-cardBack * CARD_W}px ${-4 * CARD_H}px`,
    borderRadius: '4px',
  });

  const isBeingDragged = (cardId: string) =>
    Boolean(drag?.moved && drag.cards.some(c => c.id === cardId));

  const isSourceSelected = (src: DragInfo['source']) =>
    JSON.stringify(selected) === JSON.stringify(src);

  const curFelt = FELT_THEMES.find(f => f.id === feltTheme) || FELT_THEMES[0];
  const visibleWaste = game.waste.slice(-Math.min(drawCount === 3 ? 3 : 1, game.waste.length));

  const fmtTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="flex flex-col w-full h-full select-none text-[12px] text-[#111] relative overflow-hidden">
      {/* Classic 20px Windows 7 Game Menu Bar */}
      <div className="win7 flex-shrink-0">
        <ul role="menubar">
          <li
            role="menuitem"
            tabIndex={0}
            onClick={e => {
              const r = e.currentTarget.getBoundingClientRect();
              openContextMenu(r.left, r.bottom + 1, [
                { label: '新游戏(N)   F2', dividerAfter: true, onClick: () => startNewGame() },
                { label: '撤销(U)   Ctrl+Z', disabled: undoStack.length === 0, onClick: handleUndo },
                { label: '提示(H)   H', dividerAfter: true, onClick: showHint },
                { label: '统计信息(S)   F4', onClick: () => setStatsOpen(true) },
                { label: '选项(O)...   F5', onClick: () => setOptionsOpen(true) },
                { label: '更改外观(A)...   F7', dividerAfter: true, onClick: () => setAppearanceOpen(true) },
                { label: '退出(X)', onClick: () => closeWindow(win.id) },
              ]);
            }}
          >
            游戏(G)
          </li>
          <li
            role="menuitem"
            tabIndex={0}
            onClick={e => {
              const r = e.currentTarget.getBoundingClientRect();
              openContextMenu(r.left, r.bottom + 1, [
                { label: '查看帮助(V)   F1', dividerAfter: true, onClick: () => openApp('help') },
                { label: '关于纸牌(A)', onClick: () => setAboutOpen(true) },
              ]);
            }}
          >
            帮助(H)
          </li>
        </ul>
      </div>

      {/* Authentic Windows 7 Green Felt Table */}
      <div
        ref={boardRef}
        className="flex-1 relative overflow-hidden flex flex-col items-center pt-4 px-5"
        style={curFelt.style}
        onClick={() => setSelected(null)}
      >
        <div className="w-full max-w-[650px] flex flex-col gap-5 relative z-10">
          {/* Top Row: Stock + Waste | Spacer | 4 Foundations */}
          <div className="grid grid-cols-7 gap-3 items-start">
            {/* Column 0: Stock Pile */}
            <div className="flex justify-center">
              <div
                onClick={e => { e.stopPropagation(); handleStockClick(); }}
                className={`relative cursor-pointer rounded-[4px] transition-shadow ${
                  hintCardId === 'STOCK' ? 'ring-2 ring-[#ffe46b] shadow-[0_0_12px_#ffe46b]' : ''
                }`}
                style={{
                  width: `${CARD_W}px`,
                  height: `${CARD_H}px`,
                  backgroundImage: game.stock.length === 0 ? 'url("/win7/solitaire/spritesheet.png")' : 'none',
                  backgroundPosition: `${-3 * CARD_W}px ${-4 * CARD_H}px`,
                  boxShadow: game.stock.length === 0 ? 'inset 0 0 0 2px rgba(255,255,255,0.42)' : 'none',
                }}
                title={game.stock.length > 0 ? `剩余 ${game.stock.length} 张牌 — 点击发牌` : '点击重新发牌'}
              >
                {game.stock.slice(-3).map((c, i) => (
                  <div
                    key={c.id}
                    className="absolute shadow-[0_2px_4px_rgba(0,0,0,0.45)] hover:brightness-105"
                    style={{
                      ...cardSpriteStyle(c),
                      left: `${i * 2}px`,
                      top: `${i * 1}px`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Column 1: Waste Pile */}
            <div className="flex justify-center">
              <div className="relative" style={{ width: `${CARD_W}px`, height: `${CARD_H}px` }}>
                {visibleWaste.map((c, idx) => {
                  const isTop = idx === visibleWaste.length - 1;
                  if (isTop && isBeingDragged(c.id)) return null;
                  const src: DragInfo['source'] = { type: 'waste' };
                  return (
                    <div
                      key={c.id}
                      onPointerDown={isTop ? e => startCardDrag(e, src, [c]) : undefined}
                      onDoubleClick={isTop ? e => { e.stopPropagation(); tryAutoFoundation(src); } : undefined}
                      className={`absolute shadow-[0_2px_5px_rgba(0,0,0,0.45)] ${
                        isTop ? 'cursor-pointer hover:shadow-[0_0_6px_2px_rgba(255,255,255,0.8)]' : ''
                      } ${isTop && isSourceSelected(src) ? 'ring-2 ring-[#7cc8ff]' : ''} ${
                        hintCardId === c.id ? 'ring-2 ring-[#ffe46b] shadow-[0_0_12px_#ffe46b]' : ''
                      }`}
                      style={{
                        ...cardSpriteStyle(c),
                        left: `${idx * 16}px`,
                        top: 0,
                        zIndex: idx + 1,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Column 2: Spacer */}
            <div />

            {/* Columns 3..6: 4 Foundation Piles */}
            {game.foundations.map((pile, fIdx) => {
              const top = pile.length > 0 ? pile[pile.length - 1] : null;
              const prevTop = pile.length > 1 ? pile[pile.length - 2] : null;
              const displayCard = top && !isBeingDragged(top.id) ? top : prevTop;
              const src: DragInfo['source'] = { type: 'foundation', idx: fIdx };
              return (
                <div key={fIdx} className="flex justify-center">
                  <div
                    ref={el => { foundationRefs.current[fIdx] = el; }}
                    onClick={e => {
                      e.stopPropagation();
                      if (selected) tryMove(selected, { type: 'foundation', idx: fIdx });
                    }}
                    className="relative rounded-[4px] flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10"
                    style={{
                      width: `${CARD_W}px`,
                      height: `${CARD_H}px`,
                      border: '2px solid rgba(255, 255, 255, 0.36)',
                      backgroundColor: 'rgba(0, 0, 0, 0.14)',
                      boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.28)',
                    }}
                  >
                    {!displayCard ? (
                      <span className="text-white/35 font-serif text-[28px] font-bold select-none">A</span>
                    ) : (
                      <div
                        onPointerDown={e => startCardDrag(e, src, [displayCard])}
                        className="absolute inset-0 shadow-[0_2px_5px_rgba(0,0,0,0.45)]"
                        style={cardSpriteStyle(displayCard)}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Row: 7 Tableau Columns */}
          <div className="grid grid-cols-7 gap-3 items-start">
            {game.tableau.map((pile, colIdx) => {
              let accY = 0;
              return (
                <div key={colIdx} className="flex justify-center">
                  <div
                    ref={el => { tableauRefs.current[colIdx] = el; }}
                    onClick={e => {
                      e.stopPropagation();
                      if (selected) tryMove(selected, { type: 'tableau', col: colIdx });
                    }}
                    className="relative rounded-[4px]"
                    style={{
                      width: `${CARD_W}px`,
                      minHeight: `${CARD_H}px`,
                      boxShadow: pile.length === 0 ? 'inset 0 0 0 2px rgba(255,255,255,0.24)' : 'none',
                      backgroundColor: pile.length === 0 ? 'rgba(0,0,0,0.1)' : 'transparent',
                    }}
                  >
                    {pile.map((card, cardIdx) => {
                      const topPos = accY;
                      accY += card.faceUp ? 22 : 9;
                      if (isBeingDragged(card.id)) return null;
                      const src: DragInfo['source'] = { type: 'tableau', col: colIdx, cardIdx };
                      const isTop = cardIdx === pile.length - 1;
                      return (
                        <div
                          key={card.id}
                          onPointerDown={
                            card.faceUp
                              ? e => startCardDrag(e, src, pile.slice(cardIdx))
                              : undefined
                          }
                          onDoubleClick={
                            card.faceUp && isTop
                              ? e => {
                                  e.stopPropagation();
                                  tryAutoFoundation(src);
                                }
                              : undefined
                          }
                          className={`absolute shadow-[0_2px_5px_rgba(0,0,0,0.45)] ${
                            card.faceUp
                              ? 'cursor-pointer hover:shadow-[0_0_6px_2px_rgba(255,255,255,0.75)]'
                              : ''
                          } ${isSourceSelected(src) ? 'ring-2 ring-[#7cc8ff]' : ''} ${
                            hintCardId === card.id ? 'ring-2 ring-[#ffe46b] shadow-[0_0_12px_#ffe46b]' : ''
                          }`}
                          style={{
                            ...cardSpriteStyle(card),
                            left: 0,
                            top: `${topPos}px`,
                            zIndex: cardIdx + 1,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Auto-Complete Banner */}
        {canAutoComplete && (
          <button
            type="button"
            onClick={e => { e.stopPropagation(); runAutoComplete(); }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-[3px] bg-gradient-to-b from-[#fff8dc] to-[#ffd86b] border border-[#b68216] text-[#3a2600] font-semibold shadow-lg hover:brightness-105 cursor-pointer"
          >
            ✨ 自动完成收牌
          </button>
        )}

        {/* Floating Dragged Card Stack (GPU transform) */}
        {drag?.moved && (
          <div
            className="fixed pointer-events-none z-[9999]"
            style={{
              left: drag.curX - drag.offsetX,
              top: drag.curY - drag.offsetY,
            }}
          >
            {drag.cards.map((c, i) => (
              <div
                key={c.id}
                className="absolute shadow-[0_8px_18px_rgba(0,0,0,0.52)]"
                style={{
                  ...cardSpriteStyle(c),
                  left: 0,
                  top: `${i * 22}px`,
                }}
              />
            ))}
          </div>
        )}

        {/* Classic Victory Waterfall Canvas Overlay */}
        {won && (
          <>
            <canvas
              ref={winCanvasRef}
              width={720}
              height={460}
              className="absolute inset-0 w-full h-full pointer-events-none z-20"
            />
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/20">
              <div className="w-[310px] bg-white border border-[#5a7ea4] shadow-2xl rounded-[3px] overflow-hidden text-[#111]">
                <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
                  获胜
                </div>
                <div className="p-4 flex items-start gap-3">
                  <img src={WIN7_ICONS.solitaire} alt="" className="w-11 h-11 object-contain flex-shrink-0" />
                  <div className="space-y-1">
                    <div className="text-[13px] font-semibold text-[#003399]">恭喜，您赢了！</div>
                    <div>最终得分：{game.score}</div>
                    <div>用时：{fmtTime(elapsed)} · 步数：{game.moves}</div>
                  </div>
                </div>
                <div className="px-3 py-2 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end gap-2 win7">
                  <button type="button" className="default" onClick={() => startNewGame()}>再玩一局</button>
                  <button type="button" onClick={() => closeWindow(win.id)}>退出</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Authentic Windows 7 Solitaire Bottom Frosted Status Bar */}
      <div
        className="h-[24px] px-3 flex items-center justify-between text-[11.5px] text-white/95 border-t border-white/20 flex-shrink-0"
        style={{
          background:
            feltTheme === 'blue'
              ? 'linear-gradient(180deg, #16497a 0%, #0d3258 100%)'
              : feltTheme === 'crimson'
              ? 'linear-gradient(180deg, #6c1522 0%, #480b14 100%)'
              : 'linear-gradient(180deg, #12612b 0%, #0a421c 100%)',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className="text-white/90 hover:text-[#ffe478] disabled:opacity-40 cursor-pointer"
          >
            ↩ 撤销
          </button>
          <button
            type="button"
            onClick={showHint}
            className="text-white/90 hover:text-[#ffe478] cursor-pointer"
          >
            💡 提示
          </button>
          <button
            type="button"
            onClick={() => setAppearanceOpen(true)}
            className="text-white/90 hover:text-[#ffe478] cursor-pointer"
          >
            🎨 更改外观
          </button>
        </div>

        <div className="flex items-center gap-5 font-medium tabular-nums">
          <span>得分: {scoring === 'vegas' ? `$${game.score}` : game.score}</span>
          <span>步数: {game.moves}</span>
          <span>时间: {fmtTime(elapsed)}</span>
        </div>
      </div>

      {/* Options Modal */}
      {optionsOpen && (
        <div className="absolute inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setOptionsOpen(false)}>
          <div className="w-[320px] bg-[#f0f0f0] border border-[#5a7ea4] shadow-2xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              纸牌选项
            </div>
            <div className="p-3.5 space-y-3 text-[12px]">
              <fieldset className="border border-[#c8d2df] rounded-[2px] p-2.5 space-y-1.5">
                <legend className="px-1 text-[#003399]">翻牌</legend>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={drawCount === 1} onChange={() => setDrawCount(1)} />
                  <span>翻一张牌(O)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={drawCount === 3} onChange={() => setDrawCount(3)} />
                  <span>翻三张牌(T)</span>
                </label>
              </fieldset>
              <fieldset className="border border-[#c8d2df] rounded-[2px] p-2.5 space-y-1.5">
                <legend className="px-1 text-[#003399]">计分</legend>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={scoring === 'standard'} onChange={() => setScoring('standard')} />
                  <span>标准(S)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={scoring === 'vegas'} onChange={() => setScoring('vegas')} />
                  <span>维加斯(V)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={scoring === 'none'} onChange={() => setScoring('none')} />
                  <span>无(N)</span>
                </label>
              </fieldset>
            </div>
            <div className="px-3 py-2 bg-[#e8e8e8] border-t border-[#d0d0d0] flex justify-end gap-2 win7">
              <button type="button" className="default" onClick={() => setOptionsOpen(false)}>确定</button>
            </div>
          </div>
        </div>
      )}

      {/* Authentic Windows 7 "更改外观" Dialog (Real Card Back Sprites + Felt Tables) */}
      {appearanceOpen && (
        <div className="absolute inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setAppearanceOpen(false)}>
          <div className="w-[410px] bg-[#f0f0f0] border border-[#5a7ea4] shadow-2xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              更改外观
            </div>
            <div className="p-3.5 space-y-3 text-[12px]">
              <div>
                <div className="text-[#003399] font-semibold mb-1.5">选择纸牌背面</div>
                <div className="flex gap-3">
                  {CARD_BACKS.map(b => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setCardBack(b.id)}
                      className={`p-1.5 rounded-[3px] border flex flex-col items-center gap-1 cursor-pointer ${
                        cardBack === b.id ? 'bg-[#d5e8fa] border-[#3c7fb1] ring-1 ring-[#3c7fb1]' : 'bg-white border-[#b6c5d8]'
                      }`}
                    >
                      <div
                        style={{
                          width: `${CARD_W}px`,
                          height: `${CARD_H}px`,
                          backgroundImage: 'url("/win7/solitaire/spritesheet.png")',
                          backgroundPosition: `${-b.id * CARD_W}px ${-4 * CARD_H}px`,
                          borderRadius: '4px',
                        }}
                      />
                      <span className="text-[11px]">{b.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[#003399] font-semibold mb-1.5">选择桌面背景</div>
                <div className="grid grid-cols-3 gap-2">
                  {FELT_THEMES.map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFeltTheme(f.id)}
                      className={`p-1.5 rounded-[3px] border flex flex-col items-center gap-1 cursor-pointer ${
                        feltTheme === f.id ? 'bg-[#d5e8fa] border-[#3c7fb1]' : 'bg-white border-[#b6c5d8]'
                      }`}
                    >
                      <div className="w-full h-[38px] rounded-[2px] border border-black/25" style={f.style} />
                      <span className="text-[11px]">{f.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-3 py-2 bg-[#e8e8e8] border-t border-[#d0d0d0] flex justify-end win7">
              <button type="button" className="default" onClick={() => setAppearanceOpen(false)}>确定</button>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Modal */}
      {statsOpen && (
        <div className="absolute inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setStatsOpen(false)}>
          <div className="w-[290px] bg-white border border-[#5a7ea4] shadow-2xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              纸牌统计信息
            </div>
            <div className="p-4 space-y-1.5 text-[12px]">
              <div className="flex justify-between"><span>已玩游戏:</span><span className="font-semibold">{stats.played}</span></div>
              <div className="flex justify-between"><span>已获胜游戏:</span><span className="font-semibold">{stats.won}</span></div>
              <div className="flex justify-between"><span>获胜率:</span><span className="font-semibold">{Math.round((stats.won / Math.max(1, stats.played)) * 100)}%</span></div>
              <div className="flex justify-between"><span>最高得分:</span><span className="font-semibold">{Math.max(stats.bestScore, game.score)}</span></div>
            </div>
            <div className="px-3 py-2 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end win7">
              <button type="button" className="default" onClick={() => setStatsOpen(false)}>关闭</button>
            </div>
          </div>
        </div>
      )}

      {/* About Solitaire Modal */}
      {aboutOpen && (
        <div className="absolute inset-0 z-50 bg-black/30 flex items-center justify-center" onClick={() => setAboutOpen(false)}>
          <div className="w-[330px] bg-white border border-[#5a7ea4] shadow-2xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
              关于“纸牌”
            </div>
            <div className="p-4 flex items-start gap-3">
              <img src={WIN7_ICONS.solitaire} alt="" className="w-11 h-11 object-contain flex-shrink-0" />
              <div className="text-[12px] leading-relaxed">
                <div className="font-semibold text-[13px] text-[#003399]">Windows 7 纸牌 (Solitaire)</div>
                <div>版本 6.1 (内部版本 7601: Service Pack 1)</div>
                <div className="text-[#555] mt-1">© 2009 Microsoft Corporation。保留所有权利。</div>
              </div>
            </div>
            <div className="px-3 py-2 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end win7">
              <button type="button" className="default" onClick={() => setAboutOpen(false)}>确定</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
