    // 分类只控制展示顺序，平台的多标签匹配仍由 inCategory 负责。
    const platformFamilies = [
        ['检索与知识','book',['综合','学术','学习','翻译','阅读','资讯']],
        ['工作与创作','code',['开发','AI','工具','设计','图片','职场']],
        ['日常与消费','shopping',['购物','生活','健康','财经','地图','出行']],
        ['兴趣与交流','chat',['社区','视频','音乐','游戏','体育','自定义']]
    ];
    const presetFamilies = [
        ['研究与学习','book',['学术科研','人文社科','语言教育']],
        ['专业与创意','code',['软件开发','工程制造','创意设计']],
        ['工作与生活','shopping',['职场商业','购物生活']],
        ['兴趣与休闲','compass',['自然户外','收藏手作','影音游戏']]
    ];

    // 所有浮层只在本次打开的管理中心内响应点击和键盘。
    function closeFilter(restore = false) {
        const panel = section.querySelector('.browse-panel:not([hidden])');
        if (!panel) return false;
        panel.hidden = true;
        panel.replaceChildren();
        const trigger = panel.parentElement.querySelector('[aria-expanded=true]');
        trigger.setAttribute('aria-expanded','false');
        if (restore) trigger.focus({preventScroll:true});
        return true;
    }
    function dismissFilter(e) {
        if (!e.target.closest('.browse-panel,[aria-expanded=true].browse-trigger')) closeFilter();
    }
    dialog.addEventListener('pointerdown',dismissFilter);
    dialog.addEventListener('focusin',dismissFilter);
    dialog.addEventListener('keydown',e => {
        if (e.key === 'Escape' && !e.isComposing && closeFilter(true)) e.preventDefault();
    });

    function filterPanel(bar,id,label,glyph,prepare) {
        const panel = el('div','surface browse-panel');
        panel.hidden = true;
        panel.id = id+'Panel';
        panel.setAttribute('role','group');
        panel.setAttribute('aria-label',label);
        const trigger = button(label,glyph,() => {
            if (!panel.hidden) return closeFilter(true);
            closeFilter();
            prepare(panel);
            panel.hidden = false;
            trigger.setAttribute('aria-expanded','true');
            panel.scrollTop = 0;
            const first = panel.querySelector('input') || panel.querySelector('[aria-pressed=true]') || panel.querySelector('button');
            first?.focus({preventScroll:true});
            first?.scrollIntoView({block:'nearest'});
        },'browse-trigger');
        trigger.replaceChildren(icon(glyph),el('span','',label),icon('down'));
        trigger.id = id;
        trigger.setAttribute('aria-controls',panel.id);
        trigger.setAttribute('aria-expanded','false');
        bar.append(trigger,panel);
        return trigger;
    }

    function categoryBar(families,shortcuts,label,id,select) {
        const bar = el('div','line browse-bar');
        const quick = el('div','line browse-quick grow');
        let current = '全部', totals = new Map();
        const trigger = filterPanel(bar,id,label,'grid',panel => {
            function entry(name) {
                const item = button(name,null,() => {
                    closeFilter(true);
                    select(name);
                },'category-choice');
                item.append(el('span','muted',String(totals.get(name) || 0)));
                item.setAttribute('aria-pressed',String(current === name));
                return item;
            }
            const head = el('div','line picker-head');
            head.append(entry('全部'),el('div','grow'),button('关闭分类','close',() => closeFilter(true)));
            const grid = el('div','category-grid');
            for (const [title,glyph,names] of families) {
                const group = el('div');
                const heading = el('strong','line');
                heading.append(icon(glyph),title);
                group.append(heading,...names.map(entry));
                grid.append(group);
            }
            panel.replaceChildren(head,grid);
        });
        const title = trigger.querySelector('span');
        const compact = el('span','compact-category');
        title.after(compact);
        bar.append(quick);
        function update(active,counts,options = shortcuts) {
            if (!quick.childElementCount || options !== shortcuts) {
                shortcuts = options;
                quick.replaceChildren(...options.map(name => {
                    const btn = button(name,null,() => select(current === name ? '全部' : name),'browse-shortcut');
                    btn.title = name;
                    return btn;
                }));
            }
            current = active;
            totals = counts;
            title.textContent = active === '全部' || shortcuts.includes(active) ? label : active;
            compact.textContent = active === '全部' ? label : active;
            trigger.classList.toggle('filtered',active !== '全部' && !shortcuts.includes(active));
            trigger.classList.toggle('compact-active',active !== '全部');
            trigger.setAttribute('aria-label',active === '全部' ? label : label+'，已选'+active);
            for (const btn of quick.children) btn.setAttribute('aria-pressed',String(active === btn.textContent));
        }
        return {bar,update};
    }
