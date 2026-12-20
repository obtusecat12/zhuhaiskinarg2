## WPS Office 2016 网页桌面

在桌面双击 WPS 文字、表格、演示，或在开始菜单进入文字。采用同一网页中的 Win7Window，标题栏和按钮样式只在 WPS 生效。文件菜单打开本地文件，保存导出新文件。操作数据不上传。未导出的编辑会随关窗丢失。

| 入口 | 可操作范围 | 限制 |
| --- | --- | --- |
| 文字 | DOCX/TXT、中文编辑、字体、字号、粗斜体、下划线、颜色、段落、列表、表格、查找替换、缩放、DOCX 导出 | 读取以文本和行内样式为主。导出基础段落、行内样式和表格，无法保留任意复杂排版、嵌入对象或分页 |
| 表格 | XLSX、单元格、公式栏、按列筛选、自动求和、AVERAGE/MAX/MIN、两格四则运算、查找替换 | 首表 A1 至 Z100。导出值及支持的公式，单元格样式仅在界面使用 |
| 演示 | PPTX、缩略图、标题与正文、增删复制、背景色、放映、键盘翻页、Esc 退出 | 文件按页序号读取，导出标题副标题版式及背景。未实现任意形状、母版或动画编辑 |

输入上限 12 MiB。可在空白示例上测试，导入后重新保存会丢失不支持的内容。网页不运行宏，无云服务和旧式二进制 DOC/XLS/PPT 编解码器。空白包由 python-docx、openpyxl、python-pptx 创建；运行时使用 JSZip 及 XML。

### 参考与资源

- [文字](https://img.onlinedown.net/download/202311/135915-65530cb3ce34b.jpg)、[表格](https://exp-picture.cdn.bcebos.com/4759c1dae43b3b8659e409e2185653bbf920751e.jpg)、[演示](https://exp-picture.cdn.bcebos.com/2e66f9ef28066b013ad848f63df39187031cf35f.jpg)的中文界面参考。部分截图来自后续教程，无法核定到同一个 2016 构建号。
- 列表图库由 [WPS 10.1.0.5705](https://github.com/wachin/wps-office-mui-dicts-10.1.0.5705) 的 zh_TW/public_res.rcc 内 16 个 70×70 图标组成。
- 快速访问栏来自 [WPS 2019dark 皮肤](https://github.com/cilegordev/wps-office-fix/tree/491318fba664c0bfc31e85ac2a67258d16878e00) 的 prometheus_kso_res.rcc，QAT SVG 按浅色功能区重新着色；桌面三图标来自同包 filelist_type_wps、et、wpp。图标权利归原厂。这部分未核对 Windows 2016 安装包。
