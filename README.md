# BiliFocus · B 站广告屏蔽与自动宽屏

BiliFocus 是一款面向 Bilibili 桌面视频页的 Chrome 扩展。它用 CSS 隐藏页面推广，调用播放器原生宽屏模式，保留弹幕、分集、评论与普通推荐。采用 Manifest V3，无第三方运行依赖。

[隐私政策](PRIVACY.md) · [问题反馈](https://github.com/sakura6227/BiliFocus/issues/new?template=feedback.yml) · [使用许可](LICENSE)

![BiliFocus 实际设置面板，默认开启广告过滤和宽屏，保留普通推荐](docs/settings.png)

## 三个开关

| 功能 | 默认 | 效果 |
| --- | --- | --- |
| 屏蔽广告 | 开启 | 隐藏识别到的侧栏大图、活动卡、评论区上方横幅及推荐区推广。无需点击广告上的关闭按钮。 |
| 自动进入宽屏 | 开启 | 播放器居中，推荐移到下方。手动切回普通模式后，本条视频尊重你的选择。 |
| 隐藏推荐列表 | 关闭 | 打开后同时隐藏「接下来播放」和自动连播开关，保留原有连播设置。 |

想只去广告，关闭「自动进入宽屏」即可。想看推荐，保持第三个开关关闭。已有播放页需要在安装后刷新一次。

## 安装与检查源码

1. [下载源码 ZIP](https://github.com/sakura6227/BiliFocus/archive/refs/heads/main.zip) 并解压到一个会长期保留的位置。
2. 打开 `chrome://extensions/`，启用开发者模式，点击「加载已解压的扩展程序」。
3. 选择包含 `manifest.json` 的 `extension` 目录。只保留一个 BiliFocus 版本，以免两个副本重复切换宽屏。
4. 打开一个 B 站普通视频，点击 Chrome 扩展菜单里的 BiliFocus。面板会显示当前播放模式及检测到的折叠区域。

## 实现与权限

| 入口 | 工作方式 |
| --- | --- |
| [manifest.json](extension/manifest.json) | 在匹配的 HTTPS 视频页以 `document_start` 注入静态内容脚本。唯一声明的 API 权限是 `storage`。 |
| [video.css](extension/video.css) | 在视频页容器内匹配广告位、推广标记及特定跳转链接。动态插入的元素同样适用，无需逐个点击关闭按钮。 |
| [video.js](extension/video.js) | 通过视频编号与分集参数识别切换。播放器加载时限次检查，遇到手动切换、全屏或画中画时停止自动操作。 |
| [defaults.js](extension/defaults.js) 与 [popup.js](extension/popup.js) | 通过 `chrome.storage.local` 保存三个开关，通过扩展消息查询当前标签页的播放器状态和已折叠区域。 |

扩展自身不发送网络请求，不读取 Cookie，不加载远程脚本。所有运行文件可直接阅读，无需构建工具或后台服务。

## 范围和限制

支持 Bilibili 桌面普通视频页，包括匹配的中文和英文路径。保留简介、弹幕、选集、评论及普通推荐。页面广告元素被隐藏后，网站仍可能下载相应资源。扩展不跳过视频口播，不处理 UP 主置顶推广评论，也不改变会员权益、付费限制或网站的连播设置。首页、直播间和番剧页不在当前范围内。

若页面改版或正常内容被隐藏，请先关闭「屏蔽广告」比较，再[反馈问题](https://github.com/sakura6227/BiliFocus/issues/new?template=feedback.yml)。只提供必要的 BV 号，截图请遮住个人信息。

## 复核与打包

使用 Python 3.9 或更新版本，在仓库根目录运行以下命令。

```sh
python package.py
python package.py --check dist/BiliFocus-1.1.0.zip
```

脚本仅收录明确列出的运行文件及许可声明。也可用 `python package.py --check-dir "已解压的扩展目录"` 对比本版本源文件，忽略 Chrome 自动生成的 `_metadata` 目录。比对一致只能说明文件内容相符，不能替代安全审计。

1.1.0 原始上传 ZIP 的 SHA-256 为 `22f4436ee7765f66e94b72439ff01895197112287af6d063f58899ef5ca23216`。Chrome 商店签名后的 CRX 和 GitHub 源码 ZIP 格式不同，应比对解压后的扩展文件。

### 手动验证

- 打开含推广的普通视频页，来回切换「屏蔽广告」，核对侧栏、评论区上方和推荐区。检查弹幕、选集和正常视频卡片是否保留。
- 宽屏启动后手动切回普通模式，确认当前视频不再被切回宽屏。再换一个视频或分集，检查默认行为恢复。
- 关闭「自动进入宽屏」，刷新后确认播放器遵循网站自身设置。切换「隐藏推荐列表」并刷新，确认设置保留且自动连播偏好未改变。

## 许可与联系

**源码可供查看和安全检查。** 你可以免费安装和使用原版，也可以分享本项目链接。如需复用代码、另行分发、改版上架或商业使用，请先提交[授权申请](https://github.com/sakura6227/BiliFocus/issues/new?template=permission.yml)，取得作者 **sakura6227** 的明确书面同意，并按约定标注来源。具体以[许可全文](LICENSE)为准。

本项目由个人独立维护，与哔哩哔哩及 Google 无官方关联。
