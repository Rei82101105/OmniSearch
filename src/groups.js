    // 常用引擎、搜索组和组内平台共用。触屏保留整行滚动，手柄负责拖动。
    function bindGroupSort(row, index, changeIndex, scroller = section) {
        const grip = el('span', 'g-grip');
        grip.title = '拖动排序';
        grip.append(icon('grip'));
        row.prepend(grip);
        row.classList.add('g-sortable');
        row.onpointerdown = event => {
            if (row.parentElement.classList.contains('searching')) return;
            if (event.target.closest('button, label, input, select') ||
                (event.pointerType === 'touch' && !grip.contains(event.target))) return;
            gesture(row, event, () => {
                const rows = [...row.parentElement.children];
                const bounds = scroller.getBoundingClientRect();
                let target = index, y = event.clientY, frame;
                row.classList.add('g-dragging');
                function mark() {
                    rows[target].classList.remove('g-before', 'g-after');
                    target = rows.findIndex(item => y < item.getBoundingClientRect().bottom);
                    if (target < 0) target = rows.length - 1;
                    if (target !== index) rows[target].classList.add(target < index ? 'g-before' : 'g-after');
                }
                function scrollEdge() {
                    const top = scroller.scrollTop;
                    if (y < bounds.top + 28) scroller.scrollTop -= 6;
                    if (y > bounds.bottom - 28) scroller.scrollTop += 6;
                    if (scroller.scrollTop !== top) mark();
                    frame = requestAnimationFrame(scrollEdge);
                }
                if (scroller.scrollHeight > scroller.clientHeight) frame = requestAnimationFrame(scrollEdge);
                return {
                    move(e) { y = e.clientY; mark(); },
                    finish(commit) {
                        cancelAnimationFrame(frame);
                        row.classList.remove('g-dragging');
                        rows[target].classList.remove('g-before', 'g-after');
                        if (commit && index !== target) changeIndex(target);
                    }
                };
            });
        };
    }

    function groupMoves(index, count, move, cls = 'tool') {
        const up = button('上移', 'up', () => move(index - 1), cls);
        const down = button('下移', 'down', () => move(index + 1), cls);
        up.disabled = index === 0;
        down.disabled = index === count - 1;
        return [up, down];
    }

    function groupsPage() {
        const head = el('div', 'page-head g-head');
        const groups = getGroups();
        const heading = el('h2', '', '搜索组');
        if (groups.length) heading.append(el('span', 'library-total', String(groups.length)));
        const actions = el('div', 'line g-actions');
        actions.append(button('浏览预设', 'compass', () => showPage('presets'), 'btn'),
            button('新建搜索组', 'plus', () => editGroup(), 'btn primary'));
        head.append(heading, actions);
        const labels = el('div', 'g-grid g-labels');
        const hint = el('span', 'g-hint', '拖动整行排序');
        const column = el('span', 'line', '名称与平台');
        column.append(hint);
        labels.append(column, el('span', '', '在快搜中显示'), el('span', '', '操作'));
        const list = el('div', 'g-list');
        section.replaceChildren(head, labels, list);
        if (!groups.length) {
            labels.hidden = true;
            list.append(el('div', 'g-empty muted', '还没有搜索组。浏览预设，或新建一个搜索组。'));
            return;
        }
        const engines = new Map(allEngines().map(engine => [engine.id, engine]));
        const {box,input} = findBox('搜索组名或组内平台','myGroupSearch');
        const searches = [];
        const empty = el('div','empty','没有匹配的搜索组');
        empty.hidden = true;
        if (groups.length > 5) {
            head.insertBefore(box,actions);
            list.after(empty);
            input.oninput = () => {
                const words = input.value.normalize('NFKC').trim().toLowerCase().split(/\s+/);
                list.classList.toggle('searching',!!words[0]);
                let found = 0;
                searches.forEach(({row,group,platforms}) => {
                    row.hidden = !words.every(term => group.name.normalize('NFKC').toLowerCase().includes(term)
                        || platforms.some(e => matchesEngine(e,term)));
                    if (!row.hidden) found++;
                });
                empty.hidden = found > 0;
                hint.textContent = words[0] ? '匹配 '+found+' 个组，清空搜索后可排序' : '拖动整行排序';
            };
        }
        groups.forEach((group, index) => {
            const row = el('div', 'g-grid g-row');
            row.dataset.id = group.id;
            const symbol = el('span', 'g-symbol');
            symbol.append(icon(group.icon));
            const info = el('div', 'grow');
            const title = el('div', 'line g-name-row');
            title.title = group.name;
            title.append(el('strong', 'crop', group.name));
            const preset = groupPresets.find(item => item.id === group.presetId);
            if (!preset) title.append(el('span', 'g-badge', '自定义'));
            else if (group.name !== preset.name || group.icon !== preset.icon ||
                JSON.stringify(group.ids) !== JSON.stringify(preset.ids)) {
                title.append(el('span', 'g-badge', '已调整'));
            }
            const members = el('div', 'line g-samples');
            const platforms = group.ids.map(id => engines.get(id)).filter(Boolean);
            searches.push({row,group,platforms});
            members.title = platforms.map(engine => engine.name).join('、');
            for (const engine of platforms.slice(0, 3)) {
                const item = el('span', 'line');
                item.append(logo(engine), el('span', 'crop', engine.name));
                members.append(item);
            }
            if (platforms.length > 3) members.append(el('span', 'g-extra', '+' + (platforms.length - 3)));
            if (!platforms.length) members.append('暂无平台');
            info.append(title, members);
            const visibility = toggle('', group.visible, visible => {
                group.visible = visible;
                saveGroups(getGroups().map(item => item.id === group.id ? { ...item, visible } : item));
                if (row.classList.contains('g-saved')) {
                    row.classList.remove('g-saved');
                    section.querySelector('.g-success')?.remove();
                }
            });
            visibility.querySelector('input').setAttribute('aria-label', '在快搜中显示' + group.name);
            const tools = el('div', 'line g-tools');
            const menu = el('div', 'line g-menu');
            menu.hidden = true;
            const more = button('更多操作', 'more', () => {
                menu.hidden = !menu.hidden;
                more.setAttribute('aria-expanded', String(!menu.hidden));
                if (!menu.hidden) menu.scrollIntoView({ block: 'nearest' });
            });
            more.setAttribute('aria-expanded', 'false');
            tools.append(button('编辑', null, () => editGroup(group), 'text'), more);
            function move(to) {
                const current = getGroups();
                const from = current.findIndex(item => item.id === group.id);
                if (from < 0) return groupsPage();
                current.splice(to, 0, current.splice(from, 1)[0]);
                saveGroups(current);
                groupsPage();
                section.querySelectorAll('.g-tools .tool')[to]?.focus();
            }
            function duplicate() {
                const taken = new Set(getGroups().map(item => item.name));
                let name = group.name.slice(0, 27) + ' 副本';
                for (let n = 2; taken.has(name); n++) {
                    const suffix = ' 副本 ' + n;
                    name = group.name.slice(0, 30 - suffix.length) + suffix;
                }
                editGroup({ ...makeGroup(), name, icon: group.icon, ids: group.ids.slice(), visible: group.visible });
            }
            function remove() {
                confirmAction('删除搜索组「' + group.name + '」？平台库中的平台会保留。', '删除', () => {
                    saveGroups(getGroups().filter(item => item.id !== group.id));
                    groupsPage();
                    notify('已删除搜索组');
                });
            }
            menu.append(...groupMoves(index, groups.length, move, 'text'),
                button('复制搜索组', 'plus', duplicate, 'text'), button('删除', 'trash', remove, 'text danger'));
            row.append(symbol, info, visibility, tools, menu);
            bindGroupSort(row, index, move);
            list.append(row);
        });
    }

    function groupSaved(group) {
        showPage('groups');
        const row = [...section.querySelectorAll('.g-row')].find(item => item.dataset.id === group.id);
        row?.classList.add('g-saved');
        const message = el('div', 'line g-success');
        message.setAttribute('role', 'status');
        const check = el('span', 'g-check');
        check.append(icon('check'));
        message.append(check, el('strong', 'grow crop', '已保存「' + group.name + '」'));
        if (group.visible) message.append(button('在快搜中查看', null, () => openGroupPreview(group.id), 'text'));
        message.append(button('关闭提示', 'close', () => {
            message.remove();
            row?.classList.remove('g-saved');
        }));
        section.append(message);
        row?.scrollIntoView({ block: 'nearest' });
    }

    function editGroup(group = null,goBack = () => showPage('groups'),from = '搜索组') {
        const original = group || makeGroup();
        const existing = getGroups().some(item => item.id === original.id);
        const preset = groupPresets.find(item => item.id === original.presetId);
        const engines = allEngines();
        const byId = new Map(engines.map(engine => [engine.id, engine]));
        const draft = { ...original, ids: original.ids.filter(id => byId.has(id)) };
        const initial = JSON.stringify(draft);
        onLeave(() => JSON.stringify(draft) === initial || window.confirm('放弃尚未保存的搜索组修改？'));

        const back = button('返回'+from, 'arrowLeft', goBack, 'text g-back');
        const head = el('div', 'line g-title');
        const icons = el('div', 'line g-icons');
        icons.hidden = true;
        const symbol = button('更换图标', draft.icon, () => {
            icons.hidden = !icons.hidden;
            symbol.setAttribute('aria-expanded', String(!icons.hidden));
        }, 'tool g-icon');
        symbol.setAttribute('aria-expanded', 'false');
        function chooseIcon(key) {
            draft.icon = key;
            symbol.replaceChildren(icon(key));
            icons.hidden = true;
            symbol.setAttribute('aria-expanded', 'false');
            for (const item of icons.children) item.setAttribute('aria-pressed', String(item.dataset.key === key));
        }
        for (const [key, label] of Object.entries(groupIcons)) {
            const item = button(label, key, () => { chooseIcon(key); symbol.focus(); });
            item.dataset.key = key;
            item.setAttribute('aria-pressed', String(draft.icon === key));
            icons.append(item);
        }
        const name = el('input', 'field g-name');
        name.value = draft.name;
        name.placeholder = '搜索组名称';
        name.maxLength = 30;
        name.setAttribute('aria-label', '搜索组名称');
        function rename() {
            draft.name = name.value;
            name.style.width = Math.min(30, Math.max(4, name.value.length || 5)) + 1 + 'em';
        }
        name.oninput = rename;
        rename();
        head.append(symbol, name, button('重命名', 'edit', () => { name.focus(); name.select(); }), el('div', 'grow'));
        if (preset) head.append(button('恢复预设', null, () => {
            confirmAction('恢复「' + preset.name + '」的名称、图标和平台顺序？保存后生效。', '恢复', () => {
                section.querySelector('.confirm')?.remove();
                name.value = preset.name;
                rename();
                chooseIcon(preset.icon);
                draft.ids = preset.ids.filter(id => byId.has(id));
                renderMembers();
            });
        }, 'btn g-reset'));
        const visible = toggle('在快搜中显示', draft.visible, value => { draft.visible = value; });
        visible.classList.add('g-visibility');
        visible.append(icon('pin'));

        const panes = el('div', 'g-panes');
        const left = el('div', 'g-pane');
        const right = el('div', 'g-pane');
        const { box: search, input: query } = findBox('搜索名称、标签或地区', 'groupSearch');
        search.classList.add('g-search');
        const chips = el('div', 'line g-filters');
        const choices = el('div', 'g-options');
        const selected = el('div', 'g-selected');
        const chosenTitle = el('div', 'line g-chosen');
        const count = el('strong', 'grow');
        count.setAttribute('aria-live', 'polite');
        chosenTitle.append(count, el('span', 'muted', '拖动调整顺序'));
        const note = el('div', 'muted g-note');
        left.append(el('strong', '', '可选平台'), search, chips, choices);
        right.append(chosenTitle, selected, note);
        panes.append(left, right);
        const category = byId.get(draft.ids[0])?.category;
        const filter = librarySelect('groupCategory','平台分类',[['全部','全部分类']]);
        for (const [title,,names] of platformFamilies) {
            const group = el('optgroup');
            group.label = title;
            for (const key of names) group.append(new Option(key,key));
            filter.append(group);
        }
        const region = regionSelect(engines,'groupRegion');
        let suggested = category && category !== '自定义';
        if (suggested) filter.value = category;
        chips.append(filter,region);
        let shown = 32;
        function resetChoices() {
            choices.scrollTop = 0;
            shown = 32;
            renderChoices();
        }
        filter.onchange = region.onchange = () => {
            suggested = false;
            resetChoices();
        };
        query.oninput = () => {
            if (query.value && suggested) filter.value = '全部';
            resetChoices();
        };
        function renderChoices() {
            const rows = [];
            filter.classList.toggle('filtered',filter.value !== '全部');
            region.classList.toggle('filtered',!!region.value);
            for (const engine of engines) {
                if (draft.ids.includes(engine.id) || !matchesEngine(engine, query.value.trim())) continue;
                if (!inCategory(engine,filter.value) || (region.value && !engine.regions?.includes(region.value))) continue;
                if (rows.length === shown) {
                    rows.push(button('显示更多平台','down',() => {
                        shown += 32;
                        renderChoices();
                    },'text'));
                    break;
                }
                const add = button('添加' + engine.name, null, () => {
                    const index = [...choices.children].indexOf(add);
                    draft.ids.push(engine.id);
                    renderMembers();
                    selected.scrollTop = selected.scrollHeight;
                    const options = choices.querySelectorAll('button');
                    (options[index] || options[options.length - 1] || query).focus({ preventScroll: true });
                }, 'line g-option');
                const description = [engine.category,...(engine.tags || []).slice(0,2)].join(' · ');
                add.replaceChildren(logo(engine), caption(engine.name,description), icon('plus'));
                add.title = [engine.name,domain(engine.url),...(engine.tags || [])].join(' · ');
                rows.push(add);
            }
            if (!rows.length) rows.push(el('div', 'muted g-empty', '没有可添加的平台'));
            choices.replaceChildren(...rows);
        }
        function renderMembers() {
            renderChoices();
            count.textContent = '已选平台 · ' + draft.ids.length;
            note.textContent = '每次搜索将打开 ' + draft.ids.length + ' 个标签页';
            selected.replaceChildren();
            draft.ids.forEach((id, index) => {
                const engine = byId.get(id);
                const row = el('div', 'line g-member');
                function move(to) {
                    draft.ids.splice(to, 0, draft.ids.splice(index, 1)[0]);
                    renderMembers();
                    const buttons = selected.children[to].querySelectorAll('button');
                    const action = buttons[to < index ? 0 : 1];
                    (action.disabled ? buttons[to < index ? 1 : 0] : action).focus();
                }
                const remove = button('移除' + engine.name, 'close', () => {
                    draft.ids.splice(index, 1);
                    renderMembers();
                    (selected.children[Math.min(index, draft.ids.length - 1)]?.lastElementChild || query).focus();
                });
                row.append(logo(engine), el('span', 'grow crop', engine.name),
                    ...groupMoves(index, draft.ids.length, move, 'tool g-move'), remove);
                bindGroupSort(row, index, move, selected);
                selected.append(row);
            });
            if (!draft.ids.length) selected.append(el('div', 'muted g-empty', '从可选平台中添加平台'));
        }

        function save() {
            const groups = getGroups();
            const index = groups.findIndex(item => item.id === draft.id);
            if (existing && index < 0) return notify('该搜索组已删除，请返回搜索组列表');
            if (existing && JSON.stringify(groups[index]) !== JSON.stringify(original)) {
                return notify('其他页面已修改这个组，请返回列表重新编辑');
            }
            const validIds = new Set(allEngines().map(engine => engine.id));
            if (draft.ids.some(id => !validIds.has(id))) return notify('平台库已变更，请返回列表重新编辑');
            if (!draft.name.trim()) { name.focus(); return notify('请填写搜索组名称'); }
            if (groups.some(item => item.id !== draft.id && item.name === draft.name.trim())) {
                name.focus();
                return notify('该名称已被其他搜索组使用');
            }
            if (!draft.ids.length) { query.focus(); return notify('请至少选择一个平台'); }
            const result = { ...draft, name: draft.name.trim() };
            if (index >= 0) groups[index] = result;
            else groups.push(result);
            saveGroups(groups);
            onLeave(null);
            if (from === '搜索组') groupSaved(result);
            else {
                goBack();
                notify('已保存「'+result.name+'」');
            }
        }
        const footer = el('div', 'line g-footer');
        footer.append(el('span', 'grow muted', preset ? '仅修改你的副本' : ''),
            button('取消', null, () => { onLeave(null); goBack(); }, 'btn'),
            button('保存搜索组', null, save, 'btn primary'));
        section.replaceChildren(back, head, icons, visible, panes, footer);
        section.scrollTop = 0;
        renderMembers();
        if (!existing && !draft.name) name.focus();
    }
