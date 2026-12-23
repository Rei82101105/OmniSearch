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

    function presetsPage() {
        const {box,input} = findBox('搜索领域、预设或平台','presetSearch');
        pageHead('预设中心',box);
        const engines = new Map(allEngines().map(e => [e.id,e]));
        const {byId,find} = presetIndex(engines);
        const groups = getGroups();
        let category = '全部', plans = false;
        const tabs = filters(['搜索组预设','整套方案'],name => {
            plans = name === '整套方案';
            refresh();
        },'subtabs');
        const counts = Array.from(tabs.children,tab => {
            const count = el('span','preset-count');
            tab.append(count);
            return count;
        });
        const topics = filters(['全部',...new Set(groupPresets.map(p => p.category))],name => {
            category = name;
            refresh();
        },'filters preset-categories');
        const body = el('div','preset-body');
        section.append(tabs,topics,body);
        input.oninput = refresh;
        refresh();

        function refresh() {
            section.querySelector('.confirm')?.remove();
            const singles = find(groupPresets,category,input.value);
            const collections = find(bundles,category,input.value);
            counts[0].textContent = singles.length;
            counts[1].textContent = collections.length;
            body.replaceChildren();
            body.scrollTop = 0;
            if (!(plans ? collections : singles).length) {
                const reset = button('清空筛选',null,() => {
                    input.value = '';
                    topics.firstChild.click();
                    input.focus();
                },'text');
                body.append(el('div','empty','当前分类没有匹配项'),reset);
            } else if (plans) bundlePicker(body,engines,collections,byId);
            else gallery(singles);
        }

        function gallery(items) {
            const grid = el('div','presets-grid');
            // 增量渲染，添加预设只刷新当前卡片，保留筛选与滚动位置。
            let offset = 0;
            const more = button('加载更多',null,append,'btn more-presets');
            body.append(grid,more);
            function append() {
                for (const p of items.slice(offset,offset+12)) {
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
                    const bar = el('div','line');
                    function actions(current) {
                        bar.replaceChildren(button(current ? '编辑我的组' : '调整平台',null,
                            () => openEditor(current || makeGroup(p)),'text'),el('div','grow'));
                        if (current) {
                            const badge = el('span','line muted');
                            badge.append(icon('check'),'已添加');
                            bar.append(badge);
                            return;
                        }
                        bar.append(button('添加','plus',() => {
                            const latest = getGroups();
                            if (latest.some(g => g.presetId === p.id)) return showPage('presets');
                            if (latest.some(g => g.name === p.name)) return openEditor({...makeGroup(p),name:p.name+' 2'});
                            const group = makeGroup(p);
                            saveGroups([...latest,group]);
                            groups.push(group);
                            actions(group);
                            notify('已将「'+p.name+'」添加到快搜');
                        },'btn soft'));
                    }
                    actions(groups.find(g => g.presetId === p.id));
                    card.append(title,chips,bar);
                    grid.append(card);
                }
                offset = grid.childElementCount;
                more.hidden = offset >= items.length;
                more.textContent = '加载更多（剩余 '+(items.length-offset)+' 个）';
            }
            append();
        }
    }

    function bundlePicker(body,engines,plans,byId) {
        const layout = el('div','bundle');
        const menu = el('div','bundle-list');
        const detail = el('div','bundle-detail');
        const foot = el('div','line bundle-footer');
        layout.append(menu,detail);
        body.append(layout,foot);
        const snapshot = () => JSON.stringify([visibleEngines().map(e => e.id),getGroups()]);
        function preview(plan,replace = false) {
            section.querySelector('.confirm')?.remove();
            for (const btn of menu.children) btn.setAttribute('aria-pressed',String(btn.dataset.plan === plan.id));
            const before = snapshot();
            const groups = getGroups();
            const current = visibleEngines().map(e => e.id);
            const candidates = plan.presets.map(id => byId.get(id));
            const favorites = new Set(), additions = new Set();
            const submit = button('应用方案',null,() => replace ?
                confirmAction('确定用「'+plan.name+'」替换常用引擎和搜索组？','确认替换',apply) : apply(),'btn primary');
            const summary = el('span','grow muted');
            function update() {
                section.querySelector('.confirm')?.remove();
                submit.disabled = replace ? !favorites.size : !favorites.size && !additions.size;
                summary.textContent = replace && !favorites.size ? '至少勾选一个常用引擎' :
                    (replace ? '替换为 ' : '新增 ')+favorites.size+' 个常用 · '+additions.size+' 个组';
            }
            function check(set,item,skip) {
                const field = el('input');
                field.type = 'checkbox';
                field.disabled = skip;
                field.checked = !skip;
                if (!skip) set.add(item);
                field.onchange = () => {
                    if (field.checked) set.add(item);
                    else set.delete(item);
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
                '覆盖现有 '+current.length+' 个常用和 '+groups.length+' 个组，保留平台库与偏好。' :
                '保留现有排序，跳过已添加的平台、预设和同名组。';
            detail.replaceChildren(el('h3','',plan.name),modes,el('small',replace?'error':'',description),
                el('strong','','常用引擎'));
            const chips = el('div','line samples');
            for (const id of plan.ids) {
                const item = el('label','line');
                const e = engines.get(id);
                const skip = !replace && current.includes(id);
                const field = check(favorites,id,skip);
                item.append(field,logo(e),e.name);
                if (skip) item.append(el('small','','已设'));
                chips.append(item);
            }
            detail.append(chips,el('strong','','搜索组'));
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
                if (!backupNow('应用方案前自动备份')) return notify('未能备份，方案尚未应用');
                const ids = plan.ids.filter(id => favorites.has(id));
                saveFavorites(replace ? ids : [...current,...ids]);
                saveGroups([...(replace ? [] : groups),...candidates.filter(p => additions.has(p)).map(makeGroup)]);
                if (!await flushSettings()) return;
                showPage('groups');
                notify('已应用「'+plan.name+'」，可在数据与备份中恢复');
            }
            const note = el('div','grow');
            note.append(summary,el('small','','应用前自动备份'));
            foot.replaceChildren(icon('shield'),note,submit);
            update();
        }
        for (const plan of plans) {
            const btn = button(plan.name,plan.icon,() => preview(plan),'page');
            btn.dataset.plan = plan.id;
            menu.append(btn);
        }
        preview(plans[0]);
    }
