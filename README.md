<h1 align="center">OmniSearch</h1>

<p align="center"><strong>同一个关键词，换个地方搜。</strong></p>

<p align="center">
  <a href="#界面预览">界面预览</a> ·
  <a href="#安装">安装</a> ·
  <a href="#搜索组">搜索组</a> ·
  <a href="#侧栏操作">侧栏操作</a> ·
  <a href="#快捷键">快捷键</a> ·
  <a href="#添加搜索引擎">添加搜索引擎</a> ·
  <a href="./OmniSearch.js">查看源码</a>
</p>

在 Bing 上查 `CSS Grid`，想看看视频教程？点一下侧栏里的 **B 站**，就能用相同的关键词继续搜。想保留当前结果，按住 <kbd>Shift</kbd> 再点击即可。

OmniSearch 是一个浏览器用户脚本，默认只显示 **百度、Google、Bing 和 B 站**。4.0 的平台库收录了 **145 个入口、18 个搜索组预设和 5 套方案**，包括可选的 [BewlyCat](#bewlycat)。新增平台和搜索组默认关闭，原来的侧栏顺序与快捷键不变。

只想在多个购物网站查同一款耳机？打开 **设置 → 预设中心 → 购物比价 → 添加**。下次点侧栏顶部的放大镜，输入型号，点击“购物比价”就能同时打开淘宝、京东和天猫。

## 界面预览

### 浅色主题

<p align="center">
  <img src="./docs/quick-search.png" width="38%" alt="浅色侧栏与快搜，已添加购物和视频搜索组">
  <img src="./docs/preferences.png" width="59%" alt="浅色外观与交互，可调整显示范围与右侧留白">
</p>

<details>
<summary>浅色预设中心和搜索组编辑器</summary>
<p align="center">
  <img src="./docs/presets.png" width="49%" alt="浅色预设中心">
  <img src="./docs/editor.png" width="49%" alt="浅色搜索组编辑器">
</p>
</details>

### 深色主题

<p align="center">
  <img src="./docs/quick-search-dark.png" width="38%" alt="深色侧栏与快搜，已添加购物和视频搜索组">
  <img src="./docs/preferences-dark.png" width="59%" alt="深色外观与交互，可调整显示范围与右侧留白">
</p>

<details>
<summary>深色预设中心和搜索组编辑器</summary>
<p align="center">
  <img src="./docs/presets-dark.png" width="49%" alt="深色预设中心">
  <img src="./docs/editor-dark.png" width="49%" alt="深色搜索组编辑器">
</p>
</details>

## 安装

1. 在浏览器中安装并启用 [Tampermonkey（篡改猴）](https://www.tampermonkey.net/)。
2. 打开 [OmniSearch.js](./OmniSearch.js)，点击文件右上角的复制按钮（Copy raw file），复制完整脚本。
3. 点击浏览器工具栏的 Tampermonkey 图标，选择 **添加新脚本**。全选编辑器中的默认模板，粘贴脚本后按 <kbd>Ctrl</kbd> + <kbd>S</kbd> 保存。[查看官方安装说明](https://www.tampermonkey.net/faq.php?locale=zh&q=Q102)
4. 打开 [Bing 搜索示例](https://www.bing.com/search?q=CSS%20Grid)，将鼠标移到屏幕左侧中间的蓝色把手上。侧栏展开后，点击任意引擎即可试用。

> [!TIP]
> **安装后没看到侧栏？** 在 Chrome 或 Edge 的扩展管理页中，打开 Tampermonkey 的详细信息，检查是否已开启“允许用户脚本”，然后刷新搜索结果页。若找不到这个开关，请查看 [Tampermonkey 官方说明](https://www.tampermonkey.net/faq.php?locale=zh&q=Q209)。

**更新已有脚本**　在 Tampermonkey 管理面板中打开原来的 OmniSearch，替换完整代码（含脚本头部），保存并刷新已打开的网页。4.0 新增 [GM_openInTab](https://www.tampermonkey.net/documentation.php?locale=zh&q=GM_openInTab) 权限，用于在后台打开搜索组的结果页。脚本管理器可能提示确认权限。

## 搜索组

侧栏只显示加星的单个平台。搜索组只出现在快搜面板，未添加时不占空间。快搜按组的顺序显示前三个，点击“展开全部”可以看到其余组。

| 想做什么 | 在管理中心里操作 |
| --- | --- |
| 用闲鱼替换购物组里的天猫 | 打开 **搜索组 → 购物比价 → 编辑**。右边移除天猫，左边添加闲鱼，然后保存。也可在添加预设前先点“调整平台”。 |
| 找到某个平台 | 在 **平台库** 输入名称、常用拼音、缩写或域名。点星标添加到侧栏，点“加入组”选择一个已有组或新建组。两项操作互相独立。 |
| 暂时收起某一组 | 在 **搜索组** 关闭“在快搜中显示”，成员和顺序会保留，组快捷键暂停生效。 |
| 整套配置 | 在 **预设中心 → 整套方案** 预览极简、日常、科研、开发、电商方案。默认合并并跳过重复项。替换会覆盖常用引擎和搜索组，保留自定义平台与偏好。 |
| 只分享一组 | 在 **数据与备份 → 选择搜索组** 导出。分享前请检查其中的自定义网址。导入组文件会合并到已有配置。 |

点快搜中组名旁的 **···** 可以临时取消几个平台，本次选择不会改动保存的组。默认一次打开超过 5 个标签页时需要确认，可在“外观与交互”调整。部分平台需要登录或限制地区，站点跳转也可能影响关键词读取。

## 显示范围

打开侧栏底部的 **设置 → 外观与交互 → 显示范围**。

| 选项 | 何时显示 |
| --- | --- |
| **仅生效网址**（默认） | 在原有预设页面、自定义引擎搜索页，以及已加星或在可见搜索组内的平台搜索页显示。其他页面不响应 OmniSearch 快捷键。 |
| **所有网页** | 在允许脚本运行的普通网页上显示。若当前页没有可用关键词，点击引擎就能输入搜索词。浏览器内部页和内嵌框架不在此范围内。 |

显示范围决定哪些网页有侧栏，**固定侧栏**决定鼠标移开后是否收起。若在普通网页上切回“仅生效网址”，可在 [Bing 搜索页](https://www.bing.com/search?q=CSS%20Grid) 重新打开设置。

### BewlyCat

**BewlyCat 默认隐藏**，不占用快捷键编号。想从其他搜索引擎直接跳转到 BewlyCat，可以这样开启它。

1. 安装 [BewlyCat](https://github.com/keleus/BewlyCat)，在该扩展的 **设置 → 页面 → 搜索** 中开启插件搜索结果页。
2. 打开 OmniSearch 的 **设置 → 平台库**，搜索 **BewlyCat**，点击星标。

开启后，点击 [BewlyCat 图标](https://github.com/keleus/BewlyCat/blob/main/assets/icon-512.png) 会带着当前关键词打开插件搜索页，点击 **B 站** 则前往常规搜索页。即使隐藏 BewlyCat，OmniSearch 仍能从 `www.bilibili.com/?page=SearchResults&keyword=…` 读取关键词，方便切换到 Google、百度等引擎。

## 侧栏操作

| 想做什么 | 怎么操作 |
| --- | --- |
| 换个引擎继续搜 | 点击引擎图标。蓝色标记表示当前引擎。 |
| 改一下关键词 | 点击顶部放大镜，在快搜面板中编辑。页面没有可用关键词时，点击引擎也会打开输入框。 |
| 在新标签页打开 | 鼠标中键点击，或按住 <kbd>Shift</kbd> 点击。也可以在快搜面板中开启“新标签页打开”。 |
| 调整顺序 | 直接上下拖动引擎图标，松手自动保存。拖到长列表的顶部或底部时，列表会自动滚动。 |
| 移动整栏 | 拖动顶部放大镜或侧栏空白处，松手后停靠在较近的屏幕边缘。 |
| 避开滚动条 | 右侧停靠时默认自动避开滚动条。若想留出更多空间，可在 **外观与交互 → 右侧留白** 中选择 8、16 或 32 像素。 |
| 保持展开 | 点击底部图钉固定侧栏。再次点击取消固定，鼠标移开后自动收起。 |

## 快捷键

| 按键 | 操作 |
| --- | --- |
| 按住 <kbd>Alt</kbd> | 展开侧栏，显示引擎编号 |
| <kbd>Alt</kbd> + <kbd>1</kbd> 至 <kbd>9</kbd> | 使用对应引擎搜索 |
| <kbd>Shift</kbd> + <kbd>Alt</kbd> + 数字 | 使用默认快捷键时，在新标签页搜索 |
| <kbd>↑</kbd> / <kbd>↓</kbd>，然后 <kbd>Enter</kbd> | 在快搜输入框中选择引擎并搜索 |
| <kbd>Esc</kbd> | 关闭当前面板 |

编号按侧栏中**可见引擎的顺序**分配。把常用引擎拖到第一位，就可以用 <kbd>Alt</kbd> + <kbd>1</kbd> 调用它。在 **设置 → 快捷键** 可将修饰键换成 `Ctrl` 或 `Shift + Alt`。搜索组支持另设 `Alt`、`Alt + Shift` 或 `Ctrl + Shift` 加字母的组合，请避开系统和浏览器已占用的按键。

## 添加搜索引擎

GitHub、知乎、npm 等平台可以直接在 **设置 → 平台库** 中加星。若找不到想用的网站，点击 **自定义平台**，填入名称和搜索网址，用 `%s` 代替关键词，例如 `https://example.com/search?q=%s`。

保存后，OmniSearch 会按网址模板识别新引擎的搜索页，无需手动修改脚本头部。若你在浏览器里限制了 Tampermonkey 的站点访问权限，请确保已允许它在目标网站运行。

<details>
<summary><strong>外观、备份与数据说明</strong></summary>

- **外观**　默认跟随系统，也可在“外观与交互”中选择浅色或深色。
- **备份**　在“数据与备份”导出完整 JSON。导入完整配置、恢复和应用方案前会自动备份，脚本保留最近 5 份。卸载脚本前请另外导出文件。
- **数据**　设置由脚本管理器保存。内置平台使用本地图标或字标。添加或修改自定义引擎时，脚本会尝试向 Google 的图标服务发送站点域名以获取图标。搜索组会把同一关键词发送给本次所选的每个平台。

</details>

## 开发与测试

源码在 `src/`，用 Node.js 生成可直接安装的 `OmniSearch.js`，无需安装前端依赖。请同时保存源码和生成文件。

```sh
node build.cjs
node build.cjs --check
node --test tests/*.test.cjs
python tests/browser.py chromium msedge
```

浏览器测试需要 Python Playwright 和相应浏览器。仅装了 Chromium 可省略 `msedge`。测试用离线页面和模拟的脚本管理器接口核对网址、配置、拖动、主题与布局，未覆盖各平台的真实账号、反爬验证和地区跳转。运行 `python tests/preview.py --docs` 可更新两套界面截图。
