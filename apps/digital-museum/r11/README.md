# 鳳啟東方 · 繡裏乾坤

PO-R10 本地 WebGL 样板 · Founder 鹤潼审阅 · RELEASE HOLD

新版入口路线与已知差异见 PO-R11-Entrance-Integration.md。以下为 R10 历史基线。

## 打开样板

解压完整目录。Windows 可双击 `START-WINDOWS.cmd`。macOS 或 Linux 可在目录中执行 `python3 serve.py`。启动需要 Python 3 和支持 WebGL 2 的浏览器。本机地址在终端显示。

1. 点击入口圆徽或按 W，进入 7.2 秒实时开场。
2. 门打开后，按住方向键或选择「沿林徑前往序廳」。鼠标或触屏拖动可转向。地图和展厅导航可在馆内使用。
3. 点右上角画质按钮可在「完整畫質」和「低負載」间切换。触屏设备默认低负载。
4. 首页可直接入馆或进入网页观展。实时开场里可略过至序厅。Esc 在开场阶段略过，进入自由漫游后返回网页。系统开启减少动态效果时，轻触圆徽会直接进入序厅。

## 工程基线

本包基于工作区的 R09-join 候选。它继承 R08 六空间、R07A 序厅、原展品与入口控制。工作区、文件库及 ORIENTAL 可见分支没有找到可核验的 PO-R09-R04／R05 可运行原件，因此 R10 的变更与 R04／R05 的逐项合并仍待核对。

## 正式资产与测试

输入包 `PO-R09-R02-Astra-Assets.zip` 的 SHA-256 为 `51be05f7e124fc1ec7f9b2d24755c4d1f5fe697e265c1eebdcb84cfd2a33e92c`。205 项源文件与 7 项接驳副本全部核验。工程资产清单、路径、原件和录屏说明见 `PO-R10-Integration-QA.md`。原始资料继续在 R02 资产包内。实录单独交付。

`site/` 可由本包的回环服务器直接运行，无需 npm、CDN 或构建步骤。检查交付目录用 `sha256sum -c SHA256SUMS.txt`。重新核验原始资产用 `python3 tools/check-astra.py /path/to/PO-R09-R02-Astra-Assets.zip`。复跑浏览器回归需要 Playwright 与兼容的 Chromium，测试脚本和原始结果分别位于 `tools/` 与 `qa/`。

Founder 审阅分支准备阶段 · NO PUSH · NO CI · NO DEPLOYMENT
