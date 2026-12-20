import {Admin} from './admin/Admin'
import React from 'react';
import { useOS } from './OSContext';
import { Win7Window } from './Win7Window';
import { WinRAR } from './apps/rar';
import { ChromeWindowApp } from './apps/ChromeWindowApp';
import { IE11App } from './apps/IE11App';
import { MailApp } from './apps/MailApp';
import { ExplorerApp } from './apps/ExplorerApp';
import { NotepadApp } from './apps/NotepadApp';
import { CalculatorApp } from './apps/CalculatorApp';
import { CmdApp } from './apps/CmdApp';
import {Maintenance,Keyboard} from './apps/Maintenance'
import {utilities} from './maintenance'
import { Guard, GuardBall } from './apps/safe';
import { PaintApp } from './apps/PaintApp';
import { MediaPlayerApp } from './apps/MediaPlayerApp';
import { PhotoViewerApp } from './apps/PhotoViewerApp';
import { SnippingToolApp, MinesweeperApp } from './apps/SnippingAndGames';
import { WordPadApp } from './apps/WordPadApp';
import { SoundRecorderApp } from './apps/SoundRecorderApp';
import { SolitaireApp } from './apps/SolitaireApp';
import {
  ControlPanelApp,
  PersonalizeApp,
  DisplayApp,
  SystemPropsApp,
  NetworkCenterApp,
} from './apps/ControlPanelApp';
import { Office } from './apps/wps';
import { TaskManagerApp } from './apps/TaskManagerApp';
import {
  RunDialogApp,
  WinverApp,
  SoundSettingsApp,
  DateTimeApp,
  GadgetsGalleryApp,
  TaskbarPropsApp,
  FilePropertiesApp,
  HelpApp,
} from './apps/SystemDialogs';

import { WIN7_ICONS } from './assets';
import { Search } from 'lucide-react';

