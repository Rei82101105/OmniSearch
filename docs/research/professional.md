# 专业检索入口怎么选

[专业平台清单](../../src/platforms/professional.json)新增 58 个入口。选择依据是同一个关键词能否在不同来源找到互补的信息。下表每行给出一项任务和可点击的搜索示例。

## 用户需求与取舍

- **开发与 AI**　[Stack Overflow 2025 年开发者调查](https://survey.stackoverflow.co/2025/developers)中，近 68% 的受访者过去一年用技术文档学习，超过 36% 学过与工作或职业发展有关的 AI 工具。因此分别提供软件包、文档、模型、演示和数据集入口。搜索模型名称不会发起对话或推理。
- **论文与数据**　[美国国立卫生研究院图书馆的文献检索说明](https://www.nihlibrary.nih.gov/services/literature-search)指出，全面检索可能需要覆盖多个数据库。中文论文、学科索引和研究数据分开收录。根据 [Google 数据集搜索说明](https://datasetsearch.research.google.com/help?hl=en)，检索结果可以指向不同机构的数据源，使用时还须核对原始出处、时间和许可。
- **企业与宏观研究**　[上市公司报告中的投资者沟通记录](https://static.cninfo.com.cn/finalpage/2025-08-29/1224612615.PDF#page=154)给出了通过证券代码查披露资料的例子。[FRED 检索指南](https://fred.stlouisfed.org/help/data/finding-data/search)介绍了如何找经济时间序列。这两种检索分别保留，避免把股票简称、公司公告和经济指标混在一起。

## 搜索示例

| 要完成的任务 | 可直接打开的示例 | 使用时注意 |
| --- | --- | --- |
| 查包版本和开发文档 | [MVNRepository 查 jackson](https://mvnrepository.com/search?q=jackson) · [Docs.rs 查 tokio](https://docs.rs/releases/search?query=tokio) | 先看包名、维护者和版本，再对照项目使用的版本。 |
| 找本地模型和可运行的演示 | [Ollama 查 llama](https://ollama.com/search?q=llama) · [Hugging Face Spaces 查 music](https://huggingface.co/spaces?search=music) | 模型目录和演示应用分开搜索。应用可能处于休眠状态。 |
| 为首页选图标 | [阿里巴巴矢量图标库](https://www.iconfont.cn/search/index?searchType=icon&q=home) · [SVG Repo](https://www.svgrepo.com/vectors/home/) · [Flaticon](https://www.flaticon.com/search?word=home) | 都查 home。下载前逐项确认商用、署名和修改条件。 |
| 找办公模板 | [Canva 简历版式](https://www.canva.com/templates/?query=resume) · [Notion 生活计划模板](https://www.notion.com/templates/search?query=life+planner) | 模板可能收费，复制到工作区可能要求登录。 |
| 找人口统计和图表 | [联合国数据](https://data.un.org/Search.aspx?q=population) · [Our World in Data](https://ourworldindata.org/search?q=population) | 都查 population。注意统计口径、地区和年份。 |
| 查论文与课程 | [万方查机器学习](https://s.wanfangdata.com.cn/paper?q=机器学习) · [ERIC 查研究文章](https://eric.ed.gov/?q=research+articles) · [学堂在线查 Python](https://www.xuetangx.com/search?query=python) | 文献索引能查到题录，全文可能需要机构权限。 |
| 对照词义、搭配和发音 | [海词](https://dict.cn/vision) · [Reverso 双语例句](https://context.reverso.net/translation/english-chinese/vision) · [Forvo 发音](https://forvo.com/word/vision/) | 都查 vision。词条型网站适合单词，长句宜改用翻译平台。 |
| 查健康科普 | [MedlinePlus 查 asthma](https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&query=asthma) · [英国 NHS 查 asthma](https://www.nhs.uk/search/results?q=asthma) | 仅作健康知识索引。各地医疗服务流程有差异，勿在搜索词中填写个人病历。 |
| 核对企业与经济数据 | [巨潮资讯查 002059](https://www.cninfo.com.cn/new/fulltextSearch?notautosubmit=&keyWord=002059) · [东方财富查 600519](https://so.eastmoney.com/web/s?keyword=600519) · [FRED 查 GDP](https://fred.stlouisfed.org/searchresults/?st=GDP) | 查公告时核对主体和日期，查时间序列时核对单位和修订记录。 |

## 核验范围

使用项目的[网址解析逻辑](../../src/routes.js)检查了 58 个模板。每项分别用含空格、加号和特殊符号的中文短语、带连字符的英文、带斜杠的词组、日文地名和韩文做编码与还原测试，并核对了目录中的重复入口。

MVNRepository、SVG Repo、MedlinePlus、NHS、FRED 等示例能直接读到搜索结果。万方、巨潮资讯、Notion 等动态站点参考了[公开检索模板](https://feilong.online/customize/)、[发行人披露链接](https://static.cninfo.com.cn/finalpage/2025-08-29/1224612615.PDF#page=154)或[用户分享的检索地址](https://www.reddit.com/r/Notion/comments/1t8m5gq)。未逐站登录或验证所有地区的可访问性。地区标签用来筛选相关内容，不能保证当地网络可直接访问。
