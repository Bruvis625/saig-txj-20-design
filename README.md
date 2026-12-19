# 陶仙居门店图文工作室 · SAIG 20

## 独立交付入口

[GitHub 仓库](https://github.com/Bruvis625/saig-txj-20-design) · [本题公网地址](https://txj.resgaokao.com/saig/20/) · [视频](演示视频.mp4) · [一页说明 PDF](docs/一页说明.pdf) · [交付核对与项目管理](docs/交付核对.md) · [真实 LOG](logs/)

录制旁白使用 Windows 的 [Microsoft 系统语音合成](https://learn.microsoft.com/dotnet/api/system.speech.synthesis.speechsynthesizer)，字幕随片提供。

[在线入口](https://txj.resgaokao.com/saig/20/) · [一页说明](docs/一页说明.md) · [五张截图](screenshots/) · [印刷源文件与社交成品](examples/陶仙居图文.zip)

## 本机运行

安装 [Node.js 24](https://nodejs.org/en/download)，在本目录双击 `启动.cmd` 或执行 `node start.cjs`，打开 [本机工作室](http://127.0.0.1:33920/)。无需 npm 安装、点单系统、登录账号或模型密钥。运行日志见 `logs/*.txt`。不要直接双击 HTML。

选择版面并修改标题、配色、文案。更换图片前确认素材来源。展开“菜单与价格”，每行输入菜名、空格和元价，再点“应用价目表”。等顶部显示“已保存”再刷新。每个浏览器独立保存。点击“全套打包”下载 SVG、社交 PNG 与文案，单页 PNG 按当前页导出。SVG 文字及图层可在兼容 SVG 的编辑器中继续编辑。

## 来源与许可

- 九张菜品底图和四张局部酱面调整图由本项目使用 [OpenAI 内置图像生成工具 imagegen](https://help.openai.com/en/articles/8932459-creating-images-in-chatgpt) 生成，图像尺寸为 1254 × 1254 px，未记录底层模型版本。原项目准备了九组 [Gemini 提示词](frontend/prompts.js)，未使用 Gemini 生成这批图片。复制提示词不会发送数据，程序运行时无模型调用。
- 导出使用 [JSZip 3.10.1](https://stuk.github.io/jszip/) 的 MIT 授权选项，随附[许可文本](frontend/LICENSE.markdown)。内含 [pako](https://github.com/nodeca/pako/blob/main/LICENSE) 压缩代码。浏览器负责 SVG 排版和 Canvas 栅格化，服务端使用 [Node.js 内置 SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html)。
- 系统采用设备字体，未分发字库。店名、照片和示例菜单仅用于本项目展示。发布前由门店核对授权、实物、定价和文字。生成的每张成品均带 AI 标识，素材底图不单独发布。

## 交付与测试

- [技术、部署和数据说明](docs/技术与部署.md)
- [验收标准与红线](docs/验收与红线.md)
- [自动验收脚本](tests/accept.py) 使用 Python 3、Playwright 和本机 Chrome。安装测试依赖 `python -m pip install playwright` 后运行 `python tests/accept.py`。在 34920 端口使用临时数据库，更新五张截图。PowerShell 设置 `$env:BUILD_EXAMPLES=1` 可同时更新成品 ZIP。运行应用本身不需要 Python。