# Windows 7 管理工具与本机存档

在网页桌面按 Alt+R，或打开命令提示符。开始菜单也可搜索中文名称和命令。右键桌面“计算机”选择“管理”可在同一窗口切换工具。

| 命令 | 页面 | 可操作内容 |
| --- | --- | --- |
| devmgmt.msc | 设备管理器 | 19 类、41 个设备条目，按类型或连接浏览，隐藏项，属性与驱动信息，启用、禁用、卸载、扫描恢复及模拟驱动更新和回退 |
| regedit | 注册表编辑器 | 五个根项，键值增删改、十进制与十六进制转换、查找、收藏、文本导出。保护根项和系统绑定项 |
| eventvwr.msc | 事件查看器 | Windows 日志、常规和详细信息、按来源或级别和事件 ID 筛选、查找、复制、另存、清除。最多保留最近 1000 条 |
| diskmgmt.msc | 磁盘管理 | 图形分区、卷列表、压缩、扩展、新建简单卷、卷标和盘符、删除新建的空卷 |
| services.msc | 服务 | 54 项服务、扩展和标准视图、启停、暂停恢复、启动类型、导出清单。与任务管理器的服务页共用数据 |
| compmgmt.msc | 计算机管理 | 汇总入口，左侧树切换管理视图 |

## 跨窗口验证

1. 在设备管理器禁用 Qualcomm 无线网卡，再执行 `ipconfig`。网卡显示断开，重新启用恢复原连接设置。停用 Windows Audio 服务会使模拟系统提示音静音。
2. 在注册表中查找 `TaskbarSmallIcons`，把 DWORD 改成 1，观察任务栏。值为 0 时恢复。另有 HideIcons、Wallpaper 和服务 Start 等绑定。常规自建键值作为独立数据保存。
3. 系统日志会记录服务变化、设备变化、分区操作和模拟蓝屏。蓝屏用 `bsod`，按 Esc 返回，筛选事件 41。注册表修改写入应用程序日志。
4. 在磁盘管理右键 D 盘，压缩 8192 MB，双击未分配区域，分配 F 盘。执行 `F:` 和 `echo 备忘 > 小票.txt`，刷新后再执行 `type F:\小票.txt`。删除测试卷前先移走文件，回收站中也不能留有该卷的文件。

## 存档范围

存档位于当前浏览器、当前站点的 IndexedDB。写入覆盖虚拟文件系统、回收站、桌面图标位置、锁定的任务栏程序、系统设置、便笺、设备、服务、日志、注册表和磁盘分区。刷新不恢复窗口、未保存的编辑内容、登录状态和进程。存档不跨浏览器或域名同步。多个标签页操作同一存档时以后一次写入为准。

控制面板 → 系统和安全 → 本机存档可查看写入状态。重置会在确认后清除本网页的虚拟系统存档。浏览器禁用存储、配额耗尽或清除站点数据时可能无法保留改动。

## 界面依据

沿用项目的 Aero 标题栏和 7.css，按中文版窗口测量菜单、分割线、图标和表格。资源打入本地 PNG 图集，运行时不请求这些参考网站。iPack.zip 的 PNG 用于蓝牙、相机、部分硬件和状态标志等。已检查 7tsp 子包中的静态资源。没有引入安装程序。

- [磁盘管理，720×515](https://www.disktool.cn/content-center/images/images369/disktool/other/disk-management/win7-disk-management.png)
- [服务，960×634](https://www.anyviewer.cn/assets/screenshot/others/win7-rdp-services01.png)
- [计算机管理与事件](https://www.pe8.com/ueditor/php/upload/image/20180823/1534991238810272.png)、[独立事件查看器](https://img.xpwin7.com/2022/0214/202202141644839070680943.png)
- [设备树](https://exp-picture.cdn.bcebos.com/46a92de039723d037325c931bb486143d6d4576b.jpg?x-bce-process=image%2Fcrop%2Cx_0%2Cy_0%2Cw_1000%2Ch_715%2Fformat%2Cf_auto%2Fquality%2Cq_80)、[硬件分类小图标](https://learn-attachment.microsoft.com/api/attachments/ccc162ee-546f-4d73-948f-0f941dc4b8e0?platform=QnA)
- [注册表布局](https://www.sysceo.com/ueditor/php/upload/image/20170914/1505354587585432.jpg)、[注册表值类型图标](https://partition.aomei.jp/articles/images/lenovo-q-drive-low-disk-space/dword.jpg)

这是网页中的虚拟管理工具。设备属性、驱动版本、服务依赖和部分初始事件为场景数据。高级管理功能仅覆盖部分界面，不连接物理硬件、系统注册表或真实分区。注册表导出为供查看的文本，未实现任意注册表导入。参考图中的电脑名、硬件、分区和语言按项目设定调整。浏览器字体、DPI、玻璃效果与原生系统有差异。

## 回归测试

```sh
npm run lint
npm run build
node --import tsx --test tests/*.test.ts
```
