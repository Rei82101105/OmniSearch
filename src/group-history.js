    // 只在本次管理中心会话内保留最近 10 次操作。单组操作永远不写常用引擎。
    const groupHistory = [];
    const feedback = el('div', 'line group-feedback');
    feedback.hidden = true;
    dialog.append(feedback);
    let changingGroups = false;

    function groupState(withFavorites) {
        const state = {groups:getGroups()};
        if (withFavorites) {
            state.order = read('order',null);
            state.hidden = readIds('hidden');
            state.enabledOptional = readIds('enabledOptional');
        }
        return state;
    }

    function canUndoGroup(entry) {
        return sameSetting(entry.after, groupState('order' in entry.after)) &&
            sameSetting(entry.engines, read('engines',[]).map(e => e.id));
    }

    async function changeGroups(next, message, {favorites,preview,backup} = {}) {
        if (changingGroups) return false;
        const before = groupState(!!favorites);
        const view = section.firstElementChild;
        if (backup && !backupNow(backup)) {
            notify('未能备份，方案尚未应用');
            return false;
        }
        changingGroups = true;
        try {
            if (favorites) saveFavorites(favorites);
            saveGroups(next);
            const after = groupState(!!favorites);
            const entry = {before,after,message,preview,engines:read('engines',[]).map(e => e.id)};
            if (!await flushSettings() || !canUndoGroup(entry)) return false;
            if (!sameSetting(before,after)) {
                groupHistory.push(entry);
                if (groupHistory.length > 10) groupHistory.shift();
            } else notify('配置没有变化');
            return view === section.firstElementChild;
        } finally { changingGroups = false; }
    }

    function showGroupFeedback(refresh) {
        const entry = groupHistory.at(-1);
        feedback.hidden = true;
        if (!entry) return;
        if (!canUndoGroup(entry)) {
            groupHistory.length = 0;
            return;
        }
        async function undo() {
            if (changingGroups) return;
            if (entry !== groupHistory.at(-1) || !canUndoGroup(entry)) {
                feedback.hidden = true;
                return notify('配置已经变化，未执行撤销');
            }
            changingGroups = true;
            const view = section.firstElementChild;
            try {
                for (const [key,value] of Object.entries(entry.before)) write(key,value);
                if (!await flushSettings()) return;
                groupHistory.pop();
                syncVisibility(true);
                if (view === section.firstElementChild) {
                    refresh();
                    if (feedback.hidden) notify('已撤销');
                    else feedback.querySelector('[role=status]').prepend('已撤销。上一步 · ');
                }
            } finally { changingGroups = false; }
        }
        const label = el('span','grow crop',entry.message);
        label.title = entry.message;
        label.setAttribute('role','status');
        feedback.replaceChildren(icon('check'),label);
        if (entry.preview) feedback.append(button('在快搜中查看', null, () => openGroupPreview(entry.preview), 'text'));
        feedback.append(button('撤销','history',undo,'text'),button('关闭提示','close',() => {
            feedback.hidden = true;
            section.querySelector('.g-saved')?.classList.remove('g-saved');
        }));
        feedback.hidden = false;
    }
