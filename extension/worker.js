// 仅按站点注册轻量入口，具体搜索路径和关键词由页面脚本判断。
(() => {
    const id = 'omnisearch-gate';
    const watched = [keys.scope, keys.engines, keys.enabledOptional, keys.groups];
    const list = value => Array.isArray(value) ? value : [];

    function patterns(data) {
        if (data[keys.scope] === 'all') return ['*://*/*'];
        const hosts = new Set([...Object.keys(sitePaths), '*.bing.com', 'www.bilibili.com']);
        const enabled = new Set(list(data[keys.enabledOptional]));
        for (const group of list(data[keys.groups])) {
            if (group?.visible || group?.onRail) for (const key of list(group.ids)) enabled.add(key);
        }
        for (const platform of catalog) {
            if (enabled.has(platform.id)) hosts.add(new URL(platform.url).hostname);
        }
        for (const custom of list(data[keys.engines])) {
            if (typeof custom?.url !== 'string' || !/^https?:\/\//i.test(custom.url)) continue;
            try {
                const url = new URL(custom.url);
                // 用户自定义的网址不能变成通配符规则。端口和路径留给页面脚本核对。
                if (url.username || url.password || url.hostname.includes('*') ||
                    !(url.pathname + url.search + url.hash).includes('%s')) continue;
                hosts.add(url.hostname);
            } catch { /* 跳过旧配置中无法解析的网址。 */ }
        }
        return [...hosts].map(host => '*://' + host + '/*').sort();
    }

    async function inject(tab, matches) {
        if (tab.discarded || !Number.isInteger(tab.id) || tab.id < 0 || !tab.url) return;
        try {
            const { protocol, hostname, pathname } = new URL(tab.url);
            if (!/^https?:$/.test(protocol) || hostname === 'chromewebstore.google.com' ||
                (hostname === 'chrome.google.com' && pathname.startsWith('/webstore')) ||
                (hostname === 'microsoftedge.microsoft.com' && pathname.startsWith('/addons'))) return;
            if (!matches.has('*://*/*') && !matches.has('*://' + hostname + '/*') &&
                !/(^|\.)bing\.com$/.test(hostname)) return;
            await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['gate.js'] });
        } catch { /* 标签页可能已关闭、跳转或被浏览器限制，其他标签页继续加载。 */ }
    }

    let revision = 0;
    let pendingTabs = false;
    let queue = Promise.resolve();
    async function sync(version) {
        const [data, [previous]] = await Promise.all([
            chrome.storage.local.get(watched),
            chrome.scripting.getRegisteredContentScripts({ ids: [id] })
        ]);
        if (version !== revision) return;
        const matches = patterns(data);
        const script = { id, matches, js: ['gate.js'], runAt: 'document_idle', allFrames: false, persistAcrossSessions: true };
        if (!previous) {
            await chrome.scripting.registerContentScripts([script]);
            pendingTabs = true;
        } else if (previous.allFrames || previous.persistAcrossSessions === false ||
            (previous.runAt && previous.runAt !== script.runAt) || previous.js?.length !== 1 ||
            previous.js[0] !== script.js[0] || previous.matches.slice().sort().join('\n') !== matches.join('\n')) {
            await chrome.scripting.updateContentScripts([script]);
            pendingTabs = true;
        }
        if (!pendingTabs || version !== revision) return;
        const tabs = await chrome.tabs.query({ url: matches });
        if (version !== revision) return;
        pendingTabs = false;
        const allowed = new Set(matches);
        // executeScript 可能等待页面加载，不让慢标签页阻塞后续范围变更。
        for (const tab of tabs) void inject(tab, allowed);
    }

    function schedule(refresh = false) {
        const version = ++revision;
        if (refresh) pendingTabs = true;
        queue = queue.then(() => sync(version)).catch(error => {
            console.error('OmniSearch 无法同步网页加载范围', error);
        });
        return queue;
    }

    chrome.runtime.onInstalled.addListener(() => schedule(true));
    chrome.runtime.onStartup.addListener(() => schedule());
    chrome.storage.local.onChanged.addListener(changes => {
        if (watched.some(key => Object.hasOwn(changes, key))) return schedule();
    });
})();
