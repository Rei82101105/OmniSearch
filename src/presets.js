    // 仅打开预设中心时建立索引。搜索组与整套方案共享平台字段，关键词可跨成员匹配。
    function presetIndex(engines, plans = bundles) {
        const byId = new Map(groupPresets.map(p => [p.id,p]));
        const normalize = text => text.normalize('NFKC').toLowerCase();
        const fields = new Map();
        for (const item of [...groupPresets,...plans]) {
            const groups = item.groups || (item.presets || []).map(id => byId.get(id));
            const ids = new Set([...item.ids,...groups.flatMap(p => p.ids)]);
            const names = [item.name,...groups.map(p => p.name)].join(' ');
            const members = [...ids].map(id => {
                const e = engines.get(id);
                return [e.name,e.id,e.aliases,domain(e.url),...(e.tags || [])].join(' ');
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
        const personal = read('plans',[]);
        const all = [...personal,...bundles];
        const {byId,find} = presetIndex(engines,all);
        const domains = presetFamilies.flatMap(([, ,names]) => names);
        const custom = [...new Set(personal.map(p => p.category).filter(name => !domains.includes(name)))];
        const families = [];
        const popular = ['学术科研','软件开发','创意设计','自然户外','收藏手作'];
        const owned = [...new Set(personal.map(p => p.category))];
        const myShortcuts = owned.slice(0,5);
        let groups = getGroups();
        let category = saved.category || '全部', plans = !!saved.plans;
        let mine = !!saved.mine, selected = saved.selected;
        let restore = saved.restore;
        input.value = saved.query || '';
        const drafts = saved.drafts || new Map();
        const tabs = filters(['搜索组预设','整套方案','我的方案'],name => {
            plans = name !== '搜索组预设';
            mine = name === '我的方案';
            if ((mine && !owned.includes(category)) || (!plans && custom.includes(category))) category = '全部';
            refresh();
        },'subtabs');
        const counts = Array.from(tabs.children,tab => {
            const count = el('span','preset-count');
            tab.append(count);
            return count;
        });
        const toolbar = el('div','line preset-toolbar');
        toolbar.append(tabs,button('新建方案','plus',() => editPlan(null),'btn primary'));
        function editPlan(plan,copy = false,fromCurrent = false) {
            const state = {plans,category,query:input.value,mine,selected,drafts,
                top:body.scrollTop,shown:body.querySelectorAll('.preset-card').length,
                restore:{
                    replace:body.querySelector('input[name=mode]:checked')?.value === 'replace',
                    left:body.querySelector('.bundle-list')?.scrollTop,
                    top:body.querySelector('.bundle-detail')?.scrollTop
                }};
            planEditor(plan,copy,category,[...custom,...domains],byId,
                () => showPage('presets',state),fromCurrent);
        }
        const {bar,update} = categoryBar(families,popular,'全部领域','presetCategory',choose);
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
        section.append(toolbar,bar,body);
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
            const active = !plans ? 0 : mine ? 2 : 1;
            for (const [index,tab] of [...tabs.children].entries()) {
                tab.setAttribute('aria-pressed',String(index === active));
            }
            families.length = 0;
            if (!mine) families.push(...presetFamilies);
            const ownDomains = mine ? owned : custom;
            if (plans && ownDomains.length) families.push(['我的领域','tag',ownDomains]);
            bar.classList.toggle('my-domains',mine);
            const results = find(all,'全部',input.value);
            const myResults = results.filter(p => p.groups);
            const allPlans = mine ? myResults : results;
            const matches = p => category === '全部' || category === p.category;
            const singles = allSingles.filter(matches);
            const collections = allPlans.filter(matches);
            const totals = new Map();
            for (const item of plans ? allPlans : allSingles) {
                totals.set(item.category,(totals.get(item.category) || 0)+1);
            }
            totals.set('全部',plans ? allPlans.length : allSingles.length);
            update(category,totals,mine ? myShortcuts : popular);
            clear.hidden = !input.value && category === '全部';
            counts[0].textContent = singles.length;
            counts[1].textContent = results.filter(matches).length;
            counts[2].textContent = myResults.filter(matches).length;
            bar.hidden = mine && !personal.length;
            body.replaceChildren();
            body.scrollTop = 0;
            if (!(plans ? collections : singles).length) {
                const empty = plans && mine && !personal.length;
                if (empty) {
                    const welcome = el('div','plan-welcome');
                    const starters = el('div','line plan-starters');
                    welcome.append(icon('layers'),el('h3','','把常用的搜索组存成一套方案'),
                        el('span','muted','保留现在的搭配，或从内置方案中挑一套再定制。'),starters);
                    starters.append(button('用当前配置创建','plus',() => editPlan(null,false,true),'btn primary'),
                        button('浏览内置方案','compass',() => {
                            input.value = '';
                            category = '全部';
                            tabs.children[1].click();
                        },'btn soft'));
                    body.append(welcome);
                } else {
                    body.append(el('div','empty','没有匹配的'+(mine ? '个人方案' : plans ? '方案' : '搜索组')+'，试试清空筛选。'));
                }
            } else if (plans) {
                bundlePicker(body,engines,collections,byId,{drafts,editPlan,selected,restore,select:id => { selected = id; }});
                restore = null;
            } else gallery(singles,typeof limit === 'number' ? limit : 12);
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

    function bundlePicker(body,engines,plans,byId,{drafts,editPlan,selected,restore,select}) {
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
            select(plan.id);
            compact.value = plan.id;
            section.querySelector('.confirm')?.remove();
            for (const btn of menu.children) btn.setAttribute('aria-pressed',String(btn.dataset.plan === plan.id));
            const before = snapshot();
            // 切换方案时回到合并模式。
            const draftKey = plan.id + (replace ? ':replace' : ':merge');
            // 偏好只影响首次选择。合并和替换各自保留本次改选。
            const chosen = drafts.get(draftKey) || new Map();
            drafts.set(draftKey,chosen);
            const pinByDefault = read('pinRecommendations',false);
            const groups = getGroups();
            const current = visibleEngines().map(e => e.id);
            const candidates = plan.groups || plan.presets.map(id => byId.get(id));
            const favorites = new Set(), additions = new Set();
            const copies = new Map();
            const groupTotal = el('span','muted');
            const reserved = new Set([...groups,...candidates].map(g => g.name));
            function copyOf(group) {
                for (let i = 1; ; i++) {
                    const suffix = i === 1 ? ' · 副本' : ' · 副本 '+i;
                    const name = group.name.slice(0,30-suffix.length).trimEnd()+suffix;
                    if (reserved.has(name)) continue;
                    reserved.add(name);
                    return {name,icon:group.icon,ids:group.ids};
                }
            }
            const submit = button(replace ? '核对替换内容' : '应用方案',null,() => {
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
            const selectable = [];
            const bulk = button('清空组选择',null,() => {
                const select = !additions.size;
                for (const field of selectable) {
                    if (field.checked !== select && (!select || !field.closest('.conflict'))) field.click();
                }
            },'text');
            function update() {
                section.querySelector('.confirm')?.remove();
                submit.disabled = !favorites.size && !additions.size;
                groupTotal.textContent = '已选 '+additions.size+' 个';
                bulk.hidden = selectable.length < 2 || (!additions.size && selectable.length === copies.size);
                const action = additions.size ? '清空组选择' : (copies.size ? '全选新组' : '全选搜索组');
                bulk.textContent = action;
                bulk.setAttribute('aria-label',action);
                pinStatus.textContent = favorites.size ?
                    (replace ? '常用将替换为 ' : '侧栏将新增 ')+favorites.size+' 个' :
                    (replace ? '不勾选则保留原常用' : '勾选后加入侧栏');
                const engineChange = !favorites.size ? '常用引擎不变' :
                    (replace ? '常用替换为 ' : '新增 ')+favorites.size+' 个常用引擎';
                const groupChange = replace ? '替换为 '+additions.size+' 个组' :
                    (additions.size ? '新增 '+additions.size+' 个组' : '搜索组不变');
                if (!submit.disabled) summary.textContent = groupChange+' · '+engineChange;
                else if (selectable.length) summary.textContent = chips.querySelector('input') ?
                    '请勾选搜索组或推荐引擎' : '请勾选要添加的搜索组';
                else if (chips.querySelector('input')) summary.textContent = '请勾选要使用的推荐引擎';
                else summary.textContent = '方案内容已全部添加';
                note.lastElementChild.hidden = submit.disabled;
            }
            function check(set,item,key,initial) {
                const field = el('input');
                field.type = 'checkbox';
                field.checked = chosen.get(key) ?? initial;
                if (field.checked) set.add(item);
                field.onchange = () => {
                    chosen.set(key,field.checked);
                    if (field.checked) set.add(item);
                    else set.delete(item);
                    update();
                };
                return field;
            }
            const modes = el('div','line bundle-modes');
            for (const [mode,label] of [[false,'合并添加'],[true,'整套替换']]) {
                const choice = el('label','line');
                const input = el('input');
                input.type = 'radio';
                input.name = 'mode';
                input.value = mode ? 'replace' : 'merge';
                input.checked = mode === replace;
                input.onchange = () => preview(plan,mode);
                choice.append(input,label);
                modes.append(choice);
            }
            const description = replace ?
                '将移除当前 '+groups.length+' 个组，只使用下方勾选的组。勾选引擎会替换常用列表。' :
                '保留当前配置，只添加勾选的内容。';
            const title = el('div','line bundle-title');
            const actions = el('div','line plan-actions');
            actions.append(button(plan.groups ? '编辑方案' : '定制方案','edit',() => editPlan(plan),'btn soft'));
            if (plan.groups) {
                actions.append(button('复制方案','copy',() => editPlan(plan,true)),
                    button('删除方案','trash',() => removePlan(plan)));
            }
            const identity = el('div','grow');
            identity.append(el('h3','',plan.name),el('small','',(plan.groups ? '我的方案' : '内置方案')+' · '+plan.category));
            title.append(identity,actions);
            const method = el('div','line bundle-method');
            method.append(modes,el('small',replace?'error':'',description));
            detail.replaceChildren(title,method);
            const recommendations = el('div','recommendations');
            const heading = el('div','line recommendation-heading');
            heading.append(icon('pin'),el('strong','','推荐引擎'),pinStatus);
            const chips = el('div','line samples');
            for (const id of plan.ids) {
                const item = el('label','line');
                const e = engines.get(id);
                const skip = !replace && current.includes(id);
                if (skip) {
                    item.classList.add('present');
                    item.append(logo(e),e.name,el('small','','已在侧栏'));
                } else item.append(check(favorites,id,'engine:'+id,pinByDefault),logo(e),e.name);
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
            recommendations.append(heading,chips);
            if (plan.ids.length) detail.append(recommendations);
            const groupHeader = el('div','line bundle-group-head');
            groupHeader.append(icon('layers'),el('strong','grow','搜索组'),groupTotal,bulk);
            detail.append(groupHeader);
            if (!candidates.length) detail.append(el('small',replace?'error':'',replace?'此方案不含搜索组，替换后将清空原有组。':'此方案仅包含推荐引擎。'));
            for (const p of candidates) {
                const line = el('label','line bundle-group');
                const existing = !replace && groups.find(g => (p.id && g.presetId === p.id) || g.name === p.name);
                const note = p.ids.map(id => engines.get(id).name).join(' · ');
                if (existing && sameSetting(existing.ids,p.ids)) {
                    line.classList.add('present');
                    line.append(icon('check'),caption(p.name,note),el('small','','已添加'));
                } else {
                    const field = check(additions,p,'group:'+p.name,!existing);
                    selectable.push(field);
                    field.setAttribute('aria-label',p.name);
                    line.append(field,caption(p.name,note));
                    if (existing) {
                        const copy = copyOf(p);
                        copies.set(p,copy);
                        line.classList.add('conflict');
                        line.lastChild.append(el('small','copy-hint','已有不同版本，勾选后另存为「'+copy.name+'」'));
                    }
                }
                detail.append(line);
            }
            detail.scrollTop = 0;
            async function apply() {
                if (plan.groups && !sameSetting(plan,read('plans',[]).find(p => p.id === plan.id))) {
                    showPage('presets',{plans:true});
                    return notify('方案已变更，请重新核对');
                }
                if (snapshot() !== before) {
                    preview(plan);
                    return notify('其他页面已修改配置，请重新核对');
                }
                const ids = plan.ids.filter(id => favorites.has(id));
                const next = [...(replace ? [] : groups),...candidates.filter(p => additions.has(p)).map(p => makeGroup(copies.get(p) || p))];
                if (await changeGroups(next,'已应用「'+plan.name+'」',{
                    favorites:ids.length ? (replace ? ids : [...current,...ids]) : null, backup:'应用方案前自动备份'
                })) showPage('groups');
            }
            const note = el('div','grow');
            summary.setAttribute('role','status');
            note.append(summary,el('small','',replace ? '下一步核对变更，确认后才会替换' : '应用前自动备份，可撤销'));
            foot.replaceChildren(icon('shield'),note,submit);
            update();
        }
        for (const plan of plans) {
            const btn = button(plan.name,plan.icon,() => preview(plan),'page');
            btn.replaceChildren(icon(plan.icon),el('span','grow crop',plan.name));
            if (plan.groups) btn.append(el('small','','我的'));
            btn.title = plan.name+' · '+plan.category;
            btn.dataset.plan = plan.id;
            menu.append(btn);
        }
        const active = plans.find(p => p.id === selected) || plans[0];
        preview(active,!!restore?.replace && selected === active.id);
        if (restore && active.id === selected) {
            menu.scrollTop = restore.left || 0;
            detail.scrollTop = restore.top || 0;
        } else {
            const current = menu.querySelector('[aria-pressed=true]');
            if (current) menu.scrollTop = current.offsetTop - menu.offsetTop - menu.clientHeight/2;
        }
    }
