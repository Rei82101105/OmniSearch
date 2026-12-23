# 科研、数学与人文检索

[新增的 41 个入口](../../src/platforms/academic.json)面向三类任务，分别是理解概念、找研究资料和核对原始记录。下面的链接带有示例词，可以直接比较搜索结果。

## 为什么分开检索

- **学习与研究面向不同问题。** [Mathematics Stack Exchange](https://math.stackexchange.com/help/on-topic)接受各阶段的数学问题，[MathOverflow](https://mathoverflow.net/help/on-topic)关注研究级问题。课堂上演示曲线变化时，[GeoGebra 的交互资源](https://help.geogebra.org/hc/en-us/articles/8823429816221-Find-GeoGebra-Resources)更合适。
- **论文、数据和试验登记可以相互核对。** [PANGAEA 数据使用指南](https://wiki.pangaea.de/wiki/Data_Access_and_Reuse)介绍如何查找和引用数据。[ClinicalTrials.gov 的检索说明](https://www.clinicaltrials.gov/find-studies/how-to-search)提供研究登记查询方法。[PMC 指南](https://pmc.ncbi.nlm.nih.gov/about/userguide/)则说明如何检索论文全文。
- **写作先厘清概念，再追索论证。** [弗吉尼亚大学写作中心的哲学论文指南](https://www.writingcenter.virginia.edu/how-write-philosophy-paper)推荐用斯坦福哲学百科了解背景，再通过参考书目和 PhilPapers 找原文。

## 按任务选择入口

| 场景 | 示例 | 比较什么 |
| --- | --- | --- |
| 中文科研 | [维普查光伏](https://www.cqvip.com/search?k=光伏) · [万方查光伏](https://s.wanfangdata.com.cn/paper?q=光伏) · [X-MOL 查 perovskite](https://www.x-mol.com/paper/search/q?option=perovskite) | 对照不同索引收录的期刊，再用英文术语找国际论文。 |
| 数学学习 | [MathWorld](https://mathworld.wolfram.com/search/?query=parabola) · [GeoGebra](https://www.geogebra.org/search/parabola) · [数学问答](https://math.stackexchange.com/search?q=parabola) | 都查 parabola，对照定义、动态图像和解题讨论。 |
| 数学研究 | [NIST 数学函数手册](https://dlmf.nist.gov/search/search?q=Bessel) · [zbMATH Open](https://zbmath.org/?q=Bessel) · [MathOverflow](https://mathoverflow.net/search?q=Bessel) | 用 Bessel 查公式约定、论文和研究问题。 |
| 物理与天文 | [INSPIRE](https://inspirehep.net/literature?q=gravity) · [NASA ADS](https://ui.adsabs.harvard.edu/search/q=gravity) | 用 gravity 对照高能物理和天体物理文献。 |
| 化学与材料 | [NIST Chemistry WebBook](https://webbook.nist.gov/cgi/cbook.cgi?Name=water&Units=SI) · [RSC](https://pubs.rsc.org/en/results?searchtext=water) · [ACS](https://pubs.acs.org/action/doSearch?AllField=water) | 用 water 区分物性数据和期刊论文，核对单位与实验条件。 |
| 地球科学 | [USGS 查 earthquake](https://www.usgs.gov/search?keywords=earthquake) · [PANGAEA 查 microplastics](https://www.pangaea.de/?q=microplastics) · [NASA Earthdata 查 rainfall](https://search.earthdata.nasa.gov/search?q=rainfall) | 分别找地质资料、实地调查数据和遥感数据。 |
| 航空航天 | [NASA 技术报告库](https://ntrs.nasa.gov/search?q=aircraft) · [AIAA](https://arc.aiaa.org/action/doSearch?AllField=aircraft) | 查 aircraft，按报告编号和发表年份核对原始研究。 |
| 物种与植物 | [植物智查银杏](https://www.iplant.cn/info/银杏) · [邱园查 Ginkgo](https://powo.science.kew.org/results?q=Ginkgo) · [GBIF 查 Ginkgo](https://www.gbif.org/species/search?q=Ginkgo) | 从中文名找到学名，再核对分类和分布。 |
| 生命科学 | [NCBI Gene](https://www.ncbi.nlm.nih.gov/gene/?term=hemoglobin) · [UniProtKB](https://www.uniprot.org/uniprotkb?query=hemoglobin) | 同查 hemoglobin，分清基因记录和蛋白质注释。 |
| 循证医学 | [ClinicalTrials.gov](https://clinicaltrials.gov/search?term=asthma) · [欧盟临床试验登记库](https://www.clinicaltrialsregister.eu/ctr-search/search?query=asthma) · [NICE](https://www.nice.org.uk/search?q=asthma) | 查 asthma，分清试验登记、研究结果和指南。登记记录可能尚无结果。 |
| 心理学 | [美国心理学会](https://www.apa.org/search?query=memory) · [心理与神经科学问答](https://psychology.stackexchange.com/search?q=memory) | 用 memory 找专业资料和概念讨论，引用前回到原研究。 |
| 哲学 | [斯坦福哲学百科](https://plato.stanford.edu/search/searcher.py?query=ethics) · [PhilPapers](https://philpapers.org/asearch.pl?searchStr=ethics) | 用 ethics 找概念综述和论文题录。 |
| 语言学 | [语言学问答](https://linguistics.stackexchange.com/search?q=aspect) · [Tatoeba](https://tatoeba.org/en/sentences/search?from=und&to=und&query=aspect) | 对照术语解释和实际例句。众包例句需核查语境。 |
| 教师备课 | [OER Commons](https://oercommons.org/search?f.search=fractions) · [Tes](https://www.tes.com/teaching-resources/search?q=fractions) | 用 fractions 找分数教案，比较适用年级与资源授权。 |

## 核验范围与限制

所有模板均检查了 ID、名称和网址去重，以及包含空格、中文、加号、斜杠和百分号的关键词往返。NIST 化学手册、RSC、USGS、植物智、邱园和欧盟临床试验登记库的样例可读取具体结果。其他站点部分依赖动态加载或有人机验证，参考了平台帮助、[维普检索示例](https://www.bazhuayu.com/helpcenter/docs/wei-pu-wang-guan-jian-ci-sou-suo-wen-xian-cai-ji/BEf9jV)、[X-MOL 公开模板](https://www.getquicker.net/Common/Topics/ViewTopic/19609)和[数学文摘检索示例](https://zbmath.org/static/newsletter/zbNEWS-16.pdf#page=1)核对入口。

尚未逐站验证登录后的全文与下载权限。搜索组会向每个所选站点发送关键词，涉及病历或未公开数据时应避免输入可识别个人或项目的信息。
