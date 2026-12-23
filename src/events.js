    function hasModifier(e) {
        const mod = read('modifier','alt');
        if (e.metaKey) return false;
        if (mod === 'ctrl') return e.ctrlKey && !e.altKey;
        return e.altKey && !e.ctrlKey && (mod !== 'shiftAlt' || e.shiftKey);
    }

    function releaseKeys() {
        if (!keyboardOpen) return;
        keyboardOpen = false;
        rail.classList.remove('badges');
        deferHide();
    }

    function onKeyDown(e) {
        if (dialog.open || e.defaultPrevented || e.isComposing || dragging) return;
        if (e.key === 'Escape') {
            if (!quick.hidden) closeQuick(true);
            else {
                releaseKeys();
                hide();
            }
            return;
        }
        const target = e.composedPath()[0];
        if (target !== queryInput && (target.isContentEditable || target.matches?.('input,textarea,select,[role=textbox]'))) return;
        const key = groupKey(e);
        if (key && !e.repeat) {
            const group = getGroups().find(g => g.visible && g.shortcut === key);
            if (group) {
                e.preventDefault();
                searchGroup(group,e);
                return;
            }
        }
        if (!hasModifier(e)) return;
        if (!keyboardOpen && ['Alt','Control','Shift'].includes(e.key)) {
            keyboardOpen = true;
            reveal();
            rail.classList.add('badges');
        }
        const digit = e.code.match(/^(?:Digit|Numpad)([1-9])$/)?.[1] || e.key;
        if (!/^[1-9]$/.test(digit) || e.repeat) return;
        const engine = visibleEngines()[Number(digit)-1];
        if (engine) {
            e.preventDefault();
            search(engine,e);
        }
    }
    function onKeyUp(e) {
        if (keyboardOpen && !hasModifier(e)) releaseKeys();
    }
    function onPointerDown(e) {
        if (e.composedPath().includes(host)) return;
        closeQuick(false);
        hide();
    }
    function onBlur() {
        releaseKeys();
        hideTip();
        hide();
    }

    // 滚动条可在异步内容加载后出现，此时 window 不一定触发 resize。
    const boundsObserver = new ResizeObserver(() => { hideTip(); place(); });
    function syncVisibility(refresh = false) {
        const here = new URL(location.href);
        const active = read('scope','matched') === 'all' || matchesPreset(here) || !!currentEngine(here);
        dock.hidden = !active;
        if (!active) {
            if (!host.isConnected) return;
            closeQuick(false);
            onBlur();
            // 在普通页面切回「仅生效网址」时允许用户先完成其他设置。
            if (dialog.open) return;
            boundsObserver.disconnect();
            document.removeEventListener('keydown',onKeyDown);
            document.removeEventListener('keyup',onKeyUp);
            document.removeEventListener('pointerdown',onPointerDown,true);
            window.removeEventListener('blur',onBlur);
            darkMedia.removeEventListener('change',applyTheme);
            host.remove();
            return;
        }
        if (!host.isConnected) {
            document.body.append(host);
            document.addEventListener('keydown',onKeyDown);
            document.addEventListener('keyup',onKeyUp);
            document.addEventListener('pointerdown',onPointerDown,true);
            window.addEventListener('blur',onBlur);
            darkMedia.addEventListener('change',applyTheme);
            boundsObserver.observe(app);
            boundsObserver.observe(document.documentElement);
            pinned = !read('collapsed',true);
            rightGap = read('rightGap','auto');
            position = read('position',null);
            applyTheme();
            updatePin();
            refresh = true;
        }
        if (refresh) renderEngines();
    }

    let lastURL = location.href;
    migrateLegacyPlatforms();
    function routeChanged() {
        if (lastURL === location.href) return;
        lastURL = location.href;
        closeQuick(false);
        syncVisibility(true);
    }
    // 由脚本管理器或浏览器通知路由变化，避免在所有网站改写 history。
    window.addEventListener('urlchange',routeChanged);
    window.navigation?.addEventListener('currententrychange',routeChanged);
    window.addEventListener('popstate',routeChanged);
    window.addEventListener('hashchange',routeChanged);
    window.addEventListener('pageshow',() => syncVisibility());
    if (typeof GM_addValueChangeListener === 'function') {
        for (const key of ['scope','engines','hidden','enabledOptional','rightGap','theme','order','groups','position','collapsed']) {
            GM_addValueChangeListener(keys[key], (_, previous, value, remote) => {
                if (!remote) return;
                if (!quick.hidden) closeQuick(false);
                reloadSettings();
            });
        }
    }
    syncVisibility();
