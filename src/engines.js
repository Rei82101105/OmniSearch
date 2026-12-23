    const modifiers = { alt: 'Alt', ctrl: 'Ctrl', shiftAlt: 'Shift + Alt' };
    const themes = { auto: '跟随系统', light: '浅色', dark: '深色' };
    const quickOrders = { engines:'常用引擎在上', groups:'搜索组在上' };
    const scopes = { matched: '仅生效网址', all: '所有网页' };
    const rightGaps = { auto: '自动', gap8: '8 px', gap16: '16 px', gap32: '32 px' };
    const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

    // 兼容 2.x 的内置引擎、排序和 %s 自定义模板。
    const builtins = Object.entries(BUILTIN_ENGINES).map(([id, engine]) => ({
        ...engine, id, builtin: true, url: engine.url + '%s',
        category: id === 'bilibili' || id === 'bewlycat' ? '视频' : '综合',
        aliases: ({baidu:'baidu bd', google:'谷歌', bing:'必应', bilibili:'哔哩哔哩 bilibili bilizhan'})[id] || ''
    })).concat(catalog.map(engine => ({ ...engine, builtin:true, optional:true })));
    const catalogByHost = new Map();
    for (const engine of catalog) {
        const host = engine.url.split('/',3)[2];
        if (!catalogByHost.has(host)) catalogByHost.set(host, []);
        catalogByHost.get(host).push(engine);
    }

    function validTemplate(url) {
        if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || !url.includes('%s')) return false;
        try {
            const parsed = new URL(url);
            return !parsed.username && !parsed.password && !parsed.host.includes('%s') && !parsed.hostname.includes('*') &&
                (parsed.pathname + parsed.search + parsed.hash).includes('%s');
        } catch { return false; }
    }

    function customEngine(item) {
        if (!item || typeof item.id !== 'string' || !item.id || typeof item.name !== 'string' ||
            !item.name.trim() || !validTemplate(item.url)) return null;
        const icon = typeof item.icon === 'string' && item.icon.length <= 180000 && /^data:image\/(?:png|jpeg|webp|gif|x-icon|svg\+xml|vnd\.microsoft\.icon)[;,]/i.test(item.icon) ? item.icon : '';
        const tags = Array.isArray(item.tags) ? [...new Set(item.tags
            .filter(t => typeof t === 'string' && t.trim() && t.trim().length <= 16)
            .map(t => t.trim()))].slice(0,6) : [];
        return { id: item.id, name: item.name.trim(), url: item.url, icon, category:'自定义', tags };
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
                if (group.visible || group.onRail) group.ids.forEach(id => enabled.add(id));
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

    function currentQuery() {
        // 等待搜索页渲染时可能先打开了空面板。提交时重读，用户手动清空的内容除外。
        return (quick.hidden || (!queryEdited && !queryInput.value) ? getQuery() : queryInput.value).trim();
    }

    function search(engine, event) {
        if (event.isTrusted === false) return;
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
        if (isManager || read('newTab', false) || event.button === 1 || event.metaKey ||
            (event.type !== 'keydown' && (event.ctrlKey || event.shiftKey)) ||
            (event.key === 'Enter' && (event.ctrlKey || event.shiftKey)) ||
            (event.type === 'keydown' && event.shiftKey && read('modifier', 'alt') === 'alt')) {
            openTabs([url], true);
            closeQuick(true);
        } else {
            location.assign(url);
        }
    }
