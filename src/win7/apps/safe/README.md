## 360 安全卫士 11 网页桌面版

桌面双击图标或点击托盘盾牌进入主界面。拖动加速球，悬停或单击打开后台进程、网速和清理面板。衣服图标切换配色，气泡图标查看读数来源。双击清理，右键隐藏，在托盘右键恢复。浏览器本地保留皮肤、位置、网速栏及可见性。体检读取当前网页和虚拟桌面的六类数据。部分工具打开本项目已有的系统窗口，其余仅演示入口。

加速球显示 Chromium performance.memory.usedJSHeapSize / totalJSHeapSize，每 1.5 秒采样。两个字段均为估计值，因取整可能相同并显示 100%。不支持时按任务管理器的虚拟内存模型估算，并在面板中标明。双击实际清除 Resource Timing 记录并释放本项目闲置音频播放器；不会关闭用户程序或删除文档。物理内存、系统杀毒、金融、应用下载安装不在网页权限及本次实现范围内。

- 托盘与快捷方式来自 [360 在线安装程序](https://down.360safe.com/inst.exe) 的 PNG-318、PNG-302，未确认安装器年份。
- [体检](https://src.onlinedown.net/d/file/p/2019-05-07/af7e8279f65e71485fadb604290a1a32.png)、[查杀](https://image.yesky.com/uploadImages/2020/266/04/8Q78D1CN5U4A.png)、[清理](https://img.wmzhe.top/contents/24/0c/240c945bb72980130446fc2b40fbb8e0/h00/h00/c2e6ac0109f70a528c15ef1b9844ba6e.png)、[修复](https://mydown-img1.yesky.com/2017-08-01/4fb088130a3221e0772ee5b5f7c03166.png)、[加速](https://src.onlinedown.net/d/file/p/2018-09-12/318a4a20c92a7883dbfab6af39f305b0.png)、[功能大全](https://mydown-img1.yesky.com/2017-08-01/e4ca7afaece9292670c689adf469a870.png)。这些 11 版截图来自不同时间的教程，无法确认是 2016 同一构建。保留体检页的八项导航。其余页去掉教程标记，部分页签布局和教程版本有差异。
- [展开面板](https://mydown-img1.yesky.com/2017-02-14/63f62fe620a905f1f292e447fd61ab77.jpg)的标题、按钮、底部工具以及 charm.png、glass.png 两处装饰。使用 CSS 绘制水位和高光，火箭为 SVG。速率根据网页资源计时估算，跨域资源可能缺失，上传速率不可用。
- public/guard/ui11.png 为拆分重排的控件图集，sprites.ts 的记录依次为图集左上角、宽高、窗口内原始位置。静态标题和控件标签保留截图字形。体检页的 84 分和提示文字为原图示例，实际体检结果读取网页状态。查杀、修复等沿用网页体检流程，高级选项只做界面切换。相关图标归原厂。

### 截图复核

Chromium，1366×768，设备像素比 1，浏览器缩放 100%。打开卫士，保持默认绿色皮肤，移走鼠标和悬浮球，等待窗口动画结束。对 .win7-aero-window:has(.g-title) 整窗截图，不含外阴影。对比 920×580 的参考 PNG，无蒙版、无容差。可用 ImageMagick 复核。

```sh
curl -fL 'https://src.onlinedown.net/d/file/p/2019-05-07/af7e8279f65e71485fadb604290a1a32.png' -o reference.png
sha256sum reference.png
compare -metric AE reference.png home.png diff.png
```

原图 SHA256 为 1a443104bf4936b277c4775ec8427bc194767d9af128ce4e746e9f1805c1c7ed。首页静止态 RGB 差异 0 / 533600。查杀页 6110 像素不同，集中在顶栏的小金库、勋章与后续图标位置。此结果不外推至其他页、动画、缩放或设备。
