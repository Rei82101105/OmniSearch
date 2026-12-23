    function regionSelect(engines,id) {
        const regions = [...new Set(engines.flatMap(e => e.regions || []))];
        const common = ['全球','中国大陆','中国香港','中国台湾','日本','韩国','美国','英国'];
        const rank = region => common.includes(region) ? common.indexOf(region) : common.length;
        regions.sort((a,b) => rank(a)-rank(b) || a.localeCompare(b,'zh-CN'));
        return librarySelect(id,'国家和地区',[['','全部地区'],...regions.map(key => [key,key])]);
    }

    function librarySelect(id,label,pairs) {
        const node = el('select','library-select');
        node.id = id;
        node.setAttribute('aria-label',label);
        for (const [key,text] of pairs) node.add(new Option(text,key));
        return node;
    }

    function libraryPage(initialCategory = '全部') {
        const engines = allEngines();
        const head = pageHead('平台库',button('自定义平台','plus',() => editEngine(),'btn primary'));
        const total = el('span','library-total',String(engines.length));
        head.querySelector('h2').append(total);
        const {box,input} = findBox('搜索平台、标签、拼音或域名','platformSearch');
        const categories = [...new Set(engines.filter(e => e.builtin).map(e => e.category))];
        const region = regionSelect(engines,'platformRegion');
        const status = librarySelect('platformStatus','使用状态',[
            ['','全部状态'],['favorite','已设常用'],['group','已加入组'],['unused','未使用']
        ]);
        region.onchange = status.onchange = resetPage;
        const tools = el('div','library-tools');
        tools.append(box,region,status);

        const primary = ['全部','购物','视频','社区','开发','学术','自定义'];
        const category = librarySelect('platformCategory','所有分类',[
            ['全部','更多分类'], ...categories.filter(name => !primary.includes(name)).map(key => [key,key])
        ]);
        let active = '全部';
        const tabs = filters(primary,choose,'filters library-tabs');
        const filtersBar = el('div','line library-categories');
        filtersBar.append(tabs,category);
        category.onchange = () => choose(category.value);
        function choose(name) {
            active = name;
            for (const tab of tabs.children) tab.setAttribute('aria-pressed',String(tab.textContent === name));
            category.value = primary.includes(name) ? '全部' : name;
            category.classList.toggle('filtered',category.value !== '全部');
            tags.clear();
            resetPage();
        }
        const tags = new Set();
        const facets = el('div','line library-facets');
        const reset = button('清空筛选','reset',() => {
            input.value = region.value = status.value = '';
            choose('全部');
            input.focus();
        },'text');
        reset.id = 'platformReset';
        const table = el('div','library-table');
        const list = el('div','library-list');
        const footer = el('div','line library-footer');
        const count = el('span','muted grow');
        count.setAttribute('aria-live','polite');
        const prev = button('上一页','up',() => changePage(-1));
        const next = button('下一页','down',() => changePage(1));
        const number = el('span','muted');
        footer.append(count,prev,number,next);
        const layout = el('div','library-layout');
        layout.append(tools,filtersBar,facets,table,footer);
        table.append(list);
        section.append(layout);
        const size = 32;
        let page = 0;
        function changePage(delta) {
            page += delta;
            draw();
            table.scrollTop = 0;
        }
        function resetPage() {
            page = 0;
            for (const item of [region,status]) item.classList.toggle('filtered',!!item.value);
            changePage(0);
        }
        input.oninput = resetPage;
        function tagButton(name,selected = false) {
            const btn = button(name,null,() => {
                if (tags.has(name)) tags.delete(name);
                else tags.add(name);
                resetPage();
            },'topic');
            btn.dataset.tag = name;
            btn.setAttribute('aria-label',(selected ? '移除标签' : '筛选标签')+name);
            btn.setAttribute('aria-pressed',String(selected));
            if (selected) btn.append(icon('close'));
            return btn;
        }
        function draw() {
            const groups = getGroups();
            const favorites = new Set(visibleEngines().map(e => e.id));
            const membership = new Map();
            for (const group of groups) for (const id of group.ids) {
                if (!membership.has(id)) membership.set(id,[]);
                membership.get(id).push(group);
            }
            const selected = [...tags];
            const items = engines.filter(e => {
                if (!inCategory(e,active) || (region.value && !e.regions?.includes(region.value))) return false;
                if (status.value === 'favorite' && !favorites.has(e.id)) return false;
                if (status.value === 'group' && !membership.has(e.id)) return false;
                if (status.value === 'unused' && (membership.has(e.id) || favorites.has(e.id))) return false;
                return selected.every(tag => e.tags?.includes(tag)) && matchesEngine(e,input.value);
            });
            const usage = new Map();
            for (const e of items) for (const tag of e.tags || []) {
                if (tag !== active && !tags.has(tag)) usage.set(tag,(usage.get(tag) || 0)+1);
            }
            const popular = [...usage].filter(([,n]) => n > 1 && n < items.length)
                .sort((a,b) => b[1]-a[1]).slice(0,6);
            const sub = el('div','line library-topics grow');
            sub.append(...selected.map(tag => tagButton(tag,true)),...popular.map(([tag]) => tagButton(tag)));
            facets.replaceChildren(el('span','muted','标签'),sub,reset);
            reset.hidden = !(selected.length || input.value || active !== '全部' || region.value || status.value);
            if (!sub.childElementCount) facets.replaceChildren(el('span','muted grow',items.length ? '点击平台标签可继续筛选' : ''),reset);
            const pages = Math.ceil(items.length/size);
            page = Math.max(0,Math.min(page,pages-1));
            count.textContent = '共 '+items.length+' 个平台';
            prev.disabled = page === 0;
            next.disabled = page >= pages-1;
            number.textContent = (page+1)+' / '+pages;
            number.hidden = prev.hidden = next.hidden = pages < 2;
            const rows = [];
            if (!items.length) rows.push(el('p','empty','没有匹配的平台，试试清空筛选或添加自定义平台'));
            for (const engine of items.slice(page*size,(page+1)*size)) {
                const row = el('div','platform');
                row.dataset.platform = engine.id;
                const info = el('div','line platform-info');
                info.append(logo(engine),caption(engine.name,domain(engine.url)));
                info.title = engine.url;
                const meta = el('div','platform-meta');
                meta.append(el('span','muted crop',[engine.category,...(engine.regions || [])].join(' · ')));
                const topics = el('div','line platform-topics');
                for (const tag of engine.tags || []) topics.append(tagButton(tag,tags.has(tag)));
                meta.append(topics);
                const chips = el('div','tags');
                for (const group of membership.get(engine.id) || []) {
                    chips.append(button(group.name,null,() => openEditor(group),'chip crop'));
                }
                const actions = el('div','line platform-actions');
                const join = button('加入组',null,() => chooseGroup(row,join,engine,draw),'text');
                join.append(icon('down'));
                if (!engine.builtin) {
                    actions.append(button('编辑','edit',() => editEngine(engine)),
                        button('删除','trash',() => removeEngine(engine)));
                }
                actions.append(starButton(engine,favorites.has(engine.id),draw,favorites.size),join);
                row.append(info,meta,chips,actions);
                rows.push(row);
            }
            list.replaceChildren(...rows);
        }
        choose(initialCategory);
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
        const area = row.closest('.library-table').getBoundingClientRect();
        const bounds = row.getBoundingClientRect();
        const above = bounds.top - area.top > area.bottom - bounds.bottom;
        menu.style.maxHeight = Math.max(80,Math.min(230,Math.max(bounds.top-area.top,area.bottom-bounds.bottom)))+'px';
        if (area.bottom - bounds.bottom < menu.offsetHeight && above) {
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
