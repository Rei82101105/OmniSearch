    const keys = {
        engines: 'omnisearch_custom_engines', position: 'omnisearch_switcher_pos',
        collapsed: 'omnisearch_switcher_collapsed', order: 'omnisearch_engine_order',
        modifier: 'omnisearch_modifier', theme: 'omnisearch_theme',
        newTab: 'omnisearch_new_tab', hidden: 'omnisearch_hidden',
        enabledOptional: 'omnisearch_enabled_optional',
        groups: 'omnisearch_groups', backups: 'omnisearch_backups', limit: 'omnisearch_limit',
        plans: 'omnisearch_plans',
        pinRecommendations: 'omnisearch_pin_recommendations',
        quickOrder: 'omnisearch_quick_order', scope: 'omnisearch_scope', rightGap: 'omnisearch_right_gap'
    };
    const sitePaths = {
        'www.baidu.com': '/s', 'www.google.com': '/search', 'www.google.com.hk': '/',
        'search.bilibili.com': '/', 'duckduckgo.com': '/', 'search.yahoo.com': '/',
        'yandex.com': '/search', 'www.ecosia.org': '/search', 'www.sogou.com': '/web',
        'www.so.com': '/s', 'www.zhihu.com': '/search', 'search.naver.com': '/search',
        'www.startpage.com': '/', 'search.brave.com': '/', 'www.qwant.com': '/',
        's.weibo.com': '/', 'en.wikipedia.org': '/wiki/', 'github.com': '/search',
        'www.npmjs.com': '/search', 'www.douyin.com': '/search/'
    };

    function templateValue(pattern, value) {
        if (value === null) return null;
        const [prefix, suffix] = pattern.split('%s');
        if (!value.startsWith(prefix) || !value.endsWith(suffix)) return null;
        return value.slice(prefix.length, value.length - suffix.length);
    }

    // 匹配与提取共用一套规则。null 表示不匹配，空字符串表示搜索页尚未输入关键词。
    function templateQuery(engine, here) {
        const template = new URL(engine.url);
        if (template.host !== here.host) return null;
        const path = template.pathname.replace(/\/$/, '');
        const actual = here.pathname.replace(/\/$/, '');
        if (engine.id === 'shidian' && actual.startsWith('/search/')) {
            return decodePath(actual.slice('/search/'.length));
        }
        let query = null;
        if (path.includes('%s')) {
            const raw = templateValue(path, actual);
            if (raw === null) return null;
            // Pexels 的视频结果也在 /search/ 下，不能将 videos/ 当成图片关键词。
            if (engine.id === 'pexels' && raw.startsWith('videos/')) return null;
            query = decodePath(raw);
        } else if (path !== actual) return null;

        // 保留区分搜索入口的参数，允许站点改写编码、语言和筛选条件。
        if (engine.id === 'googleimages') {
            const mode = here.searchParams.get('udm');
            if (mode !== '2' && (mode !== null || here.searchParams.get('tbm') !== 'isch')) return null;
        }
        if (engine.id === 'weixin' && here.searchParams.get('type') !== '2') return null;
        if (engine.id === 'vscode' && here.searchParams.get('target') !== 'VSCode') return null;
        for (const [key, value] of template.searchParams) {
            if (!value.includes('%s')) continue;
            query = templateValue(value, here.searchParams.get(key));
            if (query === null) return null;
        }
        if (!template.hash.includes('%s')) return query;

        // 网易云等将参数放在 # 后，筛选条件可以出现在关键词前后。
        const split = template.hash.indexOf('?');
        if (split >= 0 && split < template.hash.indexOf('%s')) {
            const index = here.hash.indexOf('?');
            if (index < 0) return null;
            const route = here.hash.slice(0, index).replace(/\/$/, '');
            if (route !== template.hash.slice(0, split).replace(/\/$/, '') &&
                !(engine.id === 'netease' && route === '#/search')) return null;
            const params = new URLSearchParams(here.hash.slice(index + 1));
            for (const [key, value] of new URLSearchParams(template.hash.slice(split + 1))) {
                if (value.includes('%s')) return templateValue(value, params.get(key));
            }
        }
        const raw = templateValue(template.hash, here.hash);
        return raw === null ? null : decodePath(raw);
    }

    function matchesPreset(here) {
        const prefix = /(^|\.)bing\.com$/.test(here.hostname) ? '/search' : sitePaths[here.hostname];
        return typeof prefix === 'string' && here.pathname.startsWith(prefix);
    }

    // 视图和关键词可能分两次更新。只在 B 站根路径识别，并兼容链接中的转义分隔符。
    function bewlyCatParams(here) {
        if (here.hostname !== 'www.bilibili.com' || here.pathname !== '/') return null;
        const params = new URLSearchParams(here.search.replace(/&amp;/gi, '&'));
        return params.get('page')?.replace(/\\$/, '') === 'SearchResults' ? params : null;
    }

    function decodePath(value) {
        try { return decodeURIComponent(value); } catch { return value; }
    }
