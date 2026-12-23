<p align="center">
  <img src="./extension/icons/128.png" width="64" height="64" alt="">
</p>

<h1 align="center">OmniSearch</h1>

<p align="center">
  <strong>同一个关键词，换个地方搜。</strong><br>
  在 Edge 和 Chrome 的网页侧栏切换搜索引擎，也可以一次搜索多个网站。
</p>

<p align="center">
  <a href="https://github.com/Rei82101105/OmniSearch/releases/download/v5.6.1/OmniSearch-5.6.1.zip"><strong>下载 v5.6.1 扩展包</strong></a> ·
  <a href="#安装与更新">安装与更新</a> ·
  <a href="#界面预览">界面预览</a> ·
  <a href="#权限与隐私">权限与隐私</a> ·
  <a href="#开发与测试">开发与测试</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/quick-search-dark.png">
    <img src="./docs/quick-search.png" width="37%" alt="侧栏与快搜，保留当前关键词 CSS Grid，下面是常用引擎和两个搜索组">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/library-dark.png">
    <img src="./docs/library.png" width="60%" alt="平台库里的购物网站，可以单独加星或加入搜索组">
  </picture>
</p>

在 Bing 上查 `CSS Grid`，想看视频教程？点一下侧栏里的 **B 站**，就能带着原来的关键词继续搜。按住 <kbd>Shift</kbd> 再点，两个页面都能保留。

侧栏默认只显示 **百度、Google、Bing 和 B 站**。平台库里还有更多选择，共收录 **579 个搜索入口**，配有 **200 个搜索组预设** 和 **80 套内置方案**。偶尔才用的网站，留在搜索组里就好。

## 安装与更新

