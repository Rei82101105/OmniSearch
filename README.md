<h1 align="center">OmniSearch</h1>

<p align="center"><strong>同一个关键词，换个地方搜。</strong></p>

<p align="center">
  <a href="#安装">安装</a> ·
  <a href="#侧栏操作">侧栏操作</a> ·
  <a href="#快捷键">快捷键</a> ·
  <a href="#添加搜索引擎">添加搜索引擎</a> ·
  <a href="./OmniSearch.js">查看源码</a>
</p>

<p align="center">
  <img src="./docs/quick-search.png" width="50%" alt="OmniSearch 浅色快搜面板，沿用 Bing 的关键词 CSS Grid">
  <img src="./docs/preferences-dark.png" width="46%" alt="深色偏好设置，可更换快捷键、固定侧栏或调整打开方式">
</p>

在 Bing 上查 `CSS Grid`，想看看视频教程？点一下侧栏里的 **B 站**，就能用相同的关键词继续搜。想保留当前结果，按住 <kbd>Shift</kbd> 再点击即可。

OmniSearch 是一个浏览器用户脚本，内置 **百度、Google、Bing 和 B 站**。它也能在知乎、GitHub、npm、DuckDuckGo 等搜索结果页上展开。完整的生效范围见 [脚本头部的 `@match` 规则](./OmniSearch.js#L7-L27)。

## 安装

1. 在浏览器中安装并启用 [Tampermonkey（篡改猴）](https://www.tampermonkey.net/)。
2. 打开 [OmniSearch.js](./OmniSearch.js)，点击文件右上角的复制按钮（Copy raw file），复制完整脚本。
3. 点击浏览器工具栏的 Tampermonkey 图标，选择 **添加新脚本**。全选编辑器中的默认模板，粘贴脚本后按 <kbd>Ctrl</kbd> + <kbd>S</kbd> 保存。[查看官方安装说明](https://www.tampermonkey.net/faq.php?locale=zh&q=Q102)
4. 打开 [Bing 搜索示例](https://www.bing.com/search?q=CSS%20Grid)，将鼠标移到屏幕左侧中间的蓝色把手上。侧栏展开后，点击任意引擎即可试用。

> [!TIP]
> **安装后没看到侧栏？** 在 Chrome 或 Edge 的扩展管理页中，打开 Tampermonkey 的详细信息，检查是否已开启“允许用户脚本”，然后刷新搜索结果页。若找不到这个开关，请查看 [Tampermonkey 官方说明](https://www.tampermonkey.net/faq.php?locale=zh&q=Q209)。

**更新已有脚本**　在 Tampermonkey 管理面板中打开 OmniSearch，替换原代码并保存。若手动添加过 `@match` 规则，更新前先复制这些规则，更新后再补回。

## 侧栏操作

| 想做什么 | 怎么操作 |
| --- | --- |
| 换个引擎继续搜 | 点击引擎图标。蓝色标记表示当前引擎。 |
| 改一下关键词 | 点击顶部放大镜，在快搜面板中编辑。页面没有可用关键词时，点击引擎也会打开输入框。 |
| 在新标签页打开 | 鼠标中键点击，或按住 <kbd>Shift</kbd> 点击。也可以在快搜面板中开启“新标签页打开”。 |
| 调整顺序 | 直接上下拖动引擎图标，松手自动保存。拖到长列表的顶部或底部时，列表会自动滚动。 |
| 移动整栏 | 拖动顶部放大镜或侧栏空白处，松手后停靠在较近的屏幕边缘。 |
| 保持展开 | 点击底部图钉固定侧栏。再次点击取消固定，鼠标移开后自动收起。 |

## 快捷键

| 按键 | 操作 |
| --- | --- |
| 按住 <kbd>Alt</kbd> | 展开侧栏，显示引擎编号 |
| <kbd>Alt</kbd> + <kbd>1</kbd> 至 <kbd>9</kbd> | 使用对应引擎搜索 |
| <kbd>Shift</kbd> + <kbd>Alt</kbd> + 数字 | 使用默认快捷键时，在新标签页搜索 |
| <kbd>↑</kbd> / <kbd>↓</kbd>，然后 <kbd>Enter</kbd> | 在快搜输入框中选择引擎并搜索 |
| <kbd>Esc</kbd> | 关闭当前面板 |

编号按侧栏中**可见引擎的顺序**分配。把常用引擎拖到第一位，就可以用 <kbd>Alt</kbd> + <kbd>1</kbd> 调用它。若快捷键与浏览器冲突，可到 **设置 → 偏好设置** 将修饰键换成 `Ctrl` 或 `Shift + Alt`。

## 添加搜索引擎

打开 **设置 → 引擎管理 → 添加引擎**，填入名称和搜索网址，用 `%s` 代替关键词。以下模板可以直接复制。

| 名称 | 搜索网址 |
| --- | --- |
| GitHub | `https://github.com/search?q=%s` |
| 知乎 | `https://www.zhihu.com/search?type=content&q=%s` |
| npm | `https://www.npmjs.com/search?q=%s` |

保存后就能从侧栏跳转到新引擎。如果还想在新网站上使用侧栏，需要让 Tampermonkey 在那里运行脚本。对于尚未匹配的网站，打开 **设置 → 数据与规则 → 复制规则**，将需要的 `// @match` 行粘贴到脚本头部的 `// ==/UserScript==` 之前，保存并刷新页面。

<details>
<summary><strong>外观、备份与数据说明</strong></summary>

- **外观**　默认跟随系统，也可在“偏好设置”中选择浅色或深色。
- **备份**　在“数据与规则”中导出 JSON 文件，保存自定义引擎、排序、隐藏状态和偏好。确认导入会覆盖当前配置。
- **数据**　设置由脚本管理器保存。添加或修改自定义引擎时，脚本会尝试向 Google 的图标服务发送站点域名以获取图标。搜索时，关键词会随网址发送给所选引擎。

</details>
