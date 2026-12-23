    // 配置和搜索组文件共享校验逻辑。只返回允许写入的字段，备份记录本身不递归导出。
    const backupCount = 5;

    // 个人方案只保存名称、图标和平台顺序，不引用活跃组的 ID、显示位置或快捷键。
    function checkedPlans(plans, validIds) {
        const seen = new Set(), titles = new Set();
        function title(value, max = 30) {
            if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw Error();
            return value.trim();
        }
        function members(item) {
            const {icon,ids} = item;
            if (typeof icon !== 'string' || !Object.hasOwn(groupIcons,icon) || !Array.isArray(ids) ||
                new Set(ids).size !== ids.length || ids.some(id => !validIds.has(id))) throw Error();
            return {name:title(item.name),icon,ids:[...ids]};
        }
        if (!Array.isArray(plans)) throw Error();
        return plans.map(item => {
            const {id} = item;
            const category = title(item.category,16);
            const plan = members(item);
            if (typeof id !== 'string' || !/^plan_[\w-]+$/.test(id) || seen.has(id) ||
                category === '全部' || titles.has(plan.name) || !Array.isArray(item.groups)) throw Error();
            seen.add(id);
            titles.add(plan.name);
            const groups = item.groups.map(members);
            if ((!plan.ids.length && !groups.length) || groups.some(g => !g.ids.length) ||
                new Set(groups.map(g => g.name)).size !== groups.length) throw Error();
            return {id,category,...plan,groups};
        });
    }

    function backupConfig(data) {
        if (/^[23](?:\.\d+)*$/.test(data.version ?? '2')) {
            const next = remapLegacyPlatforms(data.engines, data.order, data.hidden);
            if (next) data = { ...data, ...next };
        }
        const { version = '2', type = 'config', order = null, hidden = [], enabledOptional = [],
            groups = [], plans = [], modifier = 'alt', collapsed = true, newTab = false, pinRecommendations = false, theme = 'auto',
            scope = 'matched', quickOrder = 'engines', rightGap = 'auto', position = null, limit = '5' } = data;
        const shared = type === 'groups';
        if (typeof version !== 'string' && typeof version !== 'number') throw Error();
        const legacy = /^[23](?:\.\d+)*$/.test(version);
        if ((!legacy && !/^4(?:\.\d+)*$/.test(version)) || (type !== 'config' && !shared) ||
            !Array.isArray(data.engines) || !Array.isArray(groups) ||
            (shared && (legacy || !groups.length))) throw Error();

        const ids = new Set(builtins.map(e => e.id));
        const engines = data.engines.map(raw => {
            const engine = customEngine(raw);
            if (!engine || ids.has(engine.id)) throw Error();
            ids.add(engine.id);
            return engine;
        });
        function engineIds(list) {
            if (!Array.isArray(list) || !list.every(id => typeof id === 'string')) throw Error();
            const valid = [...new Set(list.filter(id => ids.has(id)))];
            // 旧版删除引擎时可能留下失效的排序项。
            if (!legacy && list.length !== valid.length) throw Error();
            return valid;
        }
        const seen = new Set();
        const shortcuts = new Set();
        const checked = groups.map(({ id, name, icon = 'layers', ids, visible = true,
            shortcut = '', presetId = '', onRail = false, thumbnail = '' }) => {
            if (typeof id !== 'string' || !/^g_[\w-]+$/.test(id) || seen.has(id) ||
                typeof name !== 'string' || !name.trim() || name.trim().length > 30 ||
                typeof icon !== 'string' || !Object.hasOwn(groupIcons, icon) ||
                typeof visible !== 'boolean' || typeof shortcut !== 'string' || typeof onRail !== 'boolean' ||
                typeof thumbnail !== 'string' || thumbnail.length > 32768 ||
                (thumbnail && !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(thumbnail)) ||
                !validShortcut(shortcut) || (shortcut && shortcuts.has(shortcut)) ||
                (presetId !== '' && !groupPresets.some(p => p.id === presetId))) throw Error();
            seen.add(id);
            shortcuts.add(shortcut);
            const members = engineIds(ids);
            if (!members.length || members.length !== ids.length) throw Error();
            const entry = { id, name: name.trim(), icon, ids: members, visible, shortcut, presetId };
            // 分享文件不包含个人图片，也不改变接收者的侧栏。
            if (!shared && onRail) entry.onRail = true;
            if (!shared && thumbnail) entry.thumbnail = thumbnail;
            return entry;
        });
        const result = { version: '4.0', type, engines, groups: checked };
        if (shared) {
            const used = new Set(checked.flatMap(g => g.ids));
            if (engines.some(e => !used.has(e.id))) throw Error();
            return result;
        }
        for (const [value, options] of [[modifier, modifiers], [theme, themes], [scope, scopes], [quickOrder, quickOrders], [rightGap, rightGaps]]) {
            if (typeof value !== 'string' || !Object.hasOwn(options, value)) throw Error();
        }
        if (typeof collapsed !== 'boolean' || typeof newTab !== 'boolean' || typeof pinRecommendations !== 'boolean' ||
            !['3', '5', '10', 'off'].includes(limit) ||
            (position !== null && (!['left', 'right'].includes(position.side) ||
                !Number.isFinite(position.center) || position.center < 0 || position.center > 1))) throw Error();
        const off = engineIds(hidden);
        const on = engineIds(enabledOptional);
        if (![...builtins, ...engines].some(e => isVisible(e, off, on))) throw Error();
        return { ...result, plans: checkedPlans(plans,ids), order: order === null ? null : engineIds(order), hidden: off, enabledOptional: on,
            modifier, collapsed, newTab, pinRecommendations, theme, scope, quickOrder, rightGap, limit,
            position: position && { side: position.side, center: position.center } };
    }

    function currentBackup() {
        const valid = new Set(allEngines().map(e => e.id));
        const kept = key => [...new Set(readIds(key).filter(id => valid.has(id)))];
        const savedPosition = read('position', null);
        return backupConfig({
            version: '4.0', engines: read('engines', []), groups: getGroups(), plans: read('plans',[]),
            order: Array.isArray(read('order', null)) ? kept('order') : null,
            hidden: kept('hidden'), enabledOptional: kept('enabledOptional'),
            modifier: read('modifier', 'alt'), collapsed: read('collapsed', true),
            newTab: read('newTab', false), theme: read('theme', 'auto'), scope: read('scope', 'matched'),
            pinRecommendations: read('pinRecommendations', false),
            quickOrder: read('quickOrder','engines'), rightGap: read('rightGap', 'auto'), limit: read('limit', '5'),
            position: savedPosition?.side ? savedPosition : position?.side ? position : null
        });
    }

    function sharedBackup(config, selected) {
        const groups = config.groups.filter(g => selected.has(g.id)).map(({ id, name, icon, ids }) =>
            ({ id, name, icon, ids }));
        const used = new Set(groups.flatMap(g => g.ids));
        const engines = config.engines.filter(e => used.has(e.id)).map(({ id, name, url }) => ({ id, name, url }));
        return { version: '4.0', type: 'groups', groups, engines };
    }

    function mergeBackup(current, incoming) {
        const engines = [...current.engines];
        const groups = [...current.groups];
        const hidden = [...current.hidden];
        const platforms = [...builtins, ...engines];
        const urls = new Map(platforms.map(e => [e.url, e.id]));
        const taken = new Set([...platforms, ...groups].map(item => item.id));
        const names = new Set(groups.map(g => g.name));
        const remap = new Map();
        function reserve(id) {
            let value = id;
            for (let n = 2; taken.has(value); n++) value = id + '_' + n;
            taken.add(value);
            return value;
        }
        for (const engine of incoming.engines) {
            if (!urls.has(engine.url)) {
                const id = reserve(engine.id);
                engines.push({ ...engine, id, icon: '' });
                hidden.push(id);
                urls.set(engine.url, id);
            }
            remap.set(engine.id, urls.get(engine.url));
        }
        for (const group of incoming.groups) {
            let name = group.name;
            for (let i = 2; names.has(name); i++) {
                const suffix = ' (' + i + ')';
                name = group.name.slice(0, 30 - suffix.length).trimEnd() + suffix;
            }
            names.add(name);
            const ids = [...new Set(group.ids.map(id => remap.get(id) || id))];
            groups.push({ ...group, id: reserve(group.id), name, ids, visible: true, presetId: '', shortcut: '' });
        }
        return { ...current, engines, groups, hidden };
    }

    function localBackups() {
        const list = read('backups', []);
        return Array.isArray(list) ? list.filter(b => b && typeof b.label === 'string' &&
            Number.isFinite(b.createdAt)).slice(0, backupCount) : [];
    }

    function backupNow(label = '手动备份') {
        try {
            const list = localBackups();
            const createdAt = Math.max(Date.now(), (list[0]?.createdAt || 0) + 1);
            const entry = { label, createdAt, data: currentBackup() };
            write('backups', [entry, ...list.slice(0, backupCount - 1)]);
            return localBackups()[0]?.createdAt === entry.createdAt;
        } catch { return false; }
    }

    function downloadBackup(data) {
        const link = el('a');
        link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        link.download = 'omnisearch-' + data.type + '-' + new Date().toISOString().slice(0, 10) + '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    function exportConfig() {
        try { downloadBackup(currentBackup()); }
        catch { notify('无法导出，请检查当前配置'); }
    }

    async function applyBackup(data, restore = false) {
        const shared = data.type === 'groups';
        const action = restore ? '恢复' : '导入';
        let previous;
        try { previous = currentBackup(); }
        catch { return notify('无法读取当前配置，未更改数据'); }
        const next = shared ? mergeBackup(previous, data) : data;
        if (!backupNow(action + '前自动备份')) return notify('自动备份失败，未更改配置');
        const changed = [];
        try {
            const fields = shared ? ['engines', 'hidden', 'groups'] : Object.keys(previous)
                .filter(key => key !== 'version' && key !== 'type');
            for (const key of fields) {
                write(key, next[key]);
                changed.push(key);
            }
        } catch {
            let rolledBack = true;
            for (const key of changed.reverse()) {
                try { write(key, previous[key]); }
                catch { rolledBack = false; }
            }
            reloadSettings();
            showPage('data');
            return notify(rolledBack ? '写入失败，已保留原配置' : '写入失败，请从本地备份恢复');
        }
        if (!await flushSettings()) return;
        reloadSettings();
        showPage('data');
        notify(shared ? '已导入 ' + data.groups.length + ' 个搜索组' : '配置已' + action);
    }

    function backupStats(config) {
        const bar = el('div', 'backup-stats');
        const starred = [...builtins, ...config.engines].filter(e => isVisible(e, config.hidden, config.enabledOptional));
        for (const [glyph, count, title] of [
            ['star', starred.length, '常用引擎'], ['layers', config.groups.length, '搜索组'],
            ['grid', config.engines.length, '自定义平台']
        ]) {
            const stat = el('div', 'line');
            stat.append(icon(glyph), el('strong', '', count + ' 个' + title));
            bar.append(stat);
        }
        return bar;
    }

    function previewBackup(raw, restore = false) {
        const data = backupConfig(raw);
        const shared = data.type === 'groups';
        const action = restore ? '恢复' : '导入';
        const cancel = button('取消', null, () => showPage('data'), 'btn');
        const confirm = button('确认' + action, null, () => applyBackup(data, restore), 'btn primary');
        const controls = el('div', 'line');
        controls.append(cancel, confirm);
        section.replaceChildren();
        pageHead(action + '预览', controls);
        if (!shared) section.append(backupStats(data));
        const note = shared ? '仅添加搜索组和缺少的平台。相同网址会复用，原有常用引擎和快捷键保持不变。'
            : '将替换平台配置、搜索组、个人方案和偏好设置。';
        section.append(el('div', 'backup-note', note + action + '前会自动备份当前配置。'));
        const names = new Map([...builtins, ...data.engines].map(e => [e.id, e.name]));
        if (!shared) {
            const visible = new Set([...builtins, ...data.engines]
                .filter(e => isVisible(e, data.hidden, data.enabledOptional)).map(e => e.id));
            const order = [...new Set([...(data.order || []), ...visible])].filter(id => visible.has(id));
            const row = el('div', 'line backup-row');
            row.append(icon('star'), caption('常用引擎', order.map(id => names.get(id)).join('、')));
            section.append(row);
        }
        if (!shared) {
            const row = el('div','line backup-row');
            row.append(icon('compass'),caption('我的方案 · '+data.plans.length,
                data.plans.map(p => p.name+'（'+p.category+'）').join('、') || '不含个人方案，恢复后个人方案列表将清空'));
            section.append(row);
        }
        if (data.groups.length) section.append(el('h3', 'backup-title', '搜索组 · ' + data.groups.length));
        for (const group of data.groups) {
            const row = el('div', 'line backup-row');
            row.append(icon('layers'), caption(group.name, group.ids.map(id => names.get(id)).join('、')));
            if (!group.visible && !shared) row.append(el('span', 'muted', '快搜中隐藏'));
            if (group.shortcut && !shared) row.append(el('kbd', '', group.shortcut));
            section.append(row);
        }
        if (data.engines.length) section.append(el('h3', 'backup-title', '自定义平台 · ' + data.engines.length));
        for (const engine of data.engines) {
            const row = el('div', 'line backup-row');
            row.append(icon('grid'), caption(engine.name, engine.url));
            section.append(row);
        }
        if (!shared) {
            const row = el('div', 'line backup-row');
            row.append(icon('settings'), caption('偏好设置', [themes[data.theme], scopes[data.scope],
                data.collapsed ? '自动隐藏' : '固定侧栏', data.newTab ? '新标签页打开' : '当前页打开',
                data.pinRecommendations ? '默认固定推荐引擎' : '推荐引擎按需固定',
                data.position?.side === 'right' ? '右侧停靠' : '左侧停靠', '右侧留白 ' + rightGaps[data.rightGap],
                modifiers[data.modifier] + ' + 数字', data.limit === 'off' ? '关闭批量打开提醒' : '批量打开提醒阈值 ' + data.limit
            ].join(' · ')));
            section.append(row);
        }
        section.scrollTop = 0;
        cancel.focus({ preventScroll: true });
    }

    async function importConfig(file) {
        if (file.size > 32 * 1024 * 1024) return notify('文件超过 32 MB，请选择 OmniSearch 导出的 JSON 文件');
        const input = section.querySelector('input[type=file]');
        try {
            const data = JSON.parse(await file.text());
            if (dialog.open && input?.isConnected) previewBackup(data);
        } catch { notify('无法导入，请检查文件格式、搜索组和搜索网址'); }
    }

    function chooseBackupGroups() {
        const config = currentBackup();
        const selected = new Set();
        const controls = el('div', 'line');
        const download = button('导出搜索组', null, () => {
            downloadBackup(sharedBackup(config, selected));
            showPage('data');
        }, 'btn primary');
        download.disabled = true;
        controls.append(button('取消', null, () => showPage('data'), 'btn'), download);
        section.replaceChildren();
        pageHead('选择搜索组', controls);
        section.append(el('div', 'muted backup-note',
            '仅分享选中的组和它们用到的自定义平台网址。请先检查网址中是否含有私人信息。'));
        const platforms = new Map([...builtins, ...config.engines].map(e => [e.id, e.builtin ? e.name : e.name + ' (' + e.url + ')']));
        for (const group of config.groups) {
            const row = el('label', 'line backup-row backup-select');
            const check = el('input');
            check.type = 'checkbox';
            check.setAttribute('aria-label', group.name);
            check.onchange = () => {
                if (check.checked) selected.add(group.id);
                else selected.delete(group.id);
                download.disabled = selected.size === 0;
            };
            row.append(check, caption(group.name, group.ids.map(id => platforms.get(id)).join('、')));
            section.append(row);
        }
        section.scrollTop = 0;
    }

    function backupHistory(entry) {
        const date = new Date(entry.createdAt);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);
        const day = date.toDateString() === today.toDateString() ? '今天' :
            date.toDateString() === yesterday.toDateString() ? '昨天' : date.toLocaleDateString('zh-CN');
        const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
        const item = el('div', 'backup-entry');
        const row = el('div', 'line backup-row');
        const menu = el('div', 'line backup-menu');
        menu.hidden = true;
        const more = button('更多操作', 'more', () => {
            menu.hidden = !menu.hidden;
            more.setAttribute('aria-expanded', String(!menu.hidden));
        });
        more.setAttribute('aria-expanded', 'false');
        row.append(icon('history'), caption(entry.label, day + ' ' + time),
            button('预览并恢复', null, () => {
                try { previewBackup(entry.data, true); }
                catch { notify('此备份无法恢复，请检查备份内容'); }
            }, 'text'), more);
        menu.append(button('导出备份', 'download', () => downloadBackup(entry.data), 'text'),
            button('删除备份', 'trash', () => confirmAction('删除这份本地备份？此操作无法撤销。', '确认删除', async () => {
                const list = localBackups();
                const index = list.findIndex(b => b.createdAt === entry.createdAt && b.label === entry.label);
                if (index < 0) return showPage('data');
                list.splice(index, 1);
                try { write('backups', list); }
                catch { return notify('删除失败，请重试'); }
                if (!await flushSettings()) return;
                showPage('data');
                notify('已删除备份');
            }), 'text danger'));
        item.append(row, menu);
        return item;
    }

    function dataPage() {
        const config = { groups: getGroups(), engines: allEngines().filter(e => !e.builtin),
            hidden: readIds('hidden'), enabledOptional: readIds('enabledOptional') };
        const input = el('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.hidden = true;
        input.onchange = () => {
            const [file] = input.files;
            input.value = '';
            if (file) importConfig(file);
        };
        const full = el('div', 'line backup-row backup-action');
        const controls = el('div', 'line');
        controls.append(button('导入配置', null, () => input.click(), 'btn backup-import'),
            button('导出配置', null, exportConfig, 'btn primary'));
        full.append(icon('download'), caption('完整配置', '包括引擎、搜索组、个人方案和偏好设置'), controls);
        const share = el('div', 'line backup-row backup-action');
        const choose = button('选择搜索组', null, () => {
            try { chooseBackupGroups(); }
            catch { notify('无法分享，请检查当前配置'); }
        }, 'btn backup-choose');
        choose.append(icon('down'));
        choose.disabled = !config.groups.length;
        share.append(icon('share'), caption('分享搜索组', choose.disabled ? '添加搜索组后即可分享' : '只导出选中的组和平台'), choose);
        const local = el('div', 'line backup-title');
        local.append(el('h3', 'grow', '本地备份'), button('立即备份', 'plus', async () => {
            if (!backupNow()) return notify('备份失败，请检查配置和存储空间');
            if (!await flushSettings()) return;
            showPage('data');
            notify('已创建本地备份');
        }, 'text'));
        pageHead('数据与备份');
        section.append(backupStats(config), input,
            el('h3', 'backup-title', '导入与导出'), full, share, local);
        const history = localBackups();
        if (history.length) section.append(...history.map(backupHistory));
        else section.append(el('div', 'backup-empty muted', '暂无备份。应用方案、导入或恢复前会自动备份。'));
        const footer = el('div', 'line muted backup-footer');
        footer.append(icon('shield'), '备份仅保存在本机，保留最近 ' + backupCount + ' 份');
        section.append(footer);
    }
