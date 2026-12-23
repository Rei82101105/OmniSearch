    function presetsPage() {
        const {box,input} = findBox('搜索预设或平台','presetSearch');
        pageHead('预设中心',box);
        const body = el('div');
        const engines = new Map(allEngines().map(e => [e.id,e]));
        const groups = getGroups();
        let category = '全部';
        section.append(filters(['搜索组预设','整套方案'],name => {
            box.hidden = name !== '搜索组预设';
            if (box.hidden) bundlePicker(body, engines);
            else gallery();
        },'subtabs'),body);

        function gallery() {
            const grid = el('div','presets-grid');
            category = '全部';
            body.replaceChildren(filters(['全部','日常','工作','学习','娱乐'], name => {
                category = name;
                draw();
            }),grid);
            function draw() {
                grid.replaceChildren();
                for (const p of groupPresets) {
                    if (category !== '全部' && category !== p.category) continue;
                    const members = p.ids.map(id => engines.get(id));
                    if (!p.name.includes(input.value.trim()) && !members.some(e => matchesEngine(e,input.value))) continue;
                    const card = el('div','preset-card');
                    card.dataset.preset = p.id;
                    const title = el('div','line');
                    title.append(icon(p.icon),el('h3','',p.name));
                    const chips = el('div','line samples');
                    for (const e of members) {
                        const item = el('span','line');
                        item.append(logo(e),e.name);
                        chips.append(item);
                    }
                    const bar = el('div','line');
                    const current = groups.find(g => g.presetId === p.id);
                    bar.append(button(current ? '编辑我的组' : '调整平台',null,() => openEditor(current || makeGroup(p)),'text'),
                        el('div','grow'));
                    if (current) {
                        const badge = el('span','line muted');
                        badge.append(icon('check'),'已添加');
                        bar.append(badge);
                    } else {
                        bar.append(button('添加','plus',() => {
                            const latest = getGroups();
                            if (latest.some(g => g.presetId === p.id)) return showPage('presets');
                            if (latest.some(g => g.name === p.name)) return openEditor({...makeGroup(p),name:p.name+' 2'});
                            const group = makeGroup(p);
                            saveGroups([...latest,group]);
                            groups.push(group);
                            draw();
                            notify('已将「'+p.name+'」添加到快搜');
                        },'btn soft'));
                    }
                    card.append(title,chips,bar);
                    grid.append(card);
                }
                if (!grid.children.length) grid.append(el('p','empty','未找到匹配的预设'));
            }
            input.oninput = draw;
            draw();
        }
        gallery();
    }

    function bundlePicker(body, engines) {
        const layout = el('div','bundle');
        const menu = el('div','bundle-list');
        const detail = el('div','bundle-detail');
        const foot = el('div','line');
        layout.append(menu,detail);
        body.replaceChildren(layout,foot);
        let replace = false;
        const glyphs = {minimal:'star',daily:'globe',research:'book',developer:'code',shopping:'shopping'};
        const snapshot = () => JSON.stringify([visibleEngines().map(e => e.id),getGroups()]);
        function preview(plan) {
            for (const button of menu.children) button.setAttribute('aria-pressed',String(button.dataset.plan === plan.id));
            const before = snapshot();
            const groups = getGroups();
            const current = visibleEngines().map(e => e.id);
            const ids = plan.ids.filter(id => replace || !current.includes(id));
            const additions = plan.presets.map(id => groupPresets.find(p => p.id === id))
                .filter(p => replace || !groups.some(g => g.presetId === p.id || g.name === p.name));
            detail.replaceChildren(el('h3','',plan.name),el('small','','应用前预览'),
                el('strong','',replace ? '替换后的常用引擎' : '新增常用引擎'));
            const chips = el('div','line samples');
            for (const id of ids) {
                const item = el('span','line');
                const e = engines.get(id);
                item.append(logo(e),e.name);
                chips.append(item);
            }
            if (!ids.length) chips.append(el('span','muted','没有新增引擎'));
            detail.append(chips,el('strong','',replace ? '替换后的搜索组' : '新增搜索组'));
            if (!additions.length) detail.append(el('small','',replace ? '不保留搜索组' : '没有新增搜索组'));
            for (const p of additions) {
                const line = el('div','line');
                line.append(icon(p.icon),p.name);
                detail.append(line);
            }
            detail.append(el('strong','foot','应用方式'));
            for (const [mode,label] of [[false,'合并到当前配置'],[true,'替换当前配置']]) {
                const choice = el('label','line');
                const input = el('input');
                input.type = 'radio';
                input.name = 'mode';
                input.checked = mode === replace;
                input.onchange = () => { replace = mode; preview(plan); };
                choice.append(input,label);
                detail.append(choice);
            }
            detail.append(el('small',replace ? 'error' : 'muted',replace ?
                '覆盖当前的 '+current.length+' 个常用引擎和 '+groups.length+' 个组，保留平台库和偏好设置。' :
                '保留现有排序，跳过重复平台、同名组和已添加的预设。'));
            async function apply() {
                if (snapshot() !== before) {
                    preview(plan);
                    return notify('其他页面已修改配置，请重新核对');
                }
                if (!backupNow('应用方案前自动备份')) return notify('未能备份，方案尚未应用');
                saveFavorites(replace ? ids : [...current,...ids]);
                saveGroups([...(replace ? [] : groups),...additions.map(p => makeGroup(p))]);
                if (!await flushSettings()) return;
                showPage('groups');
                notify('已应用「'+plan.name+'」，可在数据与备份中恢复');
            }
            const submit = button('应用方案',null,() => replace ?
                confirmAction('确定用「'+plan.name+'」替换常用引擎和搜索组？','确认替换',apply) : apply(),'btn primary');
            submit.disabled = !replace && !ids.length && !additions.length;
            foot.replaceChildren(icon('shield'),el('span','grow muted','应用前自动备份'),submit);
            section.querySelector('.confirm')?.remove();
        }
        for (const plan of bundles) {
            const btn = button(plan.name,glyphs[plan.id],() => preview(plan),'page');
            btn.dataset.plan = plan.id;
            menu.append(btn);
        }
        preview(bundles.find(p => p.id === 'daily') || bundles[0]);
    }
