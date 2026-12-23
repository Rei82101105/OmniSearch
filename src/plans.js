    function removePlan(plan) {
        confirmAction('删除个人方案「'+plan.name+'」？已经应用的搜索组和常用引擎会保留。','确认删除',async () => {
            const plans = read('plans',[]);
            if (!sameSetting(plans.find(p => p.id === plan.id),plan)) return notify('方案已变更，请重新打开');
            write('plans',plans.filter(p => p.id !== plan.id));
            if (await flushSettings()) {
                showPage('presets',{plans:true,mine:plans.length > 1});
                notify('已删除个人方案');
            }
        });
    }

    function planEditor(source,copy,category,domains,byId,back,fromCurrent) {
        const editing = source?.groups && !copy;
        const engines = allEngines();
        const platforms = new Map(engines.map(e => [e.id,e]));
        const current = getGroups();
        const snapshot = ({name,icon,ids}) => ({name,icon:icon || 'layers',ids:[...ids]});
        const draft = {
            id:editing ? source.id : 'plan_'+crypto.getRandomValues(new Uint32Array(3)).join('_'),
            name:source?.name || '', icon:source?.icon || 'layers',
            category:source?.category || (category === '全部' ? '个人' : category),
            ids:[...(source?.ids || [])],
            groups:(source?.groups || source?.presets.map(id => byId.get(id)) || []).map(snapshot)
        };
        if (source && !editing) {
            const taken = read('plans',[]);
            for (let i=1; ; i++) {
                const suffix = i === 1 ? ' · 副本' : ' · 副本 '+i;
                draft.name = source.name.slice(0,30-suffix.length)+suffix;
                if (!taken.some(p => p.name === draft.name)) break;
            }
        }
        const initial = structuredClone(draft);
        const leave = () => sameSetting(initial,draft) || window.confirm('放弃尚未保存的方案修改？');
        const root = el('div','plan-editor');
        const header = el('div','line plan-head');
        const label = editing ? '编辑方案' : source ? '定制方案' : '新建方案';
        header.append(button('返回整套方案','arrowLeft',back),el('h2','grow',label));
        const info = el('div','plan-info');
        function field(label,key,max,placeholder) {
            const wrap = el('div','plan-field');
            const input = el('input','field');
            input.setAttribute('aria-label',label);
            input.placeholder = placeholder;
            input.maxLength = max;
            input.value = draft[key];
            input.oninput = () => { draft[key] = input.value; error.textContent = ''; };
            const title = el('label','',label);
            if (key === 'category') title.append(el('span','muted',' · 可直接输入'));
            input.id = 'plan-'+key;
            title.htmlFor = input.id;
            wrap.append(title,input);
            info.append(wrap);
            return input;
        }
        const name = field('方案名称','name',30,'例如 论文开题');
        const area = field('所属领域','category',16,'选择或输入新领域');
        const picker = filterPanel(area.parentNode,'planDomain','选择领域','tag',panel => {
            const options = [...new Set(['个人',...domains])];
            for (const value of options) {
                const btn = button(value,null,() => {
                    draft.category = area.value = value;
                    error.textContent = '';
                    closeFilter(true);
                },'category-choice');
                btn.setAttribute('aria-pressed',String(value === area.value));
                panel.append(btn);
            }
        });
        picker.replaceChildren(icon('down'));
        area.onfocus = () => area.select();
        const badge = el('div','plan-field plan-icon');
        const glyph = filterPanel(badge,'planIcon','更换方案图标',draft.icon,panel => {
            for (const [key,title] of Object.entries(groupIcons)) {
                const item = button(title,key,() => {
                    draft.icon = key;
                    glyph.replaceChildren(icon(key),icon('down'));
                    closeFilter(true);
                });
                item.setAttribute('aria-pressed',String(key === draft.icon));
                panel.append(item);
            }
        });
        glyph.replaceChildren(icon(draft.icon),icon('down'));
        info.prepend(badge);

        const panes = el('div','plan-panes');
        const library = el('div','plan-pane');
        const selection = el('div','plan-pane');
        const {box,input} = findBox('搜索组名或平台','planSearch');
        const search = el('div','line plan-search');
        const choicesFor = (families,label) => [['全部',label],...families.flatMap(f => f[2].map(c => [c,c]))];
        const groupFilter = librarySelect('planGroupFilter','筛选预设领域',choicesFor(presetFamilies,'全部领域'));
        const engineFilter = librarySelect('planEngineFilter','筛选推荐引擎分类',choicesFor(platformFamilies,'全部分类'));
        search.append(box,groupFilter,engineFilter);
        const suggested = source?.category || category;
        const presets = [...groupPresets].sort((a,b) => Number(b.category === suggested)-Number(a.category === suggested));
        const choices = el('div','plan-options');
        const list = el('div','plan-selected');
        const count = el('strong','grow');
        const row = el('div','line plan-count');
        const create = button('新建组','plus',() => editMember(-1),'text');
        row.append(count,create);
        const hint = el('small','');
        const queries = new Map();
        let tab = '预设组', lastGroup = tab, limit = 30;
        const isEngine = () => tab === '推荐引擎';
        const modes = filters(['编辑搜索组','推荐引擎'],value => {
            switchTab(value === '推荐引擎' ? value : lastGroup);
        },'subtabs plan-modes');
        const counters = [...modes.children].map((btn,i) => {
            const total = el('span','preset-count');
            btn.prepend(icon(i ? 'pin' : 'layers'));
            btn.append(total);
            return total;
        });
        const tabs = filters(['预设组','我的组'],switchTab,'subtabs');
        const sourceHead = el('div','line plan-source');
        const sourceTitle = el('strong','grow');
        sourceHead.append(sourceTitle,tabs);
        const modeRow = el('div','line plan-mode-row');
        modeRow.append(modes,el('div','grow'));
        const reset = button('清空筛选','reset',() => {
            input.value = '';
            (isEngine() ? engineFilter : groupFilter).value = '全部';
            input.oninput();
            input.focus();
        },'text');
        library.append(sourceHead,search,choices);
        selection.append(row,list,hint);
        panes.append(library,selection);
        const footer = el('div','line plan-footer');
        const status = el('span','grow muted');
        const error = el('div','error');
        error.setAttribute('role','alert');
        const saveBtn = button('保存方案',null,save,'btn primary');
        footer.append(status,button('取消',null,back,'btn'),saveBtn);
        root.append(header,info,modeRow,panes,error,footer);

        // 组和引擎仅用增删、替换和排序，保留数组即可。文本字段沿用浏览器的撤销。
        const undo = [], redo = [];
        const undoBtn = button('撤销方案修改','history',() => restore(undo,redo));
        const redoBtn = button('重做方案修改','history',() => restore(redo,undo),'tool g-redo');
        modeRow.append(undoBtn,redoBtn);
        function state() {
            return {ids:[...draft.ids],groups:[...draft.groups],tab};
        }
        function checkpoint() {
            undo.push(state());
            if (undo.length > 50) undo.shift();
            redo.length = 0;
        }
        function restore(from,to) {
            if (!from.length) return;
            to.push(state());
            const saved = from.pop();
            draft.ids = saved.ids;
            draft.groups = saved.groups;
            switchTab(saved.tab);
        }
        function mount() {
            section.replaceChildren(root);
            feedback.hidden = true;
            section.scrollTop = 0;
            onLeave(leave);
            render();
        }
        // 子编辑器仅提交给本地草稿，保留父面板的筛选和排序。
        function editMember(index) {
            const group = index < 0 ? makeGroup() : {...makeGroup(),...draft.groups[index]};
            const top = list.scrollTop, left = choices.scrollTop;
            function resume() {
                mount();
                list.scrollTop = top;
                choices.scrollTop = left;
            }
            editGroup(group,resume,'方案编辑',{leave,save(result) {
                if (draft.groups.some((g,i) => i !== index && g.name === result.name)) {
                    return notify('方案里已有同名组，请换个名称');
                }
                checkpoint();
                draft.groups[index < 0 ? draft.groups.length : index] = snapshot(result);
                resume();
                if (index < 0) list.scrollTop = list.scrollHeight;
            }});
        }
        function switchTab(value) {
            if (value === tab) return render();
            queries.set(tab,{query:input.value,top:choices.scrollTop,limit});
            const engineBefore = isEngine();
            tab = value;
            if (!isEngine()) lastGroup = tab;
            const previous = queries.get(tab);
            input.value = previous?.query || '';
            input.placeholder = isEngine() ? '搜索平台、标签或地区' : '搜索组名或平台';
            input.setAttribute('aria-label',input.placeholder);
            limit = previous?.limit || 30;
            render();
            choices.scrollTop = previous?.top || 0;
            if (engineBefore !== isEngine()) list.scrollTop = 0;
        }
        input.oninput = groupFilter.onchange = engineFilter.onchange = () => {
            choices.scrollTop = 0;
            limit = 30;
            renderOptions();
        };
        const members = g => g.ids.map(id => platforms.get(id)?.name || id).join(' · ');
        function renderOptions() {
            groupFilter.hidden = tab !== '预设组';
            engineFilter.hidden = !isEngine();
            const items = isEngine() ? engines : tab === '我的组' ? current : presets;
            const query = input.value.trim();
            const tokens = query.normalize('NFKC').toLowerCase().split(/\s+/);
            const rows = [];
            for (const item of items) {
                if (isEngine() && !inCategory(item,engineFilter.value)) continue;
                if (tab === '预设组' && groupFilter.value !== '全部' && item.category !== groupFilter.value) continue;
                if (query && (isEngine() ? !matchesEngine(item,query) :
                    !tokens.every(t => (item.name+' '+(item.category || '')).normalize('NFKC').toLowerCase().includes(t) ||
                        item.ids.some(id => matchesEngine(platforms.get(id),t))))) continue;
                if (rows.length === limit) {
                    rows.push(button('加载更多','down',() => { limit += 30; renderOptions(); },'text'));
                    break;
                }
                const at = isEngine() ? draft.ids.indexOf(item.id) : draft.groups.findIndex(g => g.name === item.name);
                const used = at >= 0;
                const add = button((used ? '定位' : '添加')+item.name,null,() => {
                    if (used) {
                        list.children[at].focus({preventScroll:true});
                        list.children[at].scrollIntoView({block:'nearest'});
                        return;
                    }
                    checkpoint();
                    if (isEngine()) draft.ids.push(item.id);
                    else draft.groups.push(snapshot(item));
                    const index = [...choices.children].indexOf(add);
                    render();
                    list.scrollTop = list.scrollHeight;
                    choices.children[index]?.focus({preventScroll:true});
                },'line g-option');
                const note = isEngine() ? domain(item.url) : members(item);
                add.replaceChildren(isEngine() ? logo(item) : icon(item.icon || 'layers'),
                    caption(item.name,note),icon(used ? 'check' : 'plus'));
                add.title = used ? '定位到方案中的「'+item.name+'」' : item.name+' · '+note;
                if (used) add.classList.add('included');
                rows.push(add);
            }
            if (!rows.length) {
                const empty = el('div','empty');
                if (!current.length && tab === '我的组') {
                    empty.append('还没有自己的搜索组',button('浏览预设组',null,() => switchTab('预设组'),'text'));
                } else empty.append('没有匹配项',reset);
                rows.push(empty);
            }
            choices.replaceChildren(...rows);
        }
        let useCurrent;
        function render() {
            undoBtn.disabled = !undo.length;
            redoBtn.disabled = !redo.length;
            if (useCurrent) useCurrent.hidden = !!(draft.groups.length || draft.ids.length);
            modes.children[0].setAttribute('aria-pressed',String(!isEngine()));
            modes.children[1].setAttribute('aria-pressed',String(isEngine()));
            counters[0].textContent = draft.groups.length;
            counters[1].textContent = draft.ids.length;
            tabs.hidden = isEngine();
            sourceTitle.textContent = isEngine() ? '可选平台' : '添加搜索组';
            for (const btn of tabs.children) btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-label') === tab));
            error.textContent = '';
            renderOptions();
            const items = isEngine() ? draft.ids : draft.groups;
            count.textContent = isEngine() ? '已选推荐引擎' : '已选搜索组';
            create.hidden = isEngine();
            hint.textContent = isEngine() ? '应用时勾选的引擎才会加入侧栏。' : '拖动整行排序，点「编辑」调整组内平台。';
            hint.hidden = !items.length;
            status.textContent = '保存到「我的方案」，应用后才会生效';
            const rows = items.map((item,i) => {
                const row = el('div','line plan-item');
                row.tabIndex = -1;
                const data = isEngine() ? platforms.get(item) : item;
                const detail = isEngine() ? domain(data.url) : members(item);
                const text = caption(data.name,detail);
                text.title = data.name+' · '+detail;
                row.append(isEngine() ? logo(data) : icon(data.icon),text);
                function move(to) {
                    checkpoint();
                    items.splice(to,0,...items.splice(i,1));
                    render();
                    list.children[to].focus({preventScroll:true});
                    list.children[to].scrollIntoView({block:'nearest'});
                }
                row.append(...groupMoves(i,items.length,move,'tool g-move'));
                if (!isEngine()) {
                    const edit = button('编辑',null,() => editMember(i),'text');
                    edit.setAttribute('aria-label','编辑'+item.name);
                    row.append(edit);
                }
                row.append(button('移除'+data.name,'close',() => {
                    checkpoint();
                    items.splice(i,1);
                    render();
                    (items.length ? list.children[Math.min(i,items.length-1)] : input).focus({preventScroll:true});
                }));
                bindGroupSort(row,i,move,list);
                return row;
            });
            if (!rows.length) {
                const empty = el('div','plan-placeholder');
                empty.append(icon(isEngine() ? 'pin' : 'layers'),
                    el('strong','',isEngine() ? '还没有推荐引擎' : '添加第一个搜索组'),
                    el('small','',isEngine() ? '点平台旁的加号添加，也可以留空' : '点加号添加搜索组，或自己新建'));
                rows.push(empty);
            }
            list.replaceChildren(...rows);
        }
        if (!source) {
            useCurrent = button('导入当前配置','download',() => {
                checkpoint();
                draft.groups = current.map(snapshot);
                draft.ids = visibleEngines().map(e => e.id);
                render();
            },'btn');
            useCurrent.title = '将当前搜索组和常用引擎作为起点';
            header.append(useCurrent);
        }
        async function save() {
            const plans = read('plans',[]);
            const title = draft.name.trim(), domainName = draft.category.trim();
            if (!title) { name.focus(); return error.textContent = '请填写方案名称'; }
            if (!domainName || domainName === '全部') {
                area.focus();
                return error.textContent = '请填写领域名称，「全部」用于筛选';
            }
            if (plans.some(p => p.id !== draft.id && p.name === title) || bundles.some(p => p.name === title)) {
                name.focus();
                return error.textContent = '已有同名方案，请换个名称';
            }
            if (!draft.groups.length && !draft.ids.length) return error.textContent = '请添加搜索组或推荐引擎';
            const index = plans.findIndex(p => p.id === draft.id);
            if (editing && !sameSetting(plans[index],source)) return error.textContent = '方案已在其他页面修改或删除，请返回后重新打开';
            plans[index < 0 ? plans.length : index] = draft;
            try {
                write('plans',checkedPlans(plans,new Set(allEngines().map(e => e.id))));
            } catch { return error.textContent = '请检查重名搜索组或已删除的平台'; }
            saveBtn.disabled = true;
            if (!await flushSettings()) {
                saveBtn.disabled = false;
                return error.textContent = '保存失败，草稿仍在，请重试';
            }
            if (!root.isConnected) return;
            onLeave(null);
            showPage('presets',{plans:true,mine:true,selected:draft.id});
            notify('已保存「'+title+'」，应用后生效');
        }
        mount();
        if (fromCurrent) useCurrent.click();
        name.focus();
        name.select();
    }
