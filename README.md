# 绯色教室 · DSH 皮肤插件（v0.7.5）

《欢迎来到实力至上主义的教室》主题的 DeepSeek Harness UI 皮肤。纯 JS，不需要 `npm install`、不需要打包，源码即运行码。

## 功能

- **晨光 / 夜色双配色**，跟随 App 外观自动切换（浅色是暖纸色，不是白底）
- **三库独立切换**：主背景 / 侧边栏插画 / 哥特角框，各选一张、互不影响、各自记住；右上角「外观」胶囊可拖到窗口任意位置（含标题栏，自动避开窗口按钮）
- **每层可调可关**：主背景与侧栏各有亮度（40–160%）与透明度（10–100%）滑块，也可以选「关闭」只留配色底色
- **浅色专用亮版素材**：侧栏插画另生成一套接近原图的亮版 + 中性白蒙色，不发灰
- **欢迎页字标**：宿主品牌行（鲸鱼 + 探索未至之境 + 预览版）替换为日文题字横条，晨光 / 夜色各一版；纯 CSS 打标，不改宿主 DOM
- **侧栏按键**：新会话＝素面直角 + 绯红隅角；悬停＝绯红纸雾；当前会话＝主框同款双线框 + 金字
- **输入框双线框**（纯 CSS）、**顶栏渐隐**（最小化 / 最大化 / 关闭按钮融入同一渐变）、半透明玻璃面板、页面标题与 favicon
- **Q 版角色水印**：素材与代码都在，当前暂时隐藏（`lib/client.js` 搜索 `chibi` 可恢复）

## 目录结构

```
dsh-client-ui-skin-crimson-classroom/
├── package.json            # 插件清单（入口 / 注入 / files 白名单）
├── cordis.patch.yml        # 把客户端入口插入 web 插件表
├── skin.json               # 皮肤元数据（id / bodyAttr / 预览图 / 桌面图标）
├── screenshots.json        # 市场详情页截图清单
├── LICENSE                 # MIT（只覆盖代码）
├── NOTICE                  # 素材范围说明：图片不在 MIT 内
├── lib/
│   ├── index.js            # node 侧：/skin-assets/crimson-classroom/ 静态图路由
│   └── client.js           # 客户端：全部样式与运行时逻辑，ctx.effect 负责卸载
├── assets/
│   ├── runtime/            # 正在使用的全部素材：backdrop-N、sidebar-art-N(-light)、
│   │                       # corner-N、hero-brand-light/dark、chibi、favicon、
│   │                       # gallery.json（三库清单）、manifest.json
│   ├── plugin-icon.png     # 插件列表图标
│   └── icons/skin.ico      # 桌面图标
├── preview/                # 皮肤中心预览图（light / dark）
└── scripts/
    ├── build_assets.py     # 从素材库重新生成 runtime 素材
    └── build_hero_brand.py # 从素材库字标生成两版欢迎字标
```

## 安装

**方式一：npm 安装（推荐）**——只要能运行 `dsh` 即可：

```bash
npx @deepseek-ai/dsh plugin --profile desktop add @xuzijun/dsh-client-ui-skin-crimson-classroom
```

**方式二：从 GitHub 安装**——不想走 npm 也可以；`lib/` 已随仓库提交，装的时候不需要构建：

```bash
npx @deepseek-ai/dsh plugin --profile desktop add github:TrLover1029/dsh-client-ui-skin-crimson-classroom
```

**方式三：本地目录安装**——改代码时用。DSH 里 **插件 → 添加插件**，填本目录的绝对路径；或用 CLI：

```bash
npx @deepseek-ai/dsh plugin --profile desktop add "D:\path\to\dsh-client-ui-skin-crimson-classroom"
```

- 路径必须是**绝对路径**，只写目录名会被当成 npm 包名去下载（404）
- 装完需**重启 DSH**（bundle 层栈只在启动时组合）；之后只改 `lib/client.js` 时，硬刷新（`Ctrl+Shift+R`）通常就够
- 本皮肤是自挂载 bundle，不受「同一时间只能激活一个主题」限制；若还装了别的皮肤，两套同时生效会互相打架，只留一套

## 使用（外观面板）

右上角「外观」胶囊点开面板：

- **主背景 / 侧边栏背景 / 角框**三个分区各自单选，含「关闭」项；选择自动记忆
- 每个背景分区下方有**亮度**与**透明度**滑块；主背景与侧栏互不影响
- 胶囊本体可拖动，位置记忆；面板空间不足时自动向上 / 向左翻转

## 换素材

在插件目录下，往 `../素材库/` 对应文件夹增删图片后执行：

```bash
python scripts/build_assets.py        # 主背景 / 侧栏(+亮版) / 角框 / 图标 / 清单
python scripts/build_hero_brand.py    # 欢迎页字标（晨光 / 夜色两版）
```

- 产物文件名固定（`backdrop-N.webp` 等），**不需要改代码、不需要重启**；`lib/index.js` 按文件名模式放行，浏览器缓存按内容 ETag 自动失效
- 依赖只有 `Pillow` 和 `numpy`
- 三个素材文件夹必须存在（可以为空）；Q 版图是唯一可选素材，缺失时沿用上一次的 `chibi.webp`
- Q 版抠图认「高亮度 + 低色差」的纯浅背景；角色穿大面积纯白时会被误删，请换浅灰或带色底

## 卸载

插件列表里停用或卸载本包即可；皮肤注入的样式、节点标记与 favicon 会随 `ctx.effect` 一并撤除。

## 已知取舍

- 两套配色共用同一批素材：晨光不是另一套插画，而是同一张图用纸色洗淡；要真正的日间立绘需另出素材并在 `gallery.json` 加 `fileLight` 字段（本版未做）
- 晨光亮度拉到 40% 时纸色归零，深色正文压在原图上会不好读（夜色拉到 160% 同理）；日常建议晨光 70–115%、夜色 85–160%
- 背景图自带文字在极窄窗口下可能被 UI 盖住；侧栏已有左侧深色渐变保证正文可读
- 输入框只有 CSS 双线框、没有装饰贴图，观感偏简约

## 许可

代码——`package.json`、`cordis.patch.yml`、`skin.json`、`screenshots.json`、`lib/`、`scripts/`——以 **MIT** 发布，全文见 [LICENSE](LICENSE)。

`assets/` 与 `preview/` 下的图片不在该许可范围内（范围说明见 [NOTICE](NOTICE)）：它们是以《ようこそ実力至上主義の教室へ》（欢迎来到实力至上主义的教室）为原作的同人素材，著作权属于原作者、出版社与授权方。打包进仓库只是为了让皮肤按作者设计的样子渲染；转发本仓库或其构建产物时请保留这条说明。
