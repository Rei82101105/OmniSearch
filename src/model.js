    const groupIcons = {
        layers:'组合', shopping:'购物', video:'视频', book:'书籍', code:'开发', globe:'综合',
        chat:'社区', star:'收藏', search:'搜索', translate:'翻译', image:'图片'
    };

    const searchIndex = new WeakMap();
    function matchesEngine(engine, text) {
        if (!text) return true;
        let fields = searchIndex.get(engine);
        if (!fields) {
            fields = [engine.name, engine.aliases, domain(engine.url), engine.id, engine.category,
                ...(engine.tags || []), ...(engine.regions || [])].join(' ').normalize('NFKC').toLowerCase();
            searchIndex.set(engine, fields);
        }
        return text.normalize('NFKC').toLowerCase().trim().split(/\s+/).every(term => fields.includes(term));
    }

    function inCategory(engine, category) {
        return category === '全部' || engine.category === category || engine.tags?.includes(category);
    }

    function makeGroup(preset) {
        return {
            id:'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,9),
            name:preset?.name || '', icon:preset?.icon || 'layers', ids:[...(preset?.ids || [])],
            visible:true, presetId:preset?.id || '', shortcut:''
        };
    }

    function validShortcut(value) {
        return typeof value === 'string' && (!value || /^(Alt|Ctrl\+Shift|Alt\+Shift)\+[A-Z]$/.test(value));
    }

    // 旧版界面生成 ec_ 标识，但手工导入的记录可能占用了新版平台名称。
    const catalogIds = new Set(catalog.map(e => e.id));
    function remapLegacyPlatforms(engines,order,hidden) {
        if (!Array.isArray(engines) || !engines.some(e => catalogIds.has(e?.id))) return null;
        const used = new Set(engines.map(e => e?.id));
        const names = new Map();
        for (const id of used) {
            if (!catalogIds.has(id)) continue;
            let next = 'ec_legacy_' + id;
            while (used.has(next)) next += '_';
            names.set(id,next);
        }
        const convert = id => names.get(id) || id;
        return {
            engines:engines.map(e => names.has(e?.id) ? {...e,id:convert(e.id)} : e),
            order:Array.isArray(order) ? order.map(convert) : order,
            hidden:Array.isArray(hidden) ? hidden.map(convert) : hidden
        };
    }

    function migrateLegacyPlatforms() {
        const next = remapLegacyPlatforms(read('engines',[]),read('order',null),read('hidden',[]));
        if (!next) return;
        // 最后写入引擎列表，中途停止时仍可在下次加载重试。
        write('order',next.order);
        write('hidden',next.hidden);
        write('engines',next.engines);
    }

    function getGroups() {
        const groups = read('groups', []);
        if (!Array.isArray(groups)) return [];
        return groups.filter(g => g && typeof g.name === 'string' && Array.isArray(g.ids))
            .map(g => ({...g, ids:[...new Set(g.ids)]}));
    }

    function saveGroups(groups) {
        write('groups',groups);
        syncVisibility(true);
    }

    function setFavorite(engine, favorite) {
        const visible = visibleEngines();
        if (!favorite && visible.length <= 1) return notify('请至少保留一个常用引擎');
        const key = engine.optional ? 'enabledOptional' : 'hidden';
        const ids = new Set(readIds(key));
        if (engine.optional ? favorite : !favorite) ids.add(engine.id);
        else ids.delete(engine.id);
        write(key,[...ids]);
        if (favorite) {
            const rest = allEngines().filter(e => e.id !== engine.id && !visible.some(v => v.id === e.id));
            write('order',[...visible, engine, ...rest].map(e => e.id));
        }
        syncVisibility(true);
    }

    function saveFavorites(ids) {
        const active = new Set(ids);
        const all = allEngines();
        write('order', [...new Set([...ids, ...all.map(e => e.id)])]);
        write('hidden', all.filter(e => !e.optional && !active.has(e.id)).map(e => e.id));
        write('enabledOptional', all.filter(e => e.optional && active.has(e.id)).map(e => e.id));
    }

    function reloadSettings() {
        pinned = !read('collapsed', true);
        rightGap = read('rightGap','auto');
        position = read('position',null);
        applyTheme();
        updatePin();
        syncVisibility(true);
        place();
    }
