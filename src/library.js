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

    function libraryPage(initialCategory = '全部', saved = {}) {
        const engines = allEngines();
        const head = pageHead('平台库',button('自定义平台','plus',() => editEngine(),'btn primary'));
        const total = el('span','library-total',String(engines.length));
        head.querySelector('h2').append(total);
        const {box,input} = findBox('搜索平台、标签、拼音或域名','platformSearch');
        const region = regionSelect(engines,'platformRegion');
        const status = librarySelect('platformStatus','使用状态',[
            ['','全部状态'],['favorite','已设常用'],['group','已加入组'],['unused','未使用']
        ]);
        input.value = saved.query || '';
        region.value = saved.region || '';
        status.value = saved.status || '';
        region.onchange = status.onchange = resetPage;
        const tools = el('div','library-tools');
        tools.append(box,region,status);

        let active = initialCategory;
        const tags = new Set(saved.tags);
        const {bar,update} = categoryBar(platformFamilies,['购物','学术','开发','视频','社区','自定义'],
            '全部分类','platformCategory',choose);
        function choose(name) {
            active = name;
            tags.clear();
            resetPage();
        }
        const facets = el('div','line library-facets');
        const reset = button('清空筛选','reset',() => {
            input.value = region.value = status.value = '';
            choose('全部');
            input.focus();
        },'text');
        reset.id = 'platformReset';
        const tagPicker = filterPanel(bar,'tagFilter','筛选标签','tag',openTags);
        bar.append(reset);
        const table = el('div','library-table');
        const list = el('div','library-list');
        const footer = el('div','line library-footer');
        const count = el('span','muted grow');
        count.setAttribute('aria-live','polite');
        const prev = button('上一页','up',() => changePage(-1));
        const next = button('下一页','down',() => changePage(1));
        const number = librarySelect('platformPage','跳转到页',[]);
        number.onchange = () => changePage(Number(number.value)-page);
        footer.append(count,prev,number,next);
        const layout = el('div','library-layout');
        layout.append(tools,bar,facets,table,footer);
        table.append(list);
        section.append(layout);
        const size = 32;
        let page = saved.page || 0, ranked = [];
        function edit(group) {
            const state = {query:input.value,region:region.value,status:status.value,
                tags:[...tags],page,top:table.scrollTop};
            openEditor(group,() => showPage('library',active,state));
        }
        function changePage(delta) {
            page += delta;
            draw();
            table.scrollTop = 0;
        }
        function resetPage() {
            page = 0;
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
        function openTags(panel) {
            const {box,input:query} = findBox('在当前结果中查找标签','tagSearch');
            const head = el('div','line picker-head');
            const done = button('完成',null,() => closeFilter(true),'btn soft');
            const summary = el('div','line');
            const options = el('div','tag-options');
            head.append(box,done);
            panel.replaceChildren(head,summary,options);
            function render() {
                const term = query.value.normalize('NFKC').trim().toLowerCase();
                const choices = ranked.filter(([tag]) => tag.normalize('NFKC').toLowerCase().includes(term));
                summary.replaceChildren(el('small','grow',count.textContent+' · 已选 '+tags.size+' 个标签'));
                if (tags.size) summary.append(button('清空标签',null,() => {
                    tags.clear();
                    resetPage();
                    query.focus();
                    render();
                },'text'));
                options.replaceChildren();
                function option(name,n) {
                    const selected = tags.has(name);
                    const item = button(name,selected ? 'check' : null,() => {
                        if (selected) tags.delete(name);
                        else tags.add(name);
                        query.value = '';
                        query.focus();
                        resetPage();
                        render();
                    },'tag-option');
                    item.dataset.tag = name;
                    item.setAttribute('aria-pressed',String(selected));
                    if (!selected) item.append(el('small','',String(n)));
                    options.append(item);
                }
                tags.forEach(tag => option(tag));
                let offset = 0;
                const more = button('更多标签','down',append,'text');
                function append() {
                    more.remove();
                    for (const [name,n] of choices.slice(offset,offset+48)) option(name,n);
                    offset += 48;
                    if (offset < choices.length) options.append(more);
                }
                append();
                if (!choices.length) options.append(el('div','empty',term ? '没有匹配的标签' : '暂无其他标签'));
                options.scrollTop = 0;
            }
            query.oninput = render;
            render();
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
            const totals = new Map();
            const items = engines.filter(e => {
                if (region.value && !e.regions?.includes(region.value)) return false;
                if (status.value === 'favorite' && !favorites.has(e.id)) return false;
                if (status.value === 'group' && !membership.has(e.id)) return false;
                if (status.value === 'unused' && (membership.has(e.id) || favorites.has(e.id))) return false;
                if (!matchesEngine(e,input.value)) return false;
                // 切换分类会清空标签。按其余生效条件统计，跨分类的平台只计一次。
                for (const key of new Set(['全部',e.category,...(e.tags || [])])) {
                    totals.set(key,(totals.get(key) || 0)+1);
                }
                return inCategory(e,active) && selected.every(tag => e.tags?.includes(tag));
            });
            update(active,totals);
            for (const item of [region,status]) item.classList.toggle('filtered',!!item.value);
            const usage = new Map();
            for (const e of items) for (const tag of e.tags || []) {
                if (tag !== active && !tags.has(tag)) usage.set(tag,(usage.get(tag) || 0)+1);
            }
            ranked = [...usage].sort((a,b) => b[1]-a[1]);
            tagPicker.querySelector('span').textContent = tags.size ? '标签 · '+tags.size : '筛选标签';
            tagPicker.classList.toggle('filtered',!!tags.size);
            reset.hidden = !(selected.length || input.value || active !== '全部' || region.value || status.value);
            facets.hidden = !tags.size;
            facets.replaceChildren(...selected.map(tag => tagButton(tag,true)));
            const pages = Math.ceil(items.length/size);
            page = Math.max(0,Math.min(page,pages-1));
            count.textContent = '共 '+items.length+' 个平台';
            prev.disabled = page === 0;
            next.disabled = page >= pages-1;
            if (number.length !== pages) {
                number.replaceChildren();
                for (let n = 0; n < pages; n++) number.add(new Option((n+1)+' / '+pages,n));
            }
            number.value = String(page);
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
                const labels = [...(engine.tags || [])].sort((a,b) => Number(tags.has(b))-Number(tags.has(a)));
                const extra = button('+'+(labels.length-3),null,() => {
                    extra.remove();
                    for (const tag of labels.slice(3)) topics.append(tagButton(tag,tags.has(tag)));
                },'topic extra-tags');
                extra.title = labels.slice(3).join('、');
                for (const tag of labels.slice(0,3)) topics.append(tagButton(tag,tags.has(tag)));
                if (labels.length > 3) topics.append(extra);
                meta.append(topics);
                const chips = el('div','tags');
                for (const group of membership.get(engine.id) || []) {
                    chips.append(button(group.name,null,() => edit(group),'chip crop'));
                }
                const actions = el('div','line platform-actions');
                const join = button('加入组',null,() => chooseGroup(row,join,engine,draw,edit),'text');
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
        draw();
        table.scrollTop = saved.top || 0;
    }

    function chooseGroup(row,trigger,engine,done,edit) {
        const old = section.querySelector('.join-menu');
        if (old) {
            old.remove();
            if (row === old.ownerRow) return;
        }
        const menu = el('div','surface join-menu');
        menu.ownerRow = row;
        menu.append(el('strong','crop','将'+engine.name+'加入…'));
        const available = getGroups();
        const results = el('div','join-results');
        if (available.length > 5) {
            const {box,input} = findBox('搜索已有组','joinSearch');
            input.oninput = () => {
                let shown = 0;
                for (const item of results.children) {
                    item.hidden = !item.textContent.toLowerCase().includes(input.value.trim().toLowerCase());
                    if (!item.hidden) shown++;
                }
                results.hidden = !shown;
            };
            menu.append(box);
        }
        menu.append(results);
        for (const group of available) {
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
            results.append(btn);
        }
        menu.append(button('新建搜索组','plus',() => edit({...makeGroup(),ids:[engine.id]}),'join-item text'));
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
        menu.querySelector('input,button:enabled').focus({preventScroll:true});
        menu.scrollIntoView({block:'nearest'});
    }

    function removeEngine(engine) {
        const used = read('plans',[]).find(p => p.ids.includes(engine.id) || p.groups.some(g => g.ids.includes(engine.id)));
        if (used) return notify('请先从个人方案「'+used.name+'」移除这个平台');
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

    function openEditor(group,back) {
        const from = pages[section.dataset.page][0];
        if (showPage('groups')) editGroup(group,back,from);
    }
