// ==UserScript==
// @name         ThePornDB Match To 115
// @namespace    PornDB.local
// @version      2.1.0
// @description  完美重构逻辑模块分离（默认手动 115 网盘匹配）
// @icon         https://theporndb.net/favicon.ico
// @match        https://theporndb.net/*
// @match        https://api.theporndb.net/*
// @match        https://captchaapi.115.com/*
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.UIAssets.lib.js
// @resource     PornDB_CSS https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/static/PornDB.UI.css
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/JavPack.Grant.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/JavPack.Req.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/JavPack.Req115.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/JavPack.Verify115.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.DriveAPI.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.DOMTweaks.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Dispatcher.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.MagnetUI.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Archiver.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.MagnetSearch.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Matcher.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Parser.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.QuickView.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Bookmark.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Subtitle.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.NFO.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Filter.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.Favorites.lib.js
// @require      https://raw.githubusercontent.com/sugar6668/PornDB-Pack/refs/heads/dev/libs/PornPack.DataManager.lib.js
// @require      https://github.com/Tampermonkey/utils/raw/d8a4543a5f828dfa8eefb0a3360859b6fe9c3c34/requires/gh_2215_make_GM_xhr_more_parallel_again.js
// @connect      whatslink.info
// @connect      *
// @grant        GM_getResourceText
// @grant        GM_xmlhttpRequest
// @grant        GM_deleteValue
// @grant        GM_listValues
// @grant        unsafeWindow
// @grant        GM_openInTab
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_info
// @grant        GM_getResourceURL
// @grant        GM_notification
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @grant        window.close
// ==/UserScript==

