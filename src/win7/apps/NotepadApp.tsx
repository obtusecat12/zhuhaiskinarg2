import React, { useState, useEffect, useRef } from 'react';
import { useOS } from '../OSContext';
import { WinWindow } from '../types';

export const NotepadApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { vfs, updateFileContent, createTextFile, setWindowTitle, closeWindow, notify } = useOS();

  const [fileId, setFileId] = useState<string | null>((win.payload?.fileId as string) || null);
  const existingNode = fileId ? vfs.find(n => n.id === fileId) : null;

  const [text, setText] = useState<string>(existingNode?.content || '');
  const [isDirty, setIsDirty] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const [showStatusBar, setShowStatusBar] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const name = existingNode?.name || '无标题';
    setWindowTitle(win.id, `${isDirty ? '*' : ''}${name} - 记事本`);
  }, [existingNode?.name, isDirty, win.id, setWindowTitle]);

  const handleSave = () => {
    if (fileId && existingNode) {
      updateFileContent(fileId, text);
      setIsDirty(false);
      notify('记事本', `已保存 ${existingNode.name}`);
    } else {
      const created = createTextFile('folder_documents', '新建文本文档.txt', text);
      setFileId(created.id);
      setIsDirty(false);
      notify('记事本', `已保存到 文档\\${created.name}`);
    }
  };

  const handleNew = () => {
    setFileId(null);
    setText('');
    setIsDirty(false);
  };

  const insertDateTime = () => {
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} 2016/${now.getMonth() + 1}/${now.getDate()}`;
    setText(prev => prev + stamp);
    setIsDirty(true);
  };

  const updateCursorStats = () => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const lines = before.split('\n');
    setCursorPos({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  };

  return (
    <div className="flex flex-col w-full h-full bg-white text-black">
      {/* Authentic 7.css MenuBar */}
      <div className="win7 flex-shrink-0">
      <ul role="menubar" className="can-hover" style={{ borderBottom: '1px solid #d5dce6' }}>
        <li role="menuitem" tabIndex={0} aria-haspopup="true">
          文件(F)
          <ul role="menu">
            <li role="menuitem">
              <button type="button" onClick={handleNew}>
                新建(N) <span>Ctrl+N</span>
              </button>
            </li>
            <li role="menuitem">
              <button type="button" onClick={handleSave}>
                保存(S) <span>Ctrl+S</span>
              </button>
            </li>
            <li role="menuitem" className="has-divider">
              <button
                type="button"
                onClick={() => {
                  const created = createTextFile('folder_desktop', '记事本另存为.txt', text);
                  setFileId(created.id);
                  setIsDirty(false);
                  notify('记事本', `已另存为 桌面\\${created.name}`);
                }}
              >
                另存为(A)...
              </button>
            </li>
            <li role="menuitem">
              <button type="button" onClick={() => closeWindow(win.id)}>
                退出(X)
              </button>
            </li>
          </ul>
        </li>
        <li role="menuitem" tabIndex={0} aria-haspopup="true">
          编辑(E)
          <ul role="menu">
            <li role="menuitem">
              <button
                type="button"
                onClick={() => {
                  textareaRef.current?.select();
                }}
              >
                全选(A) <span>Ctrl+A</span>
              </button>
            </li>
            <li role="menuitem">
              <button type="button" onClick={insertDateTime}>
                时间/日期(D) <span>F5</span>
              </button>
            </li>
          </ul>
        </li>
        <li role="menuitem" tabIndex={0} aria-haspopup="true">
          格式(O)
          <ul role="menu">
            <li role="menuitem">
              <button type="button" onClick={() => setWordWrap(w => !w)}>
                {wordWrap ? '✓ 自动换行(W)' : '自动换行(W)'}
              </button>
            </li>
            <li role="menuitem">
              <button type="button" onClick={() => setFontSize(s => Math.min(22, s + 2))}>
                增大字号 (+)
              </button>
            </li>
            <li role="menuitem">
              <button type="button" onClick={() => setFontSize(s => Math.max(11, s - 2))}>
                减小字号 (-)
              </button>
            </li>
          </ul>
        </li>
        <li role="menuitem" tabIndex={0} aria-haspopup="true">
          查看(V)
          <ul role="menu">
            <li role="menuitem">
              <button type="button" onClick={() => setShowStatusBar(s => !s)}>
                {showStatusBar ? '✓ 状态栏(S)' : '状态栏(S)'}
              </button>
            </li>
          </ul>
        </li>
        <li role="menuitem" tabIndex={0} aria-haspopup="true">
          帮助(H)
          <ul role="menu">
            <li role="menuitem">
              <button
                type="button"
                onClick={() => notify('关于记事本', 'Windows 7 记事本 (版本 6.1 内部版本 7601: Service Pack 1)')}
              >
                关于记事本(A)
              </button>
            </li>
          </ul>
        </li>
      </ul>
      </div>

      {/* Editor Area */}
      <textarea
        ref={textareaRef}
        value={text}
        onChange={e => {
          setText(e.target.value);
          setIsDirty(true);
          updateCursorStats();
        }}
        onKeyUp={updateCursorStats}
        onClick={updateCursorStats}
        onKeyDown={e => {
          if (e.ctrlKey && e.key.toLowerCase() === 's') {
            e.preventDefault();
            handleSave();
          } else if (e.key === 'F5') {
            e.preventDefault();
            insertDateTime();
          }
        }}
        wrap={wordWrap ? 'soft' : 'off'}
        spellCheck={false}
        className="flex-1 w-full resize-none border-none outline-none px-1.5 py-1 has-scrollbar select-text"
        style={{
          fontFamily: '"SimSun", "NSimSun", "Consolas", "Noto Sans Mono CJK SC", monospace',
          fontSize: `${fontSize}px`,
          lineHeight: 1.45,
          whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
        }}
      />

      {/* Authentic 7.css Status Bar (scoped in .win7 for crisp 22px Win7 metrics) */}
      {showStatusBar && (
        <div className="win7 flex-shrink-0">
          <div className="status-bar">
            <p className="status-bar-field">UTF-8</p>
            <p className="status-bar-field" style={{ flexGrow: 0, minWidth: '148px', justifyContent: 'flex-end' }}>
              第 {cursorPos.line} 行，第 {cursorPos.col} 列
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
