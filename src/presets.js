    // 仅打开预设中心时建立索引。搜索组与整套方案共享平台字段，关键词可跨成员匹配。
    function presetIndex(engines) {
        const byId = new Map(groupPresets.map(p => [p.id,p]));
        const normalize = text => text.normalize('NFKC').toLowerCase();
        const fields = new Map();
        for (const item of [...groupPresets,...bundles]) {
            const groups = (item.presets || []).map(id => byId.get(id));
            const ids = new Set([...item.ids,...groups.flatMap(p => p.ids)]);
            const names = [item.name,...groups.map(p => p.name)].join(' ');
            const members = [...ids].map(id => {
                const e = engines.get(id);
                return [e.name,e.id,e.aliases,domain(e.url),...e.tags].join(' ');
            });
            fields.set(item,normalize([names,item.category,...members].join(' ')));
        }
        function find(items,category,query) {
            const terms = normalize(query).trim().split(/\s+/);
            const matches = items.filter(p => (category === '全部' || category === p.category) &&
                terms.every(term => fields.get(p).includes(term)));
            if (terms[0]) {
                const title = p => terms.every(term => normalize(p.name).includes(term));
                matches.sort((a,b) => Number(title(b))-Number(title(a)));
            }
            return matches;
        }
        return {byId,find};
    }

    function presetsPage(saved = {}) {
        const {box,input} = findBox('搜索领域、预设或平台','presetSearch');
        pageHead('预设中心',box);
        const engines = new Map(allEngines().map(e => [e.id,e]));
        const {byId,find} = presetIndex(engines);
        let groups = getGroups();
        let category = saved.category || '全部', plans = false;
        input.value = saved.query || '';
        const drafts = saved.drafts || new Map();
        const tabs = filters(['搜索组预设','整套方案'],name => {
            plans = name === '整套方案';
            refresh();
        },'subtabs');
        const counts = Array.from(tabs.children,tab => {
            const count = el('span','preset-count');
            tab.append(count);
            return count;
        });
        const {bar,update} = categoryBar(presetFamilies,
            ['学术科研','软件开发','创意设计','自然户外','收藏手作'],'全部领域','presetCategory',choose);
        function choose(name) {
            category = name;
            refresh();
        }
        const clear = button('清空筛选','reset',() => {
            input.value = '';
            choose('全部');
            input.focus();
        },'text');
        bar.append(clear);
        const body = el('div','preset-body');
        section.append(tabs,bar,body);
        input.oninput = refresh;
        function redraw() {
            const top = body.scrollTop, shown = body.querySelectorAll('.preset-card').length;
            groups = getGroups();
            refresh(shown || 12);
            body.scrollTop = top;
        }
        refresh(saved.shown);
        body.scrollTop = saved.top || 0;

        function refresh(limit) {
            showGroupFeedback(redraw);
            section.querySelector('.confirm')?.remove();
            const allSingles = find(groupPresets,'全部',input.value);
            const allPlans = find(bundles,'全部',input.value);
            const matches = p => category === '全部' || category === p.category;
            const singles = allSingles.filter(matches);
            const collections = allPlans.filter(matches);
            const totals = new Map();
            for (const item of plans ? allPlans : allSingles) {
                totals.set(item.category,(totals.get(item.category) || 0)+1);
            }
            totals.set('全部',plans ? allPlans.length : allSingles.length);
            update(category,totals);
            clear.hidden = !input.value && category === '全部';
            counts[0].textContent = singles.length;
            counts[1].textContent = collections.length;
            body.replaceChildren();
            body.scrollTop = 0;
            if (!(plans ? collections : singles).length) {
                body.append(el('div','empty','当前分类没有匹配项，试试其他分类或清空筛选'));
            } else if (plans) bundlePicker(body,engines,collections,byId,drafts);
            else gallery(singles,typeof limit === 'number' ? limit : 12);
        }

        function gallery(items,limit) {
            function edit(group) {
                const state = {category,query:input.value,top:body.scrollTop,shown:offset,drafts};
                openEditor(group,() => showPage('presets',state));
            }
            const grid = el('div','presets-grid');
            // 分批展示，修改后保留已加载数量、筛选与滚动位置。
            let offset = 0;
            const more = button('加载更多',null,append,'btn more-presets');
            body.append(grid,more);
            function append() {
                for (const p of items.slice(offset,offset+limit)) {
                    const card = el('div','preset-card');
                    card.dataset.preset = p.id;
                    const title = el('div','line');
                    title.append(icon(p.icon),el('h3','grow',p.name),el('small','',p.category));
                    const chips = el('div','line samples');
                    for (const id of p.ids) {
                        const e = engines.get(id);
                        const item = el('span','line');
                        item.append(logo(e),e.name);
                        chips.append(item);
                    }
                    const bar = el('div','line preset-actions');
                    const current = groups.find(g => g.presetId === p.id);
                    function copy() {
                        const group = makeGroup(p);
                        for (let n = 2; groups.some(g => g.name === group.name); n++) {
                            const suffix = ' '+n;
                            group.name = p.name.slice(0,30-suffix.length)+suffix;
                        }
                        return group;
                    }
                    async function add() {
                        const latest = getGroups();
                        if (!sameSetting(latest,groups)) return redraw();
                        const group = copy();
                        if (group.name !== p.name) return edit(group);
                        if (await changeGroups([...latest,group],'已添加「'+p.name+'」到快搜')) redraw();
                    }
                    async function remove() {
                        const latest = getGroups();
                        if (!sameSetting(current,latest.find(g => g.id === current.id))) return redraw();
                        if (await changeGroups(latest.filter(g => g.id !== current.id),'已删除「'+current.name+'」')) redraw();
                    }
                    bar.append(button(current ? '编辑我的组' : '调整平台', null,
                        () => edit(current || copy()), 'text'), el('div','grow'));
                    if (!current) bar.append(button('添加','plus',add,'btn soft'));
                    else {
                        const removeBtn = button('移除预设组','trash',remove);
                        removeBtn.title = '删除已添加的搜索组「'+current.name+'」，可撤销';
                        bar.append(el('small','crop','已添加'),removeBtn);
                    }
                    card.append(title,chips,bar);
                    grid.append(card);
                }
                offset = grid.childElementCount;
                limit = 12;
                more.hidden = offset >= items.length;
                more.textContent = '加载更多（剩余 '+(items.length-offset)+' 个）';
            }
            append();
        }
    }

    function bundlePicker(body,engines,plans,byId,drafts) {
        const layout = el('div','bundle');
        const menu = el('div','bundle-list');
        const detail = el('div','bundle-detail');
        const foot = el('div','line bundle-footer');
        const compact = librarySelect('planSelect','选择方案',plans.map(plan => [plan.id,plan.name]));
        compact.onchange = () => preview(plans.find(p => p.id === compact.value));
        layout.append(menu,compact,detail);
        body.append(layout,foot);
        const snapshot = () => JSON.stringify([visibleEngines().map(e => e.id),getGroups()]);
        function preview(plan,replace = false) {
            compact.value = plan.id;
            section.querySelector('.confirm')?.remove();
            for (const btn of menu.children) btn.setAttribute('aria-pressed',String(btn.dataset.plan === plan.id));
            const before = snapshot();
            // 切换方案时回到合并模式。
            const draftKey = plan.id + (replace ? ':replace' : ':merge');
            // 偏好只影响首次选择。合并和替换各自保留本次改选。
            const excluded = drafts.get(draftKey) || new Set(read('pinRecommendations',false) ? [] : plan.ids);
            drafts.set(draftKey,excluded);
            const groups = getGroups();
            const current = visibleEngines().map(e => e.id);
            const candidates = plan.presets.map(id => byId.get(id));
            const favorites = new Set(), additions = new Set();
            const submit = button('应用方案',null,() => {
                if (!replace) return apply();
                const top = detail.scrollTop;
                const cancel = button('取消',null,() => {
                    preview(plan,true);
                    detail.scrollTop = top;
                },'btn');
                const names = ids => ids.map(id => engines.get(id)?.name || id).join('、');
                detail.replaceChildren(el('h3','','核对「'+plan.name+'」'),
                    el('small','','应用前会自动备份。新组采用预设的成员和顺序，默认只在快搜显示。'));
                function review(title,items,warning = false) {
                    detail.append(el('strong',warning ? 'error' : '',title),
                        el('div','bundle-review',items || '无'));
                }
                review('使用的搜索组 · '+additions.size,
                    candidates.filter(p => additions.has(p)).map(p => p.name).join('、'));
                if (groups.length) review('将移除的原组 · '+groups.length,
                    groups.map(g => g.name).join('、'),true);
                if (favorites.size) {
                    review('新的常用引擎',names(plan.ids.filter(id => favorites.has(id))));
                    const removed = current.filter(id => !favorites.has(id));
                    if (removed.length) review('将从常用移除',names(removed),true);
                } else review('保留当前常用引擎',names(current));
                detail.scrollTop = 0;
                foot.replaceChildren(el('span','grow muted','替换前自动备份'),cancel,
                    button('确认替换',null,apply,'btn danger'));
                cancel.focus({preventScroll:true});
            },'btn primary');
            const summary = el('span','grow muted');
            const pinStatus = el('span','grow');
            function update() {
                section.querySelector('.confirm')?.remove();
                foot.replaceChildren(icon('shield'),note,submit);
                submit.disabled = !favorites.size && !additions.size;
                const verb = replace ? '替换为 ' : '新增 ';
                pinStatus.textContent = favorites.size ?
                    (replace ? '常用将替换为 ' : '侧栏将新增 ')+favorites.size+' 个' : (replace ? '常用引擎不变' : '侧栏不变');
                summary.textContent = submit.disabled ? '未选择可应用的引擎或搜索组' :
                    (favorites.size ? verb+favorites.size+' 个常用' : '常用引擎不变') +
                    ' · '+verb+additions.size+' 个组';
            }
            function check(set,item,skip) {
                const field = el('input');
                field.type = 'checkbox';
                field.disabled = skip;
                field.checked = !skip && !excluded.has(item);
                if (field.checked) set.add(item);
                field.onchange = () => {
                    if (field.checked) {
                        set.add(item);
                        excluded.delete(item);
                    } else {
                        set.delete(item);
                        excluded.add(item);
                    }
                    update();
                };
                return field;
            }
            const modes = el('div','line bundle-modes');
            for (const [mode,label] of [[false,'合并到当前配置'],[true,'替换当前配置']]) {
                const choice = el('label','line');
                const input = el('input');
                input.type = 'radio';
                input.name = 'mode';
                input.checked = mode === replace;
                input.onchange = () => preview(plan,mode);
                choice.append(input,label);
                modes.append(choice);
            }
            const description = replace ?
                '替换现有 '+groups.length+' 个搜索组。勾选推荐引擎会替换整个常用列表。' :
                '保留现有配置，跳过同名组和已添加的预设。';
            const title = el('div','line bundle-title');
            title.append(el('h3','',plan.name),modes);
            detail.replaceChildren(title,el('small',replace?'error':'',description));
            const recommendations = el('details','recommendations');
            const heading = el('summary','line');
            heading.append(icon('pin'),el('strong','','推荐引擎'),pinStatus,icon('down'));
            const chips = el('div','line samples');
            for (const id of plan.ids) {
                const item = el('label','line');
                const e = engines.get(id);
                const skip = !replace && current.includes(id);
                const field = check(favorites,id,skip);
                item.append(field,logo(e),e.name);
                if (skip) item.append(el('small','','已在侧栏'));
                chips.append(item);
            }
            const selectAll = button('全选可用平台',null,() => {
                const fields = [...chips.querySelectorAll('input:enabled')];
                const checked = fields.some(field => !field.checked);
                for (const field of fields) {
                    if (field.checked !== checked) field.click();
                }
            },'text');
            if (chips.querySelector('input:enabled')) {
                chips.append(selectAll);
                const updateAll = () => {
                    const text = chips.querySelector('input:enabled:not(:checked)') ? '全选可用平台' : '取消全选';
                    selectAll.textContent = text;
                    selectAll.setAttribute('aria-label',text);
                };
                chips.onchange = updateAll;
                updateAll();
            }
            recommendations.open = favorites.size > 0;
            recommendations.append(heading,chips);
            if (plan.ids.length) detail.append(recommendations);
            detail.append(el('strong','','搜索组'));
            if (!candidates.length) detail.append(el('small','',replace?'不保留搜索组':'不新增搜索组'));
            for (const p of candidates) {
                const line = el('label','line bundle-group');
                const existing = !replace && groups.find(g => g.presetId === p.id || g.name === p.name);
                const note = p.ids.map(id => engines.get(id).name).join(' · ');
                const field = check(additions,p,!!existing);
                field.setAttribute('aria-label',p.name);
                line.append(field,caption(p.name,note));
                if (existing) line.append(el('small','',existing.presetId === p.id ? '已添加' : '同名跳过'));
                detail.append(line);
            }
            detail.scrollTop = 0;
            async function apply() {
                if (snapshot() !== before) {
                    preview(plan);
                    return notify('其他页面已修改配置，请重新核对');
                }
                const ids = plan.ids.filter(id => favorites.has(id));
                const next = [...(replace ? [] : groups),...candidates.filter(p => additions.has(p)).map(makeGroup)];
                if (await changeGroups(next,'已应用「'+plan.name+'」',{
                    favorites:ids.length ? (replace ? ids : [...current,...ids]) : null, backup:'应用方案前自动备份'
                })) showPage('groups');
            }
            const note = el('div','grow');
            note.append(summary,el('small','','应用前自动备份'));
            update();
        }
        for (const plan of plans) {
            const btn = button(plan.name,plan.icon,() => preview(plan),'page');
            btn.dataset.plan = plan.id;
            menu.append(btn);
        }
        preview(plans[0]);
    }