(function () {
    'use strict';
    if (typeof Verify115 !== 'undefined' && location.host === Verify115.HOST) {
        Verify115.verify();
        return;
    }

    // 1. 提取并注入远端 CSS，同时内联液态玻璃按钮与卡片徽章组兜底样式（防止油猴缓存旧版 @resource 导致按钮透底或 ↻ 错位）
    const uiCss = GM_getResourceText("PornDB_CSS");
    if (uiCss) GM_addStyle(uiCss);
    GM_addStyle(`
        :root {
            --pdb-glass-blur: 14px;
            --pdb-glass-sat: 185%;
            --pdb-glass-rim: rgba(255, 255, 255, 0.44);
            --pdb-glass-inner: inset 0 1px 0 rgba(255, 255, 255, 0.56), inset 0 -1px 0 rgba(15, 23, 42, 0.14);
            --pdb-glass-light-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.90) 0%, rgba(241, 245, 249, 0.78) 100%);
            --pdb-glass-light-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.97) 0%, rgba(248, 250, 252, 0.88) 100%);
            --pdb-glass-light-border: rgba(148, 163, 184, 0.38);
            --pdb-glass-light-shadow: 0 2px 10px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(15, 23, 42, 0.05);
        }
        .x-west-wrap { background: linear-gradient(180deg, rgba(255, 255, 255, 0.90), rgba(248, 250, 252, 0.84)) !important; backdrop-filter: blur(16px) saturate(160%) !important; -webkit-backdrop-filter: blur(16px) saturate(160%) !important; border: 1px solid rgba(148, 163, 184, 0.30) !important; border-radius: 14px !important; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.92) !important; }
        .x-west-match-group { position: absolute !important; top: 8px !important; left: 8px !important; right: auto !important; bottom: auto !important; z-index: 999 !important; display: inline-flex !important; align-items: center !important; gap: 5px !important; max-width: calc(100% - 102px) !important; pointer-events: auto !important; }
        .x-west-match { display: inline-flex !important; align-items: center !important; justify-content: center !important; height: 26px !important; padding: 0 11px !important; border-radius: 999px !important; color: #fff !important; font-size: 12px !important; font-weight: 700 !important; line-height: 1 !important; letter-spacing: 0.01em; text-decoration: none !important; white-space: nowrap !important; border: 1px solid var(--pdb-glass-rim) !important; backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; -webkit-backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.28), var(--pdb-glass-inner) !important; text-shadow: 0 1px 2px rgba(15, 23, 42, 0.38); transition: transform 0.18s ease, filter 0.18s ease, box-shadow 0.2s ease, background 0.2s ease !important; cursor: pointer !important; user-select: none; opacity: 1 !important; }
        .x-west-match-group > .x-west-match { position: static !important; top: auto !important; left: auto !important; inset: auto !important; }
        .x-west-match:hover { transform: translateY(-1px); filter: brightness(1.06); box-shadow: 0 6px 18px rgba(15, 23, 42, 0.34), var(--pdb-glass-inner) !important; }
        .x-west-match:active { transform: scale(0.96); }
        .x-west-match.is-success { background: linear-gradient(180deg, rgba(22, 163, 74, 0.84) 0%, rgba(21, 128, 61, 0.76) 100%) !important; }
        .x-west-match.is-info { background: linear-gradient(180deg, rgba(37, 99, 235, 0.84) 0%, rgba(29, 78, 216, 0.76) 100%) !important; }
        .x-west-match.is-warning { background: linear-gradient(180deg, rgba(251, 191, 36, 0.92) 0%, rgba(245, 158, 11, 0.84) 100%) !important; color: #1c1400 !important; text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45) !important; }
        .x-west-match.is-danger { background: linear-gradient(180deg, rgba(225, 29, 72, 0.86) 0%, rgba(190, 18, 60, 0.78) 100%) !important; }
        .x-west-match.is-normal { background: linear-gradient(180deg, rgba(55, 65, 81, 0.80) 0%, rgba(31, 41, 55, 0.72) 100%) !important; color: rgba(255, 255, 255, 0.96) !important; }
        .x-west-match.is-unknown { background: linear-gradient(180deg, rgba(99, 102, 241, 0.82) 0%, rgba(79, 70, 229, 0.74) 100%) !important; color: #fff !important; }
        .x-west-match.is-pending { background: linear-gradient(180deg, rgba(71, 85, 105, 0.84) 0%, rgba(51, 65, 85, 0.76) 100%) !important; color: #fff !important; }
        .x-west-match.is-error { background: linear-gradient(180deg, rgba(220, 38, 38, 0.86) 0%, rgba(185, 28, 28, 0.78) 100%) !important; color: #fff !important; }
        .x-west-match-force { position: static !important; flex: 0 0 auto !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; width: 26px !important; height: 26px !important; min-width: 26px !important; padding: 0 !important; margin: 0 !important; border-radius: 999px !important; border: 1px solid rgba(255, 255, 255, 0.78) !important; background: linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(226, 232, 240, 0.78) 100%) !important; color: #1e293b !important; font-size: 14px !important; font-weight: 800 !important; line-height: 1 !important; cursor: pointer !important; backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; -webkit-backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(15, 23, 42, 0.10) !important; transition: transform 0.18s ease, background 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease !important; }
        .x-west-match-force:hover { transform: translateY(-1px) scale(1.04); background: linear-gradient(180deg, rgba(139, 92, 246, 0.90) 0%, rgba(109, 40, 217, 0.82) 100%) !important; border-color: rgba(255, 255, 255, 0.56) !important; color: #fff !important; box-shadow: 0 6px 16px rgba(109, 40, 217, 0.36), var(--pdb-glass-inner) !important; }
        .x-west-match-force:active { transform: scale(0.94); }
        .x-west-match-force.is-hidden { display: none !important; }
        .x-west-match-force.is-loading { cursor: progress !important; opacity: 0.88 !important; background: linear-gradient(180deg, rgba(99, 102, 241, 0.88) 0%, rgba(79, 70, 229, 0.80) 100%) !important; border-color: rgba(255, 255, 255, 0.52) !important; color: #fff !important; animation: pdbWestSpin 0.85s linear infinite; }
        @keyframes pdbWestSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .pdb-qv-static-btn { position: absolute !important; top: 8px !important; right: 8px !important; z-index: 99 !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; height: 26px !important; padding: 0 11px !important; background: linear-gradient(180deg, rgba(139, 92, 246, 0.84) 0%, rgba(109, 40, 217, 0.76) 100%) !important; color: #fff !important; border: 1px solid var(--pdb-glass-rim) !important; border-radius: 999px !important; font-size: 12px !important; font-weight: 700 !important; line-height: 1 !important; cursor: pointer !important; backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; -webkit-backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.28), var(--pdb-glass-inner) !important; text-shadow: 0 1px 2px rgba(15, 23, 42, 0.36); transition: transform 0.18s ease, filter 0.18s ease, box-shadow 0.2s ease !important; }
        .pdb-qv-static-btn:hover { transform: translateY(-1px); filter: brightness(1.07); box-shadow: 0 6px 18px rgba(109, 40, 217, 0.36), var(--pdb-glass-inner) !important; }
        .pdb-qv-static-btn:active { transform: scale(0.96); }
        .jav-filter-btn, #data-manager-btn { display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 6px; background: var(--pdb-glass-light-bg) !important; border: 1px solid var(--pdb-glass-light-border) !important; border-radius: 999px !important; padding: 5px 14px !important; font-size: 12.5px !important; font-weight: 600 !important; color: #1e293b !important; cursor: pointer !important; backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; -webkit-backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; box-shadow: var(--pdb-glass-light-shadow) !important; transition: transform 0.16s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, color 0.2s ease !important; line-height: 1.35 !important; }
        .jav-filter-btn:hover, #data-manager-btn:hover { transform: translateY(-1px); background: var(--pdb-glass-light-hover) !important; border-color: rgba(123, 94, 167, 0.45) !important; color: #0f172a !important; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.98) !important; }
        .jav-filter-btn:active, #data-manager-btn:active { transform: scale(0.96); }
        .jav-filter-btn.active { background: linear-gradient(180deg, rgba(139, 92, 246, 0.90) 0%, rgba(109, 40, 217, 0.82) 100%) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 2px rgba(15, 23, 42, 0.26); box-shadow: 0 4px 14px rgba(109, 40, 217, 0.28), var(--pdb-glass-inner) !important; }
        .west-console-title { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
        .west-console-actions { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .west-manual-match-btn { background: linear-gradient(180deg, rgba(99, 102, 241, 0.90) 0%, rgba(79, 70, 229, 0.82) 100%) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 2px rgba(15, 23, 42, 0.26); box-shadow: 0 4px 14px rgba(79, 70, 229, 0.28), var(--pdb-glass-inner) !important; }
        .west-manual-match-btn:disabled { opacity: 0.65; cursor: progress !important; }
        .west-match-ctrl { position: relative; display: inline-flex; align-items: center; }
        .west-auto-match-btn, .west-recheck-unmatched-btn { position: relative; display: inline-flex !important; align-items: center !important; gap: 6px; overflow: hidden; padding-bottom: 6px !important; }
        .west-auto-match-btn.is-active { background: linear-gradient(180deg, rgba(139, 92, 246, 0.90) 0%, rgba(109, 40, 217, 0.82) 100%) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 2px rgba(15, 23, 42, 0.26); box-shadow: 0 4px 14px rgba(109, 40, 217, 0.28), var(--pdb-glass-inner) !important; }
        .jav-filter-btn.active:hover, .west-manual-match-btn:hover, .west-auto-match-btn.is-active:hover { background: var(--pdb-glass-light-hover) !important; border-color: rgba(123, 94, 167, 0.48) !important; color: #0f172a !important; text-shadow: none !important; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.98) !important; }
        .west-recheck-unmatched-btn.is-running { background: linear-gradient(180deg, rgba(255, 241, 242, 0.94) 0%, rgba(254, 205, 211, 0.84) 100%) !important; border-color: rgba(244, 63, 94, 0.45) !important; color: #be123c !important; box-shadow: 0 3px 12px rgba(244, 63, 94, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.92) !important; }
        .west-recheck-unmatched-btn.is-finished { background: linear-gradient(180deg, rgba(236, 253, 245, 0.94) 0%, rgba(167, 243, 208, 0.84) 100%) !important; border-color: rgba(34, 197, 94, 0.45) !important; color: #15803d !important; box-shadow: 0 3px 12px rgba(34, 197, 94, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.92) !important; }
        .west-auto-match-indicator, .west-recheck-unmatched-indicator { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; opacity: 0.35; background: #94a3b8; transform: scale(0.8); transition: opacity 0.16s ease, transform 0.16s ease, background 0.16s ease, box-shadow 0.16s ease; }
        .west-auto-match-btn.is-active .west-auto-match-indicator { opacity: 1; background: #27e36a; transform: scale(1); box-shadow: 0 0 6px #27e36a, 0 0 12px rgba(39, 227, 106, 0.85); }
        .west-recheck-unmatched-btn.is-running .west-recheck-unmatched-indicator { opacity: 1; background: #ff4d5f; transform: scale(1); box-shadow: 0 0 6px #ff4d5f, 0 0 12px rgba(255, 77, 95, 0.85); }
        .west-recheck-unmatched-btn.is-finished .west-recheck-unmatched-indicator { opacity: 1; background: #27e36a; transform: scale(1); box-shadow: 0 0 6px #27e36a, 0 0 12px rgba(39, 227, 106, 0.85); }
        .west-match-queue-count { display: none; font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; opacity: 0.94; margin-left: 2px; }
        .west-match-ctrl.is-queue-active .west-match-queue-count, .west-match-ctrl.is-queue-finished .west-match-queue-count { display: inline-flex; }
        .west-match-queue-progress { position: absolute; left: 8px; right: 8px; bottom: 2px; height: 3px; border-radius: 99px; background: rgba(15, 23, 42, 0.12); overflow: hidden; opacity: 0; pointer-events: none; transition: opacity 0.18s ease; }
        .west-auto-match-btn.is-active .west-match-queue-progress { background: rgba(255, 255, 255, 0.26); }
        .west-match-ctrl.is-queue-active .west-match-queue-progress, .west-match-ctrl.is-queue-finished .west-match-queue-progress { opacity: 1; }
        .west-match-queue-progress-fill { display: block; width: 0; height: 100%; border-radius: inherit; background: #6366f1; transition: width 0.2s ease; }
        .west-recheck-ctrl .west-match-queue-progress-fill { background: #f43f5e; }
        .west-match-ctrl.is-queue-finished .west-match-queue-progress-fill { background: #22c55e; }
        .west-engine-btn { display: inline-flex; align-items: center; justify-content: center; background: var(--pdb-glass-light-bg) !important; border: 1px solid var(--pdb-glass-light-border) !important; border-radius: 10px !important; padding: 6px 13px !important; font-size: 12.5px !important; font-weight: 600 !important; color: #1e293b !important; backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; -webkit-backdrop-filter: blur(var(--pdb-glass-blur)) saturate(var(--pdb-glass-sat)) !important; box-shadow: var(--pdb-glass-light-shadow) !important; transition: transform 0.16s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, color 0.2s ease !important; }
        .west-engine-btn.active { background: linear-gradient(180deg, rgba(139, 92, 246, 0.90), rgba(109, 40, 217, 0.82)) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 2px rgba(15, 23, 42, 0.28); box-shadow: 0 4px 14px rgba(109, 40, 217, 0.28), var(--pdb-glass-inner) !important; }
        .west-pl-btn { background: linear-gradient(180deg, rgba(20, 184, 166, 0.90), rgba(13, 148, 136, 0.82)) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); box-shadow: 0 4px 12px rgba(13, 148, 136, 0.24), var(--pdb-glass-inner) !important; }
        .west-copy-btn { background: linear-gradient(180deg, rgba(79, 112, 226, 0.90), rgba(59, 91, 210, 0.82)) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); box-shadow: 0 4px 12px rgba(59, 91, 210, 0.24), var(--pdb-glass-inner) !important; }
        #search-subtitle-btn { margin-left: 6px; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); }
        #search-subtitle-btn:not(.pdb-sub-state-cloud) { background: linear-gradient(180deg, rgba(139, 92, 246, 0.90), rgba(109, 40, 217, 0.82)) !important; box-shadow: 0 4px 12px rgba(109, 40, 217, 0.26), var(--pdb-glass-inner) !important; }
        #search-subtitle-btn.pdb-sub-state-cloud { background: linear-gradient(180deg, rgba(34, 197, 94, 0.88), rgba(22, 163, 74, 0.80)) !important; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.24), var(--pdb-glass-inner) !important; }
        .pdb-bm-main-btn { border-top-right-radius: 0 !important; border-bottom-right-radius: 0 !important; }
        .pdb-bm-drop-btn { border-top-left-radius: 0 !important; border-bottom-left-radius: 0 !important; }
        .pdb-bm-btn.pdb-bm-state-local { background: linear-gradient(180deg, rgba(245, 158, 11, 0.90), rgba(217, 119, 6, 0.82)) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); box-shadow: 0 4px 12px rgba(217, 119, 6, 0.24), var(--pdb-glass-inner) !important; }
        .pdb-bm-btn.pdb-bm-state-cloud { background: linear-gradient(180deg, rgba(34, 197, 94, 0.88), rgba(22, 163, 74, 0.80)) !important; border-color: var(--pdb-glass-rim) !important; color: #fff !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); box-shadow: 0 4px 12px rgba(22, 163, 74, 0.24), var(--pdb-glass-inner) !important; }
        .west-engine-btn:hover, .west-engine-btn.active:hover, .west-pl-btn:hover, .west-copy-btn:hover, #search-subtitle-btn:hover, #search-subtitle-btn.pdb-sub-state-cloud:hover, .pdb-bm-btn.pdb-bm-state-local:hover, .pdb-bm-btn.pdb-bm-state-cloud:hover { transform: translateY(-1px); background: var(--pdb-glass-light-hover) !important; border-color: rgba(123, 94, 167, 0.48) !important; color: #0f172a !important; text-shadow: none !important; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.98) !important; }
        .pdb-bm-menu { margin-top: 6px !important; padding: 4px !important; background: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(241, 245, 249, 0.86) 100%) !important; backdrop-filter: blur(16px) saturate(185%) !important; -webkit-backdrop-filter: blur(16px) saturate(185%) !important; border: 1px solid rgba(148, 163, 184, 0.36) !important; border-radius: 12px !important; box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.96) !important; min-width: 108px !important; }
        .pdb-bm-option { padding: 7px 14px !important; border-radius: 8px !important; font-size: 12.5px !important; font-weight: 600 !important; color: #1e293b !important; transition: background 0.16s ease, color 0.16s ease !important; }
        .pdb-bm-option:hover { background: linear-gradient(180deg, rgba(139, 92, 246, 0.16), rgba(109, 40, 217, 0.12)) !important; color: #0f172a !important; }
        #jav-nong-table-wrap { overflow: auto !important; }
        #jav-nong-table { table-layout: auto !important; }
        #jav-nong-table .nong-head-row th:nth-child(n+2) { width: 1% !important; min-width: 0 !important; white-space: nowrap !important; text-align: center !important; }
        .pdb-mag-size-td, .pdb-mag-action-td { width: 1% !important; white-space: nowrap !important; }
        .pdb-mag-offline-td { width: 1% !important; white-space: nowrap !important; text-align: center !important; }
        .pdb-mag-offline-actions { display: inline-flex !important; flex-wrap: nowrap !important; align-items: center !important; justify-content: center !important; gap: 6px !important; white-space: nowrap !important; }
        .nong-offline-btn { display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 4px; padding: 4px 10px !important; border-radius: 999px !important; border: 1px solid var(--pdb-glass-rim) !important; font-size: 12px !important; font-weight: 600 !important; line-height: 1.3 !important; color: #fff !important; cursor: pointer !important; text-decoration: none !important; white-space: nowrap; backdrop-filter: blur(12px) saturate(180%) !important; -webkit-backdrop-filter: blur(12px) saturate(180%) !important; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.14), var(--pdb-glass-inner) !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); transition: transform 0.16s ease, background 0.18s ease, color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease !important; }
        .nong-offline-btn.nong-offline-default { background: linear-gradient(180deg, rgba(20, 184, 166, 0.90), rgba(13, 148, 136, 0.82)) !important; }
        .nong-offline-btn.nong-offline-actor { background: linear-gradient(180deg, rgba(244, 63, 94, 0.88), rgba(225, 29, 72, 0.80)) !important; }
        .nong-offline-btn:hover { transform: translateY(-1px); background: var(--pdb-glass-light-hover) !important; border-color: rgba(123, 94, 167, 0.48) !important; color: #0f172a !important; text-shadow: none !important; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.98) !important; }
        .nong-offline-btn:active { transform: scale(0.96); }
        .nong-offline-btn[data-offline-state="running"] { background: linear-gradient(180deg, rgba(255, 247, 237, 0.96), rgba(254, 215, 170, 0.86)) !important; border-color: rgba(245, 158, 11, 0.5) !important; color: #b45309 !important; text-shadow: none !important; }
        .nong-offline-btn[data-offline-state="done"] { background: linear-gradient(180deg, rgba(245, 243, 255, 0.96), rgba(221, 214, 254, 0.88)) !important; border-color: rgba(139, 92, 246, 0.5) !important; color: #6d28d9 !important; text-shadow: none !important; }
        .nong-offline-btn[data-offline-state="error"] { background: linear-gradient(180deg, rgba(254, 242, 242, 0.96), rgba(254, 202, 202, 0.88)) !important; border-color: rgba(239, 68, 68, 0.5) !important; color: #b91c1c !important; text-shadow: none !important; }
        .zymatch-item-west .buttons button { display: inline-flex; align-items: center; justify-content: center; padding: 6px 13px !important; border-radius: 10px !important; border: 1px solid var(--pdb-glass-rim) !important; color: #fff !important; font-size: 12.5px !important; font-weight: 600 !important; backdrop-filter: blur(12px) saturate(175%) !important; -webkit-backdrop-filter: blur(12px) saturate(175%) !important; box-shadow: 0 3px 10px rgba(15, 23, 42, 0.14), var(--pdb-glass-inner) !important; text-shadow: 0 1px 1px rgba(15, 23, 42, 0.24); transition: transform 0.16s ease, background 0.18s ease, color 0.18s ease, border-color 0.18s ease, box-shadow 0.2s ease !important; }
        .zymatch-item-west .buttons button:not(.has-cover):hover { transform: translateY(-1px); background: var(--pdb-glass-light-hover) !important; border-color: rgba(123, 94, 167, 0.48) !important; color: #0f172a !important; text-shadow: none !important; opacity: 1 !important; box-shadow: 0 5px 14px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.98) !important; }
        .zymatch-item-west .buttons .is-rename { background: linear-gradient(180deg, rgba(79, 112, 226, 0.90), rgba(59, 91, 210, 0.82)) !important; }
        .zymatch-item-west .buttons .is-cover { background: linear-gradient(180deg, rgba(34, 197, 94, 0.88), rgba(22, 163, 74, 0.80)) !important; }
        .zymatch-item-west .buttons .is-cover.has-cover { background: linear-gradient(180deg, rgba(148, 163, 184, 0.78), rgba(100, 116, 139, 0.72)) !important; }
        .zymatch-item-west .buttons .is-delviedo, .zymatch-item-west .buttons .is-delfolder { background: linear-gradient(180deg, rgba(244, 63, 94, 0.88), rgba(225, 29, 72, 0.80)) !important; }
        .zymatch-item-west .buttons .is-clearmatch { background: linear-gradient(180deg, rgba(245, 158, 11, 0.90), rgba(217, 119, 6, 0.82)) !important; }
        .zymatch-item-west .buttons .is-offline { background: linear-gradient(180deg, rgba(20, 184, 166, 0.90), rgba(13, 148, 136, 0.82)) !important; }
        .x-match-btn-wide { border: 1px solid var(--pdb-glass-light-border) !important; background: var(--pdb-glass-light-bg) !important; color: #1e293b !important; border-radius: 10px !important; font-weight: 600; backdrop-filter: blur(12px) saturate(165%) !important; -webkit-backdrop-filter: blur(12px) saturate(165%) !important; box-shadow: var(--pdb-glass-light-shadow) !important; }
        body.filter-mode-matched .w-scene-card:not(:has(.x-west-match:is(.is-success, .is-info, .is-warning, .is-danger))) { display: none !important; }
        body.filter-mode-unmatched .w-scene-card:has(.x-west-match:is(.is-success, .is-info, .is-warning, .is-danger)) { display: none !important; }
        html.dark .x-west-wrap, html.dark .west-unified-box { background: linear-gradient(180deg, rgba(30, 41, 59, 0.84), rgba(15, 23, 42, 0.78)) !important; border-color: rgba(255, 255, 255, 0.14) !important; color: #f1f5f9 !important; }
        html.dark .jav-filter-btn, html.dark #data-manager-btn, html.dark .west-engine-btn, html.dark .x-match-btn-wide { background: linear-gradient(180deg, rgba(51, 65, 85, 0.84), rgba(30, 41, 59, 0.76)) !important; border-color: rgba(255, 255, 255, 0.18) !important; color: #f1f5f9 !important; box-shadow: 0 3px 12px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.16) !important; }
        html.dark .jav-filter-btn:hover, html.dark #data-manager-btn:hover, html.dark .west-engine-btn:hover, html.dark .nong-offline-btn:hover, html.dark .zymatch-item-west .buttons button:not(.has-cover):hover { background: linear-gradient(180deg, rgba(71, 85, 105, 0.90), rgba(51, 65, 85, 0.84)) !important; border-color: rgba(167, 139, 250, 0.5) !important; color: #fff !important; }
        html.dark .pdb-bm-menu { background: linear-gradient(180deg, rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.88)) !important; border-color: rgba(255, 255, 255, 0.18) !important; }
        html.dark .pdb-bm-option { color: #f1f5f9 !important; }
        html.dark .pdb-bm-option:hover { background: rgba(139, 92, 246, 0.28) !important; color: #fff !important; }
    `);

    const WRAPCLASS = 'x-west-wrap';
    const MATCHTAGCLASS = 'x-west-match';
    const MATCHGROUPCLASS = 'x-west-match-group';
    const FORCE_MATCH_CLASS = 'x-west-match-force';
    const OFFLINEBTNCLASS = 'x-west-offline-btn';
    const SCENE_CARD_SELECTOR = '.grid-cols-scene-card .w-scene-card';
    const MATCH_CHANNEL_NAME = 'PornDB.match115';
    const MATCH_INSTANCE_ID = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `pdb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const MATCH_CHANNEL = typeof BroadcastChannel === 'function' ? new BroadcastChannel(MATCH_CHANNEL_NAME) : null;
    const AUTO_MATCH_STORAGE_KEY = 'PornDB.match115.autoEnabled';
    const AUTO_MATCH_EVENT = 'PornDB.match115.autoMatchChanged';
    const RECHECK_UNMATCHED_EVENT = 'PornDB.match115.recheckUnmatched';
    const RECHECK_STATUS_EVENT = 'PornDB.match115.recheckStatusChanged';
    const MATCH_QUEUE_STATUS_EVENT = 'PornDB.match115.queueStatusChanged';
    const UNKNOWN_TXT = '未检测';
    const PENDING_TXT = '匹配中';
    const ERROR_TXT = '匹配失败';
    const UNMATCHED_TXT = '未找到';
    // [ADD] 你提供的基础大厂名单，脚本内部会自动转成小写+去空格进行兼容匹配
    const DEFAULT_STUDIOS = ["blacked", "blackedraw", "deeper", "tushy", "tushyraw", "vixen", "fansdb", "wowgirls", "angelslove", "manyvids", "hegre", "private", "privatestars"];
    // [ADD] 注入过滤系统底层
    const pornFilter = typeof window.PornFilter !== 'undefined' ? new window.PornFilter(DEFAULT_STUDIOS) : null;

    const isAutoMatchEnabled = () => GM_getValue(AUTO_MATCH_STORAGE_KEY, false) === true;

    const setAutoMatchEnabled = (enabled, { broadcast = true } = {}) => {
        const value = Boolean(enabled);
        GM_setValue(AUTO_MATCH_STORAGE_KEY, value);
        window.dispatchEvent(new CustomEvent(AUTO_MATCH_EVENT, { detail: { enabled: value } }));
        if (!value) window.dispatchEvent(new CustomEvent(RECHECK_STATUS_EVENT, { detail: { status: 'idle' } }));
        if (broadcast && MATCH_CHANNEL) {
            try { MATCH_CHANNEL.postMessage({ sender: MATCH_INSTANCE_ID, type: 'autoMatchChanged', enabled: value }); } catch (e) { }
        }
        return value;
    };

    // 2. 基础工具与 115 API 通信模块
    function gmFetch(url, opts = {}) {
        return new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'GET', timeout: 20000, withCredentials: true, anonymous: false, ...opts, url,
                onload(r) { r.loadstuts = true; resolve(r); }, onerror(r) { r.loadstuts = false; resolve(r); },
                ontimeout(r) { r.loadstuts = false; r.finalUrl = url; resolve(r); },
            });
        });
    }
    const getReq = () => typeof Req115 !== 'undefined' ? Req115 : null;
    const getGrant = () => typeof Grant !== 'undefined' ? Grant : null;

    const formatBytes = (bytes) => {
        if (!bytes) return '0KB'; const k = 1024, units = ['KB', 'MB', 'GB', 'TB'];
        const i = Math.max(0, Math.min(Math.floor(Math.log(bytes) / Math.log(k)) - 1, units.length - 1));
        return (bytes / Math.pow(k, i + 1)).toFixed(2) + units[i];
    };
    const getRealChinesePath = (item) => item.realPath || (item.paths && Array.isArray(item.paths) ? item.paths.map(p => p.name || p.file_name).filter(n => n && n !== '网盘').join('/') : item.t || item.pc || '');
    const formatTip = (item) => `[${formatBytes(item.s || item.size || 0)}] ${item.n} ${getRealChinesePath(item) ? '\n' + getRealChinesePath(item) : ''}`;

    // 3. Archiver 队列管理器初始化
    const updateBtnUI = (hash, txt, color, taskUid = '') => {
        const selector = taskUid
            ? `.nong-offline-115[data-taskuid="${taskUid}"]`
            : `.nong-offline-115[data-taskhash="${hash}"]`;
        let targets = document.querySelectorAll(selector);
        if (!targets.length && taskUid) {
            targets = document.querySelectorAll(`.nong-offline-115[data-taskhash="${hash}"]`);
        }
        targets.forEach(b => {
            // 解决小窗和不同环境下的对齐换行问题，强行锁死在一行
            b.style.display = 'inline-flex';
            b.style.alignItems = 'center';
            b.style.justifyContent = 'center';

            // 绿色(#28a745)、橙色(#e07b2a)、黄色(#f39c12) 都属于中间/等待状态 -> 转圈动画
            if (color === '#f39c12' || color === '#28a745' || color === '#e07b2a') {
                b.dataset.offlineState = 'running';
                b.innerHTML = window.PornUIAssets.icons.spinner14 + `<span>${txt}</span>`;
            } else if (color === '#8e44ad') {
                b.dataset.offlineState = 'done';
                b.innerHTML = window.PornUIAssets.icons.success14 + `<span>${txt}</span>`;
            } else if (color === '#dc3545') {
                b.dataset.offlineState = 'error';
                b.innerHTML = window.PornUIAssets.icons.fail14 + `<span>${txt}</span>`;
            }
            if (!b.classList.contains('nong-offline-btn')) b.style.color = color;
            if (color === '#8e44ad' || color === '#28a745') b.style.pointerEvents = 'none';
        });
    };

    const pornArchiver = new window.PornArchiver({
        safeReq115: window.PornDriveAPI.safeReq115.bind(window.PornDriveAPI), req115: getReq(), updateBtnUI, sleep: window.PornDriveAPI.sleep, rand: window.PornDriveAPI.rand,
        triggerAutoMatch: () => { if (document.WESTDETAILS) void doAutoMatch(document, document.WESTDETAILS, { force: true, manual: true }); }
    });
    if (pornArchiver.getQueue().length) pornArchiver.scheduleNextPoll(18000, 30000);

    const magnetUI = new window.PornMagnetUI({
        pornArchiver: pornArchiver,
        gmFetch: gmFetch,
        updateBtnUI: updateBtnUI
    });

    // 兼容油猴缓存旧版 PornPack.MagnetUI.lib.js：若旧版未包含按女演员离线按钮，运行时自动补齐
    if (magnetUI && typeof magnetUI.buildOfflineActionsHtml !== 'function') {
        const escapeAttr = (v = '') => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const getFemaleActors = (details = {}) => {
            const rawList = Array.isArray(details.actors) && details.actors.length
                ? details.actors
                : (details.actor && details.actor !== 'Unknown_Actor' ? String(details.actor).split(/\s*&\s*/) : []);
            return [...new Set(rawList
                .map((n) => String(n || '').split('(')[0].replace(window.PornParser?.REGEX_ILLEGAL_PATH || /[\\/:*?"<>|]/g, '').trim())
                .filter((n) => n && n !== 'Unknown_Actor' && n !== '未知演员'))];
        };
        const origFillTable = magnetUI.fillTable.bind(magnetUI);
        magnetUI.fillTable = function (table, data, details) {
            origFillTable(table, data, details);
            const actors = getFemaleActors(details);
            table.querySelectorAll('tr:not(.nong-head-row)').forEach((tr) => {
                const defaultBtn = tr.querySelector('.nong-offline-115');
                if (!defaultBtn || tr.querySelector('.pdb-mag-offline-actions')) return;
                const td = defaultBtn.closest('td');
                if (!td) return;
                td.classList.add('pdb-mag-offline-td');
                const mag = defaultBtn.dataset.mag || '';
                const title = tr.querySelector('.pdb-mag-name-box')?.getAttribute('title') || '';
                const defaultActor = (details?.actor && details.actor !== 'Unknown_Actor' ? details.actor : '未知演员')
                    .replace(window.PornParser?.REGEX_ILLEGAL_PATH || /[\\/:*?"<>|]/g, '').trim() || '未知演员';
                const box = document.createElement('div');
                box.className = 'pdb-mag-offline-actions';
                defaultBtn.classList.add('nong-offline-btn', 'nong-offline-default');
                defaultBtn.dataset.label = '离线刮削';
                defaultBtn.title = `按默认目录离线刮削：欧美演员/${defaultActor}`;
                td.innerHTML = '';
                box.appendChild(defaultBtn);
                actors.forEach((actor) => {
                    const actorBtn = document.createElement('button');
                    actorBtn.type = 'button';
                    actorBtn.className = 'nong-offline-115 nong-offline-btn nong-offline-actor';
                    actorBtn.dataset.mag = mag;
                    actorBtn.dataset.actor = actor;
                    actorBtn.dataset.label = actor;
                    actorBtn.title = `直接离线刮削到女演员目录：欧美演员/${actor}`;
                    actorBtn.textContent = actor;
                    actorBtn.onclick = async (e) => {
                        e.preventDefault(); e.stopPropagation();
                        if (actorBtn.dataset.busy === '1') return;
                        const spinner = window.PornUIAssets.icons.spinner14;
                        actorBtn.dataset.busy = '1';
                        actorBtn.dataset.offlineState = 'running';
                        actorBtn.innerHTML = spinner + '<span>建目录...</span>';
                        try {
                            const root = await window.PornDriveAPI.ensureDir('0', '欧美演员');
                            const safeActor = actor.replace(window.PornParser?.REGEX_ILLEGAL_PATH || /[\\/:*?"<>|]/g, '').trim() || '未知演员';
                            const targetCid = await window.PornDriveAPI.ensureDir(root, safeActor);
                            actorBtn.innerHTML = spinner + '<span>推送...</span>';
                            const addRes = await window.PornDriveAPI.addOfflineTask(mag, targetCid);
                            const realHash = (addRes.info_hash || (mag.match(/btih:([0-9a-zA-Z]{32,40})/i) || [])[1] || '').toLowerCase();
                            const taskUid = `${realHash}::${safeActor}::${Date.now()}`;
                            actorBtn.dataset.taskhash = realHash;
                            actorBtn.dataset.taskuid = taskUid;
                            const tags = hasChineseSubtitleTag(title) ? ' 中文' : '';
                            const cleanNewName = `${buildStandardizedArchiveName(details)}${tags}`.trim();
                            pornArchiver.addTask({
                                hash: realHash, taskUid, targetActor: safeActor, matchKey: details.matchPrefix || details.dateStr || '',
                                newName: cleanNewName, rawTitle: title, cid: targetCid, baseAlpha: details.baseAlpha || '', dateStr: details.dateStr || '',
                                actors: [safeActor], finalDirArray: ['欧美演员', safeActor, cleanNewName],
                                coverUrl: details.coverUrl, coverName: `${details.baseAlpha}.${details.dateStr}.cover.jpg`,
                                time: Date.now(), stage: 'task', retryCount: 0, failCount: 0, lastError: ''
                            });
                            actorBtn.innerHTML = spinner + '<span>已排队</span>';
                        } catch (err) {
                            alert('磁力离线刮削失败：\n' + err.message);
                            actorBtn.dataset.offlineState = 'error';
                            actorBtn.innerHTML = window.PornUIAssets.icons.fail14 + '<span>失败</span>';
                            setTimeout(() => { actorBtn.dataset.busy = '0'; delete actorBtn.dataset.offlineState; actorBtn.textContent = actor; }, 5000);
                        }
                    };
                    box.appendChild(actorBtn);
                });
                td.appendChild(box);
            });
            const thList = table.querySelectorAll('.nong-head-row th');
            for (let i = 1; i < thList.length; i++) {
                thList[i].style.width = '1%';
                thList[i].style.minWidth = '';
                thList[i].style.whiteSpace = 'nowrap';
            }
        };
    }
    // 可关闭小窗功能
    const quickView = typeof window.PornQuickView !== 'undefined' ? new window.PornQuickView({
        gmFetch: gmFetch,
        magnetUI: magnetUI,
        doAutoMatch: doAutoMatch
    }) : null;

    // 4. UI 渲染：匹配标签与瀑布流加载
    // Detect -C/_C only next to a date or at the end of a filename title.
    const hasChineseSubtitleTag = (name = '') => {
        const base = String(name).replace(/\.[^.]+$/, '');
        return /\u4e2d\u5b57|\u5b57\u5e55|\b(?:chs|cht|sub)\b/i.test(base)
            || /\b\d{2,4}[._-]\d{1,2}[._-]\d{1,2}(?:[._ -]*[-_]c)(?=$|[._ -])/i.test(base)
            || /(?:-c|_c)$/i.test(base);
    };

    const ensureMatchTagNodes = (item) => {
        let group = item.querySelector(`:scope > .${MATCHGROUPCLASS}`);
        if (!group) {
            item.style.position = 'relative';
            const strayTag = item.querySelector(`:scope > .${MATCHTAGCLASS}`);
            if (strayTag) strayTag.remove();
            item.insertAdjacentHTML(
                'beforeend',
                `<span class="${MATCHGROUPCLASS}"><a href="javascript:void(0);" class="tag is-unknown ${MATCHTAGCLASS}" data-state="unknown">${UNKNOWN_TXT}</a><button type="button" class="${FORCE_MATCH_CLASS}" title="手动匹配 115" aria-label="手动匹配 115">↻</button></span>`
            );
            group = item.querySelector(`:scope > .${MATCHGROUPCLASS}`);
        }
        return {
            group,
            node: group.querySelector(`.${MATCHTAGCLASS}`),
            forceBtn: group.querySelector(`.${FORCE_MATCH_CLASS}`),
        };
    };

    const setParentCardMatchStatus = (item, status) => {
        const parentCard = item.closest('.w-scene-card') || item.closest('.west-detail-player');
        if (parentCard && parentCard.dataset.matchStatus !== status) {
            parentCard.dataset.matchStatus = status;
        }
    };

    const applyMatchTagState = (item, videos = [], { manual = false } = {}) => {
        if (!item) return;
        if (!manual && item.dataset.westManualPending) return;
        delete item.dataset.westObserved;
        delete item.dataset.westPending;

        const { node, forceBtn } = ensureMatchTagNodes(item);
        const list = Array.isArray(videos) ? videos : [];
        const len = list.length;
        const newText = len ? `${len} 部` : UNMATCHED_TXT;
        let newClass = `tag is-normal ${MATCHTAGCLASS}`;
        let newTitle = '未找到匹配影片；点击或点击右侧 ↻ 手动重新匹配 115';
        let newCid = '';
        let status = 'none';
        const stateName = len ? 'matched' : 'unmatched';

        if (len) {
            const hasZh = list.some(v => hasChineseSubtitleTag(v.n));
            const has4k = list.some(v => /4k|2160p/i.test(v.n));
            let className = 'is-success'; status = 'success';

            if (has4k && hasZh) { className = 'is-danger'; status = 'danger'; }
            else if (hasZh) { className = 'is-warning'; status = 'warning'; }
            else if (has4k) { className = 'is-info'; status = 'info'; }

            newClass = `tag ${className} ${MATCHTAGCLASS}`;
            newTitle = list.map(v => formatTip(v)).join('\n\n');
            newCid = String(list[0].cid || '');
        }

        if (node.textContent !== newText) node.textContent = newText;
        if (node.className !== newClass) node.className = newClass;
        if (node.title !== newTitle) node.title = newTitle;
        if (node.dataset.cid !== newCid) node.dataset.cid = newCid;
        if (node.dataset.state !== stateName) node.dataset.state = stateName;
        if (node.style.opacity !== '') node.style.opacity = '';

        if (forceBtn) {
            forceBtn.classList.remove('is-hidden', 'is-loading');
            forceBtn.disabled = false;
            forceBtn.title = '手动强制重新匹配 115';
        }

        setParentCardMatchStatus(item, status);
        if (window.PornSubtitle) {
            void window.PornSubtitle.refreshCardIndicator(item, list);
        }
    };

    const applyMatchTagUnknown = (item, { manual = false } = {}) => {
        if (!item) return;
        if (!manual && item.dataset.westManualPending) return;
        delete item.dataset.westObserved;
        delete item.dataset.westPending;

        const { node, forceBtn } = ensureMatchTagNodes(item);
        const newClass = `tag is-unknown ${MATCHTAGCLASS}`;
        const newTitle = '尚未检测 115 是否存在视频；点击或点击右侧 ↻ 手动匹配 115';
        if (node.textContent !== UNKNOWN_TXT) node.textContent = UNKNOWN_TXT;
        if (node.className !== newClass) node.className = newClass;
        if (node.title !== newTitle) node.title = newTitle;
        if (node.dataset.cid !== '') node.dataset.cid = '';
        if (node.dataset.state !== 'unknown') node.dataset.state = 'unknown';
        if (node.style.opacity !== '') node.style.opacity = '';

        if (forceBtn) {
            forceBtn.classList.remove('is-hidden', 'is-loading');
            forceBtn.disabled = false;
            forceBtn.title = '手动匹配 115';
        }

        setParentCardMatchStatus(item, 'unknown');
        if (window.PornSubtitle) {
            void window.PornSubtitle.refreshCardIndicator(item, []);
        }
    };

    const applyMatchTagPending = (item, { manual = false } = {}) => {
        if (!item) return;
        if (!manual && item.dataset.westManualPending) return;

        const { node, forceBtn } = ensureMatchTagNodes(item);
        const newClass = `tag is-pending ${MATCHTAGCLASS}`;
        if (node.textContent !== PENDING_TXT) node.textContent = PENDING_TXT;
        if (node.className !== newClass) node.className = newClass;
        node.title = '正在 115 搜索匹配...';
        node.dataset.state = 'pending';
        if (node.style.opacity !== '') node.style.opacity = '';

        if (forceBtn) {
            forceBtn.classList.remove('is-hidden');
            forceBtn.classList.add('is-loading');
            forceBtn.disabled = true;
            forceBtn.title = '正在匹配 115...';
        }
        setParentCardMatchStatus(item, 'pending');
    };

    const applyMatchTagError = (item, error, fallbackState = null, { manual = false } = {}) => {
        if (!item) return;
        if (!manual && item.dataset.westManualPending) return;
        delete item.dataset.westPending;

        const reason = String(error?.message || '请稍后重试').slice(0, 180);
        if (fallbackState?.data?.length) {
            applyMatchTagState(item, fallbackState.data, { manual });
            const tag = item.querySelector(`.${MATCHTAGCLASS}`);
            if (tag) tag.title = `本次刷新失败：${reason}\n${tag.title}`;
            return;
        }

        const { node, forceBtn } = ensureMatchTagNodes(item);
        const newClass = `tag is-error ${MATCHTAGCLASS}`;
        if (node.textContent !== ERROR_TXT) node.textContent = ERROR_TXT;
        if (node.className !== newClass) node.className = newClass;
        node.title = `${reason}；点击或点击右侧 ↻ 重试`;
        node.dataset.cid = '';
        node.dataset.state = 'error';
        if (node.style.opacity !== '') node.style.opacity = '';

        if (forceBtn) {
            forceBtn.classList.remove('is-hidden', 'is-loading');
            forceBtn.disabled = false;
            forceBtn.title = '重新尝试匹配 115';
        }
        setParentCardMatchStatus(item, 'error');
    };

    const applyMatchTagFromStoredState = (item, state, options = {}) => {
        if (!state || (state.needsResolve && !state.data?.length)) {
            applyMatchTagUnknown(item, options);
            return;
        }
        applyMatchTagState(item, state.data || [], options);
    };

    const isDisplayedSceneCard = (node) => {
        if (!(node instanceof Element)) return false;
        const card = node.matches('.w-scene-card') ? node : node.closest('.w-scene-card');
        if (!card?.isConnected) return false;
        if (card.hidden || card.dataset.studioHidden === '1') return false;
        if (document.body) {
            if (document.body.classList.contains('filter-mode-matched')) {
                const tag = card.querySelector(`.${MATCHTAGCLASS}`);
                if (!tag || !['is-success', 'is-info', 'is-warning', 'is-danger'].some(c => tag.classList.contains(c))) return false;
            }
            if (document.body.classList.contains('filter-mode-unmatched')) {
                const tag = card.querySelector(`.${MATCHTAGCLASS}`);
                if (tag && ['is-success', 'is-info', 'is-warning', 'is-danger'].some(c => tag.classList.contains(c))) return false;
            }
        }
        for (let current = card; current && current !== document.documentElement; current = current.parentElement) {
            if (current.hidden) return false;
            if (current.classList?.contains('west-similar-grid-node') && document.body?.classList.contains('west-similar-collapsed')) return false;
            const style = window.getComputedStyle ? window.getComputedStyle(current) : null;
            if (style && (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')) return false;
        }
        return true;
    };

    const getDisplayedSceneCards = (doc = document) => [...doc.querySelectorAll(SCENE_CARD_SELECTOR)].filter(isDisplayedSceneCard);

    // 实例化：高并发智能调度引擎（支持自动匹配 / 重检未匹配 / 手动直通）
    const pornDispatcher = new window.PornDispatcher({
        getReq,
        getWestCache: (k) => window.PornDriveAPI.getMatchCache(k),
        getMatchState: (k) => window.PornDriveAPI.getMatchState(k),
        commitMatchState: (k, patch) => window.PornDriveAPI.commitMatchState(k, patch),
        onStateCommitted: (prefixKey) => {
            refreshCardsFromMatchCache(prefixKey, null, { allowEmpty: true });
            notifyMatchCacheChanged(prefixKey);
        },
        onQueueStatus: (detail) => {
            window.dispatchEvent(new CustomEvent(MATCH_QUEUE_STATUS_EVENT, { detail }));
        },
        setWestCache: (k, v) => window.PornDriveAPI.setMatchCache(k, v),
        applyMatchTagState,
        applyMatchTagPending,
        applyMatchTagUnknown,
        applyMatchTagError,
        isAutoMatchEnabled,
        isDisplayedItem: isDisplayedSceneCard,
        sleep: window.PornDriveAPI.sleep
    });

    // 【性能核武】：建一个内存映射表。不管 Vue 怎么销毁重建卡片，只要链接一样，瞬间从内存拿结果！
    const westFingerprintMap = new Map();
    let recheckSession = null;
    let recheckStatus = 'idle';
    const lastQueueStatus = { auto: null, recheck: null };
    let visibilityQueueScheduled = false;

    const finishRecheckWhenExhausted = () => {
        if (!recheckSession?.active) return;
        if (recheckSession.pending > 0) return;
        recheckSession.active = false;
        pornDispatcher.setLaneStatus('recheck', 'finished');
        window.dispatchEvent(new CustomEvent(RECHECK_STATUS_EVENT, { detail: { status: 'finished' } }));
    };

    const cancelRecheckSession = ({ status = 'idle' } = {}) => {
        recheckSession = null;
        pornDispatcher.cancelRecheck();
        window.dispatchEvent(new CustomEvent(RECHECK_STATUS_EVENT, { detail: { status } }));
    };

    const collectRecheckCards = (cards) => {
        if (!recheckSession?.active) return 0;
        const targets = [...cards].filter(card => {
            if (!isDisplayedSceneCard(card) || card.dataset.westRecheckSession === recheckSession.id) return false;
            if (card.dataset.westPending === '1' || card.dataset.westManualPending) return false;
            const details = getMatchHostDetails(card);
            if (!details?.isValid) return false;
            const prefix = details.matchPrefix || details.dateStr;
            if (!prefix) return false;
            const state = window.PornDriveAPI.getMatchState(prefix);
            // 仅重检本次会话开始前就已记录为未找到的影片，避免本轮刚探测出的空结果被重复搜索
            if (state?.status !== 'unmatched' || state.needsResolve || Number(state.updatedAt || 0) > recheckSession.startedAt) return false;
            card.dataset.westRecheckSession = recheckSession.id;
            return true;
        });

        if (!targets.length) return 0;

        let queuedCount = 0;
        targets.forEach(card => {
            const details = getMatchHostDetails(card);
            if (!details?.isValid) return;
            const dispatched = pornDispatcher.dispatch(card, details, {
                force: true,
                recheck: true,
                onSettled: () => {
                    if (recheckSession) recheckSession.pending = Math.max(0, recheckSession.pending - 1);
                    requestAnimationFrame(finishRecheckWhenExhausted);
                }
            });
            if (dispatched) {
                queuedCount += 1;
                recheckSession.pending += 1;
            } else {
                delete card.dataset.westRecheckSession;
            }
        });

        if (queuedCount > 0) {
            pornDispatcher.setLaneStatus('recheck', 'running');
            window.dispatchEvent(new CustomEvent(RECHECK_STATUS_EVENT, { detail: { status: 'running' } }));
        }
        return queuedCount;
    };

    const queueDisplayedAutoCards = () => {
        pornDispatcher.pruneDisconnected();
        const displayed = getDisplayedSceneCards(document);
        if (recheckSession?.active) {
            collectRecheckCards(displayed);
            requestAnimationFrame(finishRecheckWhenExhausted);
        }
        if (!isAutoMatchEnabled()) return;

        displayed.forEach(card => {
            if (card.dataset.westPending === '1' || card.dataset.westManualPending) return;
            const details = getMatchHostDetails(card);
            if (!details?.isValid) return;
            const prefix = details.matchPrefix || details.dateStr;
            if (!prefix) return;
            const state = window.PornDriveAPI.getMatchState(prefix);
            if (!state || state.needsResolve) {
                pornDispatcher.dispatch(card, details, { auto: true });
            }
        });
    };

    const scheduleDisplayedAutoCards = () => {
        if (visibilityQueueScheduled) return;
        visibilityQueueScheduled = true;
        requestAnimationFrame(() => {
            visibilityQueueScheduled = false;
            queueDisplayedAutoCards();
        });
    };

    // 【CPU 性能核武】：支持全量扫描（首次/SPA）和增量注入；默认仅读取本地缓存水合，绝不自动发起 115 搜索
    function bindWaterfallObserver(doc, cardList) {
        let cards = cardList;
        if (!cards) {
            cards = doc.querySelectorAll(SCENE_CARD_SELECTOR);
        }
        if (!cards.length) return;

        let hasHydratedCards = false;
        cards.forEach(item => {
            const aNode = item.querySelector('a[href*="/scenes/"]');
            const cardId = aNode ? aNode.getAttribute('href') : null;
            if (!cardId) return;

            // [MOD] 核心修复 1：使用 href 链接作为锁，彻底解决 Vue 框架 DOM 节点复用导致的状态锁死问题！
            if (item.dataset.westProcessed === cardId) return;
            item.dataset.westProcessed = cardId;

            // [MOD] 复用的节点必须清空旧匹配标签和排队状态
            delete item.dataset.westObserved;
            delete item.dataset.westQueued;
            delete item.dataset.westPending;
            delete item.dataset.westManualUid;
            delete item.dataset.westManualPending;
            delete item.dataset.westRecheckSession;
            const oldGroup = item.querySelector(`.${MATCHGROUPCLASS}`);
            if (oldGroup) oldGroup.remove();
            const oldTag = item.querySelector(`.${MATCHTAGCLASS}`);
            if (oldTag) oldTag.remove();

            // [MOD] 核心修复 2：提前解析校验，如果是还没渲染完的空卡片，取消锁定留给下次 Mutation 重试，杜绝卡死！
            const details = window.PornParser.parseWaterfallDetails(item);
            if (!details.isValid) {
                delete item.dataset.westProcessed;
                return;
            }
            westFingerprintMap.set(cardId, details);

            const matchPrefix = details.matchPrefix || details.dateStr;
            item.dataset.westCardId = cardId;
            item.dataset.westMatchedId = matchPrefix;

            // 仅做本地缓存水合：无缓存显示“未检测”，有缓存立即显示命中/未找到，零 115 网络请求
            const storedState = window.PornDriveAPI.getMatchState(matchPrefix);
            applyMatchTagFromStoredState(item, storedState);
            hasHydratedCards = true;
        });

        if (hasHydratedCards && (isAutoMatchEnabled() || recheckSession?.active)) {
            scheduleDisplayedAutoCards();
        }
    }

    const getCardMatchPrefix = (card) => {
        if (!card) return '';
        if (card.dataset.westMatchedId) return card.dataset.westMatchedId;

        const cardId = card.dataset.westCardId || card.querySelector('a[href*="/scenes/"]')?.getAttribute('href') || '';
        const cachedDetails = cardId ? westFingerprintMap.get(cardId) : null;
        const parsedDetails = cachedDetails || window.PornParser.parseWaterfallDetails(card);
        const prefixKey = parsedDetails?.matchPrefix || parsedDetails?.dateStr || '';

        if (prefixKey) {
            card.dataset.westMatchedId = prefixKey;
            if (cardId) {
                card.dataset.westCardId = cardId;
                if (!cachedDetails && parsedDetails?.isValid) westFingerprintMap.set(cardId, parsedDetails);
            }
        }
        return prefixKey;
    };

    const getMatchHostDetails = (host) => {
        if (!host) return null;
        if (host.classList?.contains('west-detail-player')) return document.WESTDETAILS || null;
        const cardId = host?.dataset?.westCardId || host?.querySelector('a[href*="/scenes/"]')?.getAttribute('href') || '';
        return westFingerprintMap.get(cardId) || window.PornParser.parseWaterfallDetails(host);
    };

    const queueManualCardMatch = async (host, details) => {
        if (!host) return;
        if (host.classList?.contains('west-detail-player')) {
            const detailData = details || document.WESTDETAILS;
            if (detailData?.isValid) await doAutoMatch(document, detailData, { force: true, manual: true });
            return;
        }

        const resolvedDetails = details?.isValid ? details : getMatchHostDetails(host);
        if (!resolvedDetails?.isValid) return;

        const prefix = resolvedDetails.matchPrefix || resolvedDetails.dateStr;
        if (!prefix) return;

        const { forceBtn } = ensureMatchTagNodes(host);
        const fallbackState = window.PornDriveAPI.getMatchState(prefix);
        const expectedRevision = fallbackState?.revision || 0;

        // 单卡手动匹配独立直通：取消同前缀后台队列任务，绕过自动队列与跨标签限流槽
        pornDispatcher.cancelForPrefix(prefix, { resetUI: false });

        const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : `manual_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        host.dataset.westManualUid = requestId;
        host.dataset.westManualPending = requestId;
        delete host.dataset.westPending;

        applyMatchTagPending(host, { manual: true });

        try {
            const videos = await pornDispatcher.withTimeout(
                pornDispatcher.findVideos(resolvedDetails, { manual: true }),
                '115 手动匹配请求超时'
            );
            if (host.dataset.westManualUid !== requestId) return;

            const result = window.PornDriveAPI.commitMatchState(prefix, {
                data: videos,
                status: videos.length ? 'matched' : 'unmatched',
                source: 'manual',
                needsResolve: false,
                expectedRevision,
            });
            const finalState = result.state || window.PornDriveAPI.getMatchState(prefix);
            delete host.dataset.westManualPending;
            applyMatchTagFromStoredState(host, finalState, { manual: true });
            refreshCardsFromMatchCache(prefix, host, { allowEmpty: true });
            if (result.committed) notifyMatchCacheChanged(prefix);
        } catch (err) {
            if (host.dataset.westManualUid !== requestId) return;
            delete host.dataset.westManualPending;
            applyMatchTagError(host, err, fallbackState, { manual: true });
            console.warn('[PornDB-115] manual card match failed', err?.message || err);
        } finally {
            if (host.dataset.westManualUid === requestId) {
                delete host.dataset.westManualUid;
                delete host.dataset.westManualPending;
                delete host.dataset.westPending;
                if (forceBtn) {
                    forceBtn.disabled = false;
                    forceBtn.classList.remove('is-loading');
                }
            }
        }
    };

    // 单卡交互：点击 ↻ 立即强制重匹配；未检测/未找到/失败状态下左键直接手动匹配；右键任何状态均强制手动匹配
    document.addEventListener('click', (event) => {
        const forceBtn = event.target.closest(`.${FORCE_MATCH_CLASS}`);
        if (forceBtn) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            if (forceBtn.disabled) return;
            const host = forceBtn.closest('.w-scene-card, .west-detail-player');
            const details = getMatchHostDetails(host);
            if (host && details?.isValid) void queueManualCardMatch(host, details);
            return;
        }

        const tag = event.target.closest(`.${MATCHTAGCLASS}`);
        if (!tag) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        const host = tag.closest('.w-scene-card, .west-detail-player');
        const detailState = getMatchHostDetails(host);
        const prefixKey = detailState?.matchPrefix || detailState?.dateStr || getCardMatchPrefix(host);

        if (tag.dataset.state === 'pending') return;
        if (tag.dataset.state === 'matched') {
            if (prefixKey) refreshCardsFromMatchCache(prefixKey, host, { allowEmpty: true });
            return;
        }
        if (host && detailState?.isValid) {
            void queueManualCardMatch(host, detailState);
        }
    }, true);

    document.addEventListener('contextmenu', (event) => {
        const tag = event.target.closest(`.${MATCHTAGCLASS}`);
        if (!tag) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        const host = tag.closest('.w-scene-card, .west-detail-player');
        const details = getMatchHostDetails(host);
        if (host && details?.isValid) void queueManualCardMatch(host, details);
    }, true);

    const quickViewChangedPrefixes = new Set();

    const notifyMatchCacheChanged = (prefixKey) => {
        if (!prefixKey) return;
        const revision = window.PornDriveAPI.getMatchState(prefixKey)?.revision || 0;
        const payload = { sender: MATCH_INSTANCE_ID, type: 'West_MatchState_Updated', detail: { prefixKey, revision } };
        if (window.self !== window.top && window.parent) {
            window.parent.postMessage(payload, location.origin);
        }
        if (MATCH_CHANNEL) {
            try { MATCH_CHANNEL.postMessage(payload); } catch (e) { }
        }
    };

    const refreshCardsFromMatchCache = (prefixKey, sourceCard = null, { allowEmpty = false, forceManual = false } = {}) => {
        if (!prefixKey || typeof window.PornDriveAPI === 'undefined') return;

        const cards = [];
        const pushCard = (card) => {
            if (!card || cards.includes(card)) return;
            card.dataset.westMatchedId = prefixKey;
            cards.push(card);
        };

        pushCard(sourceCard);
        document.querySelectorAll(SCENE_CARD_SELECTOR).forEach(card => {
            if (getCardMatchPrefix(card) === prefixKey) pushCard(card);
        });
        const detailPlayer = document.querySelector('.west-detail-player');
        if (detailPlayer && (document.WESTDETAILS?.matchPrefix || document.WESTDETAILS?.dateStr) === prefixKey) {
            pushCard(detailPlayer);
        }
        if (!cards.length) return;

        window.PornDriveAPI.clearMatchStateMemory(prefixKey);
        const latestState = window.PornDriveAPI.getMatchState(prefixKey);
        if (!latestState && !allowEmpty) return;

        cards.forEach(card => {
            if (forceManual) {
                delete card.dataset.westManualUid;
                delete card.dataset.westManualPending;
            }
            applyMatchTagFromStoredState(card, latestState, { manual: forceManual });
            if (window.PornSubtitle && latestState?.data?.length) {
                void window.PornSubtitle.refreshCardIndicator(card, latestState.data, { force: true });
            }
        });
    };

    // 5. 页面操作栏与详情控制台的「自动匹配 / 重检未匹配」控件
    const buildQueueProgressElements = (btn, lane) => {
        const count = document.createElement('span');
        count.className = `west-match-queue-count west-${lane}-queue-count`;
        const track = document.createElement('span');
        track.className = 'west-match-queue-progress';
        const fill = document.createElement('span');
        fill.className = 'west-match-queue-progress-fill';
        track.appendChild(fill);
        btn.appendChild(count);
        btn.appendChild(track);
        return { count, track, fill };
    };

    const updateQueueControlUI = (doc, detail) => {
        const lane = detail?.lane;
        if (lane !== 'auto' && lane !== 'recheck') return;
        const { status = 'idle', total = 0, completed = 0, failed = 0 } = detail || {};
        const active = total > 0 && status !== 'idle' && status !== 'cancelled';
        const pct = total ? Math.min(100, Math.round((completed / total) * 100)) : 0;
        const prefix = lane === 'auto' ? `检测 ${completed}/${total}` : `重检 ${completed}/${total}`;
        const label = active ? `${prefix}${failed ? ` · 失败 ${failed}` : ''}` : '';

        doc.querySelectorAll(`.west-${lane}-ctrl`).forEach(wrap => {
            const count = wrap.querySelector(`.west-${lane}-queue-count`);
            const fill = wrap.querySelector('.west-match-queue-progress-fill');
            if (count) count.textContent = label;
            if (fill) fill.style.width = `${pct}%`;
            wrap.classList.toggle('is-queue-active', active);
            wrap.classList.toggle('is-queue-finished', status === 'finished' && total > 0);
            wrap.title = active ? `${prefix}${failed ? `（失败 ${failed}）` : ''}` : '';
        });
    };

    const renderAutoToggleButtons = (doc, enabled) => {
        doc.querySelectorAll('.west-auto-match-btn').forEach(btn => {
            btn.classList.toggle('is-active', enabled);
            btn.setAttribute('aria-pressed', String(enabled));
            btn.title = enabled ? '自动匹配已开启：点击关闭并停止后台检测' : '当前为手动匹配模式：点击开启自动匹配';
        });
    };

    const renderRecheckButtons = (doc, status) => {
        doc.querySelectorAll('.west-recheck-unmatched-btn').forEach(btn => {
            btn.classList.toggle('is-running', status === 'running' || status === 'waiting');
            btn.classList.toggle('is-finished', status === 'finished');
            btn.title = status === 'running'
                ? '正在重检当前页未找到的影片，再次点击可取消'
                : '重新检测当前页已缓存为“未找到”的影片';
        });
    };

    const createAutoMatchControl = (doc, id) => {
        const wrap = doc.createElement('span');
        wrap.className = 'west-match-ctrl west-auto-ctrl';
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.id = id;
        btn.className = 'jav-filter-btn west-auto-match-btn';
        const text = doc.createElement('span');
        text.textContent = '自动匹配';
        const dot = doc.createElement('span');
        dot.className = 'west-auto-match-indicator';
        dot.setAttribute('aria-hidden', 'true');
        btn.appendChild(text);
        btn.appendChild(dot);
        buildQueueProgressElements(btn, 'auto');
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setAutoMatchEnabled(!isAutoMatchEnabled());
        });
        wrap.appendChild(btn);
        return wrap;
    };

    const createRecheckControl = (doc, id) => {
        const wrap = doc.createElement('span');
        wrap.className = 'west-match-ctrl west-recheck-ctrl';
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.id = id;
        btn.className = 'jav-filter-btn west-recheck-unmatched-btn';
        const text = doc.createElement('span');
        text.textContent = '重检未匹配';
        const dot = doc.createElement('span');
        dot.className = 'west-recheck-unmatched-indicator';
        dot.setAttribute('aria-hidden', 'true');
        btn.appendChild(text);
        btn.appendChild(dot);
        buildQueueProgressElements(btn, 'recheck');
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.dispatchEvent(new CustomEvent(RECHECK_UNMATCHED_EVENT));
        });
        wrap.appendChild(btn);
        return wrap;
    };

    const ensureMatchControls = (doc) => {
        const group = doc.getElementById('jav-filter-group') || window.PornDOMTweaks?.getOrCreateActionBar(doc);
        if (group) {
            if (!doc.getElementById('west-auto-match-btn')) {
                group.appendChild(createAutoMatchControl(doc, 'west-auto-match-btn'));
            }
            if (doc.querySelector(SCENE_CARD_SELECTOR) && !doc.getElementById('west-recheck-unmatched-btn')) {
                group.appendChild(createRecheckControl(doc, 'west-recheck-unmatched-btn'));
            }
        }

        const consoleActions = doc.querySelector('.west-console-actions');
        if (consoleActions && !doc.getElementById('west-detail-auto-match-btn')) {
            consoleActions.appendChild(createAutoMatchControl(doc, 'west-detail-auto-match-btn'));
        }

        renderAutoToggleButtons(doc, isAutoMatchEnabled());
        renderRecheckButtons(doc, recheckStatus);
        if (lastQueueStatus.auto) updateQueueControlUI(doc, lastQueueStatus.auto);
        if (lastQueueStatus.recheck) updateQueueControlUI(doc, lastQueueStatus.recheck);
    };

    window.addEventListener(MATCH_QUEUE_STATUS_EVENT, ({ detail }) => {
        if (detail?.lane === 'auto' || detail?.lane === 'recheck') {
            lastQueueStatus[detail.lane] = detail;
        }
        updateQueueControlUI(document, detail);
    });
    window.addEventListener(RECHECK_STATUS_EVENT, ({ detail }) => {
        recheckStatus = detail?.status || 'idle';
        renderRecheckButtons(document, recheckStatus);
    });
    window.addEventListener(AUTO_MATCH_EVENT, ({ detail }) => {
        const enabled = Boolean(detail?.enabled);
        renderAutoToggleButtons(document, enabled);
        if (enabled) {
            queueDisplayedAutoCards();
            const wrap = document.querySelector(`.${WRAPCLASS}`);
            const detailBtn = wrap?.querySelector('#west-detail-match-btn');
            if (document.WESTDETAILS?.isValid && detailBtn?.dataset.waitingManual === '1') {
                void doAutoMatch(document, document.WESTDETAILS, { force: false });
            }
        } else {
            cancelRecheckSession({ status: 'idle' });
            pornDispatcher.cancelAuto();
        }
    });

    window.addEventListener(RECHECK_UNMATCHED_EVENT, () => {
        if (recheckSession?.active) {
            cancelRecheckSession({ status: 'idle' });
            return;
        }
        recheckSession = {
            id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `recheck_${Date.now()}`,
            startedAt: Date.now(),
            active: true,
            pending: 0,
        };
        const queued = collectRecheckCards(getDisplayedSceneCards(document));
        if (!queued) {
            recheckSession.active = false;
            pornDispatcher.resetLaneStats('recheck', 'idle');
            window.dispatchEvent(new CustomEvent(RECHECK_STATUS_EVENT, { detail: { status: 'finished' } }));
            getGrant()?.notify({ status: 'info', msg: '当前页面没有需要重检的“未找到”影片' });
            return;
        }
        requestAnimationFrame(finishRecheckWhenExhausted);
    });

    window.addEventListener('PornDB.filter.visibilityChanged', () => {
        pornDispatcher.pruneDisconnected();
        if (isAutoMatchEnabled() || recheckSession?.active) scheduleDisplayedAutoCards();
    });

    let lastRiskNotifyAt = 0;
    window.addEventListener('PornPack115RiskPaused', ({ detail }) => {
        if (isAutoMatchEnabled()) setAutoMatchEnabled(false);
        else cancelRecheckSession({ status: 'idle' });
        const now = Date.now();
        if (now - lastRiskNotifyAt > 10000) {
            lastRiskNotifyAt = now;
            getGrant()?.notify({ status: 'warn', msg: `115 触发风控限制，已自动暂停批量匹配：${detail?.reason || '请完成验证后重试'}` });
        }
    });

    // 6. 详情页智能控制台注入与深度匹配 (默认手动匹配 + 缓存优先 + 智能洗白)
    async function doAutoMatch(doc, details, options = {}) {
        const opts = typeof options === 'boolean' ? { force: options, manual: options } : (options || {});
        const { force = false, manual = false } = opts;
        const req = getReq(); if (!req) return;
        const wrap = doc.querySelector(`.${WRAPCLASS}`);
        const listNode = doc.querySelector('.west-match-list'), statusNode = doc.querySelector('.west-match-status');
        const matchBtn = doc.querySelector('#west-detail-match-btn');
        if (!listNode || !statusNode) return;
        if (!details || !details.isValid) { statusNode.textContent = "页面特征解析失败"; return; }

        const cacheKey = details.matchPrefix || details.dateStr;
        const playerWrap = doc.querySelector('video:not(.x-data18-thumb-video)')?.parentElement;
        if (playerWrap) playerWrap.classList.add('west-detail-player');

        window.PornDriveAPI.clearMatchStateMemory(cacheKey);
        const cachedState = window.PornDriveAPI.getMatchState(cacheKey);
        const hasResolvedCache = Boolean(cachedState && !cachedState.needsResolve);
        const searchedRemotely = force || !hasResolvedCache;

        // 默认手动模式：未缓存且未开启自动匹配时，仅显示“未检测”，绝不主动发起 115 搜索
        if (!force && !hasResolvedCache && !isAutoMatchEnabled()) {
            if (cachedState?.data?.length) {
                if (playerWrap) applyMatchTagState(playerWrap, cachedState.data, { manual: true });
            } else if (playerWrap) {
                applyMatchTagUnknown(playerWrap, { manual: true });
            }
            statusNode.innerHTML = `<span style="color: #6875c8; font-weight: 600;">未检测（手动模式，点击右侧按钮从 115 匹配）</span>`;
            listNode.innerHTML = '';
            if (matchBtn) {
                matchBtn.disabled = false;
                matchBtn.textContent = '手动匹配 115';
                matchBtn.dataset.waitingManual = '1';
            }
            return;
        }

        const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : `detail_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        if (wrap) wrap.dataset.matchRequestId = requestId;
        if (matchBtn) {
            delete matchBtn.dataset.waitingManual;
            if (searchedRemotely) {
                matchBtn.disabled = true;
                matchBtn.textContent = '匹配中...';
            }
        }

        const expectedRevision = cachedState?.revision || 0;
        if (searchedRemotely) {
            pornDispatcher.cancelForPrefix(cacheKey, { resetUI: false });
            statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #5c6f91;">${window.PornUIAssets.icons.spinner14}正在 115 深度搜索...</span>`;
            if (playerWrap) applyMatchTagPending(playerWrap, { manual: true, keepForceVisible: Boolean(cachedState?.data?.length) });
        }

        try {
            let videos = [];

            if (!searchedRemotely) {
                videos = [...(cachedState.data || [])];
            } else {
                const tKw = details.titleKeyword || '';
                const firstActor = (details.actors && details.actors.length > 0) ? details.actors[0] : (details.actor !== 'Unknown_Actor' ? details.actor.split('&')[0].trim() : '');

                // [MOD] 精确组合策略：优先匹配标准格式，匹配失败则用“演员+标题”降级搜
                const aliasPrefixes = (details.makerAliases || [])
                    .map(alias => details.dateStr ? `${alias}.${details.dateStr}` : alias)
                    .filter(alias => alias && alias.toLowerCase() !== String(details.matchPrefix || '').toLowerCase());
                const searchStrategies = [...new Set([
                    details.matchPrefix, // 1. 厂牌+日期
                    ...aliasPrefixes, // 2. 厂牌别名+日期
                    [firstActor, tKw].filter(Boolean).join(' ') // 3. 演员+标题
                ])];
                const safeKw = (str) => String(str || '').replace(/[^a-zA-Z0-9\u4e00-\u9fa5\s]/g, ' ').replace(/\s+/g, ' ').trim();

                const runStrategies = async () => {
                    for (let kw of searchStrategies) {
                        if (!kw || kw.trim().length < 3) continue;
                        let cleanKw = safeKw(kw); // 使用极简净化
                        if (cleanKw.length < 3) continue;

                        const data = await pornDispatcher.searchVideosRaw(cleanKw, { manual: manual || force });
                        const matched = window.PornMatcher.getMatchedVideos(data, details);
                        if (matched.length > 0) return matched;
                    }
                    return [];
                };

                videos = await pornDispatcher.withTimeout(runStrategies(), '115 详情页匹配请求超时');
            }

            if (wrap && wrap.dataset.matchRequestId !== requestId) return;

            if (searchedRemotely) {
                const result = window.PornDriveAPI.commitMatchState(cacheKey, {
                    data: videos,
                    status: videos.length ? 'matched' : 'unmatched',
                    source: manual || force ? 'manual' : 'search',
                    needsResolve: false,
                    expectedRevision,
                });
                // A newer offline/delete mutation wins over this older search response.
                videos = [...(result.state?.data || videos)];
                if (result.committed) notifyMatchCacheChanged(cacheKey);
            }

            // [ADD] 追加智能排序逻辑，强制将已经刮削归档的视频置顶第一位
            videos.sort((a, b) => {
                const getArchiveScore = (item) => {
                    let score = 0;
                    // 1. 如果带有专属封面，必然是已经归档过的
                    if (item.hasCover) score += 100;

                    // 2. 如果存在真实中文路径且非脏数据目录，加分
                    const isFake = !item.realPath || item.realPath === '获取失败' || item.realPath === '根目录' || item.realPath === item.t || item.realPath === item.pc;
                    if (!isFake && item.realPath) {
                        score += 50;
                        if (item.realPath.includes('欧美演员')) score += 50; // 完美命中目标刮削路径
                    }

                    // 3. 拦截首次请求还没有 realPath 的情况，检查 115 原始返回的父级文件夹(pc)
                    if (item.pc && item.pc !== '根目录' && item.pc !== '云下载' && item.pc !== '115') {
                        score += 20;
                    }

                    return score;
                };

                const scoreA = getArchiveScore(a);
                const scoreB = getArchiveScore(b);

                // 只有状态不同时才干预排序，否则保持匹配度原顺序不变
                return scoreA !== scoreB ? scoreB - scoreA : 0;
            });

            if (playerWrap) applyMatchTagState(playerWrap, videos, { manual: true });

            // Use the canonical archive name rather than the source-provider
            // label in the button hint and the actual offline destination.
            const targetDir = `欧美演员/${details.actor}/${buildStandardizedArchiveName(details)}`;

            if (videos.length) {
                statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #28a745;">${window.PornUIAssets.icons.success14} 找到 ${videos.length} 个影片</span>`;

                // 2. 瞬间渲染列表
                let htmlFragments = [];
                for (let i = 0; i < videos.length; i++) {
                    let item = videos[i];

                    // 【判定缓存是否被污染】：如果存的是日期(item.t)或特征码(item.pc)，说明是假的
                    let isFakePath = !item.realPath || item.realPath === '获取失败' || item.realPath === '根目录' || item.realPath === item.t || item.realPath === item.pc;

                    // 界面显示逻辑：如果有真目录显示真目录，否则显示临时兜底信息
                    let chnPath = !isFakePath ? item.realPath : (item.t || item.pc || '正在排队获取精确目录...');
                    let coverBtnText = item.hasCover ? '已有封面' : '传封面';
                    let coverBtnClass = item.hasCover ? 'is-cover has-cover' : 'is-cover';
                    const renameBaseName = buildStandardizedArchiveName(details);
                    const renameExt = (String(item.n || '').match(/\.([^.]+)$/) || [])[1]?.toLowerCase() || String(item.ico || 'mp4').replace(/^\./, '').toLowerCase();
                    const renameTip = renameBaseName ? `重命名后：${renameBaseName}.${renameExt}` : '重命名为标准刮削格式';

                    const tip = formatTip(item);
                    htmlFragments.push(window.PornUIAssets.templates.smartConsoleItem(item, tip, chnPath, targetDir, coverBtnClass, coverBtnText, renameTip));
                }
                listNode.innerHTML = htmlFragments.join('');

                // 立即刷新书签 / 字幕 / NFO 按钮的云端存在状态
                if (window.PornBookmark) window.PornBookmark.ensureButtonExists();
                if (window.PornSubtitle) window.PornSubtitle.ensureButtonExists();
                if (window.PornNFOGenerator) window.PornNFOGenerator.ensureButtonExists();

                // [ADD] 绑定清除匹配按钮：从缓存读取→过滤→同步写回，与删视频/删文件夹的逻辑一致
                listNode.querySelectorAll('.is-clearmatch').forEach(btn => {
                    btn.addEventListener('click', (ev) => {
                        ev.preventDefault(); ev.stopPropagation();
                        // [MOD] 抓取 fid 而非 cid
                        const targetFid = btn.dataset.fid;
                        // 从权威缓存读取，而非依赖局部变量 videos（防后台洗白循环覆盖）
                        let cachedVideos = window.PornDriveAPI.getMatchCache(cacheKey) || [];
                        // [MOD] 改为根据 fid（文件唯一ID）进行精确过滤，保护同目录下的其他文件
                        cachedVideos = cachedVideos.filter(v => String(v.fid) !== targetFid);
                        // [MOD] 直接调用新 API 进行保存，API 内部已经包揽了内存和异步落盘的处理
                        window.PornDriveAPI.setMatchCache(cacheKey, cachedVideos, 'clear');
                        notifyMatchCacheChanged(cacheKey);
                        // 同步局部变量 videos，确保后续渲染/循环使用最新数据
                        // [MOD] 同步修改寻找索引的依据
                        const idx = videos.findIndex(v => String(v.fid) === targetFid);
                        if (idx !== -1) videos.splice(idx, 1);
                        // 更新播放器卡片边框状态
                        const curPlayerWrap = doc.querySelector('video:not(.x-data18-thumb-video)')?.parentElement;
                        if (curPlayerWrap) applyMatchTagState(curPlayerWrap, cachedVideos, { manual: true });
                        // 移除该条 DOM
                        const itemNode = btn.closest('.zymatch-item-west');
                        if (itemNode) itemNode.remove();
                        // 更新状态提示
                        if (!cachedVideos.length) {
                            listNode.innerHTML = '';
                            // [MOD] 清除最后一条匹配时：只销毁缓存并同步主卡片，避免旧索引把刚清理的结果刷回卡片。
                            window.PornDriveAPI.setMatchCache(cacheKey, [], 'clear');
                            notifyMatchCacheChanged(cacheKey);
                            statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #dc3545;">${window.PornUIAssets.icons.fail14} 未找到相关影片</span>`;
                        } else {
                            statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #28a745;">${window.PornUIAssets.icons.success14}找到 ${cachedVideos.length} 个影片</span>`;
                        }
                    });
                });

                // 3. 后台串行队列：洗白污染数据，补齐缺失数据
                (async () => {
                    let hasNewData = false;
                    for (let i = 0; i < videos.length; i++) {
                        if (wrap && wrap.dataset.matchRequestId !== requestId) return;
                        let item = videos[i];
                        let needWait = false;

                        let isFakePath = !item.realPath || item.realPath === '获取失败' || item.realPath === '根目录' || item.realPath === item.t || item.realPath === item.pc;

                        // 【核心修复】：只要是假目录，强制重新请求 115！
                        if (isFakePath) {
                            try {
                                const path = await window.PornDriveAPI.fetchRealChinesePath(item.cid);
                                if (wrap && wrap.dataset.matchRequestId !== requestId) return;
                                // 只有 115 真正返回了内容，才允许写入 realPath，坚决不存临时兜底词
                                if (path && path !== '') {
                                    item.realPath = path;
                                    const pathNode = doc.getElementById(`west-path-${item.cid}`);
                                    if (pathNode) pathNode.textContent = path;
                                    hasNewData = true;
                                }
                                needWait = true;
                            } catch (e) { }
                        }

                        // 按 NFO / PBF / 字幕模块的文件列表逻辑调用 filesAll(cid) 检查封面。
                        // 严格匹配 *.cover.<image> 或 cover.<image>，避免普通图片被误判为封面。
                        if (item.coverDetectionVersion !== 2) {
                            try {
                                const filesRes = await req.filesAll(item.cid);
                                if (wrap && wrap.dataset.matchRequestId !== requestId) return;
                                item.hasCover = !!filesRes?.data?.some(f => /(?:^|[._\s-])cover\.(?:jpe?g|png|webp|gif)$/i.test(String(f.n || '')));
                                item.coverDetectionVersion = 2;

                                if (item.hasCover) {
                                    const coverBtn = doc.getElementById(`west-cover-${item.cid}`);
                                    if (coverBtn) {
                                        coverBtn.textContent = '已有封面';
                                        coverBtn.classList.add('has-cover');
                                    }
                                }
                                hasNewData = true;
                                needWait = true;
                            } catch (e) { }
                        }

                        if (needWait) await new Promise(r => setTimeout(r, 400));
                    }

                    if (wrap && wrap.dataset.matchRequestId !== requestId) return;
                    // 如果洗白成功拿到了真正的中文目录，彻底覆盖旧的脏缓存
                    if (hasNewData) {
                        // [MOD] 必须使用 fid (文件唯一ID) 过滤！如果用 cid 会导致同目录下已清除的视频复活！
                        let freshCache = window.PornDriveAPI.getMatchCache(cacheKey);
                        if (freshCache !== null) {
                            const freshFids = new Set(freshCache.map(v => String(v.fid)));
                            videos = videos.filter(v => freshFids.has(String(v.fid)));
                        }
                        window.PornDriveAPI.setMatchCache(cacheKey, videos, 'search');
                        notifyMatchCacheChanged(cacheKey);
                    }
                })();

            } else {
                statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #dc3545;">${window.PornUIAssets.icons.fail14} 未找到相关影片</span>`;
                listNode.innerHTML = '';
            }
            if (matchBtn && (!wrap || wrap.dataset.matchRequestId === requestId)) {
                matchBtn.disabled = false;
                matchBtn.textContent = '重新匹配 115';
            }
        } catch (err) {
            if (wrap && wrap.dataset.matchRequestId !== requestId) return;
            const reason = String(err?.message || '请稍后重试').slice(0, 160);
            statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #dc3545;">${window.PornUIAssets.icons.fail14} 匹配失败：${reason}</span>`;
            if (playerWrap) applyMatchTagError(playerWrap, err, cachedState, { manual: true });
            if (matchBtn) {
                matchBtn.disabled = false;
                matchBtn.textContent = '重试匹配 115';
            }
        }
    }

    const ensureWestPanel = (doc) => {
        if (!location.href.includes('/scenes/')) return;
        const targetContainer = doc.querySelector('div.bg-black.text-white') || doc.querySelector('.flex.flex-wrap.gap-y-5.gap-x-2') || doc.querySelector('video:not(.x-data18-thumb-video)')?.parentElement?.parentElement || doc.querySelector('div.w-full.bg-white');
        if (!targetContainer) return;

        const oldWrap = doc.querySelector(`.${WRAPCLASS}`);
        if (oldWrap) { if (doc.WESTDETAILS && doc.WESTDETAILS.url !== location.href) { oldWrap.remove(); } else { return; } }

        const details = window.PornParser.parseWestDetails(doc);
        if (!details.isValid) return;

        targetContainer.insertAdjacentHTML('beforebegin', window.PornUIAssets.templates.smartConsoleWrapper());

        doc.WESTDETAILS = details;
        const detailMatchBtn = doc.querySelector('#west-detail-match-btn');
        if (detailMatchBtn) {
            detailMatchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (detailMatchBtn.disabled) return;
                void doAutoMatch(doc, doc.WESTDETAILS || details, { force: true, manual: true });
            });
        }
        ensureMatchControls(doc);

        const magnetSlot = doc.querySelector('.west-magnet-slot');

        if (magnetSlot) {
            magnetSlot.innerHTML = '';
            const unifiedWidget = magnetUI.createMagnetWidget(details);
            magnetSlot.appendChild(unifiedWidget);
        }
        void doAutoMatch(doc, details, { force: false });
    };

    const syncMatchCacheFromDirectory = async (details, cid, fallbackVideos = []) => {
        const cacheKey = details.matchPrefix || details.dateStr;
        const req = getReq();
        let videos = [];
        for (let i = 0; i < 6; i++) {
            try {
                const { data: files = [] } = await req.filesAllVideos(cid);
                videos = window.PornMatcher.getMatchedVideos(files, details);
            } catch (e) {
                videos = [];
            }
            if (videos.length) break;
            if (i < 5) await (window.PornDriveAPI.sleep ? window.PornDriveAPI.sleep(700) : new Promise(r => setTimeout(r, 700)));
        }
        if (!videos.length && fallbackVideos.length) videos = fallbackVideos;
        if (videos.length && fallbackVideos.length) {
            const fallbackMeta = fallbackVideos[0];
            videos = videos.map(video => ({
                ...video,
                realPath: video.realPath || fallbackMeta.realPath,
                hasCover: video.hasCover || fallbackMeta.hasCover,
                coverDetectionVersion: video.coverDetectionVersion || fallbackMeta.coverDetectionVersion
            }));
        }
        if (videos.length) {
            window.PornDriveAPI.setMatchCache(cacheKey, videos, 'offline');
            notifyMatchCacheChanged(cacheKey);
        } else {
            window.PornDriveAPI.markMatchNeedsResolve(cacheKey, 'offline');
        }
        return videos;
    };

    const resolveRenamedDirectoryPath = async (cid, baseName, previousPath = '') => {
        const previousParts = String(previousPath).split('/').filter(Boolean);
        const predictedPath = previousParts.length
            ? [...previousParts.slice(0, -1), baseName].join('/')
            : baseName;
        if (typeof window.PornDriveAPI.fetchRealChinesePath !== 'function') return predictedPath;
        const sleep = window.PornDriveAPI.sleep || (ms => new Promise(resolve => setTimeout(resolve, ms)));

        for (let attempt = 0; attempt < 6; attempt++) {
            const realPath = await window.PornDriveAPI.fetchRealChinesePath?.(cid);
            if (realPath && realPath.split('/').filter(Boolean).at(-1) === baseName) return realPath;
            if (attempt < 5) await sleep(700);
        }
        return predictedPath;
    };

    const buildOfflineFallbackVideos = (details, cid, directVideo, dir) => {
        if (!directVideo?.fid) return [];
        const baseName = buildStandardizedArchiveName(details);
        const ext = (String(directVideo.ico || '').replace(/^\./, '') || (String(directVideo.n || '').match(/\.([^.]+)$/) || [])[1] || 'mp4').toLowerCase();
        return [{
            ...directVideo,
            cid: String(cid),
            n: `${baseName}${hasChineseSubtitleTag(directVideo.n) ? ' [中文]' : ''}.${ext}`,
            ico: ext,
            realPath: dir.join('/'),
            hasCover: !!details.coverUrl,
            coverDetectionVersion: details.coverUrl ? 2 : directVideo.coverDetectionVersion,
            matchScore: 1000
        }];
    };

    // 7. 事件委托机制与系统引导
    const executeOffline = async (details, btn, doc) => {
        const req = getReq(), grant = getGrant();
        if (!req || !grant || !details) return;
        const dir = btn.dataset.dir.split('/').filter(Boolean);

        // 绝招：从旁边的“重命名”按钮上，直接白嫖视频的精确 ID，彻底告别底层盲搜！
        const renameBtn = btn.parentElement.querySelector('.is-rename');
        let directVideo = null;
        if (renameBtn && renameBtn.dataset.fid) {
            directVideo = { fid: renameBtn.dataset.fid, cid: renameBtn.dataset.cid, n: renameBtn.dataset.n };
        }

        grant.notify({ status: 'success', msg: `正在归档至：${dir.join(' / ')}` });
        try {
            // [MOD] 接收归档后返回的最新目录 ID (newCid)
            const newCid = await pornArchiver.flattenAfterOffline(details, dir, directVideo);
            // 小窗归档完成后立即把新目录中的视频写回匹配缓存；关闭小窗时主页面会读取该缓存并刷新原卡片。
            if (newCid) await syncMatchCacheFromDirectory(details, newCid, buildOfflineFallbackVideos(details, newCid, directVideo, dir));
            grant.notify({ status: 'success', msg: `目录刮削梳理完成！` });

            const itemDom = btn.closest('.zymatch-item-west');
            if (itemDom) {
                // [MOD] 同步更新该条目下所有元素的 data-cid，防止后续的 书签直传/字幕直传/传封面 定位到旧的废弃目录里
                if (newCid) {
                    itemDom.querySelectorAll('[data-cid]').forEach(el => el.dataset.cid = String(newCid));
                    // [ADD] 核心修复：归档后目录ID变化，必须同步修改封面按钮的 ID，否则后台洗白程序会找不到节点！
                    const coverBtn = itemDom.querySelector('.is-cover');
                    if (coverBtn) coverBtn.id = `west-cover-${newCid}`;
                }

                const wideBtn = itemDom.querySelector('.x-match-btn-wide');
                if (wideBtn) {
                    wideBtn.innerHTML = `
                        ${buildStandardizedArchiveName(details)} <span style="color:#28a745; font-size:12px; font-weight:bold;">[归档成功]</span>
                        <div class="x-match-pc-path" style="color:#28a745; font-weight:bold;">${dir.join('/')}</div>
                    `;
                }
                btn.textContent = '已完成';
                btn.style.pointerEvents = 'none';
                btn.style.background = '#28a745';
                btn.style.borderColor = '#28a745';

                // [ADD] 核心修复：刮削归档流程本身就包含传封面，完成后立刻将界面的按钮状态置为"已有封面"
                if (details.coverUrl) {
                    const coverBtn = itemDom.querySelector('.is-cover');
                    if (coverBtn) {
                        coverBtn.textContent = '已有封面';
                        coverBtn.classList.add('has-cover');
                    }
                }
            }
        }
        catch (e) { grant.notify({ status: 'error', msg: `归档失败: ${e.message}` }); }
    };

    function buildStandardizedArchiveName(details) {
        let cleanRawTitle = details.titlePart || details.title || '';
        const maker = (details.maker || '').trim();
        if (maker && cleanRawTitle.toLowerCase().startsWith(maker.toLowerCase())) {
            cleanRawTitle = cleanRawTitle.substring(maker.length).replace(/^[^a-zA-Z0-9\u4e00-\u9fa5]+/, '').trim();
        }
        return (details.matchPrefix ? `${details.matchPrefix} ${cleanRawTitle}` : details.fullTitle)
            .replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
    }

    const renameArchivedBundle = async (details, cid, primaryFid) => {
        const req = getReq();
        const { data = [] } = await req.filesAll(cid);
        const baseName = buildStandardizedArchiveName(details);
        const coverBaseName = [details.baseAlpha, details.dateStr].filter(Boolean).join('.') || baseName;
        if (!baseName) throw new Error('未能生成标准文件名');

        const groups = { video: [], subtitle: [], nfo: [], pbf: [], cover: [] };
        const videoExts = new Set(['mp4', 'mkv', 'avi', 'wmv', 'mov', 'm4v', 'ts', 'webm']);
        const subtitleExts = new Set(['srt', 'ass', 'ssa', 'vtt', 'sub']);
        for (const file of data) {
            if (!file.fid) continue;
            const ext = (String(file.n || '').match(/\.([^.]+)$/) || [])[1]?.toLowerCase();
            if (!ext) continue;
            if (videoExts.has(ext)) groups.video.push({ ...file, ext });
            else if (subtitleExts.has(ext)) groups.subtitle.push({ ...file, ext });
            else if (ext === 'nfo') groups.nfo.push({ ...file, ext });
            else if (ext === 'pbf') groups.pbf.push({ ...file, ext });
            else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext) && /(?:cover|poster|fanart|thumb)/i.test(file.n || '')) groups.cover.push({ ...file, ext });
        }

        const renameObj = { [cid]: baseName };
        const renameGroup = (files, makeName) => {
            files.sort((a, b) => String(a.n).localeCompare(String(b.n))).forEach((file, index) => {
                renameObj[file.fid] = makeName(file, index, files.length);
            });
        };
        renameGroup(groups.video, (file, index, count) => `${baseName}${count > 1 ? `-${String(index + 1).padStart(2, '0')}` : ''}.${file.ext}`);
        renameGroup(groups.subtitle, (file, index, count) => `${baseName}${hasChineseSubtitleTag(file.n) ? ' [中文]' : ''}${count > 1 ? `-${String(index + 1).padStart(2, '0')}` : ''}.${file.ext}`);
        renameGroup(groups.nfo, (file, index, count) => `${baseName}${count > 1 ? `-${String(index + 1).padStart(2, '0')}` : ''}.nfo`);
        renameGroup(groups.pbf, (file, index, count) => `${baseName}${count > 1 ? `-${String(index + 1).padStart(2, '0')}` : ''}.pbf`);
        renameGroup(groups.cover, (file, index, count) => `${coverBaseName}.cover${count > 1 ? `-${String(index + 1).padStart(2, '0')}` : ''}.${file.ext}`);

        await req.filesBatchRename(renameObj);
        const primary = groups.video.find(file => String(file.fid) === String(primaryFid)) || groups.video[0];
        return { baseName, primaryName: primary ? renameObj[primary.fid] : baseName, count: Object.keys(renameObj).length - 1 };
    };

    const executeMatch = async (details, btn, doc) => {
        const req = getReq(), grant = getGrant();
        if (!req || !grant || !details) return;
        const action = btn.dataset.action, cid = btn.dataset.cid, fid = btn.dataset.fid;

        // [MOD] 修复双重前缀Bug：这里只提取最纯净的 key，不加 'pdb_v4_'，交由底层 set/get 函数去加
        const realKey = details.matchPrefix || details.dateStr;

        if (action === 'rename') {
            if (!window.confirm('将同步重命名当前文件夹、视频、字幕、NFO、PBF 和已有封面，是否继续？')) return;
            const result = await renameArchivedBundle(details, cid, fid);
            btn.dataset.n = result.primaryName;
            grant.notify({ status: 'success', msg: `已同步重命名文件夹及 ${result.count} 个文件！` });

            // 同步刷新缓存，确保关闭小窗后主卡片读取到已改名的新文件。
            const itemDom = btn.closest('.zymatch-item-west');
            const currentPath = itemDom?.querySelector('.x-match-pc-path')?.textContent?.trim() || '';
            const renamedExt = (String(result.primaryName || '').match(/\.([^.]+)$/) || [])[1]?.toLowerCase() || '';
            const renamedPath = await resolveRenamedDirectoryPath(cid, result.baseName, currentPath);
            const syncedVideos = await syncMatchCacheFromDirectory(details, cid, [{
                fid,
                cid,
                n: result.primaryName,
                ico: renamedExt,
                realPath: renamedPath,
                matchScore: 1000
            }]);
            const refreshedVideos = (syncedVideos.length ? syncedVideos : [{ fid, cid, n: result.primaryName, ico: renamedExt }]).map(video => {
                if (String(video.cid) !== String(cid)) return video;
                return {
                    ...video,
                    realPath: renamedPath,
                    ...(String(video.fid) === String(fid) ? { n: result.primaryName, ico: renamedExt } : {})
                };
            });
            window.PornDriveAPI.setMatchCache(realKey, refreshedVideos, 'rename');
            notifyMatchCacheChanged(realKey);

            if (itemDom) {
                const wideBtn = itemDom.querySelector('.x-match-btn-wide');
                if (wideBtn) {
                    wideBtn.title = formatTip({ n: result.primaryName, realPath: renamedPath });
                    wideBtn.innerHTML = `${result.primaryName} <span style="color:#28a745; font-size:12px; font-weight:bold;">[已改名]</span><div class="x-match-pc-path">${renamedPath}</div>`;
                }
                btn.title = `重命名后：${result.primaryName}\n目录：${renamedPath}`;
                btn.style.background = '#28a745';
                btn.style.borderColor = '#28a745';
            }
        } else if (action === 'cover') {
            if (btn.classList.contains('has-cover')) { grant.notify({ status: 'warning', msg: '该目录已存在封面' }); return; }
            if (!details.coverUrl) { grant.notify({ status: 'error', msg: '未找到可用封面' }); return; }
            const coverRes = await req.handleCover(details.coverUrl, cid, `${details.baseAlpha}.${details.dateStr}.cover.jpg`);
            const fileId = coverRes?.data?.fileid || coverRes?.data?.file_id || coverRes?.file_id || coverRes?.fileid;
            if (fileId) {
                await req.filesEdit(cid, fileId);
                let cachedVideos = window.PornDriveAPI.getMatchCache(realKey);
                if (!cachedVideos?.length) cachedVideos = await syncMatchCacheFromDirectory(details, cid);
                if (cachedVideos?.length) {
                    window.PornDriveAPI.setMatchCache(realKey, cachedVideos.map(video => String(video.cid) === String(cid) ? { ...video, hasCover: true, coverDetectionVersion: 2 } : video), 'cover');
                }
                notifyMatchCacheChanged(realKey);
                btn.textContent = '已有封面'; btn.classList.add('has-cover'); grant.notify({ status: 'success', msg: '封面上传成功！' });
            }
            else { grant.notify({ status: 'error', msg: '封面设为专属可能失败' }); }
        } else if (action === 'delv' || action === 'delf') {
            await req.rbDelete(action === 'delv' ? [fid] : [cid], cid);
            grant.notify({ status: 'success', msg: '已删除！' });

            let cachedVideos = window.PornDriveAPI.getMatchCache(realKey) || [];

            // 【关键修复 1】：修复判定逻辑，严谨区分是删文件(fid)还是删文件夹(cid)
            cachedVideos = cachedVideos.filter(v => {
                if (action === 'delv') return String(v.fid) !== String(fid);
                if (action === 'delf') return String(v.cid) !== String(cid);
                return true;
            });

            window.PornDriveAPI.setMatchCache(realKey, cachedVideos, 'delete');
            const itemDom = btn.closest('.zymatch-item-west');
            if (itemDom) {
                const listNode = itemDom.parentElement;
                itemDom.remove();

                const statusNode = doc.querySelector('.west-match-status');
                if (statusNode && statusNode.innerHTML.includes('找到')) {
                    const remainCount = listNode.querySelectorAll('.zymatch-item-west').length;
                    if (remainCount > 0) {
                        statusNode.innerHTML = statusNode.innerHTML.replace(/找到 \d+ 个/, `找到 ${remainCount} 个`);
                    } else {
                        // [MOD] 列表清空时：仅销毁缓存，不要立刻触发重新搜索！防止 115 搜索索引延迟导致查出“幽灵文件”
                        window.PornDriveAPI.setMatchCache(realKey, [], 'delete');
                        statusNode.innerHTML = `<span style="display: inline-flex; align-items: center; color: #dc3545;">${window.PornUIAssets.icons.fail14} 未找到相关影片</span>`;
                    }
                }

                const playerWrap = doc.querySelector('.west-detail-player');
                if (playerWrap) applyMatchTagState(playerWrap, cachedVideos, { manual: true });
            }
            notifyMatchCacheChanged(realKey);
        }
    };

    function bindWestActions(doc) {
        if (doc.XWESTJHSBOUND) return; doc.XWESTJHSBOUND = true;
        doc.addEventListener('click', async (e) => {
            // 获取就近的详情数据：优先读弹窗盒子的数据，如果没有再读整个页面的数据
            const wrap = e.target.closest('.x-west-wrap');
            const targetDetails = wrap && wrap.WESTDETAILS ? wrap.WESTDETAILS : doc.WESTDETAILS;
            const targetDoc = wrap || doc; // 把渲染结果挂载回对应的容器里

            const btn = e.target.closest('.is-rename, .is-cover, .is-delviedo, .is-delfolder');
            if (btn && btn.closest('.zymatch-item-west')) {
                e.preventDefault(); e.stopPropagation();
                if (btn.dataset.busy === '1') return; btn.dataset.busy = '1';
                const originalText = btn.textContent; btn.textContent = '执行中..'; btn.style.opacity = '0.5';
                try { await executeMatch(targetDetails, btn, targetDoc); } catch (err) { getGrant()?.notify({ status: 'error', msg: err?.message }); }
                finally { setTimeout(() => { delete btn.dataset.busy; btn.textContent = originalText; btn.style.opacity = '1'; }, 800); }
            }

            const offlineBtn = e.target.closest(`.${OFFLINEBTNCLASS}`);
            if (offlineBtn) {
                e.preventDefault(); e.stopPropagation();
                if (offlineBtn.dataset.busy === '1') return; offlineBtn.dataset.busy = '1';
                const originalText = offlineBtn.textContent; offlineBtn.textContent = '刮削执行中...'; offlineBtn.classList.add('is-loading');
                try { await executeOffline(targetDetails, offlineBtn, targetDoc); } catch (err) { getGrant()?.notify({ status: 'error', msg: err?.message }); }
                finally { setTimeout(() => { delete offlineBtn.dataset.busy; offlineBtn.textContent = originalText; offlineBtn.classList.remove('is-loading'); }, 800); }
            }

            const btnWide = e.target.closest('.x-match-btn-wide');
            if (btnWide && btnWide.dataset.cid) GM_openInTab(`https://115.com/?cid=${btnWide.dataset.cid}&mode=wangpan`);
        }, true);
    }

    // 优化 3：SPA 路由劫持无缝衔接 ---
    const wrapHistoryMethod = (type) => { const orig = history[type]; return function () { const rv = orig.apply(this, arguments); window.dispatchEvent(new Event('SPA_URL_CHANGE')); return rv; }; };
    history.pushState = wrapHistoryMethod('pushState'); history.replaceState = wrapHistoryMethod('replaceState');

    // 移除 800ms 的死等，交由下方的 Observer 自动捕获 DOM 变化
    // [ADD] 记录当前URL，防止初始加载时前端框架的 replaceState 误触清空逻辑
    let lastSpaUrl = location.href;
    const handleSPAChange = () => {
        // [MOD] 如果 URL 没真正变化（如 Vue 初始化的 replaceState），不执行重置逻辑，防止误杀首次加载的指纹缓存！
        if (lastSpaUrl === location.href) return;
        lastSpaUrl = location.href;

        if (document.WESTDETAILS) document.WESTDETAILS.url = location.href;

        // 路由切换时清理旧页面的批量排队任务，避免后台继续消耗 115 搜索配额
        pornDispatcher.cancelAuto();
        cancelRecheckSession({ status: 'idle' });
        pornDispatcher.resetLaneStats('auto', 'idle');

        // [MOD] 必须在 bindWaterfallObserver 之前清空旧指纹！顺序不能反，否则会把新录入的卡片指纹也干掉
        if (typeof westFingerprintMap !== 'undefined') westFingerprintMap.clear();

        ensureWestPanel(document);
        bindWaterfallObserver(document);
        ensureMatchControls(document);
    };
    window.addEventListener('popstate', handleSPAChange); window.addEventListener('SPA_URL_CHANGE', handleSPAChange);

    // [ADD] 监听小窗关闭事件，打通 iframe 与主页面的缓存壁垒
    window.addEventListener('West_QuickView_Closed', (e) => {
        const card = e.detail?.card;
        const prefixKey = e.detail?.prefixKey || getCardMatchPrefix(card);
        if (prefixKey) setTimeout(() => {
            refreshCardsFromMatchCache(prefixKey, card, { allowEmpty: quickViewChangedPrefixes.has(prefixKey) });
            quickViewChangedPrefixes.delete(prefixKey);
        }, 400);
    });

    // 小窗内完成字幕直传后，立即把同一张主页面卡片的字幕标识刷新出来。
    const refreshSubtitleIndicatorsForCid = (cid) => {
        const targetCid = String(cid || '');
        if (!targetCid || !window.PornSubtitle) return;
        document.querySelectorAll(`${SCENE_CARD_SELECTOR}[data-west-matched-id]`).forEach(card => {
            const videos = window.PornDriveAPI.getMatchCache(card.dataset.westMatchedId);
            if (videos?.some(video => String(video?.cid || '') === targetCid)) {
                void window.PornSubtitle.refreshCardIndicator(card, videos, { force: true });
            }
        });
    };
    window.addEventListener('West_Subtitle_Uploaded', (e) => refreshSubtitleIndicatorsForCid(e.detail?.cid));

    const handleCrossFrameMatchSync = (data) => {
        if (!data || data.sender === MATCH_INSTANCE_ID) return;
        if (data.type === 'autoMatchChanged') {
            setAutoMatchEnabled(Boolean(data.enabled), { broadcast: false });
            return;
        }
        if (data.type === 'West_Subtitle_Uploaded') {
            refreshSubtitleIndicatorsForCid(data.detail?.cid);
            return;
        }
        if (data.type === 'West_MatchState_Updated' || data.type === 'West_MatchCache_Updated') {
            const prefixKey = data.detail?.prefixKey;
            if (!prefixKey) return;
            const incomingRevision = Number(data.detail?.revision || 0);
            const localRevision = window.PornDriveAPI.getMatchState(prefixKey)?.revision || 0;
            if (incomingRevision && incomingRevision < localRevision) return;
            pornDispatcher.cancelForPrefix(prefixKey, { resetUI: false });
            quickViewChangedPrefixes.add(prefixKey);
            refreshCardsFromMatchCache(prefixKey, null, { allowEmpty: true, forceManual: true });
            const activeDetailPrefix = document.WESTDETAILS?.matchPrefix || document.WESTDETAILS?.dateStr;
            if (activeDetailPrefix && activeDetailPrefix === prefixKey && document.querySelector(`.${WRAPCLASS}`)) {
                void doAutoMatch(document, document.WESTDETAILS, { force: false });
            }
        }
    };

    window.addEventListener('message', (e) => {
        if (e.origin !== location.origin) return;
        handleCrossFrameMatchSync(e.data);
    });
    if (MATCH_CHANNEL) {
        MATCH_CHANNEL.onmessage = (e) => handleCrossFrameMatchSync(e.data);
    }

    const bootDoc = (doc) => {
        ensureWestPanel(doc);
        bindWestActions(doc);
        if (pornFilter) {
            pornFilter.refreshScope();
        }
        bindWaterfallObserver(doc);
        if (window.PornDOMTweaks) {
            window.PornDOMTweaks.ensureFilterButtons(doc);
            window.PornDOMTweaks.ensurePerformerPanelToggle(doc);
            window.PornDOMTweaks.ensureSimilarScenesToggle(doc);
        }
        ensureMatchControls(doc);
        if (window.PornBookmark) window.PornBookmark.ensureButtonExists();
        if (window.PornSubtitle) window.PornSubtitle.ensureButtonExists();
        if (window.PornNFOGenerator) window.PornNFOGenerator.ensureButtonExists();
        if (window.PornFavorites) { // [ADD] 初始与增量挂载喜爱图标
            window.PornFavorites.init();
            window.PornFavorites.ensureIcons(document);
        }
        if (typeof quickView !== 'undefined' && quickView) quickView.ensureButtons(doc);
        // [ADD] 将过滤面板唤起按钮挂载至网页顶部
        if (pornFilter) {
            pornFilter.ensureTopButton(doc);
        }
        if (window.PornDataManager) window.PornDataManager.ensureButtonExists(doc);
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => bootDoc(document), { once: true }); else bootDoc(document);

    // ==========================================
    // [MOD] 升级版免疫拦截网：超轻量级探针，彻底切断 DOM 冲突死循环
    // ==========================================
    // 修改后的代码片段（已包含改动）
    let domUpdateTimer = null;
    new MutationObserver((mutations) => {
        let needUpdate = false;

        // [MOD] 核心修复 3：简化探针。Vue SPA 翻页经常不新增 DOM，只替换文本(characterData)！
        for (let m of mutations) {
            if (m.type === 'childList' || m.type === 'characterData') {
                const target = m.target;
                if (target && target.nodeType === 1) {
                    const className = target.className || '';
                    if (typeof className === 'string' && (
                        className.includes('qv-static-btn')
                        || className.includes('x-west-match')
                        || className.includes('jav-filter-group')
                        || className.includes('west-match-ctrl')
                        || className.includes('west-match-queue')
                        || className.includes('west-auto-match')
                        || className.includes('west-recheck-unmatched')
                        || className.includes('west-manual-match-btn')
                        || className.includes('west-match-status')
                        || className.includes('x-data18-')
                    )) {
                        continue;
                    }
                }
                needUpdate = true;
                break; // 只要有任何非自身 UI 内容变动，立刻准备扫描
            }
        }

        if (!needUpdate) return;

        if (domUpdateTimer) clearTimeout(domUpdateTimer);
        domUpdateTimer = setTimeout(() => {
            ensureWestPanel(document);
            // [MOD] 全量极速扫描代替增量扫描：内部通过 href 加锁，扫描 100 张卡片耗时不到 1ms，彻底杜绝漏卡死锁！
            bindWaterfallObserver(document);
            if (window.PornDOMTweaks) {
                window.PornDOMTweaks.ensureFilterButtons(document);
                window.PornDOMTweaks.ensurePerformerPanelToggle(document);
                window.PornDOMTweaks.ensureSimilarScenesToggle(document);
            }
            ensureMatchControls(document);
            if (window.PornBookmark) window.PornBookmark.ensureButtonExists();
            if (window.PornSubtitle) window.PornSubtitle.ensureButtonExists();
            if (window.PornNFOGenerator) window.PornNFOGenerator.ensureButtonExists();
            if (window.PornFavorites) { // [ADD] 初始与增量挂载喜爱图标
                window.PornFavorites.init();
                window.PornFavorites.ensureIcons(document);
            }
            if (typeof quickView !== 'undefined' && quickView) quickView.ensureButtons(document);
            if (typeof pornFilter !== 'undefined' && pornFilter) {
                pornFilter.refreshScope();
                pornFilter.ensureTopButton(document);
            }
            if (window.PornDataManager) window.PornDataManager.ensureButtonExists(document);
        }, 300);
    }).observe(document.body, { childList: true, subtree: true });    // 8. 扩展：初始化书签导出模块

})();
