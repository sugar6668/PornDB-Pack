/**
 * @name         PornPack Magnet UI Library
 * @description  详情页磁力搜索面板与 115 离线表格 UI 组件
 * @version      1.0.0
 */

window.PornMagnetUI = class PornMagnetUI {
    static hasChineseSubtitleTag(name = '') {
        const base = String(name).replace(/\.[^.]+$/, '');
        return /\u4e2d\u5b57|\u5b57\u5e55|\b(?:chs|cht|sub)\b/i.test(base)
            || /\b\d{2,4}[._-]\d{1,2}[._-]\d{1,2}(?:[._ -]*[-_]c)(?=$|[._ -])/i.test(base)
            || /(?:-c|_c)$/i.test(base);
    }

    constructor(options) {
        // 注入依赖
        this.pornArchiver = options.pornArchiver;
        this.gmFetch = options.gmFetch;
        this.updateBtnUI = options.updateBtnUI;
    }

    buildSmartKeyword(details) {
        let maker = (details.baseAlpha || details.maker || '').trim().replace(/[\s.]+/g, '');
        let dateStr = '';
        if (details.dateStr) {
            let parts = details.dateStr.split(/[-.]/);
            if (parts.length === 3) { dateStr = `${parts[0].length === 4 ? parts[0].slice(-2) : parts[0]}.${parts[1]}.${parts[2]}`; }
        }
        return [maker, dateStr].filter(Boolean).join('.');
    }

    escapeAttr(value = '') {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    getFemaleActors(details = {}) {
        const rawList = Array.isArray(details.actors) && details.actors.length
            ? details.actors
            : (details.actor && details.actor !== 'Unknown_Actor' ? String(details.actor).split(/\s*&\s*/) : []);
        const cleaned = rawList
            .map((name) => String(name || '').split('(')[0].replace(window.PornParser?.REGEX_ILLEGAL_PATH || /[\\/:*?"<>|]/g, '').trim())
            .filter((name) => name && name !== 'Unknown_Actor' && name !== '未知演员');
        return [...new Set(cleaned)];
    }

    buildOfflineActionsHtml(item, details = {}) {
        const mag = this.escapeAttr(item.maglink || '');
        const defaultActor = (details.actor && details.actor !== 'Unknown_Actor' ? details.actor : '未知演员')
            .replace(window.PornParser?.REGEX_ILLEGAL_PATH || /[\\/:*?"<>|]/g, '')
            .trim() || '未知演员';
        const buttons = [
            `<button type="button" class="nong-offline-115 nong-offline-btn nong-offline-default" data-mag="${mag}" data-label="离线刮削" title="按默认目录离线刮削：欧美演员/${this.escapeAttr(defaultActor)}">离线刮削</button>`
        ];
        this.getFemaleActors(details).forEach((actor) => {
            const safeAttr = this.escapeAttr(actor);
            buttons.push(
                `<button type="button" class="nong-offline-115 nong-offline-btn nong-offline-actor" data-mag="${mag}" data-actor="${safeAttr}" data-label="${safeAttr}" title="直接离线刮削到女演员目录：欧美演员/${safeAttr}">${safeAttr}</button>`
            );
        });
        return buttons.join('');
    }

    async handleOfflineClick(btn, item, details) {
        const self = this;
        if (btn.dataset.busy === '1') return;

        const originalLabel = btn.dataset.label || btn.textContent.trim() || '离线刮削';
        const explicitActor = (btn.dataset.actor || '').trim();
        const spinner = window.PornUIAssets.icons.spinner14;
        btn.dataset.busy = '1';
        btn.dataset.offlineState = 'running';
        btn.innerHTML = spinner + '<span>建目录...</span>';

        try {
            const magnetHref = btn.dataset.mag;
            const root = await window.PornDriveAPI.ensureDir('0', '欧美演员');
            const rawActor = explicitActor || (details.actor && details.actor !== 'Unknown_Actor' ? details.actor : '未知演员');
            const safeActor = rawActor.replace(window.PornParser.REGEX_ILLEGAL_PATH, '').trim() || '未知演员';
            const targetCid = await window.PornDriveAPI.ensureDir(root, safeActor);

            btn.innerHTML = spinner + '<span>推送...</span>';
            const addRes = await window.PornDriveAPI.addOfflineTask(magnetHref, targetCid);
            const realHash = (addRes.info_hash || (magnetHref.match(/btih:([0-9a-zA-Z]{32,40})/i) || [])[1] || '').toLowerCase();
            const taskUid = `${realHash}::${safeActor}::${Date.now()}`;
            btn.dataset.taskhash = realHash;
            btn.dataset.taskuid = taskUid;

            let tags = PornMagnetUI.hasChineseSubtitleTag(item.title) ? " \u4e2d\u6587" : "";
            let cleanRawTitle = details.titlePart || details.title || '';
            let maker = details.maker ? details.maker.trim() : '';
            if (maker && cleanRawTitle.toLowerCase().startsWith(maker.toLowerCase())) { cleanRawTitle = cleanRawTitle.substring(maker.length).replace(/^[^a-zA-Z0-9\u4e00-\u9fa5]+/, '').trim(); }
            let cleanNewName = ((details.matchPrefix ? `${details.matchPrefix} ${cleanRawTitle}` : details.fullTitle) || '').replace(/\s+/g, ' ').trim() + tags;

            if (!self.pornArchiver.getQueue().some(q => q.hash === realHash && q.cid === targetCid && q.newName === cleanNewName)) {
                (async () => {
                    try {
                        await window.PornDriveAPI.sleep(window.PornDriveAPI.rand(4000, 7000));
                        const searchR = await window.PornDriveAPI.safeReq115('GET', `${window.PornDriveAPI.API_115.fileList}?aid=1&cid=0&limit=100&show_dir=1&offset=0&o=user_utime&asc=0`, null, 0, 0);
                        const defaultItems = window.PornDriveAPI.tryJSON(searchR)?.data || [];
                        const misplacedItem = defaultItems.find(f => (Number(f.te || f.t || 0) >= Date.now() / 1000 - 300));
                        if (misplacedItem && String(misplacedItem.cid || '').length > 0) {
                            const moveData = new URLSearchParams(); moveData.append('pid', String(targetCid));
                            (misplacedItem.fid ? [misplacedItem.fid] : [misplacedItem.cid]).forEach((id, i) => moveData.append(`fid[${i}]`, id));
                            await window.PornDriveAPI.safeReq115('POST', 'https://webapi.115.com/files/move', moveData.toString(), 1500, 2500);
                            self.updateBtnUI(realHash, '已补救移动', '#8e44ad', taskUid);
                        }
                    } catch (e) { }
                })();

                self.pornArchiver.addTask({
                    hash: realHash, taskUid, targetActor: safeActor, matchKey: details.matchPrefix || details.dateStr || '', newName: cleanNewName, rawTitle: item.title || '', cid: targetCid,
                    baseAlpha: details.baseAlpha || '', dateStr: details.dateStr || '',
                    actors: explicitActor ? [safeActor] : (Array.isArray(details.actors) ? details.actors : (details.actor && details.actor !== 'Unknown_Actor' ? [details.actor] : [])),
                    finalDirArray: ['欧美演员', safeActor, cleanNewName], coverUrl: details.coverUrl, coverName: `${details.baseAlpha}.${details.dateStr}.cover.jpg`,
                    time: Date.now(), stage: 'task', retryCount: 0, failCount: 0, lastError: ''
                });
            }

            btn.innerHTML = spinner + '<span>已排队</span>';
        } catch (e) {
            alert('磁力离线刮削失败：\n' + e.message);
            const failIcon = window.PornUIAssets.icons.fail14;
            btn.dataset.offlineState = 'error';
            btn.innerHTML = failIcon + '<span>失败</span>';
            setTimeout(() => {
                btn.dataset.busy = '0';
                delete btn.dataset.offlineState;
                btn.textContent = originalLabel;
            }, 5000);
        }
    }

    fillTable(table, data, details) {
        const self = this; // 捕获类实例，供下方点击事件使用
        table.querySelectorAll('tr:not(.nong-head-row)').forEach(r => r.remove());

        if (!data || !data.length) {
            table.insertAdjacentHTML('beforeend', `<tr><td colspan="5" class="pdb-mag-empty">未找到结果，试试删减上方的关键词，或点击跳转搜索</td></tr>`);
            return;
        }

        const parseSize = (str) => { if (!str) return 0; const m = str.match(/([\d.]+)\s*(GB|MB|KB)/i); if (!m) return 0; let n = parseFloat(m[1]), u = m[2].toUpperCase(); return u === 'GB' ? n * 1024 : (u === 'KB' ? n / 1024 : n); };

        let processedData = data.map(item => {
            item.sizeMB = parseSize(item.size); item.score = 0;
            let dnMatch = item.maglink ? item.maglink.match(/[?&]dn=([^&]+)/i) : null;
            let dnTitle = '';
            if (dnMatch && dnMatch[1]) { try { dnTitle = decodeURIComponent(dnMatch[1].replace(/\+/g, ' ')).trim(); } catch (e) { dnTitle = dnMatch[1].trim(); } }
            if (dnTitle && (!item.title || item.title.length < dnTitle.length || /…|\.\.\.$/.test(item.title))) item.title = dnTitle;
            return item;
        }).filter(item => item.sizeMB > 100 && item.sizeMB < 25600);

        processedData.forEach(item => {
            const tLower = item.title.toLowerCase();
            if (tLower.includes('4k') || tLower.includes('2160p')) item.score += 80; else if (tLower.includes('1080p')) item.score += 40;
            if (item.sizeMB >= 1500 && item.sizeMB <= 8192) item.score += 30;
            if (/(pack|collection|bundle|movies)/i.test(tLower)) item.score -= 80;
        });

        const sortedData = processedData.filter(item => item.score >= 40).sort((a, b) => b.score !== a.score ? b.score - a.score : b.sizeMB - a.sizeMB).slice(0, 10);

        if (!sortedData.length) { table.insertAdjacentHTML('beforeend', `<tr><td colspan="5" class="pdb-mag-empty">资源均被过滤（可能是超大合集），请尝试修改关键词</td></tr>`); return; }

        sortedData.forEach(item => {
            if (!item.maglink) return;
            const tr = document.createElement('tr');
            const isTop = item.score >= 40 ? '<span style="color:#e74c3c;font-size:12px;margin-right:4px;" title="高清推荐">🔥</span>' : '';
            const normalizeTitle = (s) => (s || '').toLowerCase().replace(/[\s._\-:()\[\]]+/g, '');
            const isExactMatch = (normalizeTitle(details.matchPrefix) && normalizeTitle(item.title).includes(normalizeTitle(details.matchPrefix))) || (normalizeTitle(details.fullTitle) && normalizeTitle(item.title) === normalizeTitle(details.fullTitle));
            // [MOD] 彻底清理内联样式，使用精准分配的 Class
            const linkClass = isExactMatch ? 'pdb-mag-link pdb-mag-link-exact' : 'pdb-mag-link pdb-mag-link-normal';
            const offlineActionsHtml = self.buildOfflineActionsHtml(item, details);

            tr.innerHTML = window.PornUIAssets.templates.magnetTableRow(item, isTop, linkClass, offlineActionsHtml);

            tr.querySelectorAll('.nong-offline-115').forEach((btn) => {
                btn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void self.handleOfflineClick(e.currentTarget, item, details);
                };
            });
            table.appendChild(tr);
        });
    }

    async runSearch(table, kw, engineName, details) {
        table.querySelectorAll('tr:not(.nong-head-row)').forEach(r => r.remove());
        table.insertAdjacentHTML('beforeend', `<tr><td colspan="5" class="pdb-mag-loading"><svg width="18" height="18" viewBox="0 0 24 24" style="vertical-align:middle; animation: spin 1s linear infinite;" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg> 正在检索 [ ${kw} ] ... <style>@keyframes spin { 100% { transform: rotate(360deg); } }</style></td></tr>`);
        try {
            const data = await new window.PornMagnetSearch(this.gmFetch).search(engineName, kw);
            this.fillTable(table, data, details);
        } catch (e) {
            table.querySelectorAll('tr:not(.nong-head-row)').forEach(r => r.remove());
            table.insertAdjacentHTML('beforeend', `<tr><td colspan="5" class="pdb-mag-error">搜索引擎连接失败：${(e && e.message) ? e.message : '请检查网络'}</td></tr>`);
        }
    }

    createMagnetWidget(details) {
        const wrapper = document.createElement('div'); 
        wrapper.className = 'west-unified-box';
        const initKw = this.buildSmartKeyword(details);
        
        // [MOD] 一键注入磁力控制台模板
        wrapper.innerHTML = window.PornUIAssets.templates.magnetWidget(initKw);
        const kwInput = wrapper.querySelector('#jav-nong-kw'), table = wrapper.querySelector('#jav-nong-table'), btns = wrapper.querySelectorAll('#engine-btn-group .west-engine-btn');
        const getActiveEngine = () => wrapper.querySelector('#engine-btn-group .west-engine-btn.active').dataset.engine;

        // [MOD] 全局事件委托：一键监听所有“复制”按钮，省去循环绑定的内存消耗
        table.addEventListener('click', (e) => {
            const previewBtn = e.target.closest('.nong-preview');
            if (previewBtn) {
                e.preventDefault();
                this.openMagnetPreview(previewBtn);
                return;
            }
            const copyBtn = e.target.closest('.nong-copy');
            if (copyBtn) {
                e.preventDefault();
                const mag = copyBtn.dataset.mag;
                if (typeof GM_setClipboard !== 'undefined') GM_setClipboard(mag);
                else navigator.clipboard.writeText(mag);
                copyBtn.textContent = '已复制';
                setTimeout(() => copyBtn.textContent = '复制', 1500);
            }
        });

        wrapper.querySelector('#btn-pl-jump').onclick = () => { if (kwInput.value.trim()) window.open(`https://pornolab.net/forum/tracker.php?nm=${encodeURIComponent(kwInput.value.trim())}`, '_blank'); };
        wrapper.querySelector('#btn-copy-kw').onclick = function () { navigator.clipboard.writeText(kwInput.value.trim()); const o = this.textContent; this.textContent = '已复制'; this.style.backgroundColor = '#67c23a'; this.style.borderColor = '#67c23a'; setTimeout(() => { this.textContent = o; this.style.backgroundColor = ''; this.style.borderColor = ''; }, 1500); };
        btns.forEach(btn => { btn.onclick = (e) => { e.preventDefault(); btns.forEach(b => b.classList.remove('active')); btn.classList.add('active'); this.runSearch(table, kwInput.value.trim(), btn.dataset.engine, details); }; });

        const self = this;
        kwInput.addEventListener('keypress', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (this.value.trim() !== '') self.runSearch(table, this.value.trim(), getActiveEngine(), details); } });

        this.runSearch(table, initKw, 'BitSearch', details);
        return wrapper;
    }

    async openMagnetPreview(trigger) {
        const magnetUrl = trigger.dataset.mag;
        if (!magnetUrl || trigger.dataset.busy === '1') return;
        const originalText = trigger.textContent;
        trigger.dataset.busy = '1';
        trigger.textContent = '加载中…';
        trigger.setAttribute('aria-busy', 'true');
        try {
            const data = await Req.request({ url: 'https://whatslink.info/api/v1/link', params: { url: magnetUrl }, responseType: 'json' });
            const screenshots = (Array.isArray(data?.screenshots) ? data.screenshots : [])
                .map((item) => typeof item === 'string' ? item : item?.screenshot ?? item?.url ?? item?.src ?? item?.image)
                .filter((url) => typeof url === 'string' && url.trim());
            const title = trigger.closest('tr')?.querySelector('.pdb-mag-name-box')?.getAttribute('title') || '';
            this.renderMagnetPreview(screenshots, null, title);
        } catch (error) {
            this.renderMagnetPreview([], error, '');
        } finally {
            delete trigger.dataset.busy;
            trigger.textContent = originalText;
            trigger.removeAttribute('aria-busy');
        }
    }

    renderMagnetPreview(screenshots, error, title = '') {
        document.querySelector('.magnet-preview-overlay')?.remove();
        const overlay = document.createElement('div');
        overlay.className = 'magnet-preview-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        const dialog = document.createElement('div');
        dialog.className = 'magnet-preview-dialog';
        const close = document.createElement('button');
        close.className = 'magnet-preview-close';
        close.type = 'button';
        close.setAttribute('aria-label', '关闭预览');
        let index = 0;
        let show = () => {};
        let closeObserver;
        const cleanup = () => {
            closeObserver?.disconnect();
            document.removeEventListener('keydown', onKeyDown);
            overlay.remove();
        };
        const onKeyDown = (event) => {
            if (event.key === 'Escape') cleanup();
            if (event.key === 'ArrowLeft') show(index - 1);
            if (event.key === 'ArrowRight') show(index + 1);
        };
        close.addEventListener('click', cleanup);
        overlay.addEventListener('click', (event) => { if (event.target === overlay) cleanup(); });
        document.addEventListener('keydown', onKeyDown);
        if (!screenshots.length) {
            dialog.classList.add('is-empty');
            const empty = document.createElement('p');
            empty.className = 'magnet-preview-empty';
            empty.textContent = error ? '预览加载失败，请稍后重试。' : '没有可用的预览图。';
            dialog.appendChild(empty);
            overlay.appendChild(dialog);
            document.body.appendChild(overlay);
            return;
        }
        const stage = document.createElement('div');
        stage.className = 'magnet-preview-stage';
        const frame = document.createElement('div');
        frame.className = 'magnet-preview-frame';
        const image = document.createElement('img');
        image.className = 'magnet-preview-image';
        image.alt = '磁力预览图';
        frame.append(image, close);
        stage.appendChild(frame);
        const positionClose = () => {
            const frameWidth = frame.clientWidth;
            const frameHeight = frame.clientHeight;
            if (!image.naturalWidth || !image.naturalHeight || !frameWidth || !frameHeight) return;
            const imageRatio = image.naturalWidth / image.naturalHeight;
            const frameRatio = frameWidth / frameHeight;
            const renderedWidth = frameRatio > imageRatio ? frameHeight * imageRatio : frameWidth;
            const renderedHeight = frameRatio > imageRatio ? frameHeight : frameWidth / imageRatio;
            const left = (frameWidth - renderedWidth) / 2 + renderedWidth - close.offsetWidth - 10;
            const top = (frameHeight - renderedHeight) / 2 + 10;
            close.style.left = `${Math.max(10, left)}px`;
            close.style.top = `${Math.max(10, top)}px`;
        };
        image.addEventListener('load', () => {
            frame.style.setProperty('--magnet-preview-ratio', image.naturalWidth / image.naturalHeight);
            requestAnimationFrame(positionClose);
        });
        closeObserver = new ResizeObserver(positionClose);
        closeObserver.observe(frame);
        const prev = this.createPreviewNavButton('magnet-preview-prev', '上一张');
        const next = this.createPreviewNavButton('magnet-preview-next', '下一张');
        frame.append(prev, next);
        stage.addEventListener('click', (event) => { if (event.target === stage) cleanup(); });
        const caption = document.createElement('div');
        caption.className = 'magnet-preview-caption';
        caption.textContent = title || '磁力预览';
        const thumbs = document.createElement('div');
        thumbs.className = 'magnet-preview-thumbs';
        show = (nextIndex) => {
            index = (nextIndex + screenshots.length) % screenshots.length;
            image.src = screenshots[index];
            image.alt = `磁力预览图 ${index + 1}/${screenshots.length}`;
            [...thumbs.children].forEach((thumb, thumbIndex) => {
                thumb.classList.toggle('is-active', thumbIndex === index);
                if (thumbIndex === index) thumb.scrollIntoView({ block: 'nearest', inline: 'center' });
            });
        };
        screenshots.forEach((url, thumbIndex) => {
            const thumb = document.createElement('button');
            thumb.type = 'button';
            thumb.className = 'magnet-preview-thumb';
            thumb.setAttribute('aria-label', `查看第 ${thumbIndex + 1} 张预览图`);
            const thumbImage = document.createElement('img');
            thumbImage.src = url;
            thumbImage.alt = '';
            thumb.appendChild(thumbImage);
            thumb.addEventListener('click', () => show(thumbIndex));
            thumbs.appendChild(thumb);
        });
        prev.addEventListener('click', () => show(index - 1));
        next.addEventListener('click', () => show(index + 1));
        let lastWheelAt = 0;
        stage.addEventListener('wheel', (event) => {
            event.preventDefault();
            const now = Date.now();
            if (now - lastWheelAt < 180) return;
            lastWheelAt = now;
            show(index + (event.deltaY > 0 ? 1 : -1));
        }, { passive: false });
        const mount = () => {
            if (overlay.isConnected) return;
            dialog.append(stage, caption, thumbs);
            overlay.appendChild(dialog);
            document.body.appendChild(overlay);
            close.focus();
        };
        image.addEventListener('load', mount, { once: true });
        image.addEventListener('error', mount, { once: true });
        show(0);
    }

    createPreviewNavButton(className, label) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `magnet-preview-nav ${className}`;
        button.setAttribute('aria-label', label);
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 8 8-8 8M13 4l8 8-8 8" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25"></path></svg>';
        return button;
    }
};
