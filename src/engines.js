    const keys = {
        engines: 'omnisearch_custom_engines', position: 'omnisearch_switcher_pos',
        collapsed: 'omnisearch_switcher_collapsed', order: 'omnisearch_engine_order',
        modifier: 'omnisearch_modifier', theme: 'omnisearch_theme',
        newTab: 'omnisearch_new_tab', hidden: 'omnisearch_hidden',
        enabledOptional: 'omnisearch_enabled_optional',
        groups: 'omnisearch_groups', backups: 'omnisearch_backups', limit: 'omnisearch_limit',
        scope: 'omnisearch_scope', rightGap: 'omnisearch_right_gap'
    };
    const modifiers = { alt: 'Alt', ctrl: 'Ctrl', shiftAlt: 'Shift + Alt' };
    const themes = { auto: '跟随系统', light: '浅色', dark: '深色' };
    const scopes = { matched: '仅生效网址', all: '所有网页' };
    const rightGaps = { auto: '自动', gap8: '8 px', gap16: '16 px', gap32: '32 px' };
    const read = (key, fallback) => GM_getValue(keys[key], fallback);
    const write = (key, value) => GM_setValue(keys[key], value);
    const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

    // 兼容 2.x 的内置引擎、排序和 %s 自定义模板。
    const builtins = Object.entries(BUILTIN_ENGINES).map(([id, engine]) => ({
        ...engine, id, builtin: true, url: engine.url + '%s',
        category: id === 'bilibili' || id === 'bewlycat' ? '视频' : '综合',
        aliases: ({baidu:'baidu bd', google:'谷歌', bing:'必应', bilibili:'哔哩哔哩 bilibili bilizhan'})[id] || ''
    })).concat(catalog.map(engine => ({ ...engine, builtin:true, optional:true })));
    const catalogByHost = new Map();
    for (const engine of catalog) {
        const host = new URL(engine.url).host;
        if (!catalogByHost.has(host)) catalogByHost.set(host, []);
        catalogByHost.get(host).push(engine);
    }

    function validTemplate(url) {
        if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || !url.includes('%s')) return false;
        try {
            const parsed = new URL(url);
            return !parsed.username && !parsed.password && !parsed.host.includes('%s') &&
                (parsed.pathname + parsed.search + parsed.hash).includes('%s');
        } catch { return false; }
    }

    function customEngine(item) {
        if (!item || typeof item.id !== 'string' || !item.id || typeof item.name !== 'string' ||
            !item.name.trim() || !validTemplate(item.url)) return null;
        const icon = typeof item.icon === 'string' && /^(https?:\/\/|data:image\/)/i.test(item.icon) ? item.icon : '';
        return { id: item.id, name: item.name.trim(), url: item.url, icon, category:'自定义' };
    }

    function allEngines() {
        const customs = read('engines', []);
        const map = new Map(builtins.map(engine => [engine.id, engine]));
        if (Array.isArray(customs)) {
            for (const raw of customs) {
                const engine = customEngine(raw);
                if (engine && !map.has(engine.id)) map.set(engine.id, engine);
            }
        }
        const order = read('order', null);
        const ids = new Set([...(Array.isArray(order) ? order : []), ...map.keys()]);
        return [...ids].map(id => map.get(id)).filter(Boolean);
    }

    // 旧配置只记录主动隐藏的引擎。可选引擎单独记录启用状态，升级时不改变原来的快捷键。
    function readIds(key) {
        const ids = read(key, []);
        return Array.isArray(ids) ? ids : [];
    }

    function isVisible(engine, hidden, enabledOptional) {
        return engine.optional ? enabledOptional.includes(engine.id) : !hidden.includes(engine.id);
    }

    function visibleEngines() {
        const engines = allEngines();
        const hidden = readIds('hidden');
        const enabled = readIds('enabledOptional');
        const visible = engines.filter(e => isVisible(e, hidden, enabled));
        return visible.length ? visible : engines.filter(e => !e.optional);
    }

    function domain(url) {
        return new URL(url).hostname.replace(/^www\./, '');
    }

    // 3.1 的 @match 规则。现在由脚本决定是否挂载，普通页面默认不接管快捷键。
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
        let query = null;
        if (path.includes('%s')) {
            const raw = templateValue(path, actual);
            if (raw === null) return null;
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

    function bewlyCatQuery(params) {
        const keyword = params.get('keyword')?.trim();
        if (keyword) return keyword;

        // 只在用户操作时读取可见的搜索输入框，不读取评论、私信或其他普通文本框。
        const selector = [
            'input[type="search"]', 'input[role="searchbox"]', 'input[name="keyword"]',
            'input[placeholder*="搜索"]', 'input[placeholder*="search" i]',
            'input[class*="search" i]', '[role="search"] input', '.search-box input', '.search-bar input'
        ].join(',');
        const roots = [document.getElementById('bewly')?.shadowRoot, document];
        for (const scope of roots) {
            if (!scope) continue;
            for (const field of scope.querySelectorAll(selector)) {
                if (!['text','search'].includes(field.type) || field.disabled || !field.value.trim()) continue;
                if (!field.getClientRects().length || getComputedStyle(field).visibility !== 'visible') continue;
                return field.value.trim();
            }
        }
        return '';
    }

    function currentEngine(here = new URL(location.href)) {
        const customs = read('engines', []);
        if (Array.isArray(customs)) {
            for (const item of customs) {
                const engine = customEngine(item);
                if (engine && templateQuery(engine, here) !== null) return engine;
            }
        }
        if (bewlyCatParams(here)) {
            const id = readIds('enabledOptional').includes('bewlycat') ? 'bewlycat' : 'bilibili';
            return builtins.find(e => e.id === id);
        }
        const candidates = catalogByHost.get(here.host);
        if (candidates) {
            const enabled = new Set(readIds('enabledOptional'));
            for (const group of getGroups()) {
                if (group.visible) group.ids.forEach(id => enabled.add(id));
            }
            const match = candidates.find(e => enabled.has(e.id) && templateQuery(e, here) !== null);
            if (match) return match;
        }
        if (!matchesPreset(here)) return null;
        const host = domain(here);
        return builtins.find(e => !e.optional && (domain(e.url) === host ||
            (e.id === 'google' && host === 'google.com.hk') ||
            (e.id === 'bing' && host.endsWith('.bing.com'))));
    }

    // 先按引擎模板读取参数，避免把 Yahoo 的 p 或其他站点的页码当作关键词。
    function getQuery() {
        // 全站模式中不把普通网页的 q、p 等业务参数当成用户的搜索词。
        const here = new URL(location.href);
        const cat = bewlyCatParams(here);
        if (cat) return bewlyCatQuery(cat);
        const engine = currentEngine(here);
        if (!engine && !matchesPreset(here)) return '';
        const query = engine && templateQuery(engine, here);
        if (query != null) return query;
        for (const key of ['q', 'wd', 'keyword', 'query', 'search_text', 'text', 'word', 'search', 'p']) {
            if (here.searchParams.get(key)) return here.searchParams.get(key);
        }
        if (here.hostname === 'en.wikipedia.org') return decodePath(here.pathname.slice(6)).replace(/_/g, ' ');
        if (here.hostname === 'www.douyin.com') return decodePath(here.pathname.slice(8));
        return '';
    }

    function decodePath(value) {
        try { return decodeURIComponent(value); } catch { return value; }
    }

    function currentQuery() {
        // 等待搜索页渲染时可能先打开了空面板。提交时重读，用户手动清空的内容除外。
        return (quick.hidden || (!queryEdited && !queryInput.value) ? getQuery() : queryInput.value).trim();
    }

    function search(engine, event) {
        const query = currentQuery();
        if (!query.trim()) {
            openQuick(engine.id);
            queryInput.focus();
            queryInput.placeholder = '先输入搜索关键词';
            return;
        }
        // 未启用独立入口时，仍可在 BewlyCat 结果页用 B 站按钮修改关键词。
        const stayOnCat = engine.id === 'bilibili' && bewlyCatParams(new URL(location.href)) &&
            !readIds('enabledOptional').includes('bewlycat');
        const template = stayOnCat ? builtins.find(e => e.id === 'bewlycat').url : engine.url;
        const url = template.replaceAll('%s', encodeURIComponent(query));
        if (read('newTab', false) || event.button === 1 || event.metaKey ||
            (event.type !== 'keydown' && (event.ctrlKey || event.shiftKey)) ||
            (event.key === 'Enter' && (event.ctrlKey || event.shiftKey)) ||
            (event.type === 'keydown' && event.shiftKey && read('modifier', 'alt') === 'alt')) {
            window.open(url, '_blank', 'noopener');
            closeQuick(true);
        } else {
            location.assign(url);
        }
    }

    // 保留原来的图标缓存。异步返回时只更新同一条记录，避免覆盖正在编辑的表单。
    function fetchFavicon(engine) {
        if (typeof GM_xmlhttpRequest !== 'function') return;
        GM_xmlhttpRequest({
            method: 'GET', responseType: 'blob', timeout: 5000,
            url: 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain(engine.url)) + '&sz=32',
            onload(response) {
                if (response.status !== 200 || !response.response?.size || response.response.size > 131072) return;
                const reader = new FileReader();
                reader.onload = () => {
                    const customs = read('engines', []);
                    const target = customs.find(e => e.id === engine.id && e.url === engine.url);
                    if (!target || !/^data:image\//i.test(reader.result)) return;
                    target.icon = reader.result;
                    write('engines', customs);
                    root.querySelectorAll('.logo').forEach(el => {
                        if (el.dataset.id === target.id) el.replaceWith(logo(target));
                    });
                };
                reader.readAsDataURL(response.response);
            }
        });
    }
