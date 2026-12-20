import React, { useEffect, useRef, useState } from 'react';
import { ContextMenuItem } from './types';
import { useOS } from './OSContext';

const MenuList: React.FC<{ items: ContextMenuItem[]; onClose: () => void; isSub?: boolean }> = ({
  items,
  onClose,
  isSub,
}) => {
  return (
    <ul role="menu" className="can-hover" style={isSub ? { minWidth: '166px' } : undefined}>
      {items.map((item, idx) => {
        const key = item.id || `${item.label}-${idx}`;
        const hasSub = item.submenu && item.submenu.length > 0;
        if (hasSub) {
          return (
            <React.Fragment key={key}>
              <li
                role="menuitem"
                tabIndex={0}
                aria-haspopup="true"
                aria-disabled={item.disabled ? 'true' : undefined}
              >
                {item.icon && <img src={item.icon} alt="" />}
                <span>{item.label}</span>
                <MenuList items={item.submenu!} onClose={onClose} isSub />
              </li>
              {item.dividerAfter && <li className="win7-menu-divider" role="separator" />}
            </React.Fragment>
          );
        }
        return (
          <React.Fragment key={key}>
            <li
              role="menuitem"
              aria-disabled={item.disabled ? 'true' : undefined}
            >
              {item.radio ? (
                <span className="menu-radio" />
              ) : item.checked ? (
                <span className="menu-check">✓</span>
              ) : item.icon ? (
                <img src={item.icon} alt="" />
              ) : null}
              <button
                type="button"
                disabled={item.disabled}
                style={{ fontWeight: item.bold ? 600 : 400 }}
                onClick={e => {
                  e.stopPropagation();
                  if (item.disabled) return;
                  item.onClick?.();
                  onClose();
                }}
              >
                <span>{item.label}</span>
                {item.shortcut && (
                  <span className="menu-shortcut">
                    {item.shortcut}
                  </span>
                )}
              </button>
            </li>
            {item.dividerAfter && <li className="win7-menu-divider" role="separator" />}
          </React.Fragment>
        );
      })}
    </ul>
  );
};

export const Win7ContextMenu: React.FC = () => {
  const { contextMenu, closeContextMenu } = useOS();
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  useEffect(() => {
    if (!contextMenu) return;
    // Measure and clamp inside viewport
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight - 40;
    const left = contextMenu.x + rect.width + 6 > vw ? Math.max(4, vw - rect.width - 6) : contextMenu.x;
    const top = contextMenu.y + rect.height + 6 > vh ? Math.max(4, vh - rect.height - 6) : contextMenu.y;
    setPos({ left, top });
  }, [contextMenu]);

  useEffect(() => {
    if (!contextMenu) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && ref.current.contains(e.target as Node)) return;
      closeContextMenu();
    };
    const onBlur = () => closeContextMenu();
    document.addEventListener('mousedown', onDown, true);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu) return null;

  return (
    <div
      ref={ref}
      className="win7 win7-context-menu-portal"
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={e => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <MenuList items={contextMenu.items} onClose={closeContextMenu} />
    </div>
  );
};
