import React, { useRef, useState } from 'react';
import { useOS } from '../OSContext';
import { WIN7_ICONS } from '../assets';
import { WinWindow } from '../types';
import { Win7Window } from '../Win7Window';
import { win7Sound } from '../sounds';

const ZOOM_STOPS = [50, 75, 100, 125, 150, 200];

export const WordPadApp: React.FC<{ win: WinWindow }> = ({ win }) => {
  const { notify, closeWindow, openApp, openContextMenu } = useOS();
  const editorRef = useRef<HTMLDivElement>(null);

  const [ribbonTab, setRibbonTab] = useState<'home' | 'view'>('home');
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findText, setFindText] = useState('');

  const [fontFamily, setFontFamily] = useState('Microsoft YaHei');
  const [fontSize, setFontSize] = useState('3');
  const [textColor, setTextColor] = useState('#111111');
  const [showRuler, setShowRuler] = useState(true);
  const [showStatusBar, setShowStatusBar] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [docName, setDocName] = useState('文档');

  const exec = (cmd: string, val?: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, val);
    } catch {
      // ignore unsupported execCommand
    }
  };

  const insertDateTime = () => {
    const now = new Date();
    const str = `2016年${now.getMonth() + 1}月${now.getDate()}日 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    exec('insertText', str);
  };

  const handleSave = () => {
    win7Sound.play('ding');
    notify('写字板', `已将“${docName}.rtf”保存到 文档 库。`, WIN7_ICONS.wordpad);
    setFileMenuOpen(false);
  };

  const handleNew = () => {
    if (editorRef.current) editorRef.current.innerHTML = '';
    setDocName('文档');
    setFileMenuOpen(false);
  };

  const wordpadQatTitleBar = (
    <div className="flex items-center flex-1 min-w-0 h-[28px] pr-2">
      <div className="flex items-center gap-[1px] win7-no-drag flex-shrink-0">
        <img src={WIN7_ICONS.wordpad} alt="" className="w-4 h-4 object-contain mr-1" draggable={false} />
        <span className="win7-qat-sep" />
        <button type="button" className="win7-qat-btn" title="保存 (Ctrl+S)" onClick={handleSave}>
          <img src="/win7/paint/qat_save.png" alt="保存" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button type="button" className="win7-qat-btn" title="撤销 (Ctrl+Z)" onClick={() => exec('undo')}>
          <img src="/win7/paint/qat_undo.png" alt="撤销" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button type="button" className="win7-qat-btn" title="重复 (Ctrl+Y)" onClick={() => exec('redo')}>
          <img src="/win7/paint/qat_redo.png" alt="重复" className="w-4 h-4 object-contain" draggable={false} />
        </button>
        <button
          type="button"
          className="win7-qat-btn !w-[13px] text-[9px] text-[#111]"
          title="自定义快速访问工具栏"
          onClick={e =>
            openContextMenu(e.clientX, e.clientY, [
              { label: '新建', onClick: handleNew },
              { label: '保存', checked: true, onClick: handleSave },
              { label: '撤销', checked: true, onClick: () => exec('undo') },
              { label: '重复', checked: true, dividerAfter: true, onClick: () => exec('redo') },
              { label: ribbonCollapsed ? '展开功能区' : '最小化功能区', onClick: () => setRibbonCollapsed(v => !v) },
            ])
          }
        >
          ▾
        </button>
        <span className="win7-qat-sep" />
      </div>
      <div className="win7-aero-title-text ml-1.5">{docName} - 写字板</div>
    </div>
  );

  return (
    <Win7Window
      win={win}
      customTitleBarContent={wordpadQatTitleBar}
      titleBarClassName="win7-wlm-titlebar"
    >
      <div
        className="flex flex-col w-full h-full bg-[#cfd9e8] text-[12px] text-[#111] select-none relative"
        onClick={() => fileMenuOpen && setFileMenuOpen(false)}
      >
        {/* Scenic Ribbon Tab Bar */}
        <div className="win7-ribbon-tabs relative" onClick={e => e.stopPropagation()}>
          <button
            type="button"
            className="win7-ribbon-file-btn"
            onClick={() => setFileMenuOpen(o => !o)}
          >
            <span>文件</span>
            <span className="text-[9px] ml-0.5">▾</span>
          </button>
          <button
            type="button"
            className={`win7-ribbon-tab ${ribbonTab === 'home' ? 'active' : ''}`}
            onClick={() => { setRibbonTab('home'); setRibbonCollapsed(false); }}
          >
            主页
          </button>
          <button
            type="button"
            className={`win7-ribbon-tab ${ribbonTab === 'view' ? 'active' : ''}`}
            onClick={() => { setRibbonTab('view'); setRibbonCollapsed(false); }}
          >
            查看
          </button>

          <div className="ml-auto flex items-center gap-1 pr-1">
            <button
              type="button"
              className="w-[20px] h-[18px] rounded-[2px] hover:bg-[#dcebfc] flex items-center justify-center text-[10px] text-[#264b78]"
              onClick={() => setRibbonCollapsed(v => !v)}
              title={ribbonCollapsed ? '展开功能区' : '最小化功能区'}
            >
              {ribbonCollapsed ? '⌄' : '⌃'}
            </button>
            <button
              type="button"
              className="w-[20px] h-[18px] rounded-[2px] hover:bg-[#dcebfc] flex items-center justify-center"
              title="写字板帮助 (F1)"
              onClick={() => openApp('help')}
            >
              <img src="/win7/photoviewer/help_16.png" alt="?" className="w-[15px] h-[15px] object-contain" draggable={false} />
            </button>
          </div>

          {fileMenuOpen && (
            <div
              className="absolute top-[24px] left-0 z-50 w-[310px] bg-[#fbfcfe] border border-[#8492a6] shadow-[0_6px_18px_rgba(0,0,0,0.32)] flex rounded-b-[3px] overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-[175px] bg-white border-r border-[#d4dce7] py-1">
                {[
                  { icon: '/win7/paint/file_new.png', label: '新建(N)', act: handleNew },
                  { icon: '/win7/paint/file_open.png', label: '打开(O)', act: () => { openApp('explorer', { folderId: 'folder_documents' }); setFileMenuOpen(false); } },
                  { icon: '/win7/paint/file_save.png', label: '保存(S)', act: handleSave },
                  { icon: '/win7/paint/file_saveas.png', label: '另存为(A)', act: handleSave, divider: true },
                  { icon: '/win7/paint/file_print.png', label: '打印(P)', act: () => { notify('打印', '未检测到已连接的本地打印机。', WIN7_ICONS.wordpad); setFileMenuOpen(false); } },
                  { icon: '/win7/paint/file_email.png', label: '以电子邮件发送(D)', act: () => { openApp('mail'); setFileMenuOpen(false); }, divider: true },
                  { icon: '/win7/paint/file_about.png', label: '关于写字板(T)', act: () => { setAboutOpen(true); setFileMenuOpen(false); } },
                  { icon: '/win7/paint/file_exit.png', label: '退出(X)', act: () => closeWindow(win.id) },
                ].map(item => (
                  <React.Fragment key={item.label}>
                    <button
                      type="button"
                      className="w-full px-2.5 py-1.5 flex items-center gap-2.5 text-left text-[12px] text-[#111] hover:bg-[#d8ecff]"
                      onClick={item.act}
                    >
                      <img src={item.icon} alt="" className="w-[22px] h-[22px] object-contain flex-shrink-0" draggable={false} />
                      <span>{item.label}</span>
                    </button>
                    {item.divider && <div className="my-0.5 mx-2 h-[1px] bg-[#d9e2ec]" />}
                  </React.Fragment>
                ))}
              </div>
              <div className="flex-1 bg-[#f5f8fc] p-2.5 text-[11px]">
                <div className="font-semibold text-[#1e395b] border-b border-[#d4dce7] pb-1 mb-1.5">最近使用的文档</div>
                <div className="text-[#556b84] space-y-1">
                  <div className="px-1 py-0.5 rounded hover:bg-[#dcebfc] cursor-pointer" onClick={() => setFileMenuOpen(false)}>1  2016秋季学期笔记.rtf</div>
                  <div className="px-1 py-0.5 rounded hover:bg-[#dcebfc] cursor-pointer" onClick={() => setFileMenuOpen(false)}>2  读书心得.docx</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scenic Ribbon Body — uniform 66px content rail matching Windows 7 WordPad 1:1 */}
        {!ribbonCollapsed && (
          <div className="win7-ribbon-body !min-h-[90px] !py-[4px] !px-[6px] !gap-0 overflow-x-auto">
            {ribbonTab === 'home' ? (
              <>
                {/* 剪贴板 */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content">
                    <button type="button" className="win7-scenic-big-btn" onClick={() => exec('paste')}>
                      <img src="/win7/paint/paste_32.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span>粘贴</span>
                      <span className="win7-scenic-caret">▾</span>
                    </button>
                    <div className="flex flex-col">
                      <button type="button" className="win7-ribbon-sm-btn" onClick={() => exec('cut')}>
                        <img src="/win7/paint/cut_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>剪切</span>
                      </button>
                      <button type="button" className="win7-ribbon-sm-btn" onClick={() => exec('copy')}>
                        <img src="/win7/paint/copy_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                        <span>复制</span>
                      </button>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">剪贴板</div>
                </div>

                {/* 字体 */}
                <div className="win7-ribbon-group !px-2.5">
                  <div className="win7-scenic-content !flex-col justify-center !gap-[6px]">
                    <div className="flex items-center gap-1">
                      <select
                        value={fontFamily}
                        onChange={e => {
                          setFontFamily(e.target.value);
                          exec('fontName', e.target.value);
                        }}
                        className="h-[22px] w-[124px] bg-white border border-[#9cb0c7] px-1 text-[11.5px] leading-none"
                      >
                        <option value="Microsoft YaHei">微软雅黑</option>
                        <option value="SimSun">宋体</option>
                        <option value="SimHei">黑体</option>
                        <option value="KaiTi">楷体</option>
                        <option value="Segoe UI">Segoe UI</option>
                        <option value="Consolas">Consolas</option>
                        <option value="Times New Roman">Times New Roman</option>
                      </select>
                      <select
                        value={fontSize}
                        onChange={e => {
                          setFontSize(e.target.value);
                          exec('fontSize', e.target.value);
                        }}
                        className="h-[22px] w-[46px] bg-white border border-[#9cb0c7] px-1 text-[11.5px] leading-none"
                      >
                        <option value="1">8</option>
                        <option value="2">10</option>
                        <option value="3">12</option>
                        <option value="4">14</option>
                        <option value="5">18</option>
                        <option value="6">24</option>
                        <option value="7">36</option>
                      </select>
                      <button
                        type="button"
                        className="win7-paint-toolbtn !w-[22px] !h-[22px] text-[11px] font-semibold text-[#1e395b]"
                        title="增大字体"
                        onClick={() => {
                          const next = String(Math.min(7, Number(fontSize) + 1));
                          setFontSize(next);
                          exec('fontSize', next);
                        }}
                      >
                        A<sup className="text-[8px] text-[#2872c4]">▲</sup>
                      </button>
                      <button
                        type="button"
                        className="win7-paint-toolbtn !w-[22px] !h-[22px] text-[10px] font-semibold text-[#1e395b]"
                        title="缩小字体"
                        onClick={() => {
                          const next = String(Math.max(1, Number(fontSize) - 1));
                          setFontSize(next);
                          exec('fontSize', next);
                        }}
                      >
                        A<sup className="text-[7px] text-[#2872c4]">▼</sup>
                      </button>
                    </div>
                    <div className="flex items-center gap-[2px]">
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px] font-bold text-[12px]" title="加粗 (Ctrl+B)" onClick={() => exec('bold')}>B</button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px] italic font-serif text-[12px]" title="倾斜 (Ctrl+I)" onClick={() => exec('italic')}>I</button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px] underline text-[12px]" title="下划线 (Ctrl+U)" onClick={() => exec('underline')}>U</button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px] line-through text-[11px]" title="删除线" onClick={() => exec('strikeThrough')}>abc</button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px] text-[11px]" title="下标" onClick={() => exec('subscript')}>x₂</button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px] text-[11px]" title="上标" onClick={() => exec('superscript')}>x²</button>
                      <span className="w-[1px] h-[16px] bg-[#b6c5d8] mx-1" />
                      <label className="win7-paint-toolbtn !w-[22px] !h-[22px] cursor-pointer relative" title="文本颜色">
                        <span className="font-bold text-[12px] leading-none" style={{ borderBottom: `3px solid ${textColor}` }}>A</span>
                        <input
                          type="color"
                          value={textColor}
                          onChange={e => {
                            setTextColor(e.target.value);
                            exec('foreColor', e.target.value);
                          }}
                          className="opacity-0 absolute inset-0 cursor-pointer"
                        />
                      </label>
                      <button
                        type="button"
                        className="win7-paint-toolbtn !w-[22px] !h-[22px] text-[11px]"
                        title="文本突出显示颜色"
                        onClick={() => exec('hiliteColor', '#fff380')}
                      >
                        <span className="px-0.5 bg-[#fff200] font-semibold leading-none">ab</span>
                      </button>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">字体</div>
                </div>

                {/* 段落 — crisp pixel-aligned 16x16 Win7 SVG paragraph icons */}
                <div className="win7-ribbon-group !px-2.5">
                  <div className="win7-scenic-content !flex-col justify-center !gap-[6px]">
                    <div className="flex items-center gap-[2px]">
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="减少缩进" onClick={() => exec('outdent')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v1.2H2zm5 3h7v1.2H7zm0 3h7v1.2H7zM2 12h12v1.2H2z" fill="#465c78"/><path d="M5.5 6.2L2.2 8.2l3.3 2V6.2z" fill="#2c75c9"/></svg>
                      </button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="增加缩进" onClick={() => exec('indent')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v1.2H2zm5 3h7v1.2H7zm0 3h7v1.2H7zM2 12h12v1.2H2z" fill="#465c78"/><path d="M2.2 6.2l3.3 2-3.3 2V6.2z" fill="#2c75c9"/></svg>
                      </button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="启动列表" onClick={() => exec('insertUnorderedList')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="3.2" cy="4" r="1.2" fill="#2c75c9"/><circle cx="3.2" cy="8" r="1.2" fill="#2c75c9"/><circle cx="3.2" cy="12" r="1.2" fill="#2c75c9"/><path d="M6 3.4h8v1.2H6zm0 4h8v1.2H6zm0 4h8v1.2H6z" fill="#465c78"/></svg>
                      </button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="编号列表" onClick={() => exec('insertOrderedList')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><text x="1.5" y="5.5" fontSize="5" fill="#2c75c9" fontFamily="sans-serif">1</text><text x="1.5" y="9.5" fontSize="5" fill="#2c75c9" fontFamily="sans-serif">2</text><text x="1.5" y="13.5" fontSize="5" fill="#2c75c9" fontFamily="sans-serif">3</text><path d="M6 3.4h8v1.2H6zm0 4h8v1.2H6zm0 4h8v1.2H6z" fill="#465c78"/></svg>
                      </button>
                    </div>
                    <div className="flex items-center gap-[2px]">
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="文本左对齐" onClick={() => exec('justifyLeft')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v1.3H2zm0 3h8.5v1.3H2zm0 3h12v1.3H2zm0 3h8.5v1.3H2z" fill="#465c78"/></svg>
                      </button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="居中" onClick={() => exec('justifyCenter')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v1.3H2zm2 3h8v1.3H4zm-2 3h12v1.3H2zm2 3h8v1.3H4z" fill="#465c78"/></svg>
                      </button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="文本右对齐" onClick={() => exec('justifyRight')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v1.3H2zm3.5 3H14v1.3H5.5zM2 9h12v1.3H2zm3.5 3H14v1.3H5.5z" fill="#465c78"/></svg>
                      </button>
                      <button type="button" className="win7-paint-toolbtn !w-[22px] !h-[22px]" title="两端对齐" onClick={() => exec('justifyFull')}>
                        <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v1.3H2zm0 3h12v1.3H2zm0 3h12v1.3H2zm0 3h12v1.3H2z" fill="#465c78"/></svg>
                      </button>
                    </div>
                  </div>
                  <div className="win7-ribbon-group-title">段落</div>
                </div>

                {/* 插入 — uniform 32x32 Win7 icons on exact same 66px top rail! */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !gap-1">
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => openApp('explorer', { folderId: 'folder_pictures' })}
                    >
                      <img src="/win7/paint/file_props.png" alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span>图片</span>
                    </button>
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={() => openApp('paint')}
                    >
                      <img src={WIN7_ICONS.paint} alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span>画图绘图</span>
                    </button>
                    <button
                      type="button"
                      className="win7-scenic-big-btn"
                      onClick={insertDateTime}
                    >
                      <img src={WIN7_ICONS.datetime} alt="" className="w-8 h-8 object-contain" draggable={false} />
                      <span>日期和时间</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">插入</div>
                </div>

                {/* 编辑 — full 3-row 22px stack matching Windows 7 WordPad! */}
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !flex-col !gap-0">
                    <button type="button" className="win7-ribbon-sm-btn" onClick={() => setFindOpen(v => !v)}>
                      <img src="/win7/paint/tool_magnifier.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                      <span>查找</span>
                    </button>
                    <button type="button" className="win7-ribbon-sm-btn" onClick={() => setFindOpen(true)}>
                      <img src="/win7/paint/qat_redo.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                      <span>替换</span>
                    </button>
                    <button type="button" className="win7-ribbon-sm-btn" onClick={() => exec('selectAll')}>
                      <img src="/win7/paint/crop_16.png" alt="" className="w-4 h-4 object-contain" draggable={false} />
                      <span>全选</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">编辑</div>
                </div>
              </>
            ) : (
              /* VIEW TAB */
              <>
                <div className="win7-ribbon-group !px-2">
                  <div className="win7-scenic-content !gap-1">
                    <button type="button" className="win7-scenic-big-btn" onClick={() => setZoom(z => Math.min(200, z + 25))}>
                      <img src="/win7/paint/zoom_in_32.png" alt="放大" className="w-8 h-8 object-contain" draggable={false} />
                      <span>放大</span>
                    </button>
                    <button type="button" className="win7-scenic-big-btn" onClick={() => setZoom(z => Math.max(50, z - 25))}>
                      <img src="/win7/paint/zoom_out_32.png" alt="缩小" className="w-8 h-8 object-contain" draggable={false} />
                      <span>缩小</span>
                    </button>
                    <button type="button" className="win7-scenic-big-btn" onClick={() => setZoom(100)}>
                      <img src="/win7/paint/zoom_100_32.png" alt="100%" className="w-8 h-8 object-contain" draggable={false} />
                      <span>100%</span>
                    </button>
                  </div>
                  <div className="win7-ribbon-group-title">缩放</div>
                </div>
                <div className="win7-ribbon-group !px-3">
                  <div className="win7-scenic-content !flex-col justify-center !gap-1.5 text-[#1e395b]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showRuler} onChange={e => setShowRuler(e.target.checked)} />
                      <span>标尺</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={showStatusBar} onChange={e => setShowStatusBar(e.target.checked)} />
                      <span>状态栏</span>
                    </label>
                  </div>
                  <div className="win7-ribbon-group-title">显示或隐藏</div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Find Bar */}
        {findOpen && (
          <div className="px-3 py-1 bg-[#eef4fb] border-b border-[#b9c8dc] flex items-center gap-2 text-[12px]">
            <span>查找内容:</span>
            <input
              type="text"
              value={findText}
              onChange={e => setFindText(e.target.value)}
              className="bg-white border border-[#8e9eb2] px-1.5 py-0.5 w-[180px]"
              placeholder="输入关键词..."
            />
            <button
              type="button"
              className="px-2 py-0.5 bg-white border border-[#8e9eb2] rounded-[2px] hover:bg-[#e5f1fd]"
              onClick={() => {
                if (findText && (window as any).find) (window as any).find(findText);
              }}
            >
              查找下一个
            </button>
            <button type="button" className="ml-auto text-[#555] hover:text-black" onClick={() => setFindOpen(false)}>✕</button>
          </div>
        )}

        {/* Authentic Horizontal Document Ruler */}
        {showRuler && (
          <div className="h-[22px] bg-[#edf3fa] border-b border-[#b6c5d8] flex items-center justify-center flex-shrink-0 overflow-hidden">
            <div className="w-[680px] h-[16px] bg-white border border-[#b5c4d6] flex items-end relative text-[9px] text-[#566b84] select-none">
              {Array.from({ length: 17 }).map((_, cm) => (
                <div key={cm} className="flex-1 h-full border-r border-[#d4dfec] relative flex items-center justify-center">
                  {cm > 0 && cm < 17 ? cm : ''}
                </div>
              ))}
              {/* Classic Win7 WordPad Indent Triangles */}
              <div className="absolute left-0 top-0 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#5c7ea8]" />
              <div className="absolute right-0 bottom-0 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[#5c7ea8]" />
            </div>
          </div>
        )}

        {/* White A4 Page Document Surface */}
        <div className="flex-1 overflow-auto bg-[#d4deec] py-4 px-6 flex justify-center">
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            className="bg-white border border-[#a5b5c8] shadow-[0_2px_10px_rgba(25,45,75,0.18)] outline-none select-text text-[#111] leading-relaxed"
            style={{
              width: `${Math.round((680 * zoom) / 100)}px`,
              minHeight: `${Math.round((640 * zoom) / 100)}px`,
              padding: `${Math.round((48 * zoom) / 100)}px ${Math.round((56 * zoom) / 100)}px`,
              fontFamily,
              fontSize: `${Math.round((13.5 * zoom) / 100)}px`,
            }}
          >
            <p style={{ fontSize: '18px', fontWeight: 600, color: '#1e395b', marginBottom: '10px' }}>
              Windows 7 写字板
            </p>
            <p>
              欢迎使用 Windows 7 写字板（WordPad）。您可以使用上方 Scenic Ribbon 功能区设置字体、字号、颜色、加粗斜体、段落对齐及项目符号列表，或随时插入当前日期与时间。
            </p>
          </div>
        </div>

        {/* Authentic Status Bar with Win7 Narrow Silver-Thumb Zoom Slider */}
        {showStatusBar && (
          <div className="h-[22px] bg-[#f0f4f9] border-t border-[#c4d0df] px-2.5 flex items-center text-[11px] text-[#3a4b61] flex-shrink-0">
            <span>就绪 · RTF 富文本格式</span>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="w-[36px] text-right tabular-nums">{zoom}%</span>
              <button
                type="button"
                className="win7-zoom-btn"
                onClick={() => {
                  const prev = [...ZOOM_STOPS].reverse().find(s => s < zoom);
                  if (prev) setZoom(prev);
                }}
              >
                −
              </button>
              <div className="win7-zoom-track-wrap">
                <div className="win7-zoom-track-line" />
                <div className="win7-zoom-center-tick" style={{ left: '40%' }} />
                <input
                  type="range"
                  min={0}
                  max={ZOOM_STOPS.length - 1}
                  step={1}
                  value={Math.max(0, ZOOM_STOPS.indexOf(zoom))}
                  onChange={e => setZoom(ZOOM_STOPS[Number(e.target.value)] ?? 100)}
                  className="win7-zoom-range"
                />
              </div>
              <button
                type="button"
                className="win7-zoom-btn"
                onClick={() => {
                  const next = ZOOM_STOPS.find(s => s > zoom);
                  if (next) setZoom(next);
                }}
              >
                +
              </button>
            </div>
          </div>
        )}

        {aboutOpen && (
          <div className="absolute inset-0 bg-black/25 flex items-center justify-center z-50" onClick={() => setAboutOpen(false)}>
            <div className="w-[340px] bg-white border border-[#5a7ea4] shadow-xl rounded-[3px] overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-3 py-1.5 bg-gradient-to-b from-[#edf4fc] to-[#d6e4f5] border-b border-[#b0c4db] font-semibold text-[#1e395b]">
                关于“写字板”
              </div>
              <div className="p-4 flex items-start gap-3">
                <img src={WIN7_ICONS.wordpad} alt="" className="w-11 h-11 object-contain flex-shrink-0" />
                <div className="text-[12px] text-[#222] leading-relaxed">
                  <div className="font-semibold text-[13px] text-[#003399]">Windows 7 写字板</div>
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
    </Win7Window>
  );
};
