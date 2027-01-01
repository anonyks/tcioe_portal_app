  var style = document.createElement('style');
  style.textContent = [
    '.tcioe-bar{position:fixed;left:0;right:0;bottom:0;height:62px;z-index:32;display:none;border-top:1px solid rgba(128,128,128,.25)}',
    '.tcioe-bar button{flex:1;position:relative;border:0;background:none;color:#4b5563;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:600 11px sans-serif}',
    '.tcioe-bar button.on{color:#14161a}',
    'html.tcioe-dark .tcioe-bar button{color:#8b919c}',
    'html.tcioe-dark .tcioe-bar button.on{color:#fff}',
    // The portal's faintest text is hard to read on a phone, and its bug icon vanishes in dark mode.
    'html.tcioe-phone .text-ink-faint,html.tcioe-phone .eyebrow{color:#5f6673!important}',
    'html.tcioe-dark .text-ink-faint,html.tcioe-dark .eyebrow{color:#a6adba!important}',
    // Saved copies of pages run no scripts, so the app's buttons would be dead there.
    '@media (scripting: none){.tcioe-bar,.tcioe-actions,.tcioe-edit,.tcioe-sheet,.bug-fab{display:none!important}}',
    // Tighter spacing on a phone, so a screen holds more. Sizes are in rem, so this scales them.
    'html.tcioe-phone{font-size:14px}',
    // The app lock's switch: grey when off, green when on.
    '.tcioe-app>p{margin:22px 0 6px;padding:0 12px;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;opacity:.6}',
    '.tcioe-app>button{margin-top:2px}',
    '.tcioe-toggle{flex:none;margin-left:auto;width:30px;height:17px;border-radius:9px;background:rgba(128,128,128,.4);position:relative;transition:background .2s}',
    '.tcioe-toggle::after{content:"";position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:7px;background:#fff;transition:transform .2s}',
    '[aria-checked="true"]>.tcioe-toggle{background:#16a34a}',
    '[aria-checked="true"]>.tcioe-toggle::after{transform:translateX(13px)}',
    'html.tcioe-phone main>.flex-1{padding:12px 12px 20px!important}',
    'html.tcioe-phone main h1{font-size:22px!important;line-height:1.2}',
    'html.tcioe-phone main .mb-8{margin-bottom:12px}',
    'html.tcioe-phone main .mt-10,html.tcioe-phone main .mt-8{margin-top:16px}',
    // Home: four figures in a two by two grid, and shorter graphs.
    'html.tcioe-phone main .grid.border-y{grid-template-columns:1fr 1fr!important;gap:12px 8px;padding:12px 0}',
    'html.tcioe-phone main .grid.border-y>div{gap:8px}',
    'html.tcioe-phone main .grid.border-y .chip{width:36px!important;height:36px!important}',
    'html.tcioe-phone section.viz{padding:12px}',
    // The portal fades graphs and cards in from blank, so each time a page arrived they vanished
    // and drew again over the copy already on screen.
    'html.tcioe-phone .stagger>*,html.tcioe-phone section.viz{animation:none!important;opacity:1!important}',
    'html.tcioe-phone section.viz .relative>div.flex[style*="px"]{height:104px!important}',
    '.tcioe-bell{position:relative}',
    'html.tcioe-dark .tcioe-dot{background:#fff!important;color:#111!important}',
    '.tcioe-dot{position:absolute;top:1px;right:0;min-width:16px;height:16px;border-radius:8px;background:#e5484d;color:#fff;font:600 10px/16px sans-serif;text-align:center}',
    'html.tcioe-phone .tcioe-bar{display:flex}',
    'html.tcioe-phone .h-dvh{height:calc(100dvh - 62px)!important}',
    'html.tcioe-phone .bug-fab{margin-bottom:62px}',
    // Alerts float over the page as a card under the bell; a tap outside closes it.
    '.tcioe-scrim{position:fixed;inset:0;z-index:59;display:none;background:rgba(0,0,0,.35)}',
    'html.tcioe-notes .tcioe-scrim{display:block}',
    'html.tcioe-notes #portal-activity-rail{display:block!important;position:fixed!important;top:56px!important;right:10px!important;left:auto!important;bottom:auto!important;width:min(350px,calc(100vw - 20px))!important;height:66dvh!important;z-index:60;overflow:hidden!important;border:1px solid rgba(128,128,128,.3)!important;border-radius:18px;box-shadow:0 16px 48px rgba(0,0,0,.45)}',
    'html.tcioe-notes #portal-activity-rail>*{width:100%!important;max-width:100%!important;height:100%!important}',
    'html.tcioe-notes .bug-fab{display:none!important}',
    // Parts of Home switched off with the pencil.
    '[data-tcioe-off]{display:none!important}',
    '.tcioe-sheet{position:fixed;inset:0;z-index:70;display:none;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.5);font:14px sans-serif}',
    'html.tcioe-editing .tcioe-sheet{display:flex}',
    'html.tcioe-editing .bug-fab{display:none!important}',
    '.tcioe-sheet>div{max-height:82dvh;overflow:auto;background:#fff;color:#14161a;border-radius:22px 22px 0 0;padding:6px 16px 16px}',
    'html.tcioe-dark .tcioe-sheet>div{background:#141518;color:#f3f4f6;border-top:1px solid rgba(255,255,255,.14)}',
    '.tcioe-sheet header{display:flex;align-items:center;justify-content:space-between;height:52px;font-weight:600;font-size:17px}',
    '.tcioe-sheet header button{width:36px;height:36px;border-radius:18px;border:1px solid rgba(128,128,128,.35);background:none;color:inherit;display:flex;align-items:center;justify-content:center;padding:0}',
    '.tcioe-sheet h4{margin:8px 0 2px;font-size:13px;font-weight:500;opacity:.55}',
    '.tcioe-sheet label{display:flex;align-items:center;justify-content:space-between;height:46px;border-bottom:1px solid rgba(128,128,128,.18)}',
    '.tcioe-sheet input{appearance:none;width:42px;height:24px;border-radius:12px;background:rgba(128,128,128,.4);position:relative;margin:0;transition:background .18s}',
    '.tcioe-sheet input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:9px;background:#fff;transition:transform .18s}',
    '.tcioe-sheet input[type=text]{width:100%;height:40px;box-sizing:border-box;margin:6px 0 2px;padding:0 12px;border-radius:12px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font:inherit}',
    '.tcioe-sheet input:checked{background:#14161a}',
    '.tcioe-sheet input:checked::after{transform:translateX(18px)}',
    'html.tcioe-dark .tcioe-sheet input:checked{background:#f3f4f6}',
    'html.tcioe-dark .tcioe-sheet input:checked::after{background:#141518}',
    '@keyframes tcioe-rise{from{transform:translateY(30%);opacity:0}to{transform:none;opacity:1}}',
    '@media (prefers-reduced-motion: no-preference){.tcioe-sheet>div{animation:tcioe-rise .24s cubic-bezier(.2,.8,.2,1)}}',
    // The date under the greeting: a large day number with the weekday and month beside it.
    '.tcioe-date{display:inline-flex;align-items:center;gap:8px}',
    '.tcioe-date b{font-size:28px;line-height:1;font-weight:600;letter-spacing:-.02em}',
    '.tcioe-date span{display:flex;flex-direction:column;font-size:10px;line-height:1.3;font-weight:600;font-weight:500}',
    '.tcioe-date small{font:inherit;opacity:.5}',
    // Today in the routine: framed and labelled in the list, a marked row in the table.
    'main section[data-tcioe-today]{border:2px solid #14161a!important;scroll-margin-top:70px}',
    'html.tcioe-dark main section[data-tcioe-today]{border-color:#fff!important}',
    'main section[data-tcioe-today] h2::after{content:"Today";margin-left:8px;padding:2px 8px;border-radius:9px;font-size:11px;font-weight:600;vertical-align:1px;background:#14161a;color:#fff}',
    'html.tcioe-dark main section[data-tcioe-today] h2::after{background:#fff;color:#111}',
    'main tr[data-tcioe-today]>td{background:rgba(20,22,26,.09)!important;border-top:2px solid #14161a!important;border-bottom:2px solid #14161a!important}',
    'main tr[data-tcioe-today]>td:first-child{background:#14161a!important;color:#fff!important;font-weight:600}',
    'html.tcioe-dark main tr[data-tcioe-today]>td{background:rgba(255,255,255,.11)!important;border-top-color:#fff!important;border-bottom-color:#fff!important}',
    'html.tcioe-dark main tr[data-tcioe-today]>td:first-child{background:#fff!important;color:#111!important}',
    // Dark mode is white and grey only. Red and green stay where they mean failed or passed.
    'html.tcioe-dark[data-theme="dark"],html.tcioe-dark [data-theme="dark"],html.tcioe-dark [data-theme="dark"] .viz,html.tcioe-dark[data-theme="dark"] .viz{--accent:#f3f4f6!important;--accent-hover:#fff!important;--accent-ink:#f3f4f6!important;--accent-soft:#9ca3af!important;--accent-wash:rgba(255,255,255,.08)!important;--accent-ring:rgba(255,255,255,.18)!important;--info:#d1d5db!important;--info-wash:rgba(255,255,255,.08)!important;--chip-blue:rgba(255,255,255,.08)!important;--chip-amber:rgba(255,255,255,.08)!important;--chip-mint:rgba(255,255,255,.08)!important;--chip-lilac:rgba(255,255,255,.08)!important;--chip-rose:rgba(255,255,255,.08)!important;--series-1:#e5e7eb!important;--series-2:#9ca3af!important;--series-3:#6b7280!important}',
    'html.tcioe-dark .bg-accent,html.tcioe-dark .bg-accent *,html.tcioe-dark .btn-primary,html.tcioe-dark .btn-primary *{color:#111!important}',
    'html.tcioe-dark .chip{filter:grayscale(1) brightness(1.25)}',
    'html.tcioe-dark aside .text-danger{color:#e5e7eb!important}',
    // Smoothness: no live blur behind the header, and wide tables scroll on their own layer.
    'html.tcioe-phone .backdrop-blur-md{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:var(--app)!important}',
    'html.tcioe-phone .overflow-x-auto{overscroll-behavior-x:contain;will-change:scroll-position;scroll-behavior:auto!important}',
    // Touch feedback and movement.
    'html{-webkit-tap-highlight-color:transparent}',
    'button,a{transition:transform .12s ease,opacity .12s ease}',
    'html.tcioe-phone button:active,html.tcioe-phone a:active{opacity:.7;transform:scale(.97)}',
    '.tcioe-bar button svg{transition:transform .2s cubic-bezier(.2,.8,.2,1)}',
    '.tcioe-bar button.on svg{transform:translateY(-1px) scale(1.12)}',
    '@keyframes tcioe-pop{from{opacity:0;transform:translateY(-8px) scale(.96)}to{opacity:1;transform:none}}',
    '@keyframes tcioe-fade{from{opacity:0}to{opacity:1}}',
    '@media (prefers-reduced-motion: no-preference){html.tcioe-notes #portal-activity-rail{transform-origin:top right;animation:tcioe-pop .2s cubic-bezier(.2,.8,.2,1)}html.tcioe-notes .tcioe-scrim{animation:tcioe-fade .2s ease}}',
    '.tcioe-alerts{position:fixed;top:56px;right:10px;width:min(350px,calc(100vw - 20px));max-height:70vh;overflow:auto;z-index:2147483000;padding:8px;border:1px solid rgba(128,128,128,.3);border-radius:18px}',
    // Bug and mode buttons change places.
    'html.tcioe-swap .bug-fab,html.tcioe-swap [aria-label="Switch to dark mode"]:not(.tcioe-mode),html.tcioe-swap [aria-label="Switch to light mode"]:not(.tcioe-mode){display:none!important}',
    '.tcioe-actions{position:fixed;top:12px;right:10px;z-index:31;display:flex;gap:2px}',
    '.tcioe-actions button{width:36px;height:36px;display:flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:18px;background:none;color:#6b7280}',
    'html.tcioe-dark .tcioe-actions button{color:#9ca3af}',
    '.tcioe-actions svg{width:20px;height:20px}',
    '.tcioe-mode{position:fixed;right:20px;bottom:20px;z-index:60;width:48px;height:48px;border-radius:24px;display:flex;align-items:center;justify-content:center;padding:0;background:#fff;color:#14161a;border:1px solid rgba(128,128,128,.35)}',
    'html.tcioe-phone .tcioe-mode{margin-bottom:62px}',
    'html.tcioe-dark .tcioe-mode{background:#1c1f26;color:#f3f4f6}',
    '.tcioe-mode svg{width:20px;height:20px}',
    'html.tcioe-notes .tcioe-mode,html.tcioe-editing .tcioe-mode,html.tcioe-front .tcioe-mode{display:none!important}',
    '@media (scripting: none){.tcioe-mode{display:none!important}}',
    'h1[data-tcioe-hello]{position:relative;visibility:hidden}',
    'h1[data-tcioe-hello]::after{content:attr(data-tcioe-hello);visibility:visible;position:absolute;left:0;right:0;top:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.tcioe-actions button,.tcioe-mode,[aria-label="Reminder"]{transition:color .2s,border-color .2s,background-color .2s,transform .15s}',
    // No scrollbar taking its own strip: a long page and a short one are then the same width, so
    // nothing stretches on the way from one to the other.
    'html.tcioe-phone main,html.tcioe-phone .tcioe-copy{scrollbar-width:none!important}',
    'html.tcioe-phone main::-webkit-scrollbar,html.tcioe-phone .tcioe-copy::-webkit-scrollbar{display:none}',
    // The reminder clock: unlit when off, lit green when on.
    '[aria-label="Reminder"][aria-pressed]{cursor:pointer;border:2.5px solid rgba(128,128,128,.22)!important;background:transparent!important;color:rgba(128,128,128,.6)!important}',
    '[aria-label="Reminder"][aria-pressed="true"]{border-color:#16a34a!important;color:#22c55e!important;background:rgba(22,163,74,.2)!important;filter:none!important}',
    // The bug button follows the theme.
    '.bug-fab{background:#fff!important;color:#14161a!important;border:1px solid rgba(128,128,128,.35)!important}',
    'html.tcioe-dark .bug-fab{background:#1c1f26!important;color:#f3f4f6!important}'
  ].join('');
  // Kept outside <body>, so adding them early cannot disturb the portal while it starts.
  document.documentElement.appendChild(style);

