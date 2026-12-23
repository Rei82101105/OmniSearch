    // 网页脚本合成的点击和键盘事件不能改变设置或触发扩展操作。
    for (const type of ['click','auxclick','pointerdown','keydown','change']) {
        root.addEventListener(type, event => {
            if (event.isTrusted) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        },true);
    }

    function openSettings(key) {
        if (key?.isTrusted === false) return;
        hideTip();
        requestAction({type:'settings', page:key === 'groups' ? 'groups' : 'favorites'});
    }

    // 只向同一隔离环境中的管理中心提供恢复操作，搜索词不经过后台。
    globalThis.omniSuspend = () => {
        if (!host.isConnected || dock.hidden) return;
        const url = location.href;
        const draft = quick.hidden ? null : {
            text:queryInput.value, edited:queryEdited, id:choices[selected]?.id,
            start:queryInput.selectionStart, end:queryInput.selectionEnd
        };
        closeQuick(false);
        releaseKeys();
        hideTip();
        return preview => {
            if (!host.isConnected || dock.hidden || location.href !== url || (!draft && !preview)) return;
            openQuick(preview || draft.id);
            if (!draft) return;
            queryInput.value = draft.text;
            queryEdited = draft.edited;
            clear.hidden = !draft.text;
            queryInput.setSelectionRange(draft.start,draft.end);
        };
    };
    // 重新加载扩展后，旧隔离环境的 DOM 可能仍留在当前页面上。
    const previousHost = document.querySelector('#search-switcher-container[data-omnisearch-extension]');
    if (previousHost && chrome.dom.openOrClosedShadowRoot(previousHost)?.querySelector('#omni #rail')) {
        previousHost.remove();
    }
    host.dataset.omnisearchExtension = '';
