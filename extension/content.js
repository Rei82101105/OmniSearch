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
        closeQuick(false);
        hideTip();
        requestAction({type:'settings', page:key === 'groups' ? 'groups' : 'favorites'});
    }
    // 重新加载扩展后，旧隔离环境的 DOM 可能仍留在当前页面上。
    const previousHost = document.querySelector('#search-switcher-container[data-omnisearch-extension]');
    if (previousHost?.shadowRoot?.querySelector('#omni #rail')) previousHost.remove();
    host.dataset.omnisearchExtension = '';