1. 下载 [OmniSearch-5.6.1.zip](https://github.com/Rei82101105/OmniSearch/releases/download/v5.6.1/OmniSearch-5.6.1.zip)，解压到一个可以长期保留的文件夹。GitHub 的 `Source code` 是源码，需要[自行构建](#开发与测试)。
2. 在地址栏输入 `edge://extensions` 或 `chrome://extensions`，开启 **开发人员模式**。
3. 点击 **加载解压缩的扩展**，选择打开后能直接看到 `manifest.json` 的文件夹。不同浏览器的按钮名称略有差异。
4. 打开 [Bing 搜索示例](https://www.bing.com/search?q=CSS%20Grid)，把鼠标移到网页左侧中间的蓝色把手上。侧栏展开后，点一个引擎试试。

**已安装 5.x？** 先到 **管理中心 → 数据与备份 → 导出配置**，再将[新版扩展包](https://github.com/Rei82101105/OmniSearch/releases/latest)解压并覆盖原目录。在扩展管理页点击 **重新加载**，刷新已打开的网页。**请保留原扩展**，卸载会清除本地配置和自动备份。

<details>
<summary>从油猴版迁移</summary>

1. 在旧脚本中导出完整 JSON。3.x 的入口是「数据与规则」，4.0 的入口是「数据与备份」。
2. 停用旧脚本并刷新网页，避免出现两个侧栏。确认迁移成功前，请保留旧脚本和备份文件。
3. 按上面的步骤安装扩展，打开 **管理中心 → 数据与备份 → 导入配置**，选择文件并核对预览。

扩展无法直接读取旧脚本的私有存储。已有的本地图标会随配置迁移，外链图标改用名称首字。

</details>

## 从一个关键词开始

点击侧栏顶部的放大镜打开 **快搜**，可以修改当前关键词。点侧栏底部的设置按钮，或浏览器工具栏里的 OmniSearch 图标，就能在当前网页打开 **管理中心**。

| 想做什么 | 从哪里开始 | 用起来会怎样 |
| --- | --- | --- |
| 经常去 GitHub 搜索 | **平台库** → 找到 GitHub → 点星标 | 侧栏多一个图标，随时一键切换 |
| 买耳机时对比价格 | **预设中心 → 搜索组预设** → 找到「购物比价」→ 添加 | 在快搜里输入型号，点组名，分别打开淘宝、京东和天猫 |
| 写论文时查多种资料 | **预设中心 → 整套方案** → 选择「中文文献检索」→ 应用方案 | 一次添加多个搜索组，之后按需使用其中一组 |

### 找到合适的平台

在 **平台库** 里可以搜名称、拼音、缩写或域名，也可以组合分类、地区和标签。试试输入 `日本 二手` 或 `数据集 机器学习`。点 **加入组** 就能把平台放进已有组或新建组，无需加星。

有些资料用专门的网站更容易找到。在 **预设中心** 搜索下列组名，可以先看有哪些网站，再决定要不要添加。

| 想试试的关键词 | 搜索组 | 会打开的网站 |
| --- | --- | --- |
| `城市热岛` | 中文论文 | 中国知网、万方数据、维普、百度学术 |
| `ResizeObserver` | 编程开发 | GitHub、Stack Overflow、掘金 |
| `cable clip` | 3D 打印模型 | Printables、MakerWorld、Thingiverse |
| `Common Kingfisher`（普通翠鸟） | 观鸟与鸟鸣 | xeno-canto、iNaturalist、BirdWatching |

每个网站会在独立标签页中显示自己的搜索结果。各站使用的搜索语言和访问规则不同，部分内容需要登录或订阅。平台库按搜索入口计数，同一品牌的地区站或不同服务可能分别列出。

<details>
<summary>添加自己的搜索网站</summary>

在目标网站搜索一次，例如输入 `demo`。如果结果页地址为 `https://example.com/search?q=demo`，把关键词换成 `%s`，得到 `https://example.com/search?q=%s`。

打开 **平台库 → 自定义平台**，填入名称和替换后的网址。可以添加最多 6 个标签，用空格或逗号分隔。保存后，扩展会根据模板更新生效范围。如果你限制了扩展的站点访问权限，请为对应网站开放权限。

</details>

<details>
<summary>在 B 站使用 BewlyCat 搜索</summary>

OmniSearch 可以从 `www.bilibili.com/?page=SearchResults&keyword=…` 读取关键词，直接切换到其他引擎。

想从别的网站跳到 [BewlyCat](https://github.com/keleus/BewlyCat) 搜索页，先安装 BewlyCat，在它的 **设置 → 页面 → 搜索** 中开启插件搜索结果页，再到 OmniSearch 的 **平台库** 搜索 BewlyCat 并加星。这样，侧栏里的 BewlyCat 和 B 站图标就能分别打开插件搜索页和常规搜索页。

</details>

### 调整搜索组

- **这次只想看淘宝和京东**　点快搜中「购物比价」旁的 **···**，取消勾选天猫。下次仍按原组搜索。
- **以后都想看闲鱼的二手价**　打开 **搜索组 → 购物比价 → 编辑**，添加闲鱼，保存。添加预设前也可以先点 **调整平台**。
- **放到侧栏**　搜索组默认只出现在快搜里。点组旁的 **更多操作 → 固定到侧栏** 即可单独固定这个组。编辑时还能换图标，或上传 2 MB 以内的 PNG、JPG、WebP 缩略图。

默认一次打开超过 5 个标签页时会先请你确认。可以在 **外观与交互 → 批量搜索提醒** 调整。

### 定制整套方案

一套方案可以保存多个搜索组和一份推荐引擎列表。比如，想为周末观鸟准备一套工具，可以这样做。

1. 在 **预设中心 → 整套方案** 选中「观鸟与博物」，点击 **定制方案**。
2. 把名称改为「周末观鸟」，在 **所属领域** 输入「城市自然观察」。
3. 在 **编辑搜索组** 里保留「观鸟与鸟鸣」和「物种观察记录」，按需要添加自己的组。切到 **推荐引擎** 挑选平台。两份列表都可以拖动排序。
4. 保存后，到 **我的方案** 查看。**保存只更新方案，点击应用才会改变当前配置。** 删除方案也会保留已应用的组和引擎。

已有顺手的配置？第一次打开 **我的方案** 可以点 **用当前配置创建**。也可以在新建方案时点 **导入当前配置**，把现有组和常用引擎复制到草稿。组的快捷键、缩略图、显示和固定状态只保留在当前配置里。

| 应用方式 | 搜索组 | 常用引擎 |
| --- | --- | --- |
| **合并添加**（默认） | 保留原组，添加勾选的新组。同名组内容不同时，可勾选另存副本 | 只追加勾选的平台 |
| **整套替换** | 核对并确认后，移除原组，只保留勾选的组 | 勾选后用所选平台替换整个常用列表 |

推荐引擎默认不勾选。**只要一个都不选，即使整套替换也会保留原来的常用列表。** 想让它们自动选中，可以打开 **外观与交互 → 默认固定推荐引擎**。

操作失误时，可以在本次管理中心会话里点 **撤销**，依次回退最近 10 次搜索组操作和方案应用。应用方案前还会自动备份。

## 侧栏与快捷键

| 操作 | 方法 |
| --- | --- |
| 展开侧栏 | 鼠标移到边缘把手上，或按住 <kbd>Alt</kbd> 同时查看引擎编号 |
| 固定或自动收起 | 点击侧栏底部的图钉切换 |
| 移动侧栏 | 拖动顶部放大镜或空白处，松手后停靠在较近的一侧 |
| 调整引擎顺序 | 直接上下拖动图标，快捷键编号跟随新的顺序 |
| 用指定引擎搜索 | <kbd>Alt</kbd> + <kbd>1</kbd> 至 <kbd>9</kbd> |
| 在新标签页搜索 | 中键点击、按住 <kbd>Shift</kbd> 点击，或按 <kbd>Shift</kbd> + <kbd>Alt</kbd> + 数字 |
| 在快搜里选择引擎或搜索组 | <kbd>↑</kbd> / <kbd>↓</kbd> 选择，<kbd>Enter</kbd> 搜索，<kbd>Esc</kbd> 关闭 |

在 **快捷键** 里可以更换修饰键，或为搜索组单独分配字母组合。快搜默认先列出常用引擎，再显示前三个搜索组。点 **展开全部** 查看其余组，也可以在 **外观与交互 → 快搜排列顺序** 调换位置。

<details>
<summary>没有看到侧栏，或点击后出现空白输入框？</summary>

- **没有侧栏**　默认选择「仅生效网址」，在预设搜索页、自定义搜索页及已启用平台的结果页显示。想在普通网页使用，点击浏览器工具栏的 OmniSearch 图标，打开 **外观与交互 → 显示范围 → 所有网页**。浏览器内部页等受限页面无法运行扩展。
- **侧栏靠近滚动条**　右侧停靠会自动避开滚动条。还想留出距离，可以在 **外观与交互 → 右侧留白** 调整。
- **输入框为空**　普通网页可能没有搜索词，有些站点跳转后也不会在网址中保留关键词。此时可以直接在快搜中输入。

</details>

## 权限与隐私

- **网页访问**　为了支持自定义网址和「所有网页」模式，扩展申请 HTTP 和 HTTPS 站点访问权限，使用 `scripting` 按显示范围加载侧栏。默认只在预设和已配置的站点注册入口。详见[扩展清单](./extension/manifest.json)和[站点匹配逻辑](./extension/worker.js)。
- **搜索词**　扩展在本地从当前网址识别关键词。发起搜索时，浏览器会把关键词发送给你选择的网站。使用搜索组时，组内本次选中的每个平台都会收到同一个关键词。
- **本地存储**　配置和备份通过 `storage` 保存在本机浏览器中。平台图标随扩展提供，浏览平台库时无需请求在线图标服务。详见[图标来源与说明](./assets/README.md)。

### 备份与分享

在 **数据与备份** 里，按用途选择导出方式。

| 用途 | 操作 | 导入时的变化 |
| --- | --- | --- |
| 换电脑或重装浏览器 | **导出配置**，保存包含引擎、搜索组、个人方案和偏好的 JSON | 替换当前配置 |
| 把几个搜索组分享给朋友 | **选择搜索组 → 导出搜索组**，只导出选中的组和相关平台 | 合并到已有配置 |

分享前请检查自定义网址中是否包含私人信息。组分享文件不包含个人方案、上传的缩略图和自定义平台标签。导入文件最大 32 MB。应用方案、导入或恢复前会自动备份，本地保留最近 5 份。

## 界面预览

默认跟随系统主题，也可以在 **外观与交互** 中选择浅色或深色。截图展示了添加搜索组后的配置。

<details>
<summary>浅色主题 · 快搜、平台库、搜索组与方案编辑器</summary>

<p align="center">
  <img src="./docs/quick-search.png" width="37%" alt="浅色主题，侧栏与快搜">
  <img src="./docs/library.png" width="60%" alt="浅色主题，按购物分类浏览平台库">
  <br>
  <img src="./docs/categories.png" width="49%" alt="浅色主题，平台分类目录">
  <img src="./docs/tags.png" width="49%" alt="浅色主题，按标签筛选平台">
  <br>
  <img src="./docs/favorites.png" width="49%" alt="浅色主题，常用引擎与侧栏预览">
  <img src="./docs/preferences.png" width="49%" alt="浅色主题，外观与交互设置">
  <br>
  <img src="./docs/groups.png" width="49%" alt="浅色主题，搜索组列表">
  <img src="./docs/editor.png" width="49%" alt="浅色主题，编辑搜索组成员">
  <br>
  <img src="./docs/presets.png" width="49%" alt="浅色主题，搜索组预设">
  <img src="./docs/plans.png" width="49%" alt="浅色主题，整套方案的应用预览">
  <br>
  <img src="./docs/plan-editor.png" width="96%" alt="浅色主题，个人方案编辑器">
</p>
</details>

<details>
<summary>深色主题 · 快搜、平台库、搜索组与方案编辑器</summary>

<p align="center">
  <img src="./docs/quick-search-dark.png" width="37%" alt="深色主题，侧栏与快搜">
  <img src="./docs/library-dark.png" width="60%" alt="深色主题，按购物分类浏览平台库">
  <br>
  <img src="./docs/categories-dark.png" width="49%" alt="深色主题，平台分类目录">
  <img src="./docs/tags-dark.png" width="49%" alt="深色主题，按标签筛选平台">
  <br>
  <img src="./docs/favorites-dark.png" width="49%" alt="深色主题，常用引擎与侧栏预览">
  <img src="./docs/preferences-dark.png" width="49%" alt="深色主题，外观与交互设置">
  <br>
  <img src="./docs/groups-dark.png" width="49%" alt="深色主题，搜索组列表">
  <img src="./docs/editor-dark.png" width="49%" alt="深色主题，编辑搜索组成员">
  <br>
  <img src="./docs/presets-dark.png" width="49%" alt="深色主题，搜索组预设">
  <img src="./docs/plans-dark.png" width="49%" alt="深色主题，整套方案的应用预览">
  <br>
  <img src="./docs/plan-editor-dark.png" width="96%" alt="深色主题，个人方案编辑器">
</p>
</details>

## 开发与测试

OmniSearch 使用 Manifest V3。建议使用 Node.js 22 或更高版本，无需安装前端依赖。在仓库根目录执行以下命令。

```sh
node build.cjs
node build.cjs --check
node --test tests/*.test.cjs
```

构建后，按[安装步骤](#安装与更新)加载 `dist/OmniSearch`。修改源码后重新构建，在浏览器中重新加载扩展并刷新网页。

| 目录 | 内容 |
| --- | --- |
| [extension/](./extension/) | 扩展清单、站点注册、页面入口和本地存储 |
| [src/](./src/) | 关键词识别、侧栏、快搜和按需加载的管理中心 |
| [src/platforms/](./src/platforms/) | 分领域的平台数据，由[平台清单](./tools/platforms.cjs)汇总 |
| [src/recommendations.js](./src/recommendations.js) | 搜索组预设和整套方案 |
| [assets/](./assets/README.md) | 平台图标、来源记录和维护方法 |

<details>
<summary>浏览器测试与本地打包</summary>

使用 Python 3.10+ 和 Playwright。以下完整测试需要 Chromium 和本机安装的 Edge。

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/extension.py
python tests/browser.py chromium msedge
```

[扩展集成测试](./tests/extension.py)在临时 Chromium 配置中加载构建产物，检查站点注入、标签页、配置迁移和重启后的数据。[界面回归测试](./tests/browser.py)使用离线页面和模拟接口，可以单独运行 `python tests/browser.py chromium`。测试不覆盖第三方网站的登录、地区限制和实际重定向。

- 更新两套截图可运行 `python tests/preview.py --docs`。
- 生成发布包可运行 `python -X utf8 tools/release.py`。[打包脚本](./tools/release.py)会核对清单版本、README 和[发布说明](./docs/releases/v5.6.1.md)，运行测试并加载解压后的候选包。通过后在 `dist/` 生成 ZIP 和 SHA-256 校验文件，不会自动上传或创建标签。

</details>

<details>
<summary>平台收录与调研笔记</summary>

平台的地区标签表示该服务主要面向的市场。选站时参考了[兴趣与人群](./docs/research/interests.md)、[地区与生活服务](./docs/research/regions.md)、[学习与专业检索](./docs/research/professional.md)、[科研与数学](./docs/research/academic.md)、[编程、工程与硬件](./docs/research/engineering.md)、[创作与手工](./docs/research/creative.md)以及[人文、收藏与自然观察](./docs/research/specialties.md)的调研记录。

</details>

## 反馈与建议

如果某个网站无法带入关键词，欢迎在 [Issues](https://github.com/Rei82101105/OmniSearch/issues) 中附上浏览器和扩展版本、复现步骤，以及用 `demo` 等公开关键词生成的结果页网址。推荐新平台时，也可以说说你通常用它找什么。请先删去网址或截图中的个人信息。
