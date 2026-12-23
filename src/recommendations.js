    // 预设仅引用稳定 ID，用户添加后可单独更改名称、顺序和成员。
    const groupPresets = [
        { id: 'shopping', name: '购物比价', category: '日常', icon: 'shopping', ids: ['taobao', 'jd', 'tmall'] },
        { id: 'video', name: '视频评测', category: '娱乐', icon: 'video', ids: ['bilibili', 'youtube'] },
        { id: 'research', name: '学术研究', category: '学习', icon: 'book', ids: ['scholar', 'arxiv', 'pubmed'] },
        { id: 'coding', name: '编程开发', category: '工作', icon: 'code', ids: ['github', 'stackoverflow', 'juejin'] },
        { id: 'web', name: '综合搜索', category: '日常', icon: 'search', ids: ['baidu', 'google', 'bing'] },
        { id: 'reviews', name: '口碑体验', category: '日常', icon: 'chat', ids: ['xiaohongshu', 'zhihu', 'smzdm'] },
        { id: 'deals', name: '二手捡漏', category: '日常', icon: 'shopping', ids: ['xianyu', 'smzdm', 'jd'] },
        { id: 'global', name: '海外购物', category: '日常', icon: 'globe', ids: ['amazon', 'amazonjp', 'ebay'] },
        { id: 'maps', name: '查找地点', category: '日常', icon: 'globe', ids: ['amap', 'baidumap', 'googlemaps'] },
        { id: 'frontend', name: '前端文档', category: '工作', icon: 'code', ids: ['mdn', 'caniuse', 'npm'] },
        { id: 'photos', name: '图库素材', category: '工作', icon: 'image', ids: ['unsplash', 'pexels', 'pixabay'] },
        { id: 'design', name: '设计灵感', category: '工作', icon: 'image', ids: ['pinterest', 'behance', 'dribbble'] },
        { id: 'papers', name: '中文论文', category: '学习', icon: 'book', ids: ['cnki', 'baiduxueshu'] },
        { id: 'translate', name: '英汉查词', category: '学习', icon: 'translate', ids: ['youdao', 'bingdict', 'cambridge'] },
        { id: 'courses', name: '课程学习', category: '学习', icon: 'book', ids: ['mooc', 'coursera', 'bilibili'] },
        { id: 'reading', name: '图书书评', category: '学习', icon: 'book', ids: ['doubanbook', 'goodreads', 'openlibrary'] },
        { id: 'movies', name: '电影评分', category: '娱乐', icon: 'star', ids: ['douban', 'imdb', 'letterboxd'] },
        { id: 'music', name: '音乐搜索', category: '娱乐', icon: 'star', ids: ['netease', 'qqmusic', 'spotify'] }
    ];

    const bundles = [
        { id: 'minimal', name: '极简模式', ids: ['baidu', 'google', 'bing'], presets: [] },
        { id: 'daily', name: '日常使用', ids: ['baidu', 'google', 'bing', 'bilibili', 'zhihu', 'xiaohongshu'],
            presets: ['shopping', 'video', 'maps'] },
        { id: 'research', name: '科研工作者', ids: ['scholar', 'arxiv', 'pubmed', 'cnki', 'semantic', 'google', 'translate'],
            presets: ['research', 'papers', 'translate'] },
        { id: 'developer', name: '程序开发者', ids: ['google', 'github', 'stackoverflow', 'mdn', 'npm', 'juejin'],
            presets: ['coding', 'frontend', 'video'] },
        { id: 'shopping', name: '电商购物', ids: ['taobao', 'jd', 'tmall', 'xianyu', 'smzdm', 'amazon', 'xiaohongshu'],
            presets: ['shopping', 'reviews', 'video', 'global'] }
    ];
