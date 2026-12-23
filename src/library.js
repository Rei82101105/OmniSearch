    function libraryPage() {
        pageHead('平台库',button('自定义平台','plus',() => editEngine(),'btn primary'));
        const {box,input} = findBox('搜索平台名称、拼音或域名','platformSearch');
        const engines = allEngines();
        const categories = ['全部','自定义',...new Set(engines.filter(e => e.builtin).map(e => e.category))];
        let category = '全部';
        const tabs = filters(categories, name => {
            category = name;
            draw();
        });
        const table = el('div','library-table');
        section.append(box,tabs,table);
        input.oninput = draw;
        function draw() {
            const groups = getGroups();
            const favorites = new Set(visibleEngines().map(e => e.id));
            const items = engines.filter(e => (category === '全部' || category === e.category) && matchesEngine(e,input.value));
            const labels = el('div','platform columns');
            labels.append(el('span','','平台 · '+items.length),el('span','','常用引擎'),el('span','','所属搜索组'));
            table.replaceChildren(labels);
            if (!items.length) table.append(el('p','empty','未找到平台，可在右上角添加自定义平台'));
            for (const engine of items) {
                const row = el('div','platform');
                row.dataset.platform = engine.id;
                const info = el('div','line');
                const name = caption(engine.name,domain(engine.url));
                info.append(logo(engine),name);
                info.title = engine.url;
                const star = starButton(engine,favorites.has(engine.id),draw,favorites.size);
                const chips = el('div','tags');
                for (const group of groups.filter(g => g.ids.includes(engine.id))) {
                    chips.append(button(group.name,null,() => openEditor(group),'chip crop'));
                }
                if (!chips.children.length) chips.append(el('span','muted','—'));
                const actions = el('div','line platform-actions');
                const join = button('加入组',null,() => chooseGroup(row,join,engine,draw),'text');
                join.append(icon('down'));
                if (!engine.builtin) {
                    actions.append(button('编辑','edit',() => editEngine(engine)),
                        button('删除','trash',() => removeEngine(engine)));
                }
                actions.append(join);
                row.append(info,star,chips,actions);
                table.append(row);
            }
        }
        draw();
    }

    function chooseGroup(row,trigger,engine,done) {
        const old = section.querySelector('.join-menu');
        if (old) {
            old.remove();
            if (row === old.ownerRow) return;
        }
        const menu = el('div','surface join-menu');
        menu.ownerRow = row;
        menu.append(el('strong','crop','将'+engine.name+'加入…'));
        for (const group of getGroups()) {
            const added = group.ids.includes(engine.id);
            const btn = button(group.name, added ? 'check' : group.icon, () => {
                const groups = getGroups();
                const current = groups.find(g => g.id === group.id);
                if (!current) return done();
                if (!current.ids.includes(engine.id)) current.ids.push(engine.id);
                saveGroups(groups);
                done();
                notify('已加入「'+group.name+'」');
            },'join-item');
            btn.disabled = added;
            menu.append(btn);
        }
        menu.append(button('新建搜索组','plus',() => openEditor({...makeGroup(),ids:[engine.id]}),'join-item text'));
        menu.onfocusout = e => {
            if (!menu.contains(e.relatedTarget) && e.relatedTarget !== trigger) menu.remove();
        };
        menu.onkeydown = e => {
            if (e.key === 'Escape') {
                e.preventDefault();
                menu.remove();
                trigger.focus();
            }
        };
        row.append(menu);
        const area = section.getBoundingClientRect();
        const bounds = row.getBoundingClientRect();
        if (area.bottom - bounds.bottom < menu.offsetHeight && bounds.top - area.top > area.bottom - bounds.bottom) {
            menu.classList.add('above');
        }
        menu.querySelector('button:enabled').focus({preventScroll:true});
        menu.scrollIntoView({block:'nearest'});
    }

    function removeEngine(engine) {
        const groups = getGroups().filter(g => g.ids.includes(engine.id));
        if (groups.some(g => g.ids.length === 1)) return notify('请先为仅含该平台的搜索组添加成员，或删除该组');
        const favorites = visibleEngines();
        if (favorites.length === 1 && favorites[0].id === engine.id) return notify('请先添加其他常用引擎');
        confirmAction('删除「'+engine.name+'」并从 '+groups.length+' 个搜索组移除？','删除',() => {
            write('engines',read('engines',[]).filter(e => e.id !== engine.id));
            for (const key of ['order','hidden']) {
                if (read(key,null)) write(key,readIds(key).filter(id => id !== engine.id));
            }
            saveGroups(getGroups().map(g => ({...g,ids:g.ids.filter(id => id !== engine.id)})));
            showPage('library');
            notify('已删除自定义平台');
        });
    }

    function openEditor(group) {
        if (showPage('groups')) editGroup(group);
    }
