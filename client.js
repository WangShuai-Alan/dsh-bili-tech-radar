window.__ModuleLoader__.load({
  id: 'dsh-bili-tech-radar',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'biliTechRadar'
    const CHANNEL = '/bili-tech-radar'
    const STORE_KEY = 'dsh-bili-tech-radar:prefs:v1'
    const MIN_WIDTH = 264
    const MIN_HEIGHT = 150
    const VIEWPORT_MARGIN = 8

    const DICT_ZH = {
      title: 'B 站科技雷达',
      everyMinutes: '每 {n} 分钟',
      nextPush: '下次推送：{when}',
      paused: '自动推送已暂停',
      pausedBody: '点继续推送，就会再去找下一批。',
      pausedShort: '已暂停',
      waiting: '准备下一次推送…',
      soon: '马上',
      secondsLeft: '{n} 秒后',
      minutesLeft: '{n} 分钟后',
      hoursLeft: '{h} 小时 {m} 分钟后',
      loadingTitle: '正在搜寻 {n} 条科技项目…',
      loadingBody: '从 B 站的公开视频里挑选中，马上就好。',
      loadingShort: '收取中…',
      errorTitle: '暂时没连上 B 站',
      errorBody: '点一下重试，我再去找一批。',
      notEnoughTitle: '暂时没凑够 {n} 条新推荐',
      notEnoughBody: '我稍后会自动再试，也可以点重试换一批关键词。',
      errorCurrent: '这次没刷新成功，先看当前这批。',
      connectionLost: '和 DSH 主机的连接暂时断开了，稍后自动重试。',
      actionFailed: '操作没成功，请稍后再试。',
      retry: '重试',
      retrying: '重试中…',
      next: '换一批',
      nextBusy: '换一批…',
      refresh: '刷新推荐',
      refreshBusy: '刷新中…',
      pause: '暂停自动推送',
      resume: '继续自动推送',
      minimize: '收起为小胶囊',
      hide: '隐藏小窗',
      expand: '展开科技雷达',
      openRadar: '打开科技雷达',
      dragTitle: '按住空白处拖动',
      resize: '拖动四角可调整大小',
      resizeCorner: '{corner}角：拖动或方向键调整大小，按住 Shift 加速',
      cornerNw: '左上',
      cornerNe: '右上',
      cornerSw: '左下',
      cornerSe: '右下',
      sizeNow: '窗口大小 {w} × {h}',
      openExternal: '在浏览器中打开视频',
      freshBatch: '{n} 条新推荐已送达',
      views: '{n} 播放',
    }

    const DICT_EN = {
      title: 'Bilibili Tech Radar',
      everyMinutes: 'Every {n} min',
      nextPush: 'Next push: {when}',
      paused: 'Auto-push paused',
      pausedBody: 'Resume auto-push to fetch the next batch.',
      pausedShort: 'Paused',
      waiting: 'Preparing the next push…',
      soon: 'soon',
      secondsLeft: 'in {n}s',
      minutesLeft: 'in {n} min',
      hoursLeft: 'in {h}h {m}m',
      loadingTitle: 'Finding {n} tech projects…',
      loadingBody: 'Picking from public Bilibili videos — almost there.',
      loadingShort: 'Fetching…',
      errorTitle: "Couldn't reach Bilibili",
      errorBody: "Try again and I'll fetch another batch.",
      notEnoughTitle: "Couldn't find {n} new picks",
      notEnoughBody: "I'll retry later, or try again for another keyword batch.",
      errorCurrent: "Couldn't refresh. Showing the current batch.",
      connectionLost: 'Lost the connection to the DSH Host. Retrying shortly.',
      actionFailed: "That didn't work. Please try again.",
      retry: 'Try again',
      retrying: 'Retrying…',
      next: 'Next batch',
      nextBusy: 'Finding…',
      refresh: 'Refresh picks',
      refreshBusy: 'Refreshing…',
      pause: 'Pause auto-push',
      resume: 'Resume auto-push',
      minimize: 'Collapse to pill',
      hide: 'Hide window',
      expand: 'Expand tech radar',
      openRadar: 'Open Tech Radar',
      dragTitle: 'Drag by holding here',
      resize: 'Drag a corner to resize',
      resizeCorner: '{corner} corner: drag or use arrow keys to resize (Shift for larger steps)',
      cornerNw: 'Top left',
      cornerNe: 'Top right',
      cornerSw: 'Bottom left',
      cornerSe: 'Bottom right',
      sizeNow: 'Window size {w} × {h}',
      openExternal: 'Open video in browser',
      freshBatch: '{n} new picks arrived',
      views: '{n} views',
    }

    const CSS = `
.btr-root {
  position: relative;
  pointer-events: none;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
.btr-card, .btr-pill, .btr-launcher { pointer-events: auto; box-sizing: border-box; }
.btr-card *, .btr-pill *, .btr-launcher * { box-sizing: border-box; }
.btr-card {
  position: fixed;
  display: flex;
  flex-direction: column;
  width: min(340px, calc(100vw - 16px));
  max-width: calc(100vw - 16px);
  max-height: calc(100vh - 16px);
  max-height: calc(100dvh - 16px);
  background: var(--dsw-alias-bg-overlay);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent),
    0 2px 8px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  transition: border-color .2s ease, box-shadow .2s ease;
}
.btr-card.is-fresh {
  border-color: var(--dsw-alias-brand-primary);
  box-shadow: 0 12px 32px color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent),
    0 2px 8px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}
.btr-card.is-docked {
  right: 20px;
  bottom: 20px;
  max-height: calc(100vh - 40px);
  max-height: calc(100dvh - 40px);
}
.btr-head {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 8px 6px 7px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 58%, transparent), transparent);
  cursor: grab;
  user-select: none;
  touch-action: none;
}
.btr-head.is-dragging { cursor: grabbing; }
.btr-brand { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 auto; }
.btr-brandMark {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 27px;
  height: 27px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
}
.btr-brandText { display: flex; flex-direction: column; min-width: 0; line-height: 1.2; }
.btr-name {
  font-size: 13.5px;
  font-weight: 650;
  letter-spacing: .01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.btr-sub {
  margin-top: 2px;
  font-size: 10px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.btr-headActions { display: flex; align-items: center; gap: 2px; flex: 0 0 auto; }
.btr-iconbtn, .btr-pillClose, .btr-pillMain, .btr-launcher {
  appearance: none;
  font: inherit;
  color: inherit;
}
.btr-iconbtn {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background .15s ease, color .15s ease;
}
.btr-iconbtn:hover:not([disabled]), .btr-pillClose:hover {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.btr-iconbtn[disabled], .btr-btn[disabled] { opacity: .45; cursor: default; }
.btr-iconbtn[disabled] { pointer-events: none; }
.btr-iconbtn:focus-visible, .btr-btn:focus-visible, .btr-pillMain:focus-visible,
.btr-pillClose:focus-visible, .btr-launcher:focus-visible, .btr-coverWrap:focus-visible,
.btr-title:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.btr-card:focus { outline: none; }
.btr-card:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.btr-body { min-height: 0; padding: 10px 12px 12px; overflow-y: auto; }
.btr-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.btr-coverWrap {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: linear-gradient(135deg,
    color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, var(--dsw-alias-bg-layer-2)),
    var(--dsw-alias-bg-layer-2));
  color: inherit;
  text-decoration: none;
}
.btr-cover { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .3s ease; }
.btr-coverWrap:hover .btr-cover { transform: scale(1.025); }
.btr-coverFallback {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.btr-coverTag, .btr-duration, .btr-freshBadge {
  position: absolute;
  padding: 1px 6px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 88%, transparent);
  color: var(--dsw-alias-label-primary);
  line-height: 1.55;
  font-size: 10.5px;
  font-weight: 600;
  backdrop-filter: blur(6px);
  white-space: nowrap;
}
.btr-coverTag { top: 8px; left: 8px; max-width: 62%; overflow: hidden; text-overflow: ellipsis; }
.btr-duration {
  right: 8px;
  bottom: 8px;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}
.btr-freshBadge { left: 8px; bottom: 8px; display: inline-flex; align-items: center; gap: 5px; }
.btr-freshBadge::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary);
}
.btr-playBadge {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 82%, transparent);
  color: var(--dsw-alias-label-primary);
  transform: translate(-50%, -50%);
  backdrop-filter: blur(6px);
  opacity: .92;
  transition: transform .18s ease, background .18s ease, color .18s ease;
}
.btr-coverWrap:hover .btr-playBadge {
  transform: translate(-50%, -50%) scale(1.06);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-brand-primary);
}
.btr-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 9px;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.48;
  letter-spacing: .005em;
  text-decoration: none;
}
.btr-title:hover { color: var(--dsw-alias-brand-primary); }
.btr-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  margin-top: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
}
.btr-up {
  flex: 0 0 auto;
  padding: 1px 4px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  font-size: 9px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: .02em;
}
.btr-author { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.btr-dot { flex: 0 0 auto; opacity: .65; }
.btr-metaViews { flex: 0 0 auto; font-variant-numeric: tabular-nums; }
.btr-warning {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 5px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.45;
}
.btr-warnDot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--dsw-alias-state-warn-primary);
}
.btr-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 7px 8px;
  margin-top: 10px;
}
.btr-countdown {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}
.btr-countdownDot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary);
}
.btr-countdown.is-paused .btr-countdownDot { background: var(--dsw-alias-state-idle-primary); }
.btr-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; }
.btr-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition: background .15s ease, border-color .15s ease, filter .15s ease;
}
.btr-btn:hover:not([disabled]) { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); }
.btr-btn[disabled] { pointer-events: none; }
.btr-btnPrimary {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.btr-btnPrimary:hover:not([disabled]) { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); filter: brightness(1.06); }
.btr-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 20px 8px 14px;
  text-align: center;
}
.btr-loadingMark, .btr-stateIcon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
}
.btr-stateIcon { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent); color: var(--dsw-alias-state-error-primary); }
.btr-stateIcon.is-idle {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.btr-loadingTitle, .btr-stateTitle { font-size: 13px; font-weight: 650; line-height: 1.4; }
.btr-loadingBody, .btr-stateBody { max-width: 280px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.55; }
.btr-state { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 20px 8px 12px; text-align: center; }
.btr-stateDetail {
  max-width: 280px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  line-height: 1.5;
  opacity: .82;
  overflow-wrap: anywhere;
}
.btr-state .btr-btn { margin-top: 5px; }
.btr-loader {
  width: 168px;
  height: 4px;
  margin-top: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
}
.btr-loaderBar {
  width: 42%;
  height: 100%;
  border-radius: inherit;
  background: var(--dsw-alias-brand-primary);
  animation: btr-indeterminate 1.3s ease-in-out infinite;
}
.btr-pill {
  position: fixed;
  display: flex;
  align-items: center;
  width: min(270px, calc(100vw - 16px));
  height: 42px;
  padding: 0 4px 0 10px;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 10px 26px color-mix(in srgb, var(--dsw-alias-label-primary) 15%, transparent);
  transition: border-color .2s ease, box-shadow .2s ease;
}
.btr-pill.is-docked { right: 20px; bottom: 20px; }
.btr-pill.is-fresh { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 10px 26px color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent); }
.btr-pillMain {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  gap: 7px;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.btr-pillMark { display: inline-flex; flex: 0 0 auto; }
.btr-pillTitle { flex: 0 0 auto; font-size: 12.5px; font-weight: 650; white-space: nowrap; }
.btr-pillMeta {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.btr-pillChevron { display: inline-flex; color: var(--dsw-alias-label-secondary); flex: 0 0 auto; }
.btr-pillClose {
  display: inline-grid;
  flex: 0 0 auto;
  place-items: center;
  width: 30px;
  height: 30px;
  margin-left: 2px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background .15s ease, color .15s ease;
}
.btr-launcher {
  position: fixed;
  right: 20px;
  bottom: 20px;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 50%;
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 10px 26px color-mix(in srgb, var(--dsw-alias-label-primary) 15%, transparent);
  cursor: pointer;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.btr-launcher:hover { border-color: var(--dsw-alias-brand-primary); }
.btr-launcher.is-fresh { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 10px 26px color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, transparent); }
.btr-launcher.is-fresh::after {
  content: "";
  position: absolute;
  top: 4px;
  right: 4px;
  width: 9px;
  height: 9px;
  border: 2px solid var(--dsw-alias-bg-overlay);
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary);
}
.btr-spinIcon { display: inline-flex; animation: btr-spin .9s linear infinite; }
@keyframes btr-spin { to { transform: rotate(360deg); } }
@keyframes btr-indeterminate {
  0% { transform: translateX(-120%); }
  100% { transform: translateX(300%); }
}
@media (max-width: 440px) {
  .btr-card.is-docked, .btr-pill.is-docked, .btr-launcher { right: 8px; bottom: 8px; }
  .btr-card.is-docked {
    max-height: calc(100vh - 16px);
    max-height: calc(100dvh - 16px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .btr-root *, .btr-root *::before, .btr-root *::after {
    animation-duration: .001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .001ms !important;
  }
  .btr-spinIcon { animation: none; }
}

/* Compact three-pick layout. */
.btr-card { width: min(272px, calc(100vw - 16px)); border-radius: 12px; }
.btr-card.is-docked {
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
}
.btr-head { gap: 4px; padding: 4px 4px 4px 8px; }
.btr-brand { gap: 5px; }
.btr-brandMark { width: 23px; height: 23px; border-radius: 7px; }
.btr-name { font-size: 11.5px; }
.btr-sub { margin-top: 1px; font-size: 8.5px; }
.btr-headActions { gap: 1px; }
.btr-iconbtn { width: 24px; height: 24px; border-radius: 6px; }
.btr-body { padding: 5px 6px 6px; }
.btr-list { display: flex; flex-direction: column; gap: 1px; }
.btr-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  margin: 0 -2px;
  padding: 3px;
  border-radius: 7px;
  color: inherit;
  text-decoration: none;
  transition: background .15s ease;
}
.btr-row:hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.btr-row:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -1px;
}
.btr-thumb {
  position: relative;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 60px;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: linear-gradient(135deg,
    color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, var(--dsw-alias-bg-layer-2)),
    var(--dsw-alias-bg-layer-2));
}
.btr-thumbImg { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .2s ease; }
.btr-row:hover .btr-thumbImg { transform: scale(1.03); }
.btr-thumbFallback { display: grid; place-items: center; width: 100%; height: 100%; }
.btr-thumbDuration {
  position: absolute;
  right: 2px;
  bottom: 2px;
  padding: 0 3px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 90%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 8px;
  font-weight: 600;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
.btr-rowInfo { display: flex; flex-direction: column; flex: 1 1 auto; gap: 1px; min-width: 0; }
.btr-rowTitle {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0;
}
.btr-row:hover .btr-rowTitle { color: var(--dsw-alias-brand-primary); }
.btr-rowMeta {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 9px;
  line-height: 1.25;
  white-space: nowrap;
}
.btr-rowAuthor { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.btr-rowDot { flex: 0 0 auto; opacity: .6; }
.btr-rowViews { flex: 0 0 auto; font-variant-numeric: tabular-nums; }
.btr-warning {
  margin-top: 0;
  margin-bottom: 4px;
  padding: 3px 6px;
  border-radius: 6px;
  gap: 5px;
  font-size: 9.5px;
  line-height: 1.35;
}
.btr-warnDot { width: 5px; height: 5px; margin-top: 4px; }
.btr-footer { flex-wrap: nowrap; gap: 4px 5px; margin-top: 4px; }
.btr-countdown { flex: 1 1 auto; gap: 4px; font-size: 9.5px; }
.btr-countdownDot { width: 5px; height: 5px; }
.btr-actions { flex: 0 0 auto; gap: 4px; }
.btr-btn { height: 23px; padding: 0 7px; gap: 3px; border-radius: 6px; font-size: 9.5px; }
.btr-loading { gap: 4px; padding: 11px 6px 7px; }
.btr-loadingMark, .btr-stateIcon { width: 34px; height: 34px; }
.btr-loadingTitle, .btr-stateTitle { font-size: 11px; }
.btr-loadingBody, .btr-stateBody { max-width: 230px; font-size: 10px; line-height: 1.45; }
.btr-loader { width: 110px; height: 3px; margin-top: 1px; }
.btr-state { gap: 4px; padding: 11px 6px 7px; }
.btr-stateDetail { max-width: 230px; font-size: 9.5px; line-height: 1.4; }
.btr-state .btr-btn { margin-top: 2px; }
.btr-pill { width: min(228px, calc(100vw - 16px)); height: 34px; padding: 0 3px 0 8px; }
.btr-pillMain { gap: 5px; }
.btr-pillTitle { font-size: 11px; }
.btr-pillMeta { font-size: 9px; }
.btr-pillClose { width: 26px; height: 26px; margin-left: 1px; }
.btr-launcher { width: 36px; height: 36px; }
@media (max-width: 440px) {
  .btr-card.is-docked {
    right: 8px;
    bottom: 8px;
    max-height: calc(100vh - 16px);
    max-height: calc(100dvh - 16px);
  }
  .btr-pill.is-docked, .btr-launcher { right: 8px; bottom: 8px; }
}

/* Window-style corner resizing. The inset header/footer leave the corner
   hit zones clear of the real buttons on the top-right and bottom-right. */
.btr-head { padding: 4px 14px 4px 8px; }
.btr-footer { padding-right: 8px; }
.btr-card.is-resizing { user-select: none; }
.btr-resize {
  position: absolute;
  z-index: 5;
  width: 14px;
  height: 14px;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  background: transparent;
  font: inherit;
  touch-action: none;
}
.btr-resize::after {
  content: "";
  position: absolute;
  width: 6px;
  height: 6px;
  border: 0 solid var(--dsw-alias-label-secondary);
  opacity: .55;
  transition: opacity .15s ease, border-color .15s ease;
}
.btr-resize:hover::after { opacity: 1; border-color: var(--dsw-alias-brand-primary); }
.btr-resize:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; border-radius: 4px; }
.btr-resize:focus-visible::after { opacity: 1; border-color: var(--dsw-alias-brand-primary); }
.btr-resize-nw { left: 0; top: 0; cursor: nwse-resize; }
.btr-resize-nw::after { left: 3px; top: 3px; border-left-width: 2px; border-top-width: 2px; border-top-left-radius: 2px; }
.btr-resize-ne { right: 0; top: 0; cursor: nesw-resize; }
.btr-resize-ne::after { right: 3px; top: 3px; border-right-width: 2px; border-top-width: 2px; border-top-right-radius: 2px; }
.btr-resize-sw { left: 0; bottom: 0; cursor: nesw-resize; }
.btr-resize-sw::after { left: 3px; bottom: 3px; border-left-width: 2px; border-bottom-width: 2px; border-bottom-left-radius: 2px; }
.btr-resize-se { right: 0; bottom: 0; cursor: nwse-resize; }
.btr-resize-se::after { right: 3px; bottom: 3px; border-right-width: 2px; border-bottom-width: 2px; border-bottom-right-radius: 2px; }
@media (prefers-reduced-motion: reduce) { .btr-resize::after { transition: none; } }
`

    const openRequests = new Set()
    const headerButtonRef = { current: null }
    const HEADER_CSS = `
.btr-entry {
  appearance: none;
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background .15s ease, color .15s ease;
}
.btr-entry:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}
.btr-entry:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) { .btr-entry { transition: none; } }
`

    function requestRadarOpen() {
      for (const listener of [...openRequests]) {
        try { listener() } catch (error) { /* a disposed slot listener must not block the others */ }
      }
    }

    const ICONS = {
      refresh: ['M20 11a8 8 0 0 0-14.9-4.4', 'M4 4v5h5', 'M4 13a8 8 0 0 0 14.9 4.4', 'M20 20v-5h-5'],
      next: ['M5 5l9 7-9 7V5z', 'M19 5v14'],
      pause: ['M9 5v14', 'M15 5v14'],
      play: ['M8 5l11 7-11 7V5z'],
      minimize: ['M5 12h14'],
      close: ['M6 6l12 12', 'M18 6L6 18'],
      external: ['M14 5h5v5', 'M19 5l-8 8', 'M12 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-6'],
      chevronUp: ['M6 15l6-6 6 6'],
      alert: ['M12 4l9 16H3L12 4z', 'M12 10v4', 'M12 17h.01'],
    }

    function RadarMark(props) {
      const size = props.size || 24
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', 'aria-hidden': true, focusable: false,
        style: { display: 'block' },
      },
        h('path', { d: 'M18 18V6.8A11.2 11.2 0 0 1 28.1 14.4Z', fill: '#23ADE5', opacity: 0.2 }),
        h('path', { d: 'M18 6.8a11.2 11.2 0 1 1-10.9 13.7', fill: 'none', stroke: '#23ADE5', strokeWidth: 2.4, strokeLinecap: 'round' }),
        h('path', { d: 'M15.4 12.9v10.2a.7.7 0 0 0 1.05.6l8.2-5.1a.7.7 0 0 0 0-1.2l-8.2-5.1a.7.7 0 0 0-1.05.6Z', fill: '#FB7299' })
      )
    }

    function Icon(props) {
      const paths = ICONS[props.name] || []
      const size = props.size || 16
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false, style: { display: 'block', flex: '0 0 auto' },
      }, paths.map((d, index) => h('path', { key: index, d })))
    }

    function IconButton(props) {
      return h('button', {
        type: 'button',
        className: 'btr-iconbtn',
        'aria-label': props.label,
        title: props.label,
        onClick: props.onClick,
        disabled: props.disabled === true,
        'aria-busy': props.busy === true ? 'true' : undefined,
        'data-no-drag': '',
      }, h('span', { className: props.spinning ? 'btr-spinIcon' : undefined },
        h(Icon, { name: props.spinning ? 'refresh' : props.icon, size: 16 })))
    }

    function RadarHeaderAction(props) {
      const [, setLocaleRevision] = useState(0)
      useEffect(() => props.locale.subscribe(() => setLocaleRevision((value) => value + 1)), [props.locale])
      const t = props.locale.bind(NS)
      return h(React.Fragment, null,
        h('style', null, HEADER_CSS),
        h('button', {
          type: 'button',
          ref: headerButtonRef,
          className: 'btr-entry',
          onClick: requestRadarOpen,
          title: t('openRadar'),
          'aria-label': t('openRadar'),
        },
          h(RadarMark, { size: 18 })
        )
      )
    }

    function readPrefs() {
      const fallback = { mode: 'open', pos: null, size: null }
      try {
        const raw = window.localStorage.getItem(STORE_KEY)
        if (!raw) return fallback
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object') return fallback
        const mode = parsed.mode === 'mini' || parsed.mode === 'hidden' || parsed.mode === 'open' ? parsed.mode : 'open'
        const position = parsed.pos
        const pos = position && Number.isFinite(position.x) && Number.isFinite(position.y)
          ? { x: Math.round(position.x), y: Math.round(position.y) }
          : null
        const dimensions = parsed.size
        const size = dimensions && Number.isFinite(dimensions.width) && Number.isFinite(dimensions.height)
          ? {
              width: Math.max(120, Math.round(dimensions.width)),
              height: Math.max(80, Math.round(dimensions.height)),
            }
          : null
        return { mode, pos, size }
      } catch (error) {
        return fallback
      }
    }

    function clamp(value, min, max) {
      return Math.min(Math.max(value, min), Math.max(min, max))
    }

    function clampPosition(point, width, height) {
      return {
        x: Math.round(clamp(point.x, VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN)),
        y: Math.round(clamp(point.y, VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN)),
      }
    }

    function positionStyle(pos) {
      return pos ? { left: pos.x + 'px', top: pos.y + 'px', right: 'auto', bottom: 'auto' } : undefined
    }

    function windowStyle(pos, size) {
      const style = { ...(positionStyle(pos) || {}) }
      if (size) {
        style.width = Math.round(size.width) + 'px'
        style.height = Math.round(size.height) + 'px'
      }
      return Object.keys(style).length > 0 ? style : undefined
    }

    function resizeGeometry(start, corner, dx, dy) {
      const margin = VIEWPORT_MARGIN
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const maxWidth = Math.max(120, viewportWidth - 2 * margin)
      const maxHeight = Math.max(80, viewportHeight - 2 * margin)
      const right = start.left + start.width
      const bottom = start.top + start.height
      let left = start.left
      let top = start.top
      let width
      let height

      if (corner === 'ne' || corner === 'se') {
        const limit = Math.max(120, Math.min(maxWidth, viewportWidth - margin - start.left))
        width = clamp(start.width + dx, Math.min(MIN_WIDTH, limit), limit)
      } else {
        const limit = Math.max(120, Math.min(maxWidth, right - margin))
        width = clamp(start.width - dx, Math.min(MIN_WIDTH, limit), limit)
        left = right - width
      }

      if (corner === 'sw' || corner === 'se') {
        const limit = Math.max(80, Math.min(maxHeight, viewportHeight - margin - start.top))
        height = clamp(start.height + dy, Math.min(MIN_HEIGHT, limit), limit)
      } else {
        const limit = Math.max(80, Math.min(maxHeight, bottom - margin))
        height = clamp(start.height - dy, Math.min(MIN_HEIGHT, limit), limit)
        top = bottom - height
      }

      return {
        x: Math.round(left),
        y: Math.round(top),
        width: Math.round(width),
        height: Math.round(height),
      }
    }

    function formatDuration(seconds) {
      const value = Math.max(0, Math.round(Number(seconds) || 0))
      if (value === 0) return ''
      const hours = Math.floor(value / 3600)
      const minutes = Math.floor((value % 3600) / 60)
      const secs = String(value % 60).padStart(2, '0')
      return hours > 0 ? hours + ':' + String(minutes).padStart(2, '0') + ':' + secs : minutes + ':' + secs
    }

    function formatViews(value, lang) {
      const count = Math.max(0, Number(value) || 0)
      if (String(lang || '').toLowerCase().startsWith('zh')) {
        if (count >= 100000000) return (count / 100000000).toFixed(1).replace(/\.0$/, '') + '亿'
        if (count >= 10000) return (count / 10000).toFixed(count >= 100000 ? 0 : 1).replace(/\.0$/, '') + '万'
        return String(Math.round(count))
      }
      if (count >= 1000000) return (count / 1000000).toFixed(1).replace(/\.0$/, '') + 'M'
      if (count >= 1000) return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'K'
      return String(Math.round(count))
    }

    function countdownText(schedule, now, t) {
      if (!schedule) return t('waiting')
      if (schedule.paused) return t('paused')
      if (typeof schedule.nextPushAt !== 'number') return t('waiting')
      const remaining = schedule.nextPushAt - now
      if (remaining <= 0) return t('nextPush', { when: t('soon') })
      const seconds = Math.ceil(remaining / 1000)
      if (seconds < 60) return t('nextPush', { when: t('secondsLeft', { n: seconds }) })
      const minutes = Math.ceil(seconds / 60)
      if (minutes < 60) return t('nextPush', { when: t('minutesLeft', { n: minutes }) })
      return t('nextPush', { when: t('hoursLeft', { h: Math.floor(minutes / 60), m: minutes % 60 }) })
    }

    function safeVideoUrl(video) {
      if (video && typeof video.url === 'string' && /^https:\/\/www\.bilibili\.com\/video\/BV[0-9A-Za-z]{10}\/$/.test(video.url)) {
        return video.url
      }
      if (video && typeof video.bvid === 'string' && /^BV[0-9A-Za-z]{10}$/.test(video.bvid)) {
        return 'https://www.bilibili.com/video/' + video.bvid + '/'
      }
      return 'https://www.bilibili.com/'
    }

    function RadarWidget(props) {
      const connection = props.connection
      const locale = props.locale
      const [, setLocaleRevision] = useState(0)
      useEffect(() => locale.subscribe(() => setLocaleRevision((value) => value + 1)), [locale])
      const t = locale.bind(NS)
      const activeLocale = locale.getLocale().active || 'en'
      const lang = activeLocale

      const [prefs, setPrefs] = useState(readPrefs)
      const mode = prefs.mode
      const [pos, setPos] = useState(() => (prefs.pos ? { ...prefs.pos } : null))
      const [size, setSize] = useState(() => (prefs.size ? { ...prefs.size } : null))
      const [dragging, setDragging] = useState(false)
      const [resizing, setResizing] = useState(false)
      const [now, setNow] = useState(() => Date.now())
      const [viewportTick, setViewportTick] = useState(0)
      const [snap, setSnap] = useState(null)
      const [busy, setBusy] = useState(null)
      const [connError, setConnError] = useState(null)
      const [tick, setTick] = useState(0)
      const [brokenCovers, setBrokenCovers] = useState([])
      const [flash, setFlash] = useState(false)
      const [sizeNote, setSizeNote] = useState('')

      const aliveRef = useRef(true)
      const seqRef = useRef(0)
      const busyRef = useRef(null)
      const controllersRef = useRef(new Set())
      const prevUpdatedRef = useRef(null)
      const cardRef = useRef(null)
      const dragRef = useRef(null)
      const resizeRef = useRef(null)
      const posRef = useRef(pos)
      const sizeRef = useRef(size)
      const modeRef = useRef(mode)
      const pillMainRef = useRef(null)
      const focusAfterModeRef = useRef(false)

      useEffect(() => { posRef.current = pos }, [pos])
      useEffect(() => { sizeRef.current = size }, [size])
      useEffect(() => {
        modeRef.current = mode
      }, [mode])

      useEffect(() => {
        if (!focusAfterModeRef.current) return
        focusAfterModeRef.current = false
        if (mode === 'open') cardRef.current?.focus?.({ preventScroll: true })
        else if (mode === 'mini') pillMainRef.current?.focus?.({ preventScroll: true })
        else headerButtonRef.current?.focus?.({ preventScroll: true })
      }, [mode])

      useEffect(() => {
        const listener = () => {
          if (modeRef.current === 'open') cardRef.current?.focus?.({ preventScroll: true })
          else setMode('open')
        }
        openRequests.add(listener)
        return () => { openRequests.delete(listener) }
      }, [])

      useEffect(() => {
        try { window.localStorage.setItem(STORE_KEY, JSON.stringify(prefs)) } catch (error) { /* storage may be unavailable */ }
      }, [prefs])

      useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000)
        return () => window.clearInterval(timer)
      }, [])

      useEffect(() => {
        const timer = window.setTimeout(() => setFlash(false), 3600)
        return () => window.clearTimeout(timer)
      }, [snap && Array.isArray(snap.batch) ? snap.batch.map((video) => video.bvid).join(',') : null])

      useEffect(() => {
        if (!sizeNote) return undefined
        const timer = window.setTimeout(() => setSizeNote(''), 2500)
        return () => window.clearTimeout(timer)
      }, [sizeNote])

      useEffect(() => {
        const updated = snap && snap.schedule ? snap.schedule.updatedAt : null
        if (updated !== null && prevUpdatedRef.current !== null && updated !== prevUpdatedRef.current) {
          prevUpdatedRef.current = updated
          setFlash(true)
        } else if (updated !== null) {
          prevUpdatedRef.current = updated
        }
      }, [snap && snap.schedule ? snap.schedule.updatedAt : null])

      const send = useCallback(async (method, payload, quiet) => {
        const requestId = ++seqRef.current
        const controller = new AbortController()
        controllersRef.current.add(controller)
        if (!quiet) {
          const key = method === 'setPaused' ? 'pause' : method
          busyRef.current = key
          setBusy(key)
        }
        try {
          const response = await connection.rpc.call(CHANNEL, method, payload === undefined ? null : payload, controller.signal)
          if (!aliveRef.current || requestId !== seqRef.current) return
          if (!response || response.ok !== true) throw new Error('rpc-failed')
          setSnap(response.value)
          setConnError(null)
        } catch (error) {
          if (!aliveRef.current || requestId !== seqRef.current || controller.signal.aborted) return
          setConnError(quiet ? 'connection' : 'action')
        } finally {
          controllersRef.current.delete(controller)
          if (!quiet) {
            busyRef.current = null
            if (aliveRef.current) setBusy(null)
          }
          if (aliveRef.current && requestId === seqRef.current) setTick((value) => value + 1)
        }
      }, [connection])

      useEffect(() => {
        aliveRef.current = true
        const wake = () => {
          if (document.visibilityState === 'visible' && !busyRef.current) void send('sync', null, true)
        }
        void send('sync', null, true)
        document.addEventListener('visibilitychange', wake)
        window.addEventListener('focus', wake)
        return () => {
          aliveRef.current = false
          document.removeEventListener('visibilitychange', wake)
          window.removeEventListener('focus', wake)
          for (const controller of controllersRef.current) controller.abort()
          controllersRef.current.clear()
        }
      }, [send])

      useEffect(() => {
        let delay = 15000
        if (connError === 'connection') delay = 10000
        else if (!snap) delay = 400
        else if (snap.schedule && typeof snap.schedule.nextPushAt === 'number') {
          delay = Math.min(15000, Math.max(500, snap.schedule.nextPushAt - Date.now() + 500))
        }
        const timer = window.setTimeout(() => {
          if (!busyRef.current) void send('sync', null, true)
        }, delay)
        return () => window.clearTimeout(timer)
      }, [snap, tick, connError, send])

      useEffect(() => {
        const onResize = () => setViewportTick((value) => value + 1)
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [])

      useEffect(() => {
        if (mode === 'hidden' || (!pos && !size)) return
        const node = cardRef.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        let nextPos = pos
        let nextSize = size
        let changed = false
        if (nextSize) {
          const widthLimit = Math.max(120, window.innerWidth - 2 * VIEWPORT_MARGIN)
          const heightLimit = Math.max(80, window.innerHeight - 2 * VIEWPORT_MARGIN)
          const width = clamp(nextSize.width, Math.min(MIN_WIDTH, widthLimit), widthLimit)
          const height = clamp(nextSize.height, Math.min(MIN_HEIGHT, heightLimit), heightLimit)
          if (width !== nextSize.width || height !== nextSize.height) {
            nextSize = { width: Math.round(width), height: Math.round(height) }
            changed = true
          }
        }
        if (nextPos) {
          const clamped = clampPosition(nextPos, nextSize ? nextSize.width : rect.width, nextSize ? nextSize.height : rect.height)
          if (clamped.x !== nextPos.x || clamped.y !== nextPos.y) {
            nextPos = clamped
            changed = true
          }
        }
        if (changed) {
          posRef.current = nextPos
          sizeRef.current = nextSize
          setPos(nextPos)
          setSize(nextSize)
          setPrefs((previous) => ({ ...previous, pos: nextPos, size: nextSize }))
        }
      }, [mode, pos, size, viewportTick])

      useEffect(() => {
        if (!dragging) return undefined
        const onMove = (event) => {
          const drag = dragRef.current
          const node = cardRef.current
          if (!drag || !node) return
          if (drag.pointerId !== undefined && event.pointerId !== drag.pointerId) return
          event.preventDefault()
          if (posRef.current === null) {
            posRef.current = { x: Math.round(drag.startLeft), y: Math.round(drag.startTop) }
          }
          const next = clampPosition({ x: event.clientX - drag.dx, y: event.clientY - drag.dy }, node.offsetWidth, node.offsetHeight)
          posRef.current = next
          setPos(next)
        }
        const onEnd = (event) => {
          const drag = dragRef.current
          if (event && drag && drag.pointerId !== undefined && typeof event.pointerId === 'number' && event.pointerId !== drag.pointerId) return
          dragRef.current = null
          setDragging(false)
          setPrefs((previous) => ({ ...previous, pos: posRef.current ? { ...posRef.current } : null }))
        }
        window.addEventListener('pointermove', onMove, { passive: false })
        window.addEventListener('pointerup', onEnd)
        window.addEventListener('pointercancel', onEnd)
        window.addEventListener('blur', onEnd)
        return () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onEnd)
          window.removeEventListener('pointercancel', onEnd)
          window.removeEventListener('blur', onEnd)
        }
      }, [dragging])

      useEffect(() => {
        if (!resizing) return undefined
        const onMove = (event) => {
          const resize = resizeRef.current
          if (!resize) return
          if (typeof event.pointerId === 'number' && event.pointerId !== resize.pointerId) return
          event.preventDefault()
          const next = resizeGeometry(resize.start, resize.corner, event.clientX - resize.startX, event.clientY - resize.startY)
          const nextPos = { x: next.x, y: next.y }
          const nextSize = { width: next.width, height: next.height }
          posRef.current = nextPos
          sizeRef.current = nextSize
          setPos(nextPos)
          setSize(nextSize)
        }
        const onEnd = (event) => {
          const resize = resizeRef.current
          if (!resize) return
          if (event && typeof event.pointerId === 'number' && event.pointerId !== resize.pointerId) return
          resizeRef.current = null
          setResizing(false)
          setPrefs((previous) => ({
            ...previous,
            pos: posRef.current ? { ...posRef.current } : null,
            size: sizeRef.current ? { ...sizeRef.current } : null,
          }))
        }
        window.addEventListener('pointermove', onMove, { passive: false })
        window.addEventListener('pointerup', onEnd)
        window.addEventListener('pointercancel', onEnd)
        window.addEventListener('blur', onEnd)
        return () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onEnd)
          window.removeEventListener('pointercancel', onEnd)
          window.removeEventListener('blur', onEnd)
        }
      }, [resizing])

      function setMode(nextMode) {
        if (modeRef.current !== nextMode) focusAfterModeRef.current = true
        setDragging(false)
        dragRef.current = null
        setResizing(false)
        resizeRef.current = null
        setPrefs((previous) => ({ ...previous, mode: nextMode }))
      }

      function startResize(event, corner) {
        if (event.button !== 0) return
        const node = cardRef.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        const initialPos = { x: Math.round(rect.left), y: Math.round(rect.top) }
        const initialSize = { width: Math.round(rect.width), height: Math.round(rect.height) }
        // Materialize the current docked geometry so the opposite corner stays fixed.
        posRef.current = initialPos
        sizeRef.current = initialSize
        setPos(initialPos)
        setSize(initialSize)
        resizeRef.current = {
          corner,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          start: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        }
        try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch (error) { /* best-effort */ }
        setResizing(true)
        event.preventDefault()
        event.stopPropagation()
      }

      function resizeByKeyboard(event, corner) {
        const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
        const direction = directions[event.key]
        if (!direction) return
        const node = cardRef.current
        if (!node) return
        event.preventDefault()
        event.stopPropagation()
        const rect = node.getBoundingClientRect()
        const step = event.shiftKey ? 24 : 8
        const next = resizeGeometry(
          { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
          corner,
          direction[0] * step,
          direction[1] * step,
        )
        const nextPos = { x: next.x, y: next.y }
        const nextSize = { width: next.width, height: next.height }
        posRef.current = nextPos
        sizeRef.current = nextSize
        setPos(nextPos)
        setSize(nextSize)
        setPrefs((previous) => ({ ...previous, pos: nextPos, size: nextSize }))
        setSizeNote(t('sizeNow', { w: next.width, h: next.height }))
      }

      function startDrag(event) {
        if (event.button !== 0) return
        const target = event.target
        if (target && typeof target.closest === 'function' && target.closest('button,a,[data-no-drag]')) return
        const node = cardRef.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        dragRef.current = {
          dx: event.clientX - rect.left,
          dy: event.clientY - rect.top,
          startLeft: rect.left,
          startTop: rect.top,
          pointerId: event.pointerId,
        }
        try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch (error) { /* pointer capture is best-effort */ }
        setDragging(true)
        event.preventDefault()
      }

      function act(method, payload) {
        if (busyRef.current) return
        void send(method, payload, false)
      }

      const batch = snap && Array.isArray(snap.batch) ? snap.batch : []
      const hasBatch = batch.length > 0
      const schedule = snap && snap.schedule ? snap.schedule : null
      const paused = Boolean(schedule && schedule.paused)
      const intervalMinutes = schedule && Number.isFinite(schedule.intervalMinutes) ? schedule.intervalMinutes : 30
      const pushCount = schedule && Number.isFinite(schedule.videosPerPush) ? schedule.videosPerPush : 3
      const dockClass = pos ? '' : ' is-docked'
      const pillState = paused ? t('pausedShort') : hasBatch ? t('everyMinutes', { n: intervalMinutes }) : t('loadingShort')
      const headerSub = flash && hasBatch ? t('freshBatch', { n: batch.length }) : t('everyMinutes', { n: intervalMinutes })

      const openRadar = () => setMode('open')

      if (mode === 'hidden') {
        return null
      }

      if (mode === 'mini') {
        return h('div', { className: 'btr-root' },
          h('style', null, CSS),
          h('div', {
            className: 'btr-pill' + dockClass + (flash ? ' is-fresh' : ''),
            ref: cardRef,
            style: positionStyle(pos),
            role: 'region',
            'aria-label': t('title'),
          },
            h('button', {
              type: 'button', ref: pillMainRef, className: 'btr-pillMain', onClick: openRadar,
              title: t('expand'), 'aria-label': t('title') + ' · ' + pillState + ' · ' + t('expand'),
            },
              h('span', { className: 'btr-pillMark' }, h(RadarMark, { size: 22 })),
              h('span', { className: 'btr-pillTitle' }, t('title')),
              h('span', { className: 'btr-pillMeta' }, pillState),
              h('span', { className: 'btr-pillChevron', 'aria-hidden': true }, h(Icon, { name: 'chevronUp', size: 15 }))
            ),
            h('button', {
              type: 'button', className: 'btr-pillClose', onClick: () => setMode('hidden'),
              title: t('hide'), 'aria-label': t('hide'),
            }, h(Icon, { name: 'close', size: 14 }))
          )
        )
      }

      const busyNow = busy !== null

      let body = null
      if (!hasBatch && (connError || (snap && snap.error))) {
        const detail = snap && snap.error && typeof snap.error.message === 'string' ? snap.error.message : ''
        const notEnough = !connError && snap && snap.error && snap.error.code === 'not_enough_candidates'
        const errorTitle = notEnough ? t('notEnoughTitle', { n: pushCount }) : t('errorTitle')
        const message = connError === 'connection'
          ? t('connectionLost')
          : connError === 'action'
            ? t('actionFailed')
            : notEnough
              ? t('notEnoughBody', { n: pushCount })
              : t('errorBody')
        body = h('div', { className: 'btr-body' },
          h('div', { className: 'btr-state', role: 'status' },
            h('span', { className: 'btr-stateIcon' }, h(Icon, { name: 'alert', size: 22 })),
            h('div', { className: 'btr-stateTitle' }, errorTitle),
            h('div', { className: 'btr-stateBody' }, message),
            detail && connError !== 'connection' && String(lang).toLowerCase().startsWith('zh')
              ? h('div', { className: 'btr-stateDetail' }, detail)
              : null,
            h('button', {
              type: 'button', className: 'btr-btn btr-btnPrimary', onClick: () => act('refresh'), disabled: busyNow,
            }, busy === 'refresh' ? t('retrying') : t('retry'))
          )
        )
      } else if (!hasBatch && paused) {
        body = h('div', { className: 'btr-body' },
          h('div', { className: 'btr-state', role: 'status' },
            h('span', { className: 'btr-stateIcon is-idle' }, h(Icon, { name: 'pause', size: 22 })),
            h('div', { className: 'btr-stateTitle' }, t('paused')),
            h('div', { className: 'btr-stateBody' }, t('pausedBody')),
            h('button', {
              type: 'button', className: 'btr-btn btr-btnPrimary', onClick: () => act('setPaused', { paused: false }),
              disabled: busyNow,
            }, busy === 'pause' ? t('retrying') : t('resume'))
          )
        )
      } else if (!hasBatch) {
        body = h('div', { className: 'btr-body' },
          h('div', { className: 'btr-loading', role: 'status' },
            h('div', { className: 'btr-loadingMark' }, h(RadarMark, { size: 28 })),
            h('div', { className: 'btr-loadingTitle' }, t('loadingTitle', { n: pushCount })),
            h('div', { className: 'btr-loadingBody' }, t('loadingBody')),
            h('div', { className: 'btr-loader', 'aria-hidden': true }, h('div', { className: 'btr-loaderBar' }))
          )
        )
      } else {
        const warning = connError === 'connection'
          ? t('connectionLost')
          : connError === 'action'
            ? t('actionFailed')
            : snap && snap.error
              ? t('errorCurrent')
              : ''

        const rows = batch.map((video, index) => {
          const videoUrl = safeVideoUrl(video)
          const duration = formatDuration(video.durationSeconds)
          const views = t('views', { n: formatViews(video.views, lang) })
          const author = video.author || ''
          const coverFailed = !video.cover || brokenCovers.includes(video.bvid)
          const aria = t('openExternal') + ': ' + video.title + (author ? ' — ' + author : '') + ', ' + views + (duration ? ', ' + duration : '')
          return h('a', {
            key: video.bvid || String(index),
            className: 'btr-row',
            href: videoUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            title: video.title,
            'aria-label': aria,
          },
            h('span', { className: 'btr-thumb' },
              coverFailed
                ? h('span', { className: 'btr-thumbFallback' }, h(RadarMark, { size: 18 }))
                : h('img', {
                    className: 'btr-thumbImg', src: video.cover, alt: '', loading: 'lazy', decoding: 'async',
                    referrerPolicy: 'no-referrer', draggable: false,
                    onError: () => setBrokenCovers((previous) => (
                      previous.includes(video.bvid) ? previous : [...previous, video.bvid]
                    )),
                  }),
              duration ? h('span', { className: 'btr-thumbDuration' }, duration) : null
            ),
            h('span', { className: 'btr-rowInfo' },
              h('span', { className: 'btr-rowTitle' }, video.title),
              h('span', { className: 'btr-rowMeta' },
                author ? h('span', { className: 'btr-rowAuthor' }, author) : null,
                author ? h('span', { className: 'btr-rowDot', 'aria-hidden': true }, '·') : null,
                h('span', { className: 'btr-rowViews' }, views)
              )
            )
          )
        })

        body = h('div', { className: 'btr-body' },
          warning ? h('div', { className: 'btr-warning', role: 'status' },
            h('span', { className: 'btr-warnDot', 'aria-hidden': true }),
            h('span', null, warning)) : null,
          h('div', { className: 'btr-list' }, rows),
          h('div', { className: 'btr-footer' },
            h('div', { className: 'btr-countdown' + (paused ? ' is-paused' : '') },
              h('span', { className: 'btr-countdownDot', 'aria-hidden': true }),
              h('span', null, countdownText(schedule, now, t))),
            h('div', { className: 'btr-actions' },
              h('button', {
                type: 'button', className: 'btr-btn', onClick: () => act('next'),
                disabled: busyNow, title: busy === 'next' ? t('nextBusy') : t('next'),
                'aria-label': busy === 'next' ? t('nextBusy') : t('next'),
                'aria-busy': busy === 'next' ? 'true' : undefined,
              },
                h('span', { className: busy === 'next' ? 'btr-spinIcon' : undefined },
                  h(Icon, { name: busy === 'next' ? 'refresh' : 'next', size: 12 })),
                h('span', null, busy === 'next' ? t('nextBusy') : t('next')))
            )
          )
        )
      }

      const header = h('header', {
        className: 'btr-head' + (dragging ? ' is-dragging' : ''),
        onPointerDown: startDrag,
        title: t('dragTitle'),
      },
        h('div', { className: 'btr-brand' },
          h('span', { className: 'btr-brandMark' }, h(RadarMark, { size: 22 })),
          h('span', { className: 'btr-brandText' },
            h('span', { className: 'btr-name' }, t('title')),
            h('span', { className: 'btr-sub' }, headerSub))),
        h('div', { className: 'btr-headActions', 'data-no-drag': '', onPointerDown: (event) => event.stopPropagation() },
          h(IconButton, {
            label: busy === 'refresh' ? t('refreshBusy') : t('refresh'), icon: 'refresh', onClick: () => act('refresh'),
            disabled: busyNow, spinning: busy === 'refresh', busy: busy === 'refresh',
          }),
          h(IconButton, {
            label: paused ? t('resume') : t('pause'), icon: paused ? 'play' : 'pause', onClick: () => {
              if (!schedule || busyRef.current) return
              act('setPaused', { paused: !schedule.paused })
            }, disabled: !schedule || busyNow,
          }),
          h(IconButton, { label: t('minimize'), icon: 'minimize', onClick: () => setMode('mini') }),
          h(IconButton, { label: t('hide'), icon: 'close', onClick: () => setMode('hidden') })
        )
      )

      const cornerNames = { nw: t('cornerNw'), ne: t('cornerNe'), sw: t('cornerSw'), se: t('cornerSe') }
      const resizeHandles = ['nw', 'ne', 'sw', 'se'].map((corner) => h('button', {
        key: 'resize-' + corner,
        type: 'button',
        className: 'btr-resize btr-resize-' + corner,
        'data-no-drag': '',
        title: t('resize'),
        'aria-label': t('resizeCorner', { corner: cornerNames[corner] }),
        onPointerDown: (event) => startResize(event, corner),
        onKeyDown: (event) => resizeByKeyboard(event, corner),
      }))

      return h('div', { className: 'btr-root' },
        h('style', null, CSS),
        h('section', {
          className: 'btr-card' + dockClass + (flash ? ' is-fresh' : '') + (resizing ? ' is-resizing' : ''),
          ref: cardRef,
          style: windowStyle(pos, size),
          role: 'region',
          'aria-label': t('title'),
          tabIndex: -1,
        },
          h('span', { className: 'btr-sr', role: 'status', 'aria-live': 'polite' },
            busy === 'next'
              ? t('nextBusy')
              : busy === 'refresh'
                ? t('refreshBusy')
                : sizeNote
                  ? sizeNote
                  : flash && hasBatch
                    ? t('freshBatch', { n: batch.length })
                    : paused
                      ? t('paused')
                      : ''),
          header,
          body,
          resizeHandles)
      )
    }

    return {
      inject: ['slots', 'connection', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICT_ZH, en: DICT_EN }), 'bili-tech-radar: dictionaries')
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'bili-tech-radar',
          order: -10,
          label: () => ctx.locale.bind(NS)('title'),
        }, () => h(RadarWidget, { connection: ctx.connection, locale: ctx.locale })))
        ctx.slots.inject('conversation.header.leading', () => ctx.slots.register({
          name: 'conversation.header.leading',
        }, () => h(RadarHeaderAction, { locale: ctx.locale })))
      },
    }
  },
})