export const Win7AppHost: React.FC = () => {
  const { windows, openApp, system } = useOS();

  return (
    <>
      {!system.maintenance.removed.includes('guard')&&<GuardBall />}
      {windows.map(win => {
        if (win.appId === 'chrome') {
          return <ChromeWindowApp key={win.id} win={win} />;
        }
        if (win.appId === 'guard') return <Guard key={win.id} win={win} />;
        if (win.appId === 'explorer') {
          return <ExplorerApp key={win.id} win={win} />;
        }
        if (win.appId === 'mail') {
          return <MailApp key={win.id} win={win} />;
        }
        if (win.appId === 'ie') {
          return <IE11App key={win.id} win={win} />;
        }
        if (win.appId === 'wmp') {
          return <MediaPlayerApp key={win.id} win={win} />;
        }
        if (win.appId === 'wps') return <Office key={win.id} win={win} />;
        if (win.appId === 'paint') {
          return <PaintApp key={win.id} win={win} />;
        }
        if (win.appId === 'wordpad') {
          return <WordPadApp key={win.id} win={win} />;
        }

        let content: React.ReactNode = null;
        switch (win.appId) {
          case 'osk': content=<Keyboard/>; break;
          case 'update':case 'firewall':case 'programs':content=<Maintenance view={win.payload?.view} app={win.appId}/>;break;
          case 'notepad': content = <NotepadApp win={win} />; break;
          case 'winrar': content = <WinRAR win={win} />; break;
          case 'devmgmt': case 'eventvwr': case 'regedit': case 'diskmgmt': case 'services': case 'compmgmt':
            content = <Admin app={win.appId} win={win}/>; break;
          case 'calc': content = <CalculatorApp win={win} />; break;
          case 'cmd': content = <CmdApp win={win} />; break;
          case 'photoviewer': content = <PhotoViewerApp win={win} />; break;
          case 'snipping': content = <SnippingToolApp win={win} />; break;
          case 'minesweeper': content = <MinesweeperApp />; break;
          case 'solitaire': content = <SolitaireApp win={win} />; break;
          case 'soundrecorder': content = <SoundRecorderApp />; break;
          case 'controlpanel': content = <ControlPanelApp win={win} />; break;
          case 'personalize': content = <PersonalizeApp />; break;
          case 'display': content = <DisplayApp win={win} />; break;
          case 'system': content = <SystemPropsApp />; break;
          case 'networkcenter': content = <NetworkCenterApp />; break;
          case 'taskmgr': content = <TaskManagerApp win={win} />; break;
          case 'run': content = <RunDialogApp win={win} />; break;
          case 'winver': content = <WinverApp win={win} />; break;
          case 'soundsettings': content = <SoundSettingsApp win={win} />; break;
          case 'datetime': content = <DateTimeApp win={win} />; break;
          case 'gadgets': content = <GadgetsGalleryApp />; break;
          case 'taskbarprops': content = <TaskbarPropsApp win={win} />; break;
          case 'properties': content = <FilePropertiesApp win={win} />; break;
          case 'help': content = <HelpApp />; break;
          default: content = null;
        }

        const cpBreadcrumbs: Record<string, { icon: string; crumbs: string[]; backToControlPanel: boolean }> = {
          ...Object.fromEntries(utilities.filter(a=>a.id!=='osk').map(a=>[a.id,{icon:a.icon,crumbs:['控制面板',a.id==='programs'?'程序':'系统和安全',a.name],backToControlPanel:true}])),
          controlpanel: { icon: WIN7_ICONS.controlPanel, crumbs: ['控制面板'], backToControlPanel: false },
          personalize: { icon: WIN7_ICONS.personalize, crumbs: ['控制面板', '外观和个性化', '个性化'], backToControlPanel: true },
          display: { icon: WIN7_ICONS.display, crumbs: ['控制面板', '外观和个性化', '显示', '屏幕分辨率'], backToControlPanel: true },
          system: { icon: WIN7_ICONS.systemProps, crumbs: ['控制面板', '系统和安全', '系统'], backToControlPanel: true },
          networkcenter: { icon: WIN7_ICONS.networkCenter, crumbs: ['控制面板', '网络和 Internet', '网络和共享中心'], backToControlPanel: true },
        };

        const cpNav = cpBreadcrumbs[win.appId];
        const cpGlassHeader = cpNav ? (
          <div className="flex items-center gap-2 pt-0.5">
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                className="win7-nav-orb"
                disabled={!cpNav.backToControlPanel}
                onClick={() => openApp('controlpanel')}
                title="返回控制面板"
              />
              <button type="button" className="win7-nav-orb is-forward" disabled title="前进" />
            </div>
            <div className="win7-breadcrumb-bar">
              <img src={cpNav.icon} alt="" className="w-4 h-4 object-contain mx-1 flex-shrink-0" />
              <span className="text-gray-400 text-[9px] pr-0.5">▸</span>
              {cpNav.crumbs.map((c, idx) => (
                <React.Fragment key={c}>
                  {idx > 0 && <span className="text-gray-500 text-[9px] px-0.5">▸</span>}
                  <span
                    className="px-1.5 py-[1px] rounded-[2px] hover:bg-[#dcebfc] text-[12px] text-[#111] cursor-pointer truncate"
                    onClick={() => idx === 0 && openApp('controlpanel')}
                  >
                    {c}
                  </span>
                </React.Fragment>
              ))}
            </div>
            <div className="win7-explorer-search">
              <input
                type="text"
                readOnly
                placeholder="搜索控制面板"
                className="flex-1 bg-transparent border-none outline-none text-[12px] text-[#111] italic placeholder:italic"
              />
              <Search size={13} className="text-[#4a6f9c] flex-shrink-0" />
            </div>
          </div>
        ) : undefined;

        const usesWin7Controls = new Set([
          'update','firewall','programs',
          'controlpanel',
          'personalize',
          'display',
          'system',
          'networkcenter',
          'taskmgr',
          'run',
          'winver',
          'soundsettings',
          'datetime',
          'gadgets',
          'taskbarprops',
          'properties',
          'help',
        ]).has(win.appId);

        return (
          <Win7Window key={win.id} win={win} glassHeader={cpGlassHeader} useWin7BodyControls={usesWin7Controls}>
            {content}
          </Win7Window>
        );
      })}
    </>
  );
};
