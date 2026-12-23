# 地区平台与本地服务

[地区目录](../../src/platforms/regions.json) 收录 65 个入口，覆盖 29 个国家或地区，另设“全球”标签。按用户要做的事划分为购物 35 个、当地搜索门户 2 个、地图 5 个、生活 6 个、出行 5 个、职场 12 个。地区按**实际打开的站点或服务市场**标注。同一品牌的不同国家站可能有不同的库存、价格、语言或招聘信息，因此单独列出。目录不根据 IP 自动切换国家。

## 地区和使用场景

| 地区 | 选择依据与可试搜的入口 |
| --- | --- |
| 中国大陆、香港、台湾 | 大陆用户可查[孔夫子旧书网](https://www.kongfz.com/)的旧书和[猎聘](https://ir.liepin.com/knowledge)的社会招聘。香港侧重格价与餐饮，例如 [OpenRice 搜 ramen](https://www.openrice.com/zh/hongkong/restaurants?what=ramen)。台湾提供 [PChome 搜 camera](https://24h.pchome.com.tw/search/?q=camera) 和 [104 搜 python](https://www.104.com.tw/jobs/search/?keyword=python)。 |
| 日本、韩国 | [乐天集团的服务介绍](https://global.rakuten.com/corp/about/company/internet_service/)可核对日本本地电商定位。相机可试[乐天市场](https://search.rakuten.co.jp/search/mall/camera/)和韩国 [Coupang](https://www.coupang.com/np/search?q=camera)。另收录日本 [Cookpad 菜谱](https://cookpad.com/jp/search/ramen)、韩国 [Daum 门户](https://www.kakaocorp.com/page/service/service/Daum?lang=en) 和两种韩语地图。 |
| 东南亚、南亚 | 以[新加坡 Shopee](https://shopee.sg/search?keyword=camera)、[菲律宾 Shopee](https://shopee.ph/search?keyword=camera)、马来西亚与泰国的 [Lazada](https://group.lazada.com/en/about/) 为国家站，搭配印尼 Tokopedia 和越南 Tiki。印度采用 [Flipkart](https://www.flipkart.com/)，巴基斯坦采用 [Daraz](https://daraz.com/who-we-are/)。 |
| 欧洲 | 加入[捷克 Seznam](https://www.seznam.cz/)和德国 idealo，便于本地语言搜索和比价。[波兰 Allegro](https://about.allegro.eu/who-we-are/) 和[英国 Argos](https://www.argos.co.uk/search/camera/)提供当地商品目录。求职可对照 [德国 Stepstone](https://www.stepstone.de/jobs/python) 和 [英国 Reed](https://www.reed.co.uk/jobs/python-jobs)。 |
| 北美、拉美 | 美国保留商超、餐馆与招聘三类任务。[Indeed](https://www.indeed.com/jobs?q=python) 用于一般职位，[USAJOBS](https://www.usajobs.gov/About) 面向联邦政府岗位。加拿大收录 [Canadian Tire](https://www.canadiantire.ca/en/search-results.html?q=bulb)。依据 [Mercado Libre 的市场介绍](https://global-selling.mercadolibre.com/landing/about)，分列巴西葡语站和墨西哥西语站，再用[巴西 Magalu](https://www.magazineluiza.com.br/busca/camera/)补充当地家电选择。 |
| 土耳其、中东、非洲 | 收录土耳其 [Trendyol](https://www.trendyol.com/en/s/meet-us) 和 Hepsiburada、阿联酋 [noon 英文站](https://www.noon.com/uae-en/)、尼日利亚 [Jumia](https://www.jumia.com.ng/) 和南非 [Takealot](https://www.takealot.com/brand-store)。每个入口只标注所选市场。 |
| 澳大利亚、跨地区旅行和求职 | 以 [Kogan](https://www.kogan.com/au/shop/?q=camera) 和 [SEEK](https://au.seek.com/python-jobs) 分别覆盖澳洲购物和求职。出行可在 [Booking.com 查东京住宿](https://www.booking.com/searchresults.html?ss=Tokyo)，在 [Apple 地图查地点](https://maps.apple.com/search?query=Tokyo)，后者采用 [Apple 统一地图网址](https://developer.apple.com/documentation/mapkit/unified-map-urls) 中的搜索参数。 |

## 核对范围

- 选站时参考运营方说明、当地站点和公开搜索页。实际读到的结果页样例包括乐天市场、Coupang、PChome、Shopee 新加坡、OpenRice、104、Cookpad、[Allegro](https://allegro.pl/listing?string=camera)、Magalu、Booking.com、Indeed、Reed 和 Stepstone。部分站点限制自动访问，上表的运营方介绍仅用于核对地区和业务范围。
- [Jobstreet 新加坡旧地址](https://www.jobstreet.com.sg/python-jobs) 和 [SEEK 澳洲旧地址](https://www.seek.com.au/python-jobs) 分别跳到 `sg.jobstreet.com` 和 `au.seek.com`，目录直接使用目标域名。搜索时保留站点要求的 `-jobs` 后缀。
- 对每个模板离线检查 HTTPS、唯一关键词占位、路由冲突，以及中文、日韩文字、空格、加号、斜杠和表情的编码与读回。测试不代表所有页面在每个地区都能直接查看。登录、验证码、城市定位、站点重新编码路径和设备跳转均可能影响显示或二次取词。
