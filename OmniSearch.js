// ==UserScript==
// @name         OmniSearch
// @version      3.3.0
// @description  在搜索页或所有网页上贴边快搜，支持拖动排序、自定义引擎、快捷键和深浅色主题
// @author       Rei82101105
// @license      MIT
// @match        *://*/*
// @noframes
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addValueChangeListener
// @grant        window.onurlchange
// @grant        GM_xmlhttpRequest
// @run-at       document-end
// @namespace    https://github.com/Rei82101105/OmniSearch
// ==/UserScript==

(function() {
    'use strict';
    // ============================================================
    // 内置搜索引擎配置
    // ============================================================
    var BUILTIN_ENGINES = {
        baidu: {
            name: '百度',
            icon: '<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path d="M418.781 572.78c20.862-.012 41.713-.024 62.575 0-.037 109.59 0 219.181-.024 328.76-36.7.134-73.4.024-110.1.06-11.797-.315-23.788 1.032-35.402-1.686-24.59-5.014-46.13-20.414-61.386-40.014-11.65-14.43-18.374-32.294-21.712-50.39-3.337-18.896-2.949-38.374.17-57.259 6.02-20.777 16.833-40.39 32.246-55.68 12.877-12.865 28.921-22.465 46.276-27.902 6.99-2.148 14.212-3.993 21.578-3.932 21.919.048 43.849.012 65.78.012.036-30.657.023-61.313 0-91.97m-69.493 148.998c-12.646 5.826-24.467 15.074-30.487 27.914-4.175 11.25-6.226 23.29-6.505 35.28-.085 14.563 4.309 29.236 12.586 41.24 9.745 14.004 26.663 23.046 43.824 22.318 16.748-.049 33.484.012 50.22-.025.036-43.545.036-87.09 0-130.635-18.739-.048-37.477.025-56.203-.048-4.782-.097-9.127 2.196-13.435 3.956zm165.83-52.162c20.777-.012 41.567-.012 62.356 0 .061 51.021-.012 102.042.037 153.063.012 6.457 1.857 13.156 6.262 18.035 4.818 5.364 12.173 7.791 19.248 7.804 21.967 0 43.946 0 65.912-.013.025-59.6.049-119.202-.012-178.791 20.802-.219 41.616-.085 62.43-.073-.013 77.332 0 154.653-.013 231.973-50.45.133-100.9.048-151.351.048-16.008-1.444-32.065-7.209-44.177-18.01-13.617-12.209-21.493-30.644-20.716-48.933.036-55.026-.012-110.064.024-165.103z" fill="#FCFBFF"/><path d="M391.22 29.669c19.15-3.29 39.151 1.796 55.244 12.44 25.11 16.505 41.688 43.326 51.203 71.349 14.576 43.896 13.726 92.951-2.937 136.157-8.41 21.214-20.96 41.239-38.545 56.045-14.2 12.027-32.197 20.17-50.997 20.571-18.617.643-36.87-6.408-51.53-17.634-23.375-18.047-38.642-44.795-47.198-72.709-12.476-41.64-11.336-87.43 3.895-128.195 9.285-24.346 24.055-47.32 45.354-62.793 10.51-7.622 22.67-13.108 35.51-15.231zm280.36 21.784c13.471-2.9 27.283.801 39.419 6.675 17.21 8.314 31.821 21.324 43.63 36.24 16.469 21.007 27.901 46.226 31.384 72.78 2.682 18.472-.303 37.21-5.473 54.99-6.202 21.445-15.62 42.052-28.387 60.402-11.19 15.984-25.134 30.39-42.113 40.244-15.704 9.151-34.103 13.836-52.295 12.61-22.234-1.456-44.735-9.09-61.143-24.576-16.542-15.34-25.91-36.919-30.22-58.74-4.563-23.18-4.429-47.076-1.686-70.463 2.997-20.717 11.748-40.16 22.367-58.036 11.214-18.508 25-35.608 41.567-49.613 12.452-10.437 26.845-19.272 42.95-22.513zM167.887 250.55c20.34-3.738 41.7.534 59.699 10.51 26.578 14.66 47.174 38.8 60.439 65.852 5.364 11.201 9.49 23.144 10.619 35.583 3.313 31.166 2.658 63.279-6.323 93.51-6.08 20.535-16.857 40.11-33.096 54.335-20.073 17.816-47.198 26.457-73.764 26.82-22.222.329-44.286-7.924-60.997-22.536-22.076-19.127-35.79-46.312-42.987-74.274-4.721-18.982-6.918-38.91-3.799-58.327 4.551-32.453 14.054-64.99 32.732-92.26 13.398-19.564 33.702-35.232 57.477-39.213zm654.22 71.701c24.236-3.022 49.807.28 71.385 12.197 19.94 10.826 35.572 28.484 46.045 48.448 8.678 16.651 14.673 34.904 16.263 53.667.874 26.797 1.31 53.934-4.333 80.294-3.932 18.423-10.8 36.64-22.707 51.446-11.226 14.211-27.246 24.37-44.698 29.018-17.537 4.842-35.984 4.963-53.994 3.483-21.408-2.015-43.169-8.059-60.245-21.615-15.012-11.7-25.146-28.727-30.632-46.786-7.451-24.236-8.167-49.892-7.73-75.05.764-26.348 4.454-53.072 15.012-77.406 7.865-18.192 20.535-34.77 37.744-44.977 11.457-7.075 24.6-10.995 37.89-12.719zM496.72 419.28c24.467-2.925 49.65 1.408 71.908 11.942 34.564 16.239 61.288 45.317 81.677 77.017 25.402 36.64 55.16 70.063 86.362 101.836 29.673 29.88 60.706 58.436 93.17 85.27 5.413 4.623 11.239 8.786 16.178 13.944 24.552 25.098 39.6 58.946 42.78 93.826 3.532 36.967-5.364 74.116-20.328 107.758-11.238 24.71-30.595 45.584-54.552 58.388-33.132 17.913-71.762 22.209-108.875 20.862-36.106-1.493-71.944-8.12-106.387-19.006-41.858-11.335-85.961-14.551-129.033-9.393-20.073 2.22-39.54 7.828-59.468 10.91-44.904 7.367-90.646 9.855-136.072 6.87-37.732-1.141-74.104-20.207-97.624-49.565-14.552-17.889-24.686-39.018-31.385-60.985-6.262-20.474-10.097-41.919-9.041-63.388 1.031-25.34 8.556-50.22 20.826-72.369 18.253-33.253 45.887-60.28 75.779-83.157 8.52-6.809 18.022-12.537 25.267-20.79 14.09-13.059 28.945-25.268 42.793-38.581 26.105-24.698 50.196-51.725 69.893-81.86 5.655-8.495 10.425-17.585 16.712-25.656 26.299-34.297 66.155-59.018 109.42-63.873m-77.939 153.5c.024 30.656.037 61.312 0 91.969-21.93 0-43.86.036-65.779-.012-7.366-.061-14.587 1.784-21.578 3.932-17.355 5.437-33.399 15.037-46.276 27.901-15.413 15.292-26.226 34.904-32.246 55.681-3.119 18.885-3.507 38.363-.17 57.26 3.338 18.095 10.061 35.96 21.712 50.39 15.255 19.6 36.797 35 61.386 40.013 11.614 2.718 23.605 1.371 35.401 1.687 36.7-.037 73.4.073 110.1-.06.025-109.58-.012-219.17.025-328.761-20.862-.024-41.713-.012-62.575 0m96.338 96.835c-.036 55.039.012 110.077-.024 165.103-.777 18.289 7.1 36.724 20.716 48.933 12.112 10.801 28.169 16.566 44.177 18.01 50.45 0 100.9.085 151.351-.048.012-77.32 0-154.64.012-231.973-20.813-.012-41.627-.146-62.429.073.061 59.589.037 119.19.012 178.791-21.966.013-43.945.013-65.912.013-7.075-.013-14.43-2.44-19.248-7.804-4.405-4.879-6.25-11.578-6.262-18.035-.049-51.02.024-102.042-.037-153.063-20.79-.012-41.579-.012-62.356 0z" fill="#306CFF"/><path d="M349.289 721.777c4.308-1.76 8.653-4.053 13.435-3.956 18.726.073 37.464 0 56.203.048.036 43.545.036 87.09 0 130.635-16.736.037-33.472-.024-50.22.025-17.161.728-34.079-8.314-43.824-22.319-8.277-12.003-12.67-26.676-12.586-41.24.28-11.99 2.33-24.029 6.505-35.28 6.02-12.84 17.84-22.087 30.487-27.913z" fill="#306CFF"/></svg>',
            url: 'https://www.baidu.com/s?wd='
        },
        google: {
            name: 'Google',
            icon: '<svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path d="M214.101 512c0-32.512 5.547-63.701 15.36-92.928L57.173 290.219A491.861 491.861 0 0 0 4.693 512c0 79.701 18.859 154.88 52.395 221.61l172.203-129.066A290.56 290.56 0 0 1 214.1 512" fill="#FBBC05"/><path d="M516.693 216.192c72.107 0 137.259 25.003 188.459 65.963l148.95-145.622C763.348 59.18 646.996 11.392 516.692 11.392c-202.325 0-376.234 113.28-459.52 278.827l172.374 128.853c39.68-118.016 152.832-202.88 287.146-202.88" fill="#EA4335"/><path d="M516.693 807.808c-134.357 0-247.509-84.864-287.232-202.88L57.173 733.781c83.243 165.547 257.152 278.827 459.52 278.827 124.843 0 244.054-43.392 333.568-124.757L686.677 764.032c-46.122 28.459-104.234 43.776-170.026 43.776" fill="#34A853"/><path d="M1005.397 512c0-29.568-4.693-61.44-11.648-91.008H516.651V614.4h274.602c-13.696 65.963-51.072 116.65-104.533 149.632l163.541 123.819C944.256 802.432 1005.397 675.2 1005.397 512" fill="#4285F4"/></svg>',
            url: 'https://www.google.com/search?q='
        },
        bing: {
            name: 'Bing',
            icon: '<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path d="M23.274 83.903c1.596 1.002 4.587 3.708 11.07.701 3.49-1.904 5.784-3.307 6.98-4.21l-.498.301.1-26.36-.2-36.382s-.698-5.212-4.587-7.718c-4.289-3.408-11.27-8.219-12.167-8.52-.798-.7-3.79-1.803-5.684 1.905l.1 73.066s.099.802.298 2.105c1.197 1.904 2.793 4.11 4.588 5.112z" fill="url(#paint0_linear_bing)"/><path d="M70.246 62.755l-28.921 17.54c-1.297.901-3.49 2.305-7.081 4.209-6.383 3.007-9.374.3-11.07-.702-1.795-1.002-3.39-3.207-4.587-5.211.598 2.806 1.994 7.817 5.585 11.325 4.587 4.711 10.172 10.825 25.23 8.62 3.391-1.002 7.081-3.007 13.663-7.417 4.987-3.308 10.073-5.011 14.261-10.825 4.688-12.929-4.587-16.738-7.08-17.54z" fill="url(#paint1_linear_bing)"/><path d="M80.817 54.035c-3.191-6.114-3.69-8.72-13.663-14.533-10.172-5.212-11.668-6.014-11.668-6.014s-2.493-2.105-4.887-1.904c-2.293 1.002-3.79 2.405-2.094 6.815a721.65 721.65 0 0 0 4.986 13.23s.998 5.112 5.087 6.816c7.08 2.305 11.668 4.21 11.668 4.21l-.1.1c2.493.801 11.768 4.51 7.18 17.64 1.496-2.005 2.793-4.61 3.99-7.818 1.495-5.613 2.194-8.42-.5-18.542z" fill="url(#paint2_linear_bing)"/><defs><linearGradient id="paint0_linear_bing" x1="10.121" y1="6.266" x2="45.133" y2="79.383" gradientUnits="userSpaceOnUse"><stop stop-color="#3BBDF5"/><stop offset="1" stop-color="#1B45D9"/></linearGradient><linearGradient id="paint1_linear_bing" x1="18.727" y1="80.945" x2="78.701" y2="80.945" gradientUnits="userSpaceOnUse"><stop stop-color="#5AD9FE"/><stop offset=".51" stop-color="#43AAE1"/><stop offset="1" stop-color="#144AD5"/></linearGradient><linearGradient id="paint2_linear_bing" x1="55.304" y1="46.425" x2="82.931" y2="67.615" gradientUnits="userSpaceOnUse"><stop stop-color="#3DC0FE"/><stop offset="1" stop-color="#61DDD5"/></linearGradient></defs></svg>',
            url: 'https://www.bing.com/search?q='
        },
        bilibili: {
            name: 'B站',
            icon: '<svg viewBox="0 0 1129 1024" xmlns="http://www.w3.org/2000/svg" width="35" height="32"><path d="M268.463 70.487a70.724 70.724 0 0 1 60.115 0 147.106 147.106 0 0 1 36.776 26.875l141.449 123.767h101.136L749.386 97.362a148.52 148.52 0 0 1 36.776-26.875 70.724 70.724 0 0 1 94.065 58.701 70.724 70.724 0 0 1-15.56 47.385 395.348 395.348 0 0 1-31.118 28.29 204.392 204.392 0 0 1-19.803 16.266h88.405a149.935 149.935 0 0 1 103.965 46.678 150.642 150.642 0 0 1 47.385 103.964v406.664a286.433 286.433 0 0 1-3.537 61.53 157.008 157.008 0 0 1-70.723 99.014 152.057 152.057 0 0 1-81.333 22.632H248.659a299.87 299.87 0 0 1-63.65-3.537 156.3 156.3 0 0 1-97.6-70.724 151.35 151.35 0 0 1-24.047-81.333v-402.42a316.844 316.844 0 0 1 0-58.7 155.593 155.593 0 0 1 141.449-125.89h92.649c-14.853-10.608-27.583-23.339-41.02-34.654a70.724 70.724 0 0 1-22.632-57.994 70.724 70.724 0 0 1 34.655-55.872m-16.268 274.41a70.724 70.724 0 0 0-55.872 50.92 95.477 95.477 0 0 0 0 26.876v334.524a70.724 70.724 0 0 0 48.8 70.725 93.356 93.356 0 0 0 30.41 4.95h574.988a70.724 70.724 0 0 0 67.187-41.727 99.014 99.014 0 0 0 7.073-46.678V433.302a118.817 118.817 0 0 0 0-33.948 70.724 70.724 0 0 0-45.97-48.093 113.866 113.866 0 0 0-43.849-6.365H285.436a236.218 236.218 0 0 0-33.24 0zm0 0" fill="#20B0E3"/><path d="M368.184 455.226a70.724 70.724 0 0 1 48.8 16.266 70.724 70.724 0 0 1 24.753 52.336v70.724a70.724 70.724 0 0 1-14.145 45.264 70.724 70.724 0 0 1-115.988-8.487 91.942 91.942 0 0 1-9.193-48.093v-70.724a70.724 70.724 0 0 1 61.53-59.408zm365.642 0a70.724 70.724 0 0 1 75.676 66.48v70.724a82.747 82.747 0 0 1-10.609 46.68 70.724 70.724 0 0 1-116.695 0 84.161 84.161 0 0 1-11.315-50.215V518.17a70.724 70.724 0 0 1 61.53-62.237zm0 0" fill="#20B0E3"/></svg>',
            url: 'https://search.bilibili.com/all?keyword='
        },
        bewlycat: {
            name: 'BewlyCat',
            optional: true,
            // https://github.com/keleus/BewlyCat/blob/main/assets/icon-512.png （许可见文件末尾）
            icon: 'data:image/png;base64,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',
            url: 'https://www.bilibili.com/?page=SearchResults&keyword='
        }
    };
    if (window.top !== window.self || !/^https?:$/.test(location.protocol) ||
        !document.body || document.getElementById('search-switcher-container')) return;

    const keys = {
        engines: 'omnisearch_custom_engines', position: 'omnisearch_switcher_pos',
        collapsed: 'omnisearch_switcher_collapsed', order: 'omnisearch_engine_order',
        modifier: 'omnisearch_modifier', theme: 'omnisearch_theme',
        newTab: 'omnisearch_new_tab', hidden: 'omnisearch_hidden',
        enabledOptional: 'omnisearch_enabled_optional',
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
    const builtins = Object.entries(BUILTIN_ENGINES).map(([id, engine]) =>
        ({ ...engine, id, builtin: true, url: engine.url + '%s' }));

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
        return { id: item.id, name: item.name.trim(), url: item.url, icon };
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

    function matchesCustom(engine, here) {
        const template = new URL(engine.url);
        if (template.host !== here.host) return false;
        const [prefix, suffix] = template.pathname.split('%s');
        if (suffix === undefined ? here.pathname !== prefix :
            !here.pathname.startsWith(prefix) || !here.pathname.endsWith(suffix)) return false;
        for (const [key, value] of template.searchParams) {
            if (value.includes('%s') && !here.searchParams.has(key)) return false;
        }
        return !template.hash.includes('%s') || here.hash.startsWith(template.hash.split('%s')[0]);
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
                if (engine && matchesCustom(engine, here)) return engine;
            }
        }
        if (bewlyCatParams(here)) {
            const id = readIds('enabledOptional').includes('bewlycat') ? 'bewlycat' : 'bilibili';
            return builtins.find(e => e.id === id);
        }
        if (!matchesPreset(here)) return null;
        const host = domain(here);
        return builtins.find(e => domain(e.url) === host ||
            (e.id === 'google' && host === 'google.com.hk') ||
            (e.id === 'bing' && host.endsWith('.bing.com')));
    }

    // 先按引擎模板读取参数，避免把 Yahoo 的 p 或其他站点的页码当作关键词。
    function getQuery() {
        // 全站模式中不把普通网页的 q、p 等业务参数当成用户的搜索词。
        const here = new URL(location.href);
        const cat = bewlyCatParams(here);
        if (cat) return bewlyCatQuery(cat);
        const engine = currentEngine(here);
        if (!engine && !matchesPreset(here)) return '';
        if (engine) {
            const template = new URL(engine.url);
            for (const [key, value] of template.searchParams) {
                if (!value.includes('%s') || !here.searchParams.has(key)) continue;
                const [prefix, suffix] = value.split('%s');
                const q = here.searchParams.get(key);
                if (q.startsWith(prefix) && q.endsWith(suffix)) return q.slice(prefix.length, q.length - suffix.length);
            }
            if (template.pathname.includes('%s')) {
                const [prefix, suffix] = template.pathname.split('%s');
                if (here.pathname.startsWith(prefix) && here.pathname.endsWith(suffix)) {
                    return decodePath(here.pathname.slice(prefix.length, here.pathname.length - suffix.length));
                }
            }
            if (template.hash.includes('%s')) {
                const [prefix, suffix] = template.hash.split('%s');
                if (here.hash.startsWith(prefix) && here.hash.endsWith(suffix)) {
                    return decodePath(here.hash.slice(prefix.length, here.hash.length - suffix.length));
                }
            }
        }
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

    function search(engine, event) {
        // 等待搜索页渲染时可能先打开了空面板。提交时重读，用户手动清空的内容除外。
        const query = quick.hidden || (!queryEdited && !queryInput.value) ? getQuery() : queryInput.value;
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
        const url = template.replaceAll('%s', encodeURIComponent(query.trim()));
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

    const styles = `
        :host { all:initial!important; }
        #omni {
            --cyan:#02ffff; --blue:#1688ed; --paper:#fff; --ink:#202124; --sub:#525861; --quiet:#868d96;
            --line:#e1e4e8; --wash:#f1f3f5; --accent:#075fc1; --tint:#e5f1ff;
            --strong:#0966cf; --error:#bc3838; --shadow:0 4px 16px #2021241a,0 1px 3px #20212414;
            --rail-width:50px; --edge-gap:8px;
            color-scheme:light; font:14px/1.5 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
            position:fixed; inset:0; overflow:clip; z-index:2147483646; pointer-events:none; color:var(--ink);
            direction:ltr; text-align:left; letter-spacing:normal; -webkit-tap-highlight-color:transparent;
        }
        #omni.dark {
            color-scheme:dark; --paper:#292a2d; --ink:#f1f3f4; --sub:#bdc1c6; --quiet:#92989f;
            --line:#424549; --wash:#36383c; --accent:#91caff; --tint:#253f61;
            --strong:#176bd2; --error:#ff9292; --shadow:0 5px 18px #0004,0 1px 3px #0003;
        }
        *, *::before, *::after { box-sizing:border-box }
        [hidden] { display:none!important }
        button,input,select,textarea { font:inherit; color:inherit; margin:0; border:0; padding:0; background:none }
        button { display:inline-flex; justify-content:center; align-items:center; gap:6px; flex:none;
            cursor:pointer; border-radius:6px; transition:background .14s,color .14s; user-select:none }
        button:hover { background:var(--wash); color:var(--accent) }
        button:active:not(:disabled,.primary) { background:var(--tint) }
        button:disabled { cursor:default; opacity:.32; background:none; color:var(--sub) }
        :focus-visible { outline:2px solid var(--accent); outline-offset:2px }
        svg,img { display:block; width:19px; height:19px; flex:none; pointer-events:none }
        .surface, dialog { border:1px solid var(--line); box-shadow:var(--shadow); background:var(--paper); border-radius:12px }
        .line { display:flex; gap:10px; align-items:center; min-width:0 }
        .grow { flex:1; min-width:0 }
        .crop { white-space:nowrap; overflow:hidden; text-overflow:ellipsis }
        .muted, small { color:var(--sub); font-size:12px }
        small { display:block; margin-top:2px }
        .tool { width:32px; height:32px; color:var(--sub) }
        .tool svg { width:17px; height:17px }
        .brand { gap:8px; font-size:16px; letter-spacing:-.25px; font-weight:600 }
        .mark { color:var(--accent); display:grid; place-items:center }
        .mark svg { width:22px; height:22px }
        .logo { display:grid; place-items:center; flex:none; width:20px; height:20px; border-radius:5px;
            font-size:13px; font-weight:700; background:var(--tint); color:var(--accent) }
        .logo svg,.logo img { width:100%; height:100%; object-fit:contain }
        .logo.art { background:transparent }
        kbd { font:12px/20px "Segoe UI",sans-serif; color:var(--sub); white-space:nowrap }
        /* 外层只定位。把手和工具栏共用一个中心点，折叠不改变布局或命中区域。 */
        #dock { position:absolute; width:calc(var(--rail-width) + var(--edge-gap)); user-select:none; --out:-120%; --offset:var(--edge-gap) }
        #dock.right { --out:110%; --offset:0px }
        #dock.settle { transition:left .32s cubic-bezier(.16,1,.3,1),top .32s cubic-bezier(.16,1,.3,1) }
        #rail { position:relative; display:flex; flex-direction:column; align-items:center; width:var(--rail-width); margin-left:var(--offset);
            padding:5px 0; touch-action:none; cursor:grab; max-height:calc(100dvh - 16px); transform:translateX(var(--out));
            opacity:0; visibility:hidden; pointer-events:none; transition:transform .26s cubic-bezier(.32,0,.32,1), opacity .2s,visibility 0s .26s }
        #dock.open #rail { transform:none; visibility:visible; opacity:1; pointer-events:auto;
            transition:transform .29s cubic-bezier(.18,.9,.24,1),opacity .16s }
        #dock.open::before { content:""; position:absolute; inset:0; pointer-events:auto; cursor:grab; touch-action:none }
        #dock.covered { visibility:hidden }
        #dock.covered #rail { visibility:hidden; pointer-events:none }
        #tab { position:absolute; top:50%; margin-top:-29px; left:0; border-radius:0 9px 9px 0; border-left:0;
            width:16px; height:58px; pointer-events:auto; touch-action:none; transition:transform .2s,opacity .2s,width .15s }
        #tab::before { content:""; height:31px; width:4px; border-radius:4px; background:linear-gradient(170deg,var(--cyan),var(--blue) 68%,#1b45d9) }
        #tab:hover { width:22px; background:var(--tint) }
        .right #tab { left:auto; right:0; border-radius:9px 0 0 9px; border:1px solid var(--line); border-right:0 }
        .right.inset #tab { border:1px solid var(--line); border-radius:9px }
        #dock.open #tab { pointer-events:none; transform:translateX(var(--out)); opacity:0 }
        .grip { cursor:grab; touch-action:none; color:var(--quiet) }
        .grip:hover { color:var(--accent) }
        #rail .engine { cursor:grab; touch-action:none }
        #rail .engine.sorting { opacity:1; background:var(--tint); cursor:grabbing; z-index:1;
            box-shadow:0 3px 9px #142f5c30, inset 0 0 0 1.5px #22bcff; transition:none }
        #rail .engine.sorting .logo { transform:scale(1.12) }
        #rail.reorder .engine:not(.sorting) { transition:transform .17s cubic-bezier(.2,.8,.3,1) }
        #rail.reorder .engine::after { display:none }
        #rail button { width:36px; height:36px; border-radius:8px }
        #rail .mark:active { cursor:grabbing }
        .divider { width:26px; height:1px; flex:none; background:var(--line); margin:5px 0 }
        #engines { display:flex; flex-direction:column; align-items:center; gap:2px; width:100%; padding:3px 0;
            overflow:auto; scrollbar-width:none; overscroll-behavior:contain; min-height:42px }
        .engine { position:relative; -webkit-touch-callout:none }
        .engine[aria-current=true] { background:var(--tint) }
        .engine[aria-current=true]::before { content:""; position:absolute; width:3px; height:16px; border-radius:4px;
            background:var(--blue); left:-6px }
        .right .engine[aria-current=true]::before { left:auto; right:-6px }
        #rail .tool { height:32px }
        #pin[aria-pressed=true] { color:var(--accent) }
        .badges [data-number]::after { content:attr(data-number); position:absolute; top:-2px; right:-3px;
            font:bold 11px/16px "Segoe UI"; height:16px; width:16px; background:var(--strong); color:white; border-radius:6px }
        #dock.dragging #rail { transition:none }
        .dragging #rail { border-color:var(--blue) }
        #dock.dragging #rail, #dock.dragging button { cursor:grabbing }
        #preview { position:absolute; width:var(--rail-width); border:1px dashed var(--blue);
            border-radius:12px; background:color-mix(in srgb,var(--tint) 68%,transparent); transition:left .18s ease-out }
        #tooltip,#toast { position:absolute; background:#303134; color:#fff; font-size:12px; border-radius:6px;
            padding:5px 9px; box-shadow:var(--shadow); max-width:calc(100vw - 20px); overflow-wrap:anywhere }
        #tooltip { white-space:pre; overflow:hidden; text-overflow:ellipsis }
        #toast { left:50%; transform:translateX(-50%); bottom:22px; width:max-content; pointer-events:none; z-index:2 }
        .enter,dialog[open] { animation:enter .19s ease-out }
        @keyframes enter { from { opacity:0; transform:translateY(5px) scale(.99) } }
        #quick { position:absolute; pointer-events:auto; width:min(312px,calc(100% - 20px)); max-height:calc(100% - 20px);
            display:flex; flex-direction:column; overflow:auto; padding:10px 12px; gap:8px; overscroll-behavior:contain }
        #quickHeader { padding-left:6px; font-size:15px; font-weight:600 }
        .query { border-radius:20px; padding:2px 4px 2px 12px; background:var(--wash); border:1px solid transparent; color:var(--sub) }
        .query input { min-width:0; flex:1; color:var(--ink); outline:none }
        .query:focus-within,.field:focus { border-color:var(--accent); outline:none; background:var(--paper); box-shadow:0 0 0 1px var(--accent) }
        #options { display:grid; grid-template-columns:minmax(0,1fr); gap:2px; min-height:38px; overflow:auto; overscroll-behavior:contain }
        .choice { overflow:hidden; padding:8px 10px; text-align:left; gap:12px; min-width:0; justify-content:flex-start; width:100% }
        .choice:focus-visible { outline-offset:-2px }
        .choice.selected { background:var(--tint); color:var(--accent) }
        .choice small { color:var(--accent); font-size:11px; margin:0 }
        .foot { border-top:1px solid var(--line); padding-top:10px }
        #quickFoot { padding:8px 4px 0; font-size:13px }
        .toggle { cursor:pointer; gap:8px }
        .switch { appearance:none; height:19px; width:32px; border-radius:20px; background:var(--quiet); padding:3px; cursor:pointer; flex:none }
        .switch::before { content:""; display:block; height:13px; width:13px; background:white; border-radius:50%; transition:transform .18s }
        .switch:checked { background:var(--strong) }
        .switch:checked::before { transform:translateX(13px) }
        dialog { width:min(514px,calc(100vw - 24px)); max-width:none; max-height:calc(100dvh - 32px); padding:0;
            color:inherit; pointer-events:auto; overscroll-behavior:contain; scrollbar-width:thin }
        dialog::backdrop { background:rgba(20,23,27,.32) }
        header { padding:14px 20px }
        nav { display:flex; gap:24px; padding:0 20px; border-bottom:1px solid var(--line) }
        nav button { padding:0 0 12px; border-radius:0; color:var(--sub); position:relative; font-weight:500 }
        nav button:hover { background:none }
        nav [aria-pressed=true] { color:var(--accent); font-weight:650 }
        nav [aria-pressed=true]::after { content:""; position:absolute; bottom:-1px; left:0; right:0; height:2px; background:currentColor }
        section { padding:16px 20px; display:grid; gap:14px; grid-template-columns:minmax(0,1fr) }
        strong { font-size:14px; font-weight:600 }
        .btn { border:1px solid var(--line); padding:7px 12px; font-size:13px; font-weight:500 }
        .btn svg,.text svg { width:16px; height:16px }
        .primary,.primary:hover { background:var(--strong); color:white; border-color:transparent }
        .primary:hover { filter:brightness(1.1) }
        .text { font-size:12px; color:var(--accent); padding:4px }
        .danger,.danger:hover,.error { color:var(--error) }
        .box { border-block:1px solid var(--line) }
        .row { cursor:grab; user-select:none; gap:10px; padding:8px 4px; position:relative }
        .row + .row { border-top:1px solid var(--line) }
        .row:hover,.row.sorting { background:var(--wash) }
        .row .tool { width:26px; height:30px; border-radius:7px }
        .row .tool:hover { background:var(--paper) }
        .grip { display:grid; place-items:center; height:34px; width:20px; flex:none }
        .row .name { font-weight:550; margin-right:4px }
        .row.off .logo,.row.off .name { opacity:.45 }
        .row .actions { gap:2px }
        .sorting { opacity:.55 }
        .before::after,.after::after { content:""; position:absolute; left:2px; right:2px; height:3px; background:var(--accent); border-radius:3px }
        .before::after { top:0 } .after::after { bottom:0 }
        .setting { justify-content:space-between; padding:4px 0 }
        .setting + .setting { border-top:1px solid var(--line); padding-top:16px }
        .field { border:1px solid var(--line); background:var(--paper); border-radius:6px; padding:7px 10px; font-size:13px; width:100% }
        select.field { width:126px; cursor:pointer }
        textarea.field { height:108px; resize:vertical; font:12px/1.7 Consolas,monospace; white-space:pre }
        form { display:grid; grid-template-columns:minmax(0,1fr); gap:16px }
        form input { margin-top:6px }
        .confirm { background:var(--wash); padding:12px; border-radius:12px; flex-wrap:wrap }
        .confirm span { width:100%; overflow-wrap:anywhere }
        @media(max-width:490px) {
            header,nav,section { padding-left:14px; padding-right:14px }
            .row { padding:10px 6px; gap:6px }
            .row kbd { display:none }
            .row .tool { width:24px }
            .row .logo { width:20px; height:20px }
            .row .grip { width:14px }
            .query input, form input.field { font-size:16px }
        }
        @media(max-height:260px) {
            #rail .divider { margin:2px }
            #rail { overflow:auto; scrollbar-width:none }
        }
        @media(pointer:coarse) {
            #omni { --rail-width:56px }
            #tab { width:26px }
            #rail button { width:42px; height:42px }
        }
        @media(prefers-reduced-motion:reduce) { *, *::before, *::after { transition:none!important; animation:none!important } }
    `;

    // 仅使用脚本内置的图形路径，自定义名称和地址始终按文本渲染。
    const paths = {
        mark: 'M17.6 11a7.4 7.4 0 1 1-6.8-7.4 M15.4 15.4l5.2 5.2',
        search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
        grip: 'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
        pin: 'M8 3h8l-1 7 4 4v1H5v-1l4-4-1-7ZM12 15v6',
        pinOff: 'M3 3l18 18M9 3h7l-1 7 3 3M8 11l-3 3v1h10M12 15v6',
        settings: 'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
        close:'M6 6l12 12M6 18 18 6', plus:'M5 12h14M12 5v14',
        up:'M6 15l6-6 6 6', down:'M6 9l6 6 6-6',
        edit:'M15 5l4 4M4 20l4-1L21 6l-3-3L5 16Z',
        trash:'M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
        eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
        eyeOff:'M3 3l18 18M10 5q7-1 12 7l-3 4M6 7l-4 5q6 10 15 6',
        reset:'M4 4v6h6M4 10a8.2 8.2 0 1 1 1 7',
        download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
        upload:'M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4'
    };

    function el(tag, cls = '', text = '') {
        const node = document.createElement(tag);
        node.className = cls;
        node.textContent = text;
        return node;
    }

    function icon(key) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const path = document.createElementNS(svg.namespaceURI, 'path');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('stroke-width', key === 'grip' ? '3.2' : '1.9');
        svg.setAttribute('aria-hidden', 'true');
        path.setAttribute('d', paths[key]);
        svg.append(path);
        if (key === 'mark') {
            const star = document.createElementNS(svg.namespaceURI,'path');
            star.setAttribute('d','M17 1v7.5m-3.75-3.75h7.5');
            star.setAttribute('stroke','var(--blue)');
            svg.append(star);
        }
        return svg;
    }

    function logo(engine) {
        const box = el('span', 'logo');
        box.dataset.id = engine.id;
        box.setAttribute('aria-hidden', 'true');
        const fallback = () => {
            box.classList.remove('art');
            box.textContent = Array.from(engine.name)[0].toUpperCase();
        };
        fallback();
        if (engine.icon) {
            const img = el('img');
            img.alt = '';
            img.draggable = false;
            img.referrerPolicy = 'no-referrer';
            img.onerror = fallback;
            img.src = engine.builtin && engine.icon.startsWith('<svg')
                ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(engine.icon) : engine.icon;
            box.classList.add('art');
            box.replaceChildren(img);
        }
        return box;
    }

    function button(label, glyph, action, cls = 'tool') {
        const btn = el('button', cls);
        btn.type = 'button';
        btn.setAttribute('aria-label', label);
        if (glyph) btn.append(icon(glyph));
        if (cls.includes('tool') || cls === 'mark') btn.title = label;
        else btn.append(label);
        btn.onclick = action;
        return btn;
    }

    function brand() {
        const title = el('div', 'line grow brand');
        const mark = el('span', 'mark');
        mark.append(icon('mark'));
        title.append(mark, 'OmniSearch');
        return title;
    }

    const host = el('div');
    host.id = 'search-switcher-container';
    const root = host.attachShadow({mode:'open'});
    const app = el('div');
    app.id = 'omni';
    app.lang = 'zh-CN';
    root.append(el('style', '', styles), app);

    function part(id, parent = app, cls = '') {
        const node = el('div', cls);
        node.id = id;
        parent.append(node);
        return node;
    }

    const preview = part('preview');
    const dock = part('dock');
    const tab = button('展开 OmniSearch', null, () => reveal(true), 'tool surface');
    tab.id = 'tab';
    tab.removeAttribute('title');
    dock.append(tab);
    const rail = part('rail', dock, 'surface');
    rail.setAttribute('role','region');
    rail.setAttribute('aria-label','OmniSearch');
    const quickButton = button('编辑关键词', 'mark', () => quick.hidden ? openQuick() : closeQuick(true), 'mark');
    rail.append(quickButton, el('div', 'divider'));
    const list = part('engines', rail);
    const settings = button('设置', 'settings', openSettings);
    const pin = button('固定侧栏', 'pin', () => setPinned(!pinned));
    pin.id = 'pin';
    rail.append(el('div', 'divider'), settings, pin);
    const tooltip = part('tooltip');
    const quick = part('quick', app, 'surface enter');
    const dialog = el('dialog');
    dialog.setAttribute('aria-label','OmniSearch 设置');
    app.append(dialog);
    const toast = part('toast');
    toast.setAttribute('role','status');
    preview.hidden = quick.hidden = tooltip.hidden = toast.hidden = true;

    let toastTimer;
    function notify(message) {
        (dialog.open ? dialog : app).append(toast);
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.hidden = true, 2000);
    }


    // 常驻状态独立于临时展开，悬停和快捷键不会改写用户偏好。
    let pinned = !read('collapsed', true);
    let position = read('position', null);
    let rightGap = read('rightGap', 'auto');
    let dragging = false;
    let openTimer, hideTimer, settleTimer, tipTimer;
    let keyboardOpen = false;
    let blockHover = false;
    const isOpen = () => dock.classList.contains('open');

    // 固定定位容器的内容宽度不含原生滚动条。覆盖式滚动条没有占宽，单独留出操作空间。
    function viewport() {
        const width = app.clientWidth, height = app.clientHeight;
        const overlay = width === innerWidth && document.scrollingElement?.scrollHeight > height;
        const extra = rightGap === 'auto' ? (overlay ? 16 : 0) : parseInt(rightGaps[rightGap], 10) || 0;
        const right = Math.max(0, width - dock.offsetWidth - extra);
        return {width, height, right};
    }

    function place(animate = false) {
        if (dragging || !host.isConnected) return;
        const view = viewport();
        const h = dock.offsetHeight;
        if (!position?.side) {
            const old = Number.isFinite(position?.left) && Number.isFinite(position?.top);
            position = {
                side: old && position.left > view.width / 2 ? 'right' : 'left',
                center: old ? clamp((position.top + h / 2) / view.height, 0, 1) : .5
            };
        }
        const right = position.side === 'right';
        const top = clamp(position.center * view.height - h / 2, 8, view.height - h - 8);
        clearTimeout(settleTimer);
        dock.classList.toggle('settle', animate);
        dock.classList.toggle('right', right);
        dock.classList.toggle('inset', view.right + dock.offsetWidth < view.width);
        dock.style.left = (right ? view.right : 0) + 'px';
        dock.style.top = Math.round(top) + 'px';
        if (animate) settleTimer = setTimeout(() => dock.classList.remove('settle'), 340);
        if (!quick.hidden) placeQuick();
    }

    function reveal(focus = false) {
        clearTimeout(hideTimer);
        clearTimeout(openTimer);
        dock.classList.add('open');
        tab.tabIndex = -1;
        tab.setAttribute('aria-expanded','true');
        rail.inert = false;
        if (focus) quickButton.focus({preventScroll:true});
    }

    function hide() {
        clearTimeout(openTimer);
        clearTimeout(hideTimer);
        if (pinned || dragging || !quick.hidden || keyboardOpen) return;
        hideTip();
        blockHover = dock.matches(':hover');
        dock.classList.remove('open');
        tab.tabIndex = 0;
        tab.setAttribute('aria-expanded','false');
        rail.inert = true;
    }

    function deferHide() {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
            if (!dock.matches(':hover') && !rail.querySelector(':focus-visible')) hide();
        }, 440);
    }

    function updatePin() {
        pin.setAttribute('aria-pressed', String(pinned));
        pin.setAttribute('aria-label', pinned ? '取消固定，自动隐藏' : '固定侧栏');
        pin.replaceChildren(icon(pinned ? 'pinOff' : 'pin'));
        pinned ? reveal() : hide();
    }

    function setPinned(value) {
        pinned = value;
        write('collapsed', !value);
        hideTip();
        updatePin();
    }

    tab.onpointerenter = e => {
        if (!blockHover && e.pointerType === 'mouse' && !e.buttons && !isOpen()) openTimer = setTimeout(reveal, 135);
    };
    tab.onpointerleave = () => {
        blockHover = false;
        clearTimeout(openTimer);
    };
    dock.onpointerenter = () => clearTimeout(hideTimer);
    dock.onpointerleave = () => {
        blockHover = false;
        deferHide();
    };
    dock.onfocusout = deferHide;

    function hideTip() {
        clearTimeout(tipTimer);
        tooltip.hidden = true;
    }

    function hint(btn, text) {
        btn.removeAttribute('title');
        const show = () => {
            hideTip();
            tipTimer = setTimeout(() => {
                if (dragging || !isOpen() || !quick.hidden || dialog.open || !btn.isConnected) return;
                tooltip.textContent = text();
                tooltip.hidden = false;
                const rect = btn.getBoundingClientRect();
                const x = position.side === 'right' ? rect.left - tooltip.offsetWidth - 17 : rect.right + 17;
                tooltip.style.left = clamp(x, 6, app.clientWidth - tooltip.offsetWidth - 6) + 'px';
                tooltip.style.top = clamp(rect.top + (rect.height - tooltip.offsetHeight) / 2, 6, app.clientHeight - tooltip.offsetHeight - 6) + 'px';
            }, 280);
        };
        btn.onpointerenter = show;
        btn.onpointerleave = btn.onblur = hideTip;
        btn.onfocus = () => { if (btn.matches(':focus-visible')) show(); };
    }
    hint(quickButton, () => '编辑关键词  ·  拖动侧栏');
    hint(settings, () => '设置');
    hint(pin, () => pin.getAttribute('aria-label'));

    // 一次手势只执行一种操作。捕获指针后即使移出图标也能继续拖动。
    function gesture(target, event, begin) {
        if (!event.isPrimary || event.button !== 0 || dragging) return;
        clearTimeout(openTimer);
        hideTip();
        const start = performance.now();
        const id = event.pointerId;
        target.setPointerCapture(id);
        let action;
        function move(e) {
            if (e.pointerId !== id) return;
            const dx = e.clientX - event.clientX, dy = e.clientY - event.clientY;
            if (!action) {
                if (Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 8 : 5)) return;
                dragging = true;
                hideTip();
                action = begin(performance.now() - start);
            }
            action.move(e, dx, dy);
        }
        function end(e) {
            if (e.pointerId !== id) return;
            target.removeEventListener('pointermove', move);
            target.removeEventListener('pointerup', end);
            target.removeEventListener('pointercancel', end);
            target.removeEventListener('lostpointercapture', end);
            if (!action) return;
            // 指针释放后浏览器仍可能合成 click，阻止误搜索。
            const suppress = click => {
                click.preventDefault();
                click.stopImmediatePropagation();
            };
            root.addEventListener('click', suppress, true);
            setTimeout(() => root.removeEventListener('click', suppress, true), 0);
            dragging = false;
            action.finish(e.type === 'pointerup');
            deferHide();
        }
        target.addEventListener('pointermove', move);
        for (const name of ['pointerup','pointercancel','lostpointercapture']) target.addEventListener(name, end);
    }

    function moveDock(e) {
        if (e.target.closest('.engine, .tool:not(#tab)')) return;
        const folded = !isOpen();
        const rect = dock.getBoundingClientRect();
        gesture(e.target.closest('button') || dock, e, () => {
            closeQuick(false);
            dock.classList.remove('settle');
            dock.classList.add('dragging');
            if (folded) reveal();
            const w = dock.offsetWidth, h = dock.offsetHeight;
            preview.hidden = false;
            preview.style.height = h + 'px';
            let right = position.side === 'right', top = rect.top;
            return {
                move(ev, dx, dy) {
                    const view = viewport();
                    top = clamp(rect.top + dy, 8, view.height - h - 8);
                    const x = clamp(rect.left + dx, 0, view.right);
                    if (Math.abs(ev.clientX - view.width / 2) > 16) right = ev.clientX > view.width / 2;
                    preview.style.left = (right ? view.right : w - rail.offsetWidth) + 'px';
                    preview.style.top = dock.style.top = top + 'px';
                    dock.style.left = x + 'px';
                },
                finish(commit) {
                    preview.hidden = true;
                    dock.classList.remove('dragging');
                    if (commit) {
                        position = {side:right ? 'right' : 'left', center:(top + h / 2) / app.clientHeight};
                        write('position', position);
                    }
                    place(true);
                    if (folded) deferHide();
                }
            };
        });
    }
    dock.onpointerdown = moveDock;

    function reorder(from, to, visibleOnly) {
        if (from === to) return;
        const order = allEngines().map(e => e.id);
        const ids = (visibleOnly ? visibleEngines() : allEngines()).map(e => e.id);
        const included = new Set(ids);
        ids.splice(to, 0, ids.splice(from, 1)[0]);
        let index = 0;
        write('order', order.map(id => included.has(id) ? ids[index++] : id));
        renderEngines();
    }

    function sortIcon(btn, from, event) {
        gesture(btn, event, elapsed => {
            const scroll = list.scrollTop;
            const overflow = list.scrollHeight > list.clientHeight;
            if (event.pointerType === 'touch' && overflow && elapsed < 240) {
                return {move: (_, dx, dy) => list.scrollTop = scroll - dy, finish() {}};
            }
            const items = [...list.children];
            const step = items[1] ? items[1].offsetTop - items[0].offsetTop : btn.offsetHeight;
            const bounds = list.getBoundingClientRect();
            rail.classList.add('reorder');
            btn.classList.add('sorting');
            let to = from, frame, y = event.clientY;
            function layout() {
                const delta = clamp(y - event.clientY + list.scrollTop - scroll, -from * step, (items.length - 1 - from) * step);
                to = from + Math.round(delta / step);
                items.forEach((item, i) => {
                    const shift = i > from && i <= to ? -step : i < from && i >= to ? step : 0;
                    item.style.transform = 'translateY(' + (i === from ? delta : shift) + 'px)';
                });
            }
            // 拖入首尾图标的区域就滚动，无需瞄准列表的边线。
            const edge = Math.min(36, bounds.height / 3);
            function scrollEdge() {
                const direction = y < bounds.top + edge ? -1 : y > bounds.bottom - edge ? 1 : 0;
                const previous = list.scrollTop;
                list.scrollTop += direction * 6;
                if (list.scrollTop !== previous) layout();
                frame = requestAnimationFrame(scrollEdge);
            }
            if (overflow) frame = requestAnimationFrame(scrollEdge);
            return {
                move(e) { y = e.clientY; layout(); },
                finish(commit) {
                    cancelAnimationFrame(frame);
                    rail.classList.remove('reorder');
                    btn.classList.remove('sorting');
                    const before = btn.getBoundingClientRect().top;
                    items.forEach(item => item.style.transform = '');
                    if (commit && from !== to) {
                        reorder(from, to, true);
                        const item = list.children[to];
                        const offset = before - item.getBoundingClientRect().top;
                        if (offset && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                            item.animate([{ transform: 'translateY(' + offset + 'px)' }, { transform: 'none' }],
                                { duration: 150, easing: 'ease-out' });
                        }
                    }
                }
            };
        });
    }

    function shortcut(index) {
        return index < 9 ? modifiers[read('modifier','alt')] + ' + ' + (index + 1) : '';
    }

    function bindSearch(btn, engine) {
        btn.onclick = e => search(engine, e);
        btn.onauxclick = e => {
            if (e.button === 1) {
                e.preventDefault();
                search(engine, e);
            }
        };
    }

    function renderEngines() {
        const active = currentEngine()?.id;
        const scroll = list.scrollTop;
        hideTip();
        list.replaceChildren(...visibleEngines().map((engine, i) => {
            const btn = el('button','engine');
            btn.dataset.engineId = engine.id;
            btn.setAttribute('aria-label', '使用' + engine.name + '搜索');
            if (engine.id === active) btn.setAttribute('aria-current', 'true');
            if (i < 9) btn.dataset.number = i + 1;
            btn.append(logo(engine));
            hint(btn, () => [engine.name, shortcut(i), '拖动排序'].filter(Boolean).join('   '));
            bindSearch(btn, engine);
            btn.onpointerdown = e => sortIcon(btn, i, e);
            btn.oncontextmenu = e => { if (dragging) e.preventDefault(); };
            return btn;
        }));
        list.scrollTop = scroll;
        place();
    }


    // 快搜面板
    const quickHeader = part('quickHeader',quick,'line');
    quickHeader.append(el('span','grow','OmniSearch'),button('关闭','close',() => closeQuick(true)));
    const queryBox = part('queryBox',quick,'line query');
    const queryInput = el('input');
    let queryEdited = false;
    queryInput.setAttribute('aria-label','搜索关键词');
    queryInput.autocomplete = 'off';
    const clear = button('清空','close',() => {
        queryEdited = true;
        queryInput.value = '';
        clear.hidden = true;
        queryInput.focus();
    });
    queryInput.oninput = () => {
        queryEdited = true;
        clear.hidden = !queryInput.value;
    };
    queryBox.append(icon('search'), queryInput, clear);
    const options = part('options',quick);
    const quickFoot = part('quickFoot',quick,'line foot');
    let selected = 0;

    function toggle(label, value, change) {
        const row = el('label','line toggle');
        const input = el('input','switch');
        input.type = 'checkbox';
        input.checked = value;
        input.setAttribute('aria-label',label);
        input.onchange = () => change(input.checked);
        row.append(input, label);
        return row;
    }

    function placeQuick() {
        const rect = dock.getBoundingClientRect();
        const w = quick.offsetWidth, h = quick.offsetHeight;
        const {width, height} = viewport();
        const covered = (position.side === 'right' ? rect.left : width - rect.right) < w + 20;
        dock.classList.toggle('covered', covered);
        const x = covered ? (width - w) / 2 : position.side === 'right' ? rect.left - w - 10 : rect.right + 10;
        quick.style.left = clamp(x, 10, width - w - 10) + 'px';
        quick.style.top = clamp(rect.top + (rect.height - h) / 2, 10, height - h - 10) + 'px';
    }

    function selectChoice(index) {
        const items = [...options.children];
        selected = (index + items.length) % items.length;
        items.forEach((item, i) => item.classList.toggle('selected', i === selected));
        items[selected].scrollIntoView({block:'nearest'});
    }

    function openQuick(id) {
        hideTip();
        reveal();
        const active = currentEngine()?.id;
        const engines = visibleEngines();
        if (quick.hidden) {
            queryEdited = false;
            queryInput.value = getQuery();
        }
        queryInput.placeholder = '输入关键词，回车搜索';
        clear.hidden = !queryInput.value;
        options.replaceChildren(...engines.map((engine, i) => {
            const btn = el('button','choice');
            btn.append(logo(engine),el('span','grow crop',engine.name));
            if (engine.id === active) btn.append(el('small','','当前'));
            const key = shortcut(i);
            if (key) btn.append(el('kbd','',key));
            bindSearch(btn, engine);
            return btn;
        }));
        quickFoot.replaceChildren(
            toggle('新标签页打开', read('newTab',false), value => write('newTab',value)),
            el('div','grow'),button('管理引擎','settings',openSettings,'text')
        );
        quick.hidden = false;
        placeQuick();
        selectChoice(Math.max(0, engines.findIndex(e => e.id === (id || active))));
        queryInput.focus({preventScroll:true});
        queryInput.select();
    }

    function closeQuick(restore) {
        if (quick.hidden) return;
        quick.hidden = true;
        dock.classList.remove('covered');
        if (restore) quickButton.focus({preventScroll:true});
        deferHide();
    }

    queryInput.onkeydown = e => {
        if (e.isComposing) return;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            selectChoice(selected + (e.key === 'ArrowUp' ? -1 : 1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const engine = visibleEngines()[selected];
            if (engine) search(engine, e);
        }
    };

    // 设置面板
    const header = el('header','line');
    header.append(brand(),button('关闭设置','close',() => dialog.close()));
    const nav = el('nav');
    const section = el('section');
    dialog.append(header,nav,section);
    dialog.onclick = e => {
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    };
    dialog.onclose = () => {
        toast.hidden = true;
        deferHide();
        syncVisibility();
    };

    const pages = [enginePage, preferencePage, dataPage];
    ['引擎管理','偏好设置','数据与规则'].forEach((title, i) => {
        nav.append(button(title,null,() => showPage(i),'page'));
    });
    function showPage(index) {
        [...nav.children].forEach((btn,i) => btn.setAttribute('aria-pressed',String(i === index)));
        section.replaceChildren();
        pages[index]();
    }
    function openSettings() {
        hideTip();
        closeQuick(false);
        showPage(0);
        dialog.showModal();
    }

    function caption(title, note) {
        const box = el('div','grow');
        box.append(el('strong','',title),el('small','',note));
        return box;
    }

    function confirmAction(text, label, action) {
        const box = el('div','line confirm');
        const cancel = button('取消',null,() => box.remove(),'btn');
        box.append(el('span','',text),cancel,button(label,null,action,'btn danger'));
        section.querySelector('.confirm')?.remove();
        section.prepend(box);
        cancel.focus();
        box.scrollIntoView({block:'nearest'});
    }

    function enginePage() {
        const engines = allEngines();
        const shown = visibleEngines().map(e => e.id);
        const bar = el('div','line');
        bar.append(caption('搜索引擎 · ' + shown.length, '直接拖动侧栏图标即可排序'),
            button('添加引擎','plus',() => editEngine(),'btn primary'));
        const box = el('div','box');
        engines.forEach((engine, i) => {
            const index = shown.indexOf(engine.id);
            const row = el('div','line row' + (index < 0 ? ' off' : ''));
            const grip = el('span','grip');
            grip.title = '拖动排序';
            grip.append(icon('grip'));
            const info = el('div','grow');
            info.title = engine.url;
            info.append(el('div','name crop',engine.name),el('small','crop',domain(engine.url)));
            row.append(grip,logo(engine),info);
            if (index >= 0 && shortcut(index)) row.append(el('kbd','',shortcut(index)));
            const actions = el('div','line actions');
            const move = to => {
                reorder(i, to, false);
                showPage(0);
                section.querySelectorAll('.row')[to].scrollIntoView({block:'nearest'});
            };
            const up = button('上移','up',() => move(i-1));
            const down = button('下移','down',() => move(i+1));
            up.disabled = !i;
            down.disabled = i === engines.length - 1;
            const visibility = button(index < 0 ? '显示' : '隐藏',index < 0 ? 'eyeOff' : 'eye',() => {
                const key = engine.optional ? 'enabledOptional' : 'hidden';
                const ids = new Set(readIds(key));
                if (ids.has(engine.id)) ids.delete(engine.id);
                else ids.add(engine.id);
                write(key, [...ids]);
                renderEngines();
                showPage(0);
            });
            visibility.disabled = index >= 0 && shown.length === 1;
            actions.append(up,down,visibility);
            if (!engine.builtin) {
                actions.append(button('编辑','edit',() => editEngine(engine)),
                    button('删除','trash',() => confirmAction('删除「' + engine.name + '」？','删除',() => {
                        write('engines',read('engines',[]).filter(e => e.id !== engine.id));
                        for (const key of ['order','hidden']) {
                            const ids = read(key,null);
                            if (ids) write(key,ids.filter(id => id !== engine.id));
                        }
                        renderEngines();
                        showPage(0);
                        notify('已删除引擎');
                    }),'tool danger'));
            }
            row.append(actions);
            box.append(row);
            row.onpointerdown = e => {
                if (e.target.closest('button') || (e.pointerType === 'touch' && e.target !== grip)) return;
                gesture(row,e,() => {
                    const rows = [...box.children];
                    let to = i;
                    row.classList.add('sorting');
                    return {
                        move(ev) {
                            to = rows.findIndex(item => ev.clientY < item.getBoundingClientRect().bottom);
                            if (to < 0) to = rows.length - 1;
                            rows.forEach((item,n) => {
                                item.classList.toggle('before', n === to && n < i);
                                item.classList.toggle('after', n === to && n > i);
                            });
                        },
                        finish(commit) {
                            if (commit && to !== i) move(to);
                            else showPage(0);
                        }
                    };
                });
            };
        });
        const footer = el('div','line');
        footer.append(el('span','grow muted','前 9 个可见引擎支持快捷键'),
            button('恢复顺序','reset',() => {
                write('order',null);
                renderEngines();
                showPage(0);
            },'text'));
        section.append(bar,box,footer);
    }

    function editEngine(engine) {
        const form = el('form');
        const field = (label, value, example, max) => {
            const wrapper = el('label','',label);
            const input = el('input','field');
            input.value = value || '';
            input.placeholder = example;
            input.maxLength = max;
            input.required = true;
            wrapper.append(input);
            form.append(wrapper);
            return input;
        };
        const name = field('引擎名称',engine?.name,'例如 GitHub',20);
        const url = field('搜索网址',engine?.url,'https://github.com/search?q=%s',500);
        const error = el('div','error');
        error.setAttribute('role','alert');
        const actions = el('div','line');
        const save = button('保存',null,null,'btn primary');
        save.type = 'submit';
        actions.append(el('div','grow'),button('取消',null,() => showPage(0),'btn'),save);
        form.append(el('small','','将搜索结果网址中的关键词替换为 %s。'), error, actions);
        form.onsubmit = e => {
            e.preventDefault();
            const customs = read('engines',[]);
            const template = url.value.trim();
            if (!name.value.trim()) return error.textContent = '请填写引擎名称';
            if (!validTemplate(template)) return error.textContent = '请填写含 %s 的完整 HTTP 或 HTTPS 网址';
            if (allEngines().some(item => item.id !== engine?.id && item.url === template)) {
                return error.textContent = '这个搜索网址已存在';
            }
            const item = engine ? customs.find(c => c.id === engine.id) : {id:'ec_' + Date.now().toString(36)};
            if (!item) return error.textContent = '记录已变更，请重新打开设置';
            if (!engine) customs.push(item);
            if (item.url !== template) item.icon = '';
            Object.assign(item,{name:name.value.trim(),url:template});
            write('engines',customs);
            renderEngines();
            showPage(0);
            notify('已保存引擎');
            if (!item.icon) fetchFavicon(item);
        };
        section.replaceChildren(el('strong','',engine ? '编辑引擎' : '添加引擎'),form);
        name.focus();
    }


    const darkMedia = matchMedia('(prefers-color-scheme: dark)');
    function applyTheme() {
        const theme = read('theme','auto');
        app.classList.toggle('dark', theme === 'dark' || (theme === 'auto' && darkMedia.matches));
    }

    function preferencePage() {
        function select(label, note, key, choices) {
            const row = el('label','line setting');
            const control = el('select','field');
            control.setAttribute('aria-label',label);
            for (const [value,title] of Object.entries(choices)) control.append(new Option(title,value));
            control.value = read(key,Object.keys(choices)[0]);
            control.onchange = () => {
                write(key,control.value);
                if (key === 'theme') applyTheme();
                if (key === 'rightGap') {
                    rightGap = control.value;
                    place();
                }
                if (key === 'scope') syncVisibility();
            };
            row.append(caption(label,note),control);
            section.append(row);
        }
        select('外观','侧栏与面板主题','theme',themes);
        select('显示范围','生效网址包括预设页面和自定义引擎的搜索页','scope',scopes);
        select('快捷键','按住修饰键，再按数字 1–9','modifier',modifiers);
        const open = el('div','line setting');
        open.append(caption('默认在新标签页打开','也可按住 Shift 点击，或用鼠标中键'),
            toggle('',read('newTab',false),value => write('newTab',value)));
        open.querySelector('input').setAttribute('aria-label','默认在新标签页打开');
        const fixed = el('div','line setting');
        fixed.append(caption('固定侧栏','关闭后移到屏幕边缘即可展开'),toggle('',pinned,setPinned));
        fixed.querySelector('input').setAttribute('aria-label','固定侧栏');
        const pos = el('div','line setting');
        pos.append(caption('停靠位置','拖动顶部搜索按钮或空白处，松手吸附到较近一侧'),
            button('左侧居中','reset',() => {
                position = {side:'left',center:.5};
                write('position',position);
                place(true);
                notify('侧栏已移至左侧');
            },'btn'));
        section.append(open,fixed,pos);
        select('右侧留白','自动避开滚动条，也可额外留出间距','rightGap',rightGaps);
    }

    function dataPage() {
        const actions = el('div','line');
        const input = el('input');
        input.type = 'file';
        input.accept = '.json';
        input.hidden = true;
        input.onchange = () => {
            const [file] = input.files;
            input.value = '';
            if (file) importConfig(file);
        };
        actions.append(input,button('导出配置','download',exportConfig,'btn'),
            button('导入配置','upload',() => input.click(),'btn'));
        const rules = el('textarea','field');
        rules.readOnly = true;
        rules.setAttribute('aria-label','@match 规则');
        rules.placeholder = '暂无自定义引擎';
        rules.value = [...new Set(allEngines().filter(e => !e.builtin)
            .map(e => '// @match        *://' + new URL(e.url).hostname + '/*'))].join('\n');
        const copy = button('复制规则',null,async () => {
            try {
                await navigator.clipboard.writeText(rules.value);
            } catch {
                rules.select();
                if (!document.execCommand('copy')) return notify('请按 Ctrl + C 复制');
            }
            notify('已复制规则');
        },'btn');
        copy.disabled = !rules.value;
        const row = el('div','line foot');
        row.append(caption('自定义网站的 @match 规则','搜索页已自动匹配。仅在手动限制脚本权限时需要这些规则。'),copy);
        section.append(caption('配置备份','包括引擎、排序、显示状态和偏好设置。'),actions,row,rules);
    }

    function exportConfig() {
        const data = {version:'3.3',engines:read('engines',[]),order:read('order',null),
            enabledOptional:readIds('enabledOptional'),
            hidden:readIds('hidden'),collapsed:!pinned,modifier:read('modifier','alt'),
            scope:read('scope','matched'),rightGap,
            theme:read('theme','auto'),newTab:read('newTab',false)};
        const link = el('a');
        link.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
        link.download = 'omnisearch-config-' + new Date().toISOString().slice(0,10) + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href),1000);
    }

    async function importConfig(file) {
        try {
            const data = JSON.parse(await file.text());
            const engines = data.engines.map(customEngine);
            const ids = new Set(builtins.map(e => e.id));
            for (const engine of engines) {
                if (!engine || ids.has(engine.id)) throw Error();
                ids.add(engine.id);
            }
            const {order = null, modifier = 'alt', collapsed = true, theme = 'auto', newTab = false, hidden = []} = data;
            const {scope = 'matched', rightGap:gap = 'auto', enabledOptional = []} = data;
            const validIds = list => Array.isArray(list) && list.every(id => typeof id === 'string');
            if ((order !== null && !validIds(order)) || !validIds(hidden) || !Object.hasOwn(modifiers,modifier) ||
                !Object.hasOwn(themes,theme) || !Object.hasOwn(scopes,scope) || !Object.hasOwn(rightGaps,gap) ||
                typeof collapsed !== 'boolean' || typeof newTab !== 'boolean' ||
                !validIds(enabledOptional) || ![...builtins,...engines].some(e => isVisible(e,hidden,enabledOptional))) throw Error();
            if (!dialog.open || !section.querySelector('textarea')) return;
            confirmAction('将用备份中的 ' + engines.length + ' 个自定义引擎和偏好设置覆盖当前配置。','确认导入',() => {
                rightGap = gap;
                for (const [key,value] of Object.entries({engines,order,hidden,enabledOptional,modifier,collapsed,newTab,theme,scope,rightGap})) write(key,value);
                pinned = !collapsed;
                updatePin();
                applyTheme();
                renderEngines();
                syncVisibility();
                showPage(2);
                notify('配置已导入');
            });
        } catch { notify('无法导入，请检查配置文件和搜索网址'); }
    }

    function hasModifier(e) {
        const mod = read('modifier','alt');
        if (e.metaKey) return false;
        if (mod === 'ctrl') return e.ctrlKey && !e.altKey;
        return e.altKey && !e.ctrlKey && (mod !== 'shiftAlt' || e.shiftKey);
    }

    function releaseKeys() {
        if (!keyboardOpen) return;
        keyboardOpen = false;
        rail.classList.remove('badges');
        deferHide();
    }

    function onKeyDown(e) {
        if (dialog.open || e.defaultPrevented || e.isComposing || dragging) return;
        if (e.key === 'Escape') {
            if (!quick.hidden) closeQuick(true);
            else {
                releaseKeys();
                hide();
            }
            return;
        }
        const target = e.composedPath()[0];
        if (target !== queryInput && (target.isContentEditable || target.matches?.('input,textarea,select,[role=textbox]'))) return;
        if (!hasModifier(e)) return;
        if (!keyboardOpen && ['Alt','Control','Shift'].includes(e.key)) {
            keyboardOpen = true;
            reveal();
            rail.classList.add('badges');
        }
        const digit = e.code.match(/^(?:Digit|Numpad)([1-9])$/)?.[1] || e.key;
        if (!/^[1-9]$/.test(digit) || e.repeat) return;
        const engine = visibleEngines()[Number(digit)-1];
        if (engine) {
            e.preventDefault();
            search(engine,e);
        }
    }
    function onKeyUp(e) {
        if (keyboardOpen && !hasModifier(e)) releaseKeys();
    }
    function onPointerDown(e) {
        if (e.composedPath().includes(host)) return;
        closeQuick(false);
        hide();
    }
    function onBlur() {
        releaseKeys();
        hideTip();
        hide();
    }

    // 滚动条可在异步内容加载后出现，此时 window 不一定触发 resize。
    const boundsObserver = new ResizeObserver(() => { hideTip(); place(); });
    function syncVisibility(refresh = false) {
        const here = new URL(location.href);
        const active = read('scope','matched') === 'all' || matchesPreset(here) || !!currentEngine(here);
        dock.hidden = !active;
        if (!active) {
            if (!host.isConnected) return;
            closeQuick(false);
            onBlur();
            // 在普通页面切回「仅生效网址」时允许用户先完成其他设置。
            if (dialog.open) return;
            boundsObserver.disconnect();
            document.removeEventListener('keydown',onKeyDown);
            document.removeEventListener('keyup',onKeyUp);
            document.removeEventListener('pointerdown',onPointerDown,true);
            window.removeEventListener('blur',onBlur);
            darkMedia.removeEventListener('change',applyTheme);
            host.remove();
            return;
        }
        if (!host.isConnected) {
            document.body.append(host);
            document.addEventListener('keydown',onKeyDown);
            document.addEventListener('keyup',onKeyUp);
            document.addEventListener('pointerdown',onPointerDown,true);
            window.addEventListener('blur',onBlur);
            darkMedia.addEventListener('change',applyTheme);
            boundsObserver.observe(app);
            boundsObserver.observe(document.documentElement);
            pinned = !read('collapsed',true);
            rightGap = read('rightGap','auto');
            position = read('position',null);
            applyTheme();
            updatePin();
            refresh = true;
        }
        if (refresh) renderEngines();
    }

    let lastURL = location.href;
    function routeChanged() {
        if (lastURL === location.href) return;
        lastURL = location.href;
        closeQuick(false);
        syncVisibility(true);
    }
    // 由脚本管理器或浏览器通知路由变化，避免在所有网站改写 history。
    window.addEventListener('urlchange',routeChanged);
    window.navigation?.addEventListener('currententrychange',routeChanged);
    window.addEventListener('popstate',routeChanged);
    window.addEventListener('hashchange',routeChanged);
    window.addEventListener('pageshow',() => syncVisibility());
    if (typeof GM_addValueChangeListener === 'function') {
        for (const key of ['scope','engines','hidden','enabledOptional','rightGap']) {
            GM_addValueChangeListener(keys[key], (_, previous, value, remote) => {
                if (!remote) return;
                if (key === 'rightGap') {
                    rightGap = value;
                    place();
                } else syncVisibility(key !== 'scope');
            });
        }
    }
    syncVisibility();
})();

/* BewlyCat icon only — https://github.com/keleus/BewlyCat/blob/main/LICENSE
Custom License

Copyright (c) 2025 Keleus <jen.hs@outlook.com>

本项目在MIT协议的基础上：

禁止将本项目或基于本项目修改、衍生的代码用于以下用途：

1. 将本浏览器插件封装、转换、打包或集成为独立客户端、桌面应用、移动应用或其他非浏览器插件形态的软件；
2. 以客户端、套壳客户端、桌面端、移动端 App 或类似形式发布、分发、传播或提供下载；
3. 基于本项目代码开发、发布或分发与本项目功能实质相同或高度相似的客户端产品；
---
MIT License

Copyright (c) 2021 Hakadao(hakadao2000@gmail.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

