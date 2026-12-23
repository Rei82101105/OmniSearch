    function selectSetting(label, note, key, choices, change) {
        const row = el('label','line setting');
        const control = el('select','field');
        control.setAttribute('aria-label',label);
        for (const [value,title] of Object.entries(choices)) control.append(new Option(title,value));
        control.value = read(key,key === 'limit' ? '5' : Object.keys(choices)[0]);
        control.onchange = () => {
            write(key,control.value);
            change?.(control.value);
        };
        row.append(caption(label,note),control);
        section.append(row);
    }

    function preferencePage() {
        pageHead('外观与交互');
        const swatches = el('div','themes');
        for (const key of ['light','dark','auto']) {
            const btn = button(themes[key],null,() => {
                write('theme',key);
                applyTheme();
                for (const item of swatches.children) item.setAttribute('aria-pressed',String(item===btn));
            },'theme-choice');
            btn.setAttribute('aria-pressed',String(read('theme','auto') === key));
            const mini = el('div','theme-mini '+key);
            const pane = el('div','mini-paper');
            for (const engine of visibleEngines().slice(0,3)) {
                const line = el('div','line');
                line.append(logo(engine),el('div','mini-text'));
                pane.append(line);
            }
            mini.append(pane);
            btn.prepend(mini);
            swatches.append(btn);
        }
        section.append(swatches);
        selectSetting('显示范围','预设搜索页与已启用平台的结果页','scope',scopes,() => syncVisibility());
        const pos = el('div','line setting');
        const sides = filters(['左侧','右侧'],label => {
            position = {side:label==='右侧'?'right':'left',center:position?.center ?? 0.5};
            write('position',position);
            place(true);
        },'sides');
        [...sides.children].forEach((btn,i) => btn.setAttribute('aria-pressed',String(i === (position?.side==='right'?1:0))));
        pos.append(caption('停靠位置','拖动顶部放大镜或侧栏空白处可调整高度'),
            button('居中','reset',() => {
                position = {side:position?.side || 'left', center:.5};
                write('position',position);
                place(true);
            },'text'), sides);
        section.append(pos);
        selectSetting('右侧留白','自动避开滚动条，也可额外留出间距','rightGap',rightGaps,value => {rightGap = value; place();});
        function switchRow(title,note,checked,update) {
            const row = el('div','line setting');
            row.append(caption(title,note),toggle('',checked,update));
            row.querySelector('input').setAttribute('aria-label',title);
            section.append(row);
        }
        switchRow('固定侧栏','关闭后移到屏幕边缘即可展开',pinned,setPinned);
        switchRow('默认在新标签页打开','仅影响单个平台，搜索组总是在新标签页打开',read('newTab',false),v => write('newTab',v));
        selectSetting('批量搜索提醒','超过数量后先确认本次要搜索的平台','limit',
            {'3':'超过 3 个标签页','5':'超过 5 个标签页','10':'超过 10 个标签页',off:'不提醒'});
    }

    function groupKey(event) {
        if (event.metaKey || !/^Key[A-Z]$/.test(event.code)) return '';
        const keys = [event.ctrlKey && 'Ctrl',event.altKey && 'Alt',event.shiftKey && 'Shift',event.code.slice(-1)];
        const value = keys.filter(Boolean).join('+');
        return validShortcut(value) ? value : '';
    }

    function keysPage() {
        pageHead('快捷键',button('恢复默认','reset',() => {
            confirmAction('恢复默认修饰键并清除所有搜索组快捷键？','恢复默认',() => {
                write('modifier','alt');
                saveGroups(getGroups().map(g => ({...g,shortcut:''})));
                showPage('keys');
            });
        },'btn'));
        section.append(el('h3','key-title','通用操作'));
        selectSetting('展开侧栏','按住修饰键显示编号','modifier',modifiers,() => showPage('keys'));
        const modifier = read('modifier','alt');
        const keyRow = (name,text) => {
            const row = el('div','line setting');
            row.append(el('span','grow',name),el('kbd','keycap',text));
            section.append(row);
        };
        keyRow('切换常用引擎',modifiers[modifier]+' + 1–9');
        if (modifier === 'alt') keyRow('在新标签页搜索','Shift + Alt + 1–9');
        keyRow('关闭面板','Esc');
        section.append(el('h3','key-title','搜索组快捷键'),
            el('small','','支持 Alt、Alt + Shift 或 Ctrl + Shift 加字母。请避开浏览器快捷键。'));
        const groups = getGroups().filter(g => g.visible || g.shortcut);
        if (!groups.length) section.append(button('前往搜索组','layers',() => showPage('groups'),'text'));
        for (const g of groups) {
            const row = el('div','line setting');
            const btn = button(g.shortcut || '设置快捷键',g.shortcut?'edit':'plus',() => {
                btn.textContent = '按下组合键…';
                btn.focus();
                btn.onblur = () => {
                    btn.textContent = g.shortcut || '设置快捷键';
                    btn.onkeydown = null;
                };
                btn.onkeydown = event => {
                    event.preventDefault();
                    if (event.key === 'Escape') return btn.blur();
                    if (['Alt','Shift','Control'].includes(event.key)) return;
                    const key = groupKey(event);
                    if (!key) return notify('请使用修饰键加字母');
                    if (getGroups().some(other => other.id !== g.id && other.shortcut === key)) {
                        return notify('快捷键已被其他搜索组使用');
                    }
                    bind(key);
                };
            },'btn');
            function bind(key) {
                saveGroups(getGroups().map(item => item.id === g.id ? {...item,shortcut:key} : item));
                showPage('keys');
            }
            row.append(icon(g.icon),el('span','grow crop',g.name),btn);
            if (!g.visible) {
                btn.disabled = true;
                row.insertBefore(el('small','','已隐藏，快捷键停用'),btn);
            }
            if (g.shortcut) row.append(button('清除快捷键','close',() => bind('')));
            section.append(row);
        }
    }
