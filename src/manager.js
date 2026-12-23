    const header = el('header','line');
    const heading = brand();
    heading.append(el('span','manager-label','管理中心'));
    heading.append(el('span','manager-version','v' + chrome.runtime.getManifest().version));
    header.append(heading);
    if (overlay || !isManager || window === top) header.append(button('关闭设置','close',requestClose));
    const nav = el('nav');
    nav.setAttribute('aria-label','管理中心导航');
    const section = el('section');
    dialog.append(header,nav,section);
    const pages = {
        favorites:['常用引擎','star',favoritesPage],
        groups:['搜索组','layers',groupsPage],
        library:['平台库','grid',libraryPage],
        presets:['预设中心','compass',presetsPage],
        preferences:['外观与交互','settings',preferencePage],
        keys:['快捷键','keyboard',keysPage],
        data:['数据与备份','database',dataPage]
    };

    let leaveCheck = null;
    const resumeQuick = overlay ? globalThis.omniSuspend?.() : null;
    let previewGroup;
    function openGroupPreview(id) {
        dialog.close();
        if (resumeQuick) previewGroup = id;
        else openQuick(id);
    }
    // 输入名称、录制快捷键时，不把按键继续传给网页的快捷键处理器。
    if (overlay) {
        for (const type of ['keydown','keyup','keypress']) {
            dialog.addEventListener(type, event => event.stopPropagation());
        }
    }
    function refreshManager(changed) {
        if (!dialog.open || leaveCheck || section.querySelector('form')) return;
        if (section.dataset.page === 'preferences' ||
            changed.some(key => !['collapsed','position'].includes(key))) showPage(section.dataset.page);
    }
    function onLeave(check) { leaveCheck = check; }
    function canLeave() {
        if (leaveCheck && !leaveCheck()) return false;
        leaveCheck = null;
        return true;
    }
    function requestClose() {
        if (!canLeave()) return;
        if (isManager && !overlay) window.close();
        else dialog.close();
    }
    dialog.oncancel = e => {
        if ((isManager && !overlay) || !canLeave()) e.preventDefault();
    };
    dialog.onclick = e => {
        if ((isManager && !overlay) || e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) requestClose();
    };
    dialog.onclose = () => {
        if (dialog.open) return;
        toast.hidden = feedback.hidden = true;
        groupHistory.length = 0;
        leaveCheck = null;
        section.replaceChildren();
        if (overlay && quick.hidden) {
            chrome.storage.onChanged.removeListener(receiveSettings);
            detachUI();
            delete globalThis.omniManager;
            resumeQuick?.(previewGroup);
            return;
        }
        deferHide();
        syncVisibility();
    };

    for (const [key,[title,glyph]] of Object.entries(pages)) {
        const btn = button(title,glyph,() => showPage(key),'page');
        btn.title = title;
        btn.dataset.page = key;
        nav.append(btn);
    }
    function showPage(key, ...args) {
        if (!canLeave()) return false;
        for (const btn of nav.children) {
            btn.setAttribute('aria-pressed',String(btn.dataset.page === key));
            if (btn.dataset.page === key) btn.scrollIntoView({block:'nearest',inline:'nearest'});
        }
        section.replaceChildren();
        feedback.hidden = true;
        section.dataset.page = key;
        section.scrollTop = 0;
        pages[key][2](...args);
        return true;
    }
    function openSettings(key = 'favorites') {
        hideTip();
        closeQuick(false);
        dialog.showModal();
        showPage(typeof key === 'string' && Object.hasOwn(pages,key) ? key : 'favorites');
    }

    function pageHead(title,...actions) {
        const bar = el('div','page-head');
        bar.append(el('h2','grow',title),...actions);
        section.append(bar);
        return bar;
    }

    function findBox(label, id) {
        const box = el('label','line findbox');
        const input = el('input','grow');
        input.placeholder = label;
        input.id = id;
        input.type = 'search';
        input.setAttribute('aria-label',label);
        box.append(icon('search'),input);
        return {box,input};
    }
    function filters(names, change, cls = 'filters') {
        const box = el('div',cls);
        names.forEach((name,i) => {
            const btn = button(name,null,() => {
                for (const item of box.children) item.setAttribute('aria-pressed',String(item === btn));
                change(name);
            },'filter');
            btn.setAttribute('aria-pressed',String(!i));
            box.append(btn);
        });
        return box;
    }

    function starButton(engine, active, refresh, count) {
        const label = active ? '取消常用' : '设为常用';
        const btn = button(label,'star',() => {
            setFavorite(engine,!active);
            refresh();
        });
        btn.classList.add('favorite');
        btn.setAttribute('aria-pressed',String(active));
        btn.disabled = active && count === 1;
        if (btn.disabled) btn.title = '请至少保留一个常用引擎';
        return btn;
    }

    function favoritesPage(lastAction,focusIndex) {
        const engines = visibleEngines();
        const previous = {order:read('order',null),hidden:readIds('hidden'),enabledOptional:readIds('enabledOptional')};
        function changed(message,index) {
            showPage('favorites',{message,previous},index);
        }
        const head = pageHead('常用引擎',button('从平台库添加','plus',() => showPage('library'),'btn primary'));
        head.querySelector('h2').append(el('span','library-total',String(engines.length)));
        const status = el('div','line fav-status');
        if (lastAction) {
            status.setAttribute('role','status');
            status.append(icon('check'),el('span','grow crop',lastAction.message),button('撤销','history',() => {
                for (const [key,value] of Object.entries(lastAction.previous)) write(key,value);
                syncVisibility(true);
                showPage('favorites');
            },'text'));
        } else status.append(el('span','muted','拖动整行排序，前 9 个引擎可用快捷键'));
        section.append(status);
        const layout = el('div','fav-layout');
        const box = el('div','fav-list');
        const side = el('aside','fav-preview');
        const railView = el('div','surface sample-rail');
        railView.append(icon('mark'),el('div','divider'));
        side.append(el('div','muted','侧栏预览'),railView,el('small','','点击图标定位'));
        engines.forEach((engine,i) => {
            const row = el('div','line row');
            row.tabIndex = -1;
            const move = to => {
                reorder(i,to,true);
                changed('已将「'+engine.name+'」移至第 '+(to+1)+' 位',to);
            };
            const up = button('上移','up',() => move(i-1));
            const down = button('下移','down',() => move(i+1));
            up.disabled = !i;
            down.disabled = i === engines.length-1;
            const name = el('div','grow fav-name');
            name.append(el('span','crop',engine.name),el('small','crop',domain(engine.url)));
            row.append(logo(engine), name,el('kbd','',shortcut(i)), up,down,
                starButton(engine,true,() => changed('已移除常用引擎「'+engine.name+'」',Math.min(i,engines.length-2)),engines.length));
            bindGroupSort(row,i,move,box);
            box.append(row);
            const locate = button('定位'+engine.name,null,() => {
                row.focus({preventScroll:true});
                row.scrollIntoView({block:'nearest'});
            });
            locate.title = engine.name;
            locate.append(logo(engine));
            row.addEventListener('focusin',() => {
                locate.classList.add('located');
                locate.scrollIntoView({block:'nearest'});
            });
            row.addEventListener('focusout',() => locate.classList.remove('located'));
            railView.append(locate);
        });
        const pinnedGroups = getGroups().filter(g => g.onRail);
        if (pinnedGroups.length) railView.append(el('div','divider'));
        for (const group of pinnedGroups) {
            const btn = button('编辑搜索组「'+group.name+'」',null,() => openEditor(group,() => showPage('favorites')),'tool rail-group');
            btn.append(groupSymbol(group));
            railView.append(btn);
        }
        railView.append(el('div','divider'),icon('settings'),icon('pin'));
        layout.append(box,side);
        const foot = el('div','line');
        foot.append(el('small','grow','取消星标后仍可在搜索组中使用'),
            button('恢复顺序','reset',() => {
                write('order',null);
                renderEngines();
                changed('已恢复默认顺序',0);
            },'text'));
        section.append(layout,foot);
        if (focusIndex != null) box.children[focusIndex]?.focus();
    }
