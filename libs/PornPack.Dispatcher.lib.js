/**
 * @name         PornPack Dispatcher Library
 * @description  Deduplicated 115 match dispatcher with manual bypass, auto/recheck lanes, progress tracking, and durable hit/miss state.
 * @version      2.0.0
 */

window.PornDispatcher = class PornDispatcher {
    static MATCH_REQUEST_TIMEOUT = 45 * 1000;

    constructor(options) {
        this.getReq = options.getReq;
        this.getWestCache = options.getWestCache;
        this.getMatchState = options.getMatchState || ((key) => {
            const data = this.getWestCache(key);
            return data === null ? null : { data, revision: 0, needsResolve: false };
        });
        this.commitMatchState = options.commitMatchState || ((key, patch) => ({
            committed: true,
            state: options.setWestCache(key, patch.data),
        }));
        this.applyMatchTagState = options.applyMatchTagState;
        this.applyMatchTagPending = options.applyMatchTagPending || null;
        this.applyMatchTagUnknown = options.applyMatchTagUnknown || null;
        this.applyMatchTagError = options.applyMatchTagError || null;
        this.onStateCommitted = options.onStateCommitted || null;
        this.onQueueStatus = options.onQueueStatus || null;
        this.isAutoMatchEnabled = options.isAutoMatchEnabled || (() => false);
        this.isDisplayedItem = options.isDisplayedItem || ((item) => Boolean(item?.isConnected));
        this.sleep = options.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));

        this.waitMap = {};
        this.probeQueues = { auto: [], recheck: [], normal: [] };
        this.queuedKeys = new Map();
        this.isSearching = false;
        this.stats = {
            auto: { total: 0, probed: 0, completed: 0, failed: 0, status: 'idle' },
            recheck: { total: 0, probed: 0, completed: 0, failed: 0, status: 'idle' },
        };
    }

    withTimeout(promise, message = '115 匹配请求超时') {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(message)), PornDispatcher.MATCH_REQUEST_TIMEOUT);
            Promise.resolve(promise).then(
                (value) => { clearTimeout(timer); resolve(value); },
                (err) => { clearTimeout(timer); reject(err); }
            );
        });
    }

    laneOf({ auto = false, recheck = false } = {}) {
        if (recheck) return 'recheck';
        if (auto) return 'auto';
        return 'normal';
    }

    emitStatus(lane, status = null) {
        if (lane === 'normal' || !this.stats[lane]) return;
        const state = this.stats[lane];
        if (status) state.status = status;
        if (this.onQueueStatus) this.onQueueStatus({ lane, ...state });
    }

    setLaneStatus(lane, status) {
        this.emitStatus(lane, status);
    }

    resetLaneStats(lane, status = 'idle') {
        if (!this.stats[lane]) return;
        this.stats[lane] = { total: 0, probed: 0, completed: 0, failed: 0, status };
        this.emitStatus(lane);
    }

    trackQueued(entry) {
        if (entry.lane === 'normal' || entry.tracked) return;
        entry.tracked = true;
        const state = this.stats[entry.lane];
        if (state.status === 'finished' || state.status === 'cancelled' || state.status === 'idle') {
            state.total = 0;
            state.probed = 0;
            state.completed = 0;
            state.failed = 0;
        }
        state.total += 1;
        state.status = 'running';
        this.emitStatus(entry.lane);
    }

    trackProbe(entry) {
        if (entry.lane === 'normal' || entry.probed) return;
        entry.probed = true;
        this.stats[entry.lane].probed += 1;
        this.emitStatus(entry.lane);
    }

    settleEntry(entry, { failed = false } = {}) {
        if (entry.settled) return;
        entry.settled = true;
        if (entry.lane !== 'normal') {
            const state = this.stats[entry.lane];
            state.completed += 1;
            if (failed) state.failed += 1;
            if (state.completed >= state.total && state.total > 0) state.status = 'finished';
            this.emitStatus(entry.lane);
        }
        entry.onSettled?.(entry);
    }

    restoreItemFromState(item, prefix, { isAutoCancel = false } = {}) {
        if (!item) return;
        delete item.dataset.westPending;
        delete item.dataset.westQueued;
        if (item.dataset.westManualPending) return;
        const state = this.getMatchState(prefix);
        if (state && (!state.needsResolve || state.data.length)) {
            this.applyMatchTagState(item, state.data);
        } else if (this.applyMatchTagUnknown) {
            this.applyMatchTagUnknown(item);
        } else if (!isAutoCancel) {
            this.applyMatchTagState(item, []);
        }
    }

    cancelEntry(entry, { resetUI = true } = {}) {
        if (entry.cancelled) return;
        entry.cancelled = true;
        if (entry.recheck && entry.item) delete entry.item.dataset.westRecheckSession;
        if (resetUI) this.restoreItemFromState(entry.item, entry.prefix, { isAutoCancel: true });
        this.settleEntry(entry);
    }

    cancelHiddenEntry(entry) {
        if (entry.lane === 'normal') return false;
        if (entry.auto && !this.isAutoMatchEnabled()) {
            this.cancelEntry(entry);
            return true;
        }
        if (this.isDisplayedItem(entry.item)) return false;
        this.cancelEntry(entry);
        return true;
    }

    enqueueProbe(prefix, lane) {
        const existing = this.queuedKeys.get(prefix);
        if (existing) {
            if (lane === 'auto' && existing.lane !== 'auto') {
                const source = this.probeQueues[existing.lane];
                const idx = source.indexOf(existing);
                if (idx >= 0) source.splice(idx, 1);
                existing.lane = 'auto';
                this.probeQueues.auto.push(existing);
            }
            return;
        }
        const job = { prefix, lane };
        this.queuedKeys.set(prefix, job);
        this.probeQueues[lane].push(job);
    }

    nextProbe() {
        return this.probeQueues.auto.shift() || this.probeQueues.recheck.shift() || this.probeQueues.normal.shift() || null;
    }

    cleanupEmptyProbeJobs() {
        Object.values(this.probeQueues).forEach((queue) => {
            for (let i = queue.length - 1; i >= 0; i--) {
                const job = queue[i];
                if ((this.waitMap[job.prefix] || []).length) continue;
                queue.splice(i, 1);
                this.queuedKeys.delete(job.prefix);
            }
        });
    }

    dispatch(item, details, options = false) {
        const opts = typeof options === 'boolean' ? { force: options } : (options || {});
        const { force = false, auto = false, recheck = false, onSettled = null } = opts;
        const prefix = details?.matchPrefix || details?.dateStr;
        if (!item || !prefix) return false;
        if (item.dataset.westManualPending) return false;
        if (auto && !this.isAutoMatchEnabled()) return false;
        if ((auto || recheck) && !this.isDisplayedItem(item)) return false;

        const state = this.getMatchState(prefix);
        if (!force && !recheck && state && !state.needsResolve) {
            delete item.dataset.westPending;
            this.applyMatchTagState(item, state.data);
            return false;
        }

        if (!force && item.dataset.westPending === '1') return false;

        const lane = this.laneOf({ auto, recheck });
        const existingEntries = this.waitMap[prefix] || [];
        if (existingEntries.some((entry) => entry.item === item && !entry.cancelled)) {
            return false;
        }

        const entry = {
            item,
            details,
            prefix,
            force,
            auto,
            recheck,
            lane,
            onSettled,
            tracked: false,
            probed: false,
            settled: false,
            cancelled: false,
        };

        item.dataset.westPending = '1';
        item.dataset.westQueued = '1';
        if (this.applyMatchTagPending) this.applyMatchTagPending(item);
        this.trackQueued(entry);

        if (!this.waitMap[prefix]) this.waitMap[prefix] = [];
        this.waitMap[prefix].push(entry);
        this.enqueueProbe(prefix, lane);
        void this.processQueue();
        return true;
    }

    cancelForPrefix(prefix, { resetUI = false } = {}) {
        const key = String(prefix || '').trim();
        if (!key) return;
        const pending = this.waitMap[key];
        if (!pending) return;
        delete this.waitMap[key];
        pending.forEach((entry) => this.cancelEntry(entry, { resetUI }));
        this.cleanupEmptyProbeJobs();
    }

    cancelAuto() {
        Object.entries(this.waitMap).forEach(([prefix, pending]) => {
            const keep = pending.filter((entry) => {
                if (!entry.auto) return true;
                this.cancelEntry(entry, { resetUI: true });
                return false;
            });
            if (keep.length) this.waitMap[prefix] = keep;
            else delete this.waitMap[prefix];
        });
        this.cleanupEmptyProbeJobs();
        this.resetLaneStats('auto', 'cancelled');
    }

    cancelRecheck() {
        Object.entries(this.waitMap).forEach(([prefix, pending]) => {
            const keep = pending.filter((entry) => {
                if (!entry.recheck) return true;
                this.cancelEntry(entry, { resetUI: true });
                return false;
            });
            if (keep.length) this.waitMap[prefix] = keep;
            else delete this.waitMap[prefix];
        });
        this.cleanupEmptyProbeJobs();
        this.resetLaneStats('recheck', 'cancelled');
    }

    pruneDisconnected() {
        Object.entries(this.waitMap).forEach(([prefix, pending]) => {
            const keep = pending.filter((entry) => {
                if (entry.item?.isConnected && (entry.lane === 'normal' || this.isDisplayedItem(entry.item))) return true;
                this.cancelEntry(entry, { resetUI: Boolean(entry.item?.isConnected) });
                return false;
            });
            if (keep.length) this.waitMap[prefix] = keep;
            else delete this.waitMap[prefix];
        });
        this.cleanupEmptyProbeJobs();
    }

    // Kept for backward compatibility.
    invalidate() { }

    async searchVideosRaw(keyword, { manual = false } = {}) {
        const req = this.getReq();
        if (!req) throw new Error('Req115 模块未就绪');

        const requestPage = async (limit) => {
            const response = typeof req.request === 'function'
                ? await req.request({
                    url: 'https://webapi.115.com/files/search',
                    params: { search_value: keyword, type: 4, ...(limit ? { limit } : {}) },
                    skipMatchQueue: manual,
                })
                : await req.filesSearchAllVideos(keyword);

            if (!response || response.state === false || response.state === 0 || !Array.isArray(response.data)) {
                const reason = response?.error_msg || response?.message || response?.error || response?.msg || '115 搜索接口异常';
                throw new Error(`115 搜索失败：${String(reason).slice(0, 160)}`);
            }
            return response;
        };

        const first = await requestPage();
        const rawCount = first.count;
        const count = Number(rawCount);
        if (rawCount !== undefined && rawCount !== null && rawCount !== '' && Number.isInteger(count) && count > first.data.length && first.data.length) {
            const full = await requestPage(count);
            return full.data;
        }
        return first.data;
    }

    async findVideos(sampleDetails, { manual = false } = {}) {
        const queryPrefix = sampleDetails.matchPrefix || sampleDetails.dateStr;
        const prefixAliases = (sampleDetails.makerAliases || [])
            .map((alias) => sampleDetails.dateStr ? `${alias}.${sampleDetails.dateStr}` : alias)
            .filter((alias) => alias && alias.toLowerCase() !== String(queryPrefix).toLowerCase());
        const prefixQueries = [...new Set([queryPrefix, ...prefixAliases].filter(Boolean))];
        let videos = [];

        for (const keyword of prefixQueries) {
            const data = await this.searchVideosRaw(keyword, { manual });
            videos = window.PornMatcher.getMatchedVideos(data, sampleDetails);
            if (videos.length) return videos;
        }

        const fullYear = sampleDetails.dateStr ? `20${sampleDetails.dateStr.split(/[-.]/)[0]}` : '';
        const firstActor = sampleDetails.actors?.[0] || (sampleDetails.actor !== 'Unknown_Actor' ? String(sampleDetails.actor || '').split('&')[0].trim() : '');
        const makerFirst = String(sampleDetails.maker || '').split(/[^a-zA-Z0-9]/)[0];
        const titleKeyword = sampleDetails.titleKeyword || '';
        const fallbacks = [
            [firstActor, titleKeyword].filter(Boolean).join(' '),
            [makerFirst, titleKeyword].filter(Boolean).join(' '),
            titleKeyword,
            [firstActor, fullYear].filter(Boolean).join(' '),
        ];

        for (const keyword of fallbacks) {
            if (!keyword || keyword.trim().length < 3) continue;
            const data = await this.searchVideosRaw(keyword, { manual });
            videos = window.PornMatcher.getMatchedVideos(data, sampleDetails);
            if (videos.length) break;
        }
        return videos;
    }

    async processQueue() {
        if (this.isSearching) return;
        const job = this.nextProbe();
        if (!job) return;

        const { prefix } = job;
        this.queuedKeys.delete(prefix);
        const activePending = (this.waitMap[prefix] || []).filter((entry) => !entry.cancelled && !this.cancelHiddenEntry(entry));
        if (!activePending.length) {
            delete this.waitMap[prefix];
            return this.processQueue();
        }
        this.waitMap[prefix] = activePending;

        this.isSearching = true;
        const sampleDetails = activePending[0]?.details;
        const expectedRevision = this.getMatchState(prefix)?.revision || 0;

        try {
            const videos = sampleDetails
                ? await this.withTimeout(this.findVideos(sampleDetails, { manual: false }))
                : [];
            const pendingItems = (this.waitMap[prefix] || []).filter((entry) => !entry.cancelled && !this.cancelHiddenEntry(entry));
            delete this.waitMap[prefix];

            if (!pendingItems.length) {
                return;
            }

            const result = this.commitMatchState(prefix, {
                data: videos,
                status: videos.length ? 'matched' : 'unmatched',
                source: 'search',
                needsResolve: false,
                expectedRevision,
            });
            const state = result.state || this.getMatchState(prefix);
            pendingItems.forEach((entry) => {
                this.trackProbe(entry);
                delete entry.item.dataset.westPending;
                if (!entry.cancelled && !entry.item.dataset.westManualPending) {
                    this.applyMatchTagState(entry.item, state?.data || []);
                }
                this.settleEntry(entry);
            });
            if (result.committed && this.onStateCommitted) this.onStateCommitted(prefix, state);
        } catch (e) {
            // A failed 115 request never becomes a durable miss.
            const pendingItems = this.waitMap[prefix] || [];
            delete this.waitMap[prefix];
            const current = this.getMatchState(prefix);
            pendingItems.forEach((entry) => {
                this.trackProbe(entry);
                delete entry.item.dataset.westPending;
                if (!entry.cancelled && !entry.item.dataset.westManualPending) {
                    if (this.applyMatchTagError) {
                        this.applyMatchTagError(entry.item, e, current);
                    } else if (current && (!current.needsResolve || current.data.length)) {
                        this.applyMatchTagState(entry.item, current.data);
                    } else if (this.applyMatchTagUnknown) {
                        this.applyMatchTagUnknown(entry.item);
                    }
                }
                this.settleEntry(entry, { failed: true });
            });
            console.warn('[PornDB-115] match search failed', e?.message || e);
        } finally {
            this.isSearching = false;
            if (this.probeQueues.auto.length || this.probeQueues.recheck.length || this.probeQueues.normal.length) {
                await this.sleep(200);
                void this.processQueue();
            }
        }
    }
};
