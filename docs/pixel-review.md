# 2016 独立桌面界面对照记录

## 测量方法

在 1366 × 768、设备缩放 1、浏览器缩放 100% 的 Chromium 中截取窗口。左上角为 (0,0)，宽高单位为像素。下表按同尺寸的截图逐像素比较，没有拉伸或配准。对每个像素的红绿蓝三通道分别求绝对差，再对所有通道取平均，范围为 0 到 255，越小越接近。完全一致要求三通道分别相等。

| 窗口 | 整窗尺寸 | 比较区域 x,y,w,h | 平均通道差 | RGB 完全相同的像素占比 |
| --- | --- | --- | ---: | ---: |
| 屏幕键盘默认键区 | 828 × 236 | 10,32,808,194 | 8.20 | 80.01% |
| Windows Update 检查中 | 800 × 600 | 8,65,784,526 | 4.85 | 69.90% |
| WinRAR 常规选项 | 546 × 477 | 9,30,528,438 | 21.84 | 53.31% |

这些数字只描述当次截取的局部。空白背景会提高一致率，文字、主题、进度条相位、目录内容、选项偏好、JPEG 噪声和字体栅格化都会影响结果。不能用这些数据推算整套系统的还原率。WinRAR 的目录和用户名使用虚拟磁盘数据，默认同名编号。屏幕键盘以英文版为几何参考，将选项与帮助本地化。

## 参考与资源

- [WinRAR 中文版解压选项](https://www.winrar.com.cn/images/qa_2.jpg) 和 5.40 程序资源 GETEXTRPATH、GETEXTRPATHADV。常规页依据 340 × 230 对话框单位和中文截图校正。高级页只实现部分选项。
- [Windows 7 屏幕键盘](https://news.softpedia.com/images/extra/WINDOWS/large/win7rtmhomebasic_51large.jpg) 的默认按键、标题图标。逐键定位，独立响应点击、组合键和切层。
- [Windows Update 中文窗口](https://learn-attachment.microsoft.com/api/attachments/62208c42-78ec-4ab1-8e63-ac3ef49cebaf?platform=QnA) 的更新、帮助、地址栏小图和左栏底纹。检查中面板的目标区域为 (260,135,504,103)。
- [防火墙布局](https://www.itsc.cuhk.edu.hk/images/content/user-trainings/is-good-practice/profirewall3.jpg) 和[中文版窗口](https://exp-picture.cdn.bcebos.com/5e4e9c2b74ee1c32a131b09907f1d8a727334b83.jpg) 用于核对网络分组与折叠按钮。
- [程序和功能](https://image.yesky.com/uploadImages/2020/323/03/69P5067WZ7OV.png) 用于列宽、工具栏和小图标。参考图时间晚于 2016，程序版本和安装日期按模拟桌面设定。
- [百度搜索页](https://habrastorage.org/getpro/habr/post_images/b12/cef/a98/b12cefa9850e1fa32d293d3aab6564d4.jpg) 的相机、二维码区域和 [Google 语音图标](https://www.gstatic.com/images/branding/googlemic/2x/googlemic_color_24dp.png)。百度页脚参考图为 2018 年，搜索内容为内置资料。登录、麦克风及扫码服务均未接入。

WPS 另存为、QQ 会话、搜索页和控制面板的其他子页只做了视觉核对与操作回归，未逐像素校验。程序列表中的附加运行库只保存模拟状态。模拟器不调用系统防火墙或系统更新。
