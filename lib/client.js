window.__ModuleLoader__.load({
  id: '@xuzijun/dsh-client-ui-skin-crimson-classroom',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const SKIN_ID = 'crimson-classroom'
    const ATTRIBUTE = 'data-dsh-crimson-classroom'
    const DARK_THEME = 'data-ds-dark-theme'
    const TITLE = 'DeepSeek Harness · 绯色教室'

    /** Root-relative so a page served from any sub-path still hits the host route. */
    function skinAssetUrl(file) {
      return new URL(`/skin-assets/${SKIN_ID}/${file}`, document.baseURI).href
    }

    const MASCOT_URL = skinAssetUrl('chibi.webp')
    const FAVICON_URL = skinAssetUrl('favicon.png')
    /* Welcome wordmark: two cuts of the same lockup (transparent ink for the
       paper palette, warm white for the night one). scripts/build_hero_brand.py
       emits both from 素材库/字标/. */
    const HERO_BRAND_LIGHT = skinAssetUrl('hero-brand-light.webp')
    const HERO_BRAND_DARK = skinAssetUrl('hero-brand-dark.webp')
    const HERO_BRAND_ATTR = 'data-cc-hero-brand'

    /* ---- Appearance gallery -----------------------------------------------
       THREE independent galleries, each built from its own 素材库 sub-folder:

         主背景      素材库/主背景/*.webp        -> --cc-backdrop
         侧边栏背景  素材库/侧边栏背景/*.webp    -> --cc-sidebar-art
         角框        素材库/角框/*.webp          -> --cc-sidebar-corner-art (+ geometry)

       scripts/build_assets.py emits one item per file, labelled with that
       file's own name, plus gallery.json. The three selections are stored
       separately, so swapping the backdrop leaves the sidebar and frame
       untouched. DEFAULT_GALLERY only covers the first paint (before the
       manifest is fetched) — it points at the first item of each folder. */
    const GALLERY_URL = skinAssetUrl('gallery.json')
    const GALLERY_STORAGE_KEY = 'dsh-skin:crimson-classroom:gallery:v2'
    /* 0.7.0 moved the corner default from the 暗黑 sheet to a pure-CSS double
       rule. The storage key went v1 -> v2 so an old pick cannot silently keep
       the sheets in front of the new default; readSavedGallery() still carries
       the two artwork layers over from the v1 key. */
    const LEGACY_GALLERY_KEY = 'dsh-skin:crimson-classroom:gallery'
    const GROUP_ORDER = ['backdrop', 'sidebar', 'corner']
    /* The frame is chrome, not artwork: a plain double rule drawn with the
       composer's own recipe (outer hairline, gap, inner hairline) and square
       corners. It has NO file, so it never enters the asset route. */
    const CSS_CORNER = Object.freeze({ id: 'css-double', name: '双线', css: true })
    const DEFAULT_GALLERY = Object.freeze({
      backdrop: { id: 'backdrop-1', name: '一之濑·等候', file: 'backdrop-1.webp' },
      sidebar: { id: 'sidebar-1', name: '一之濑·初夜', file: 'sidebar-art-1.webp' },
      corner: CSS_CORNER,
    })
    // Filenames come from localStorage and the JSON manifest, so they are
    // re-validated before ever being handed to the asset route.
    const ASSET_FILE = /^[a-z0-9-]+\.webp$/

    /* Every gallery can be turned OFF ("no artwork at all"), and that choice
       has to survive a reload and a manifest refresh — so it is a real,
       persisted sentinel rather than `null` (which already means "this folder
       is empty, fall back to the other layer"). The id can never collide with
       an asset: sanitizeItem() strips every character outside [a-z0-9-]. */
    const OFF_ID = '__off'
    const OFF_ITEM = Object.freeze({ id: OFF_ID, name: '关闭', off: true })

    /* ---- Per-layer tone (brightness / opacity) ----------------------------
       The two background layers are tuned INDEPENDENTLY: 主背景 and 侧边栏背景
       each keep their own brightness and opacity, stored under one key. Only
       the two artwork layers are in scope — the corner frame is chrome, not a
       backdrop, so it stays at full strength.

       Rendering: both controls are extra background-image layers (see the
       body rule), so nothing has to be re-laid-out and the host's own
       elements are never touched. 100 / 100 emits `transparent`, which is why
       an untouched skin renders pixel-identically to before. */
    const TUNING_STORAGE_KEY = 'dsh-skin:crimson-classroom:tuning'
    const TUNING_GROUPS = ['backdrop', 'sidebar']
    const TUNING_RANGE = Object.freeze({
      brightness: Object.freeze({ min: 0.4, max: 1.6, step: 0.01 }),
      opacity: Object.freeze({ min: 0.1, max: 1, step: 0.01 }),
    })
    const TUNING_DEFAULTS = Object.freeze({
      backdrop: Object.freeze({ brightness: 1, opacity: 1 }),
      sidebar: Object.freeze({ brightness: 1, opacity: 1 }),
    })
    // Hooks used only to FIND the rectangle. The authoritative target is the
    // element that actually paints sidebar.webp: the four corners must land
    // on the PICTURE's corners, not on an outer column that also covers the
    // Windows titlebar gutter / account strip. Candidates are validated by
    // geometry (narrow, full-height, left edge) as a safety net.
    const FRAME_CANDIDATE_SELECTORS = [
      "[class*='sidebarCol'] > div",
      "[data-slot='sidebar'] > [class*='root']",
      "[class*='sidebarCol']",
      "[data-slot='sidebar']",
      'aside',
      'nav',
    ]

    /**
     * The host paints an opaque white shell on [id='root']. A fixed overlay
     * with z-index:-1 sits BEHIND that shell and is invisible; the only
     * reliable places for full-bleed art are the body's own background and the
     * conversation column (which the stock layout leaves transparent).
     */
    const css = `
/* ---- Two palettes, one skin ---------------------------------------------
   The host keeps TWO complete palettes and picks between them with an
   attribute on <body> (specificity 0,0,1 vs 0,1,1):

     body { ...light tokens... }
     body[data-ds-dark-theme] { ...dark tokens... }

   ThemePresenter.apply() rewrites that attribute on every theme/change. The
   skin used to pin the dark palette and freeze the app dark; that left light
   mode white-on-white as soon as the host repainted the surfaces the skin
   does not own. It now ships BOTH palettes and switches on the SAME
   attribute, so the App's appearance setting drives the skin too:

     no attribute -> 晨光  (ivory paper, plum ink, pale wash over the art)
     attribute    -> 夜色  (the original night scene)

   Only the surfaces the skin repaints are duplicated. Everything the host
   owns (glass pill, inline-code chips, titlebar, menus) keeps resolving
   through the host's own tokens, which are correct in either mode. */
html[data-dsh-crimson-classroom]{background-color:#ece1e8}
/* :has() only covers the 1px overscroll gutter; the palette switch below is
   what actually repaints the skin. */
html[data-dsh-crimson-classroom]:has(body[data-ds-dark-theme]){background-color:#080b1a}
body[data-dsh-crimson-classroom]{
  /* ---- 晨光 · light --------------------------------------------------- */
  --cc-bg:#ece1e8;
  --cc-panel:rgba(246,236,242,.86);
  --cc-panel-strong:rgba(251,245,249,.96);
  --cc-border:rgba(140,76,102,.26);
  --cc-accent:#a8476c;
  --cc-gold:#8a6329;
  --cc-text:#1e1621;
  --cc-muted:#584d62;
  /* Readability wash and opacity veil, as bare R,G,B so the gradients can
     write rgba(var(--cc-*-rgb), alpha) and scale alpha with the sliders. */
  --cc-shade-rgb:240,229,236;
  --cc-veil-rgb:246,238,244;
  /* Sidebar wash. The pane paints a DIFFERENT picture from the backdrop, so
     its veil needs its own colour and strength.
     0.6.5 tinted it with the column's rose; 0.6.6 dropped that hue for a
     NEUTRAL WHITE (234,234,237) at .70/.60/.80 so the pane sat a few levels
     under the column without dyeing anything pink.
     0.7.2 fixes the GREY that was still left: the real cause was upstream.
     The build bakes a heavy dim into every sidebar cut (brightness .72,
     colour .80, 15% ink), and a thick white wash on top of that flattens
     whatever survives. Retuning the wash alone cannot work — lowering alpha
     makes the pane DARKER (the dimmed art is only L~110 vs the column's 205),
     raising the tint only makes it WHITER. 晨光 therefore loads a bright twin
     (sidebar-art-N-light.webp, generated by scripts/build_assets.py close to
     the source art and normalised to one mean luminance) and wears a thinner
     .58/.50/.66 sheet. Measured over four illustrations: +5..10 levels
     brighter, saturation 2-4x higher, character art visible again. 夜色 keeps
     the dimmed cut AND .50/.42/.62 — zero pixels change on that palette.
     Bare R,G,B plus three alphas, so each palette keeps its own values:
       晨光  (234,234,237) @ .58/.50/.66  ← thin white over the bright cut
       夜色  (8,11,26)     @ .50/.42/.62  ← the original dark values */
  --cc-sidebar-tint-rgb:234,234,237;
  --cc-sidebar-tint-top:.58;
  --cc-sidebar-tint-mid:.50;
  --cc-sidebar-tint-bottom:.66;
  /* How much of that paper the two layers actually get at 100%. 晨光 sits at
     .80 so the illustration stays a picture instead of a bleached print;
     夜色 keeps the full strength it always had. */
  --cc-backdrop-wash:.80;
  --cc-sidebar-wash:1;
  /* Top veil. The caption band has no surface of its own, so a top-down
     gradient fades the picture into the palette's paper instead of drawing a
     bar. Bare R,G,B: the stops write rgba(var(…), alpha) and scale with
     --cc-topveil-strength. 晨光 washes the accent rose over the paper (peak
     34%: a warm blush, never a band), 夜色 sinks the strip toward ink (peak
     62%: the panes' indigo lifts out of the dark). Either way the wash moves
     AWAY from the labels' own ink and lands on the panes' colour at zero, so
     the caption reads softer than the content below it with no hard edge. */
  --cc-topveil-rgb:217,143,174;
  --cc-topveil-paper:255,255,255;
  --cc-topveil-strength:.44;
  /* Skin-owned chrome. Every colour that had to differ between the two
     palettes lives here; the rules below never hardcode one. */
  --cc-pill-bg:rgba(252,246,250,.74);
  --cc-pill-bg-hover:rgba(254,250,252,.92);
  --cc-pill-border:rgba(140,80,104,.34);
  --cc-pill-border-hover:rgba(168,71,108,.62);
  --cc-pill-shadow:0 6px 16px rgba(96,58,78,.13),inset 0 1px 0 rgba(255,253,254,.55);
  --cc-pill-shadow-hover:0 8px 22px rgba(96,58,78,.19),inset 0 1px 0 rgba(255,253,254,.70);
  --cc-panel-bg:rgba(252,246,250,.96);
  --cc-panel-border:rgba(140,80,104,.30);
  --cc-panel-shadow:0 18px 40px rgba(88,52,72,.20),inset 0 1px 0 rgba(255,253,254,.60);
  --cc-divider:rgba(140,80,104,.17);
  --cc-text-shadow:0 1px 0 rgba(255,252,254,.55);
  --cc-thumb-bg:rgba(110,72,96,.08);
  --cc-thumb-border:rgba(80,48,70,.20);
  /* The 关闭 tile has no picture to define its shape, so its dashed outline
     needs more contrast than a thumbnail border. */
  --cc-off-line:rgba(140,76,102,.44);
  --cc-thumb-inset:inset 0 0 0 1px rgba(255,253,254,.50);
  --cc-name:#3a3143;
  --cc-name-active:#6b4420;
  --cc-title:#463c50;
  --cc-current:#6b4420;
  --cc-note:#544a5e;
  --cc-hover-bg:rgba(168,71,108,.11);
  --cc-active-ring:rgba(140,96,36,.78);
  --cc-active-glow:0 0 0 1px rgba(140,96,36,.26),0 0 14px rgba(168,71,108,.18);
  --cc-tick-bg:rgba(252,247,250,.95);
  --cc-tick-ink:#7a5620;
  --cc-tick-ring:rgba(140,96,36,.55);
  --cc-tune-bg:rgba(110,72,96,.06);
  --cc-tune-border:rgba(140,80,104,.16);
  --cc-track:rgba(110,72,96,.22);
  --cc-track-fill:linear-gradient(90deg,rgba(168,71,108,.78),rgba(140,96,36,.58));
  --cc-slider-thumb:#fdf9fb;
  --cc-slider-shadow:0 1px 4px rgba(80,44,64,.38);
  --cc-composer-bg:rgba(252,247,251,.88);
  --cc-composer-border:rgba(150,100,124,.42);
  --cc-composer-ring:inset 0 0 0 3px rgba(253,248,251,.50),inset 0 0 0 4px rgba(140,106,134,.20);
  --cc-composer-shadow:0 14px 32px rgba(96,58,78,.14);
  /* 0.7.5 sidebar buttons (mixed A+C): the New Session bar keeps 方案 C's
     corner ticks; the ROWS follow 方案 A — hover whispers the crimson paper
     mist, and the current session/panel wears the main dialog's own
     double-line recipe (outer hairline, gap, inner hairline) on a paper
     card. --cc-row-soft is the mist; --cc-row-paper is the current card. */
  --cc-row-soft:rgba(168,71,108,.11);
  --cc-row-paper:rgba(252,246,250,.88);
  --cc-corner-filter:brightness(.90) contrast(1.10) drop-shadow(0 0 .5px rgba(255,252,254,.65)) drop-shadow(0 0 1.8px rgba(110,80,100,.32));
  --cc-frame-gradient:linear-gradient(90deg,rgba(126,106,118,.80),rgba(78,68,76,.90),rgba(126,106,118,.80));
  /* Double rule for the CSS corner frame. Same recipe as the composer:
     outer hairline, gap, inner hairline. 晨光's gap is a light line over the
     whitened pane, 夜色's is an ink gap between two silver ones. */
  --cc-frame-double-outer:rgba(140,88,112,.70);
  --cc-frame-double-gap:rgba(255,254,255,.94);
  --cc-frame-double-inner:rgba(140,100,128,.48);
  --cc-selection-bg:rgba(168,71,108,.24);
  --cc-selection-ink:#1e1621;
  --cc-scrollbar:rgba(168,71,108,.32);
  --cc-scrollbar-hover:rgba(168,71,108,.52);
  /* Corner-frame geometry. These are only the FALLBACKS used before the
     gallery manifest arrives (or when a sheet ships without metrics): every
     sheet carries its own art/inset in gallery.json, because the ornament
     size and the border-line offset differ from artwork to artwork. */
  --cc-corner-box:62px;
  --cc-corner-art:130px;
  --cc-frame-inset:1.6px;
  --cc-frame-line:1.5px;
  /* Mascot is TEMPORARILY HIDDEN. To bring it back, change this one value
     back to .6 (uniform opacity, no gradient). 0 = hidden, 1 = opaque.
     The node, asset route and chibi.webp all stay in place. */
  --cc-mascot-opacity:0;
  /* Per-layer tone controls, written inline by applyTuning(). 1 = untouched.
     Two levers, both computed in JS and applied as CSS variables:
       --cc-*-shade   scales the readability wash. 1 = the shipped look,
                      0 = the artwork EXACTLY as it sits in 素材库/,
                      >1 = stronger than shipped.
       --cc-*-veil    fades the whole layer toward the palette's veil colour
                      (slate-blue in 夜色, warm ivory in 晨光). 1 = the
                      artwork at full strength, 0 = artwork gone, leaving a
                      soft neutral that reads as "淡" instead of "黑".
     At 1 / 1 both emit neutral values, so an untouched skin renders exactly
     as it did before these controls existed. */
  --cc-backdrop-brightness:1;
  --cc-backdrop-opacity:1;
  --cc-sidebar-brightness:1;
  --cc-sidebar-opacity:1;
  --cc-backdrop-shade:1;
  --cc-sidebar-shade:1;
  color:var(--cc-text);
  color-scheme:light;
  background-color:var(--cc-bg);
  /* Three layers, top to bottom:
       1. veil   — opacity slider: fades the whole layer toward the veil tone
       2. wash   — readability gradient, scaled by the brightness slider
       3. art    — the artwork itself
     Nothing sits ON TOP of the art: brightness only scales this wash, so one
     end of the slider is always the untouched file. WHICH end depends on the
     palette (see shadeFactor): 夜色 washes dark, so UP uncovers the art;
     晨光 washes with paper, so DOWN does. --cc-backdrop-wash is the palette's
     own idea of "100%", which is how 晨光 ships less bleached than 夜色. */
  background-image:
    linear-gradient(var(--cc-backdrop-veil,transparent),var(--cc-backdrop-veil,transparent)),
    linear-gradient(90deg,
      rgba(var(--cc-shade-rgb),calc(.94 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 0%,
      rgba(var(--cc-shade-rgb),calc(.76 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 40%,
      rgba(var(--cc-shade-rgb),calc(.62 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 66%,
      rgba(var(--cc-shade-rgb),calc(.88 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 100%),
    var(--cc-backdrop,none);
  background-size:cover;
  background-position:center center;
  background-attachment:fixed;
  background-repeat:no-repeat;
  --dsw-alias-bg-base:transparent;
  --dsw-alias-bg-layer-1:rgba(248,240,245,.72);
  --dsw-alias-bg-layer-2:rgba(250,243,247,.84);
  --dsw-alias-bg-layer-3:rgba(251,246,249,.91);
  --dsw-alias-bg-module-platform:rgba(244,234,241,.90);
  --dsw-alias-bg-overlay:rgba(251,246,249,.96);
  --dsw-alias-border-l1:rgba(140,76,102,.22);
  --dsw-alias-border-l2:rgba(140,76,102,.34);
  --dsw-alias-border-l2-darkmode-thin:rgba(140,76,102,.26);
  --dsw-alias-border-l3:rgba(140,96,36,.42);
  --dsw-alias-border-l4:rgba(140,96,36,.56);
  --dsw-alias-brand-primary:#a8476c;
  --dsw-alias-brand-text:#fdf8fb;
  --dsw-alias-label-primary:#1e1621;
  --dsw-alias-label-secondary:#3d3345;
  --dsw-alias-label-tertiary:#544a5e;
  --dsw-alias-label-dimmed:#6a5f74;
  --dsw-alias-label-caption:#52475c;
  --dsw-alias-link:#93405f;
  --dsw-alias-button-primary-fill:#b25f7e;
  --dsw-alias-button-primary-hover:#c4738f;
  --dsw-alias-interactive-bg-hover:rgba(168,71,108,.11);
  --dsw-alias-interactive-bg-active:rgba(168,71,108,.19);
  --dsw-alias-markdown-code-block:rgba(242,232,239,.88);
  --dsw-alias-menu-group-header-fill:rgba(244,234,241,.74);
  --dsw-alias-tooltip-bg:rgba(38,28,42,.95);
  --dsw-alias-scrollbar-bg-l2:rgba(168,71,108,.22);
  --dsw-alias-scrollbar-hover-l2:rgba(168,71,108,.42);
}
/* ---- 夜色 · dark --------------------------------------------------------
   Same token set, night values. This block only exists because the host
   exposes ONE attribute for "dark"; the skin reads it instead of fighting
   it. Everything structure-related stays in the base block above. */
body[data-dsh-crimson-classroom][data-ds-dark-theme]{
  --cc-bg:#080b1a;
  --cc-panel:rgba(17,21,41,.74);
  --cc-panel-strong:rgba(12,15,31,.92);
  --cc-border:rgba(217,143,174,.22);
  --cc-accent:#d98fae;
  --cc-gold:#e7c98f;
  --cc-text:#f4eff7;
  --cc-muted:#b9b3c9;
  --cc-shade-rgb:8,11,26;
  --cc-veil-rgb:40,46,78;
  /* The sidebar keeps the values it shipped with: in 夜色 both panes already
     sit on the same near-black, and lifting the wash here would only make the
     pane lighter than the column it is supposed to belong to. */
  --cc-sidebar-tint-rgb:8,11,26;
  --cc-sidebar-tint-top:.50;
  --cc-sidebar-tint-mid:.42;
  --cc-sidebar-tint-bottom:.62;
  --cc-backdrop-wash:1;
  --cc-sidebar-wash:1;
  --cc-topveil-rgb:6,8,24;
  --cc-topveil-paper:26,30,56;
  --cc-topveil-strength:.74;
  --cc-pill-bg:rgba(11,14,30,.62);
  --cc-pill-bg-hover:rgba(30,34,62,.88);
  --cc-pill-border:rgba(198,194,218,.32);
  --cc-pill-border-hover:rgba(217,143,174,.55);
  --cc-pill-shadow:0 6px 18px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.06);
  --cc-pill-shadow-hover:0 8px 22px rgba(0,0,0,.46),inset 0 1px 0 rgba(255,255,255,.10);
  --cc-panel-bg:rgba(10,13,28,.95);
  --cc-panel-border:rgba(198,194,218,.30);
  --cc-panel-shadow:0 18px 44px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.05);
  --cc-divider:rgba(198,194,218,.13);
  --cc-text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 2px rgba(0,0,0,.85);
  --cc-thumb-bg:rgba(255,255,255,.05);
  --cc-thumb-border:rgba(255,255,255,.10);
  --cc-off-line:rgba(217,143,174,.46);
  --cc-thumb-inset:inset 0 0 0 1px rgba(0,0,0,.16);
  --cc-name:rgba(213,207,226,.92);
  --cc-name-active:#f0dfbe;
  --cc-title:rgba(201,194,216,.88);
  --cc-current:rgba(231,201,143,.92);
  --cc-note:rgba(163,157,182,.90);
  --cc-hover-bg:rgba(217,143,174,.14);
  --cc-active-ring:rgba(231,201,143,.82);
  --cc-active-glow:0 0 0 1px rgba(231,201,143,.32),0 0 14px rgba(217,143,174,.26);
  --cc-tick-bg:rgba(14,12,24,.88);
  --cc-tick-ink:#e7c98f;
  --cc-tick-ring:rgba(231,201,143,.55);
  --cc-tune-bg:rgba(255,255,255,.032);
  --cc-tune-border:rgba(198,194,218,.13);
  --cc-track:rgba(198,194,218,.22);
  --cc-track-fill:linear-gradient(90deg,rgba(217,143,174,.80),rgba(231,201,143,.62));
  --cc-slider-thumb:#f6f1fa;
  --cc-slider-shadow:0 1px 4px rgba(0,0,0,.55);
  --cc-composer-bg:rgba(15,18,36,.86);
  --cc-composer-border:rgba(198,194,218,.55);
  --cc-composer-ring:inset 0 0 0 3px rgba(9,11,24,.92),inset 0 0 0 4px rgba(150,146,178,.30);
  --cc-composer-shadow:0 14px 34px rgba(0,0,0,.45);
  /* 0.7.5 sidebar buttons: 夜色's mist lifts the rose-gold accent wash a
     touch so the hover still reads on the ink pane; the current card is the
     panel tone, as 0.7.3 had it. */
  --cc-row-soft:rgba(217,143,174,.14);
  --cc-row-paper:rgba(17,21,41,.70);
  --cc-corner-filter:brightness(1.12) contrast(1.06) drop-shadow(0 0 0.7px rgba(255,255,255,.92)) drop-shadow(0 0 2.2px rgba(198,190,232,.55));
  --cc-frame-gradient:linear-gradient(90deg,rgba(222,216,242,.88),rgba(176,170,206,.92),rgba(222,216,242,.88));
  --cc-frame-double-outer:rgba(206,201,230,.62);
  --cc-frame-double-gap:rgba(6,8,20,.92);
  --cc-frame-double-inner:rgba(150,146,178,.34);
  --cc-selection-bg:rgba(217,143,174,.38);
  --cc-selection-ink:#ffffff;
  --cc-scrollbar:rgba(217,143,174,.32);
  --cc-scrollbar-hover:rgba(217,143,174,.55);
  color-scheme:dark;
  --dsw-alias-bg-base:transparent;
  --dsw-alias-bg-layer-1:rgba(20,24,46,.72);
  --dsw-alias-bg-layer-2:rgba(26,30,56,.78);
  --dsw-alias-bg-layer-3:rgba(32,36,66,.86);
  --dsw-alias-bg-module-platform:rgba(14,18,38,.86);
  --dsw-alias-bg-overlay:rgba(12,15,31,.94);
  --dsw-alias-border-l1:rgba(217,143,174,.18);
  --dsw-alias-border-l2:rgba(217,143,174,.30);
  --dsw-alias-border-l2-darkmode-thin:rgba(217,143,174,.24);
  --dsw-alias-border-l3:rgba(231,201,143,.45);
  --dsw-alias-border-l4:rgba(231,201,143,.60);
  --dsw-alias-brand-primary:#d98fae;
  --dsw-alias-brand-text:#f4eff7;
  --dsw-alias-label-primary:#f4eff7;
  --dsw-alias-label-secondary:#c9c2d8;
  --dsw-alias-label-tertiary:#a39db6;
  --dsw-alias-label-dimmed:#8d87a3;
  --dsw-alias-label-caption:#a39db6;
  --dsw-alias-link:#e7b3cb;
  --dsw-alias-button-primary-fill:#b25f7e;
  --dsw-alias-button-primary-hover:#c4738f;
  --dsw-alias-interactive-bg-hover:rgba(217,143,174,.12);
  --dsw-alias-interactive-bg-active:rgba(217,143,174,.20);
  --dsw-alias-markdown-code-block:rgba(8,11,26,.72);
  --dsw-alias-menu-group-header-fill:rgba(20,24,46,.60);
  --dsw-alias-tooltip-bg:rgba(12,15,31,.96);
  --dsw-alias-scrollbar-bg-l2:rgba(217,143,174,.18);
  --dsw-alias-scrollbar-hover-l2:rgba(217,143,174,.38);
}
/* The host shell must not paint over the artwork. Its own light-theme rules
   are strong, so this needs !important and has to reach the first layer too. */
body[data-dsh-crimson-classroom] [id='root']{
  position:relative;
  background:transparent !important;
  background-color:transparent !important;
  background-image:none !important;
  --dsw-alias-bg-base:transparent !important;
}
body[data-dsh-crimson-classroom] [id='root'] > *{background-color:transparent !important}
body[data-dsh-crimson-classroom] [data-shell-overlay]{--dsw-alias-bg-base:transparent !important}
/* Fallback: even if an outer wrapper stays opaque, the conversation column
   itself carries the art. Fixed attachment keeps both copies aligned to the
   viewport, so they overlap instead of producing a visible seam. */
body[data-dsh-crimson-classroom] [class*='centerCol']{
  background-image:
    linear-gradient(var(--cc-backdrop-veil,transparent),var(--cc-backdrop-veil,transparent)),
    linear-gradient(90deg,
      rgba(var(--cc-shade-rgb),calc(.90 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 0%,
      rgba(var(--cc-shade-rgb),calc(.58 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 60%,
      rgba(var(--cc-shade-rgb),calc(.84 * var(--cc-backdrop-wash,1) * var(--cc-backdrop-shade,1))) 100%),
    var(--cc-backdrop,none) !important;
  background-size:cover !important;
  background-position:center center !important;
  background-attachment:fixed !important;
  background-repeat:no-repeat !important;
}
body[data-dsh-crimson-classroom] :is([data-slot='sidebar'],[data-cordis-panel],dialog,[role=dialog],[role=menu],[role=alertdialog],[data-menu-material]){
  background-color:var(--cc-panel) !important;
  border-color:var(--cc-border) !important;
  backdrop-filter:blur(14px) saturate(1.1);
}
/* The sidebar is the one pane the host keeps opaque near-black. Clear the
   column / root fills, then paint the dimmed illustration on the content
   root: the labels are its child elements, so they always sit ABOVE the art.
   Selectors mirror the published maid-atelier skin's AppFrame hooks. */
body[data-dsh-crimson-classroom] :is(
  [data-slot='sidebar'],
  [data-slot='sidebar'] > [class*='root'],
  [class*='sidebarCol'],
  [class*='sidebarCol'] > div
){
  --dsw-specific-sidebar-fill:transparent;
  background-color:transparent !important;
}
/* The dimmed illustration is a plain two-layer background on the content
   root. The corner frame is a SEPARATE fixed overlay, not a child of this
   box, so this element's own positioning context is irrelevant. */
body[data-dsh-crimson-classroom] :is(
  [class*='sidebarCol'] > div,
  [data-slot='sidebar'] > [class*='root']
){
  background-image:
    linear-gradient(var(--cc-sidebar-veil,transparent),var(--cc-sidebar-veil,transparent)),
    linear-gradient(180deg,
      rgba(var(--cc-sidebar-tint-rgb),calc(var(--cc-sidebar-tint-top,.58) * var(--cc-sidebar-wash,1) * var(--cc-sidebar-shade,1))) 0%,
      rgba(var(--cc-sidebar-tint-rgb),calc(var(--cc-sidebar-tint-mid,.50) * var(--cc-sidebar-wash,1) * var(--cc-sidebar-shade,1))) 45%,
      rgba(var(--cc-sidebar-tint-rgb),calc(var(--cc-sidebar-tint-bottom,.66) * var(--cc-sidebar-wash,1) * var(--cc-sidebar-shade,1))) 100%),
    var(--cc-sidebar-art,none) !important;
  background-size:cover,cover,cover !important;
  background-position:center center,center center,center center !important;
  background-repeat:no-repeat,no-repeat,no-repeat !important;
}
/* 关闭 sidebar artwork: without its own layer the transparent column shows the
   full-bleed backdrop through it at a completely different crop. Paint the
   palette colour instead so the pane reads as a plain panel; the readability
   wash in the rule below still sits on top of it. */
body[data-dsh-crimson-classroom][data-cc-sidebar-item='none'] :is(
  [class*='sidebarCol'] > div,
  [data-slot='sidebar'] > [class*='root']
){
  background-color:var(--cc-bg) !important;
}
/* Left workspace frame, modelled on maid-atelier's sidebar-corners chrome.
   The FULL 1254x1254 sheet is scaled to --cc-corner-art and read from its
   top-right corner through a --cc-corner-box square; the other three corners
   are CSS flips of the SAME uncut image. Four rules bridge the corners into
   one closed frame.

   The four --cc-corner-* / --cc-frame-* variables live on <body> (fallbacks
   above) and are overwritten inline whenever a different corner sheet is
   selected, so a sheet whose ornament is larger or whose printed border sits
   further in still lines up without a code change.

   POSITIONING: fixed to the viewport with a ZERO-SIZE safe default. apply()
   measures the real sidebar column with getBoundingClientRect() and writes
   left/top/width/height inline. This is deliberate: the published skin uses
   inset:0 inside [class*='sidebarCol'] > div, but in the real AppFrame that
   host's containing block resolves to the whole viewport, which wrapped the
   ENTIRE 1920px window instead of the 230px sidebar. A 0x0 default means a
   failed measurement can never fall back to a full-screen frame. */
body[data-dsh-crimson-classroom] [data-skin-chrome='sidebar-corners']{
  position:fixed;
  left:0;top:0;width:0;height:0;
  z-index:80;
  pointer-events:none;
  background:
    var(--cc-frame-gradient) left var(--cc-corner-box) top var(--cc-frame-inset) / calc(100% - var(--cc-corner-box) * 2) var(--cc-frame-line) no-repeat,
    var(--cc-frame-gradient) left var(--cc-corner-box) bottom var(--cc-frame-inset) / calc(100% - var(--cc-corner-box) * 2) var(--cc-frame-line) no-repeat,
    var(--cc-frame-gradient) left var(--cc-frame-inset) top var(--cc-corner-box) / var(--cc-frame-line) calc(100% - var(--cc-corner-box) * 2) no-repeat,
    var(--cc-frame-gradient) right var(--cc-frame-inset) top var(--cc-corner-box) / var(--cc-frame-line) calc(100% - var(--cc-corner-box) * 2) no-repeat;
}
body[data-dsh-crimson-classroom] [data-skin-chrome='sidebar-corners'] > [data-skin-corner]{
  position:absolute;
  width:var(--cc-corner-box);
  height:var(--cc-corner-box);
  background:var(--cc-sidebar-corner-art,none) top right / var(--cc-corner-art) var(--cc-corner-art) no-repeat;
  /* Source file untouched: the palette supplies the rim. 夜色 needs a white
     rim against the dark art; 晨光 only needs a faint one, because the
     engraving already reads dark on a pale sidebar. */
  filter:var(--cc-corner-filter);
  transform-origin:center;
}
body[data-dsh-crimson-classroom] [data-skin-corner='top-left']{top:1px;left:1px;transform:scaleX(-1)}
body[data-dsh-crimson-classroom] [data-skin-corner='top-right']{top:1px;right:1px}
body[data-dsh-crimson-classroom] [data-skin-corner='bottom-right']{right:1px;bottom:1px;transform:scaleY(-1)}
body[data-dsh-crimson-classroom] [data-skin-corner='bottom-left']{bottom:1px;left:1px;transform:scale(-1)}
/* 0.7.0 · 双线 (CSS double rule). The container IS the frame: syncFrameRect()
   already writes the measured sidebar rect onto it, so one border plus two
   inset shadows draw BOTH hairlines with the gap between them — the exact
   recipe the composer uses, only stretched to the pane. Square corners on
   purpose: the sidebar is a rectangle, and a 30px pill radius only reads on
   the composer. box-sizing is load-bearing — the rect JS writes is the OUTER
   size, so the border has to grow inward or the frame hangs 1px outside.
   The four sheet corners and their four connecting rules are switched off in
   this mode; the sheets themselves stay selectable in the 外观 panel. */
body[data-dsh-crimson-classroom][data-cc-frame-style='double'] [data-skin-chrome='sidebar-corners']{
  box-sizing:border-box;
  background:none;
  border:1px solid var(--cc-frame-double-outer,transparent);
  box-shadow:
    inset 0 0 0 3px var(--cc-frame-double-gap,transparent),
    inset 0 0 0 4px var(--cc-frame-double-inner,transparent);
}
body[data-dsh-crimson-classroom][data-cc-frame-style='double'] [data-skin-chrome='sidebar-corners'] > [data-skin-corner]{
  display:none;
}
/* 关闭 corner frame: no ornaments AND no connecting rules. syncFrameRect()
   writes display:'' (never 'none') when it can measure a sidebar, so this
   attribute rule is what keeps the chrome gone; the inline display:none set
   while the sidebar is collapsed still wins. */
body[data-dsh-crimson-classroom][data-cc-corner-item='none'] [data-skin-chrome='sidebar-corners']{
  display:none;
}
body[data-dsh-crimson-classroom] :is(textarea,input,[contenteditable='true']){color:var(--cc-text)}
body[data-dsh-crimson-classroom] :is(textarea,input)::placeholder{color:var(--cc-muted)}
body[data-dsh-crimson-classroom] ::-webkit-scrollbar-thumb{background:var(--cc-scrollbar);border-radius:8px}
body[data-dsh-crimson-classroom] ::-webkit-scrollbar-thumb:hover{background:var(--cc-scrollbar-hover)}
body[data-dsh-crimson-classroom] ::-webkit-scrollbar-track{background:transparent}
body[data-dsh-crimson-classroom] ::selection{background:var(--cc-selection-bg);color:var(--cc-selection-ink)}
body[data-dsh-crimson-classroom]::before{
  content:'';position:fixed;top:0;left:0;right:0;height:2px;
  z-index:2147483000;pointer-events:none;
  background:linear-gradient(90deg,#b25f7e,#e7c98f,#d98fae);
}
/* ---- Top veil: the caption band, faded instead of framed -----------------
   「应用 / 编辑」+ the Windows drag strip have no surface of their own: the
   labels sit straight on the illustration, and the content column only starts
   at the caption height, so the last few pixels used to be an unowned strip.
   A top-down wash fades that band into the palette's paper and reaches zero
   exactly where the content begins — no bottom hairline, which is the whole
   point of this variant.

   Two rejected routes, both of which shipped and both of which failed on the
   real host, so neither may come back:

   1. A FIXED OVERLAY pinned to the viewport. The shell is
      position:relative with z-index:auto, so a z-index:0 overlay and the
      shell land in the same stacking layer and document order decides — the
      shell is a later sibling of body's first child and its opaque fill
      paints straight over the overlay. On screen that is "the fade appears
      for a split second at launch, then turns white": the overlay drew before
      the shell finished mounting, then the shell's fill covered it.
   2. STRUCTURAL SELECTORS under [id='root']. The shell is not contractually
      #root's first child; when a slot wrapper sits in between, the
      descendant-star rule clears the wrapper's fill while the shell keeps its
      own, leaving a full-width white band over a transparent veil. The
      selector looked right and matched the mock, which had flattened away
      exactly the wrapper that exists in the real app.

   An element's OWN background always paints below its contents, so this route
   cannot cover the 应用/编辑 labels whatever z-index the shell picks. It also
   matches the shell's box exactly: background-origin is the padding box, whose
   top edge IS the window edge (the host's padding-top lives inside it), and
   the image is sized to --dsh-windows-titlebar-height with no repeat, so the
   wash ends at the seam where the first pane begins.

   The shell is tagged data-skin-frame='shell' at runtime — by the stable
   anchors it renders (bottom row, overlay layer, column wrappers), never by a
   CSS-module hash or a guessed depth. */
html[data-windows-titlebar] body[data-dsh-crimson-classroom] [data-skin-frame='shell']{
  /* The shell must stay see-through BELOW the band: the skin paints the
     illustration on body, and the host's own fill is what used to hide it.
     Clearing the colour here is what makes the layer stack reachable at all —
     and it has to be written here, not inferred from the [id='root'] rule,
     because that rule stops at the wrapper when one exists. */
  background-color:transparent !important;
  /* Two images, both clipped to the band and both ending at zero:
       1. the palette wash — the tint at the top, gone at the bottom;
       2. the host's paper, which keeps the labels legible at the top.
     The paper must fade too. Held solid it would turn the seam into a
     "paper to illustration" step: the same hard edge as the host's white
     strip, just tinted. Both hitting zero is what makes the 47→48 drop
     measurable as 3 instead of 69.
     Below the band both stop, the shell is transparent again, and the
     illustration resumes exactly where the content columns take over. */
  background-image:
    linear-gradient(180deg,
      rgba(var(--cc-topveil-rgb),var(--cc-topveil-strength,.4)) 0%,
      rgba(var(--cc-topveil-rgb),calc(.58 * var(--cc-topveil-strength,.4))) 55%,
      rgba(var(--cc-topveil-rgb),0) 100%),
    linear-gradient(180deg,
      rgba(var(--cc-topveil-paper),.95) 0%,
      rgba(var(--cc-topveil-paper),.62) 55%,
      rgba(var(--cc-topveil-paper),0) 100%) !important;
  background-repeat:no-repeat,no-repeat !important;
  background-size:
    100% var(--cc-topveil-h,var(--dsh-windows-titlebar-height,40px)),
    100% var(--cc-topveil-h,var(--dsh-windows-titlebar-height,40px)) !important;
  background-position:left top,left top !important;
}
/* The host repeats the same fill on the shell's ::before — one more opaque
   layer, this time ABOVE the shell's background and below its contents. It
   would hide the wash again, so clear the paint and keep the pseudo-element:
   it carries the -webkit-app-region:drag caption strip, and the host's
   padding-top that reserves the band stays untouched. */
html[data-windows-titlebar] body[data-dsh-crimson-classroom] [data-skin-frame='shell']::before{
  background:transparent !important;
}
/* With the backdrop switched off there is no picture to fade, and the same
   wash would read as a stray bright (or, in 夜色, a lighter-than-void) band
   sitting on the flat palette colour. Both images go: the shell is just the
   window's own ground again, top to bottom. The selector has to repeat the
   full html+body chain: with equal !important weight, the rule above wins on
   specificity and the wash would survive the switch. */
html[data-windows-titlebar] body[data-dsh-crimson-classroom][data-cc-backdrop-item='__off'] [data-skin-frame='shell']{
  background-image:none !important;
}
/* The mascot now sits in the middle of the workspace list, where it overlaps
   labels. A dark outline keeps light text legible without dimming the art. */
body[data-dsh-crimson-classroom] [id='root'] :is(aside,nav,[data-slot='sidebar'],[data-cordis-panel],[class*='sidebar'],[class*='Sidebar']) :is(div,span,a,button,li,p,strong,em){
  text-shadow:var(--cc-text-shadow);
}
/* Composer: a plain silver-grey rounded DOUBLE line, drawn entirely in CSS so
   it stretches with the composer width. No image ornaments — the chess piece,
   feathers and red-eye lozenge were tried and deliberately dropped, so this
   rule needs no asset route and no z-index tricks. */
body[data-dsh-crimson-classroom] [data-composer-card]{
  border:1px solid var(--cc-composer-border) !important;
  border-radius:30px !important;
  background:var(--cc-composer-bg) !important;
  box-shadow:var(--cc-composer-ring),var(--cc-composer-shadow) !important;
}
body[data-dsh-crimson-classroom] [data-composer-card] :is([data-composer-input],textarea,[contenteditable='true']){
  background:transparent !important;
}
/* ---- Welcome wordmark ---------------------------------------------------
   The empty-session hero is a host flex row: fish mark, 探索未至之境, and a
   预览版 pill. 0.7.1 swaps that whole row for the show's own title lockup.
   The row stays the host's node — React keeps owning it — so the art is
   painted as its BACKGROUND and the runtime only tags it with
   data-cc-hero-brand. Drop the tag (teardown, or a headline the caller
   supplies itself, which renders no pill) and the original row returns
   untouched: nothing is removed from the host's tree.

   The 1920x88 canvas is kept whole on purpose. The ink rules running out to
   both edges ARE the lockup; cropping them to the lettering would change the
   aspect ratio and turn the banner into a small picture. Two files, because
   the source ink is black: 晨光 keeps it, 夜色 lifts the neutrals to warm
   white and the crimson to rose (build_hero_brand.py). */
body[data-dsh-crimson-classroom] [data-cc-hero-brand]{
  display:block !important;
  box-sizing:border-box;
  width:100%;
  min-height:26px;
  aspect-ratio:1920 / 88;
  margin:0;
  background-image:url("${HERO_BRAND_LIGHT}");
  background-repeat:no-repeat;
  background-position:center center;
  background-size:contain;
}
body[data-dsh-crimson-classroom] [data-cc-hero-brand] > *{
  display:none !important;
}
body[data-dsh-crimson-classroom][data-ds-dark-theme] [data-cc-hero-brand]{
  background-image:url("${HERO_BRAND_DARK}");
}
/* ---- Sidebar buttons · 绯印点标 + 隅角 (0.7.4) ----------------------------
   Mixed pick from the mock sheet: the New Session bar keeps 方案 C's crimson
   corner ticks (section 4 below); the ROWS switch to 方案 A — the main
   dialog's own double-line language. Hover is a crimson paper mist
   (--cc-row-soft); the current session/panel wears a paper card (--cc-row-
   paper) framed by the same double recipe as the main frame and composer —
   outer hairline, gap, inner hairline — with the gold current ink. No host
   node is renamed, moved or removed — the rules only paint, so teardown is
   dropping the style node.

   The host rows, from the real bundles (SidebarRoot.module.css in
   dsh-client-ui-sidebar, Rows.module.css in dsh-client-ui-workspace):

     .newSessionRow > [data-slot='sidebar.session.action'] > … .newSession   ← 新会话 bar
     .panelList > .panelEntry ( > .panelRow )                                ← 素材库 etc. pins
     .projectRow                                                             ← workspace row
     .sessionRow(.selected) / .searchResultRow(.selected)                    ← session rows

   CSS-module class names keep the original name after a build hash
   (wtg9ga_newSession), so [class*='_name'] is exact enough AND hash-proof —
   but note several names share the prefix (_newSessionRow / _newSessionLabel
   / _newSessionContent / _newSessionShortcut all contain _newSession), so
   the bar is matched with :not() exclusions instead of a bare substring.

   The double frame rides inset box-shadows instead of the host's border:
   rows carry a 3px transparent paint-inset border (--dsh-sidebar-paint-
   inset) that anchors the background-clip:padding-box paint area — resizing
   it would shift the host's layout, so the frame is drawn as three inset
   shadow layers (outer line, gap, inner line) that follow the row radius
   and leave the border mechanics untouched. Colors are the existing
   --cc-frame-double-* trio, so the sidebar rows speak the exact same
   double-line dialect as the main dialog at 0.7.0.

   Everything is scoped under the same roots the sidebar art paints, and the
   root's own *collapsed* class opts the rail out (there the New Session bar
   is a 28px fixed icon in the caption band; a hairline square with ticks
   would read as clutter at that size). */
/* 1. Shape: 8px rounding on every row (the mock tuned at 8). background
   color/image only is ever written so the host's background-clip:padding-
   box paint inset survives. */
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) :is([class*='_panelRow'],[class*='_panelEntry'],[class*='_projectRow'],[class*='_sessionRow'],[class*='_searchResultRow']){
  border-radius:8px;
}
/* 2. Hover: the 绯红纸雾. A single translucent wash, no border, no dot —
   方案 A keeps hover weightless. panelEntry paints for its row (the host
   already clears .panelEntry .panelRow on hover) so the mist goes on the
   entry, and the clearing rule below keeps the split instead of stacking
   two translucent fills. Selected rows are excluded — the double frame
   below must not be overridden by hover. */
@media (hover:hover){
  body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) :is([class*='_panelRow'],[class*='_projectRow'],[class*='_sessionRow'],[class*='_searchResultRow']):not([class*='_selected']):hover,
  body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) :is([class*='_projectRow'],[class*='_sessionRow'])[class*='_menuOpen']:not([class*='_selected']){
    background-color:var(--cc-row-soft);
  }
  body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_panelEntry']:not([class*='_panelEntryActive']):hover{
    background-color:var(--cc-row-soft);
  }
  body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_panelEntry']:hover [class*='_panelRow']{
    background-color:transparent;
  }
}
/* 3. Current session / active panel: a paper card wearing the main dialog's
   double-line recipe — outer hairline, gap, inner hairline as inset
   shadows (the mock scaled the composer's 3px gaps down to a row-sized
   1px/2px/3px ladder) — plus the gold current ink. The card sits inside
   the host's paint inset, so it never bleeds over the row's 3px border. */
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) :is([class*='_sessionRow'],[class*='_searchResultRow'])[class*='_selected'],
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_panelEntryActive']{
  background-color:var(--cc-row-paper);
  border-radius:6px;
  box-shadow:inset 0 0 0 1px var(--cc-frame-double-outer),
             inset 0 0 0 2px var(--cc-frame-double-gap),
             inset 0 0 0 3px var(--cc-frame-double-inner);
}
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) :is([class*='_sessionRow'],[class*='_searchResultRow'])[class*='_selected'] [class*='_title'],
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_panelEntryActive'] [class*='_panelTitle']{
  color:var(--cc-current);
}
/* 4. The 新会话 bar: 素面直角 (kept from 0.7.3 方案 C per the user's pick —
     only the rows moved, now to 方案 A). The host's elevated fill and .5px border give
     way to a transparent face over the illustration with a hairline pill
     border, and two crimson corner ticks ride the node's own (unused)
     ::before/::after. overflow must go visible: the ticks sit one pixel
     outside the padding box by design, echoing the composer's corner
     ornaments without an image route. */
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_newSession']:not([class*='_newSessionRow']):not([class*='_newSessionLabel']):not([class*='_newSessionContent']):not([class*='_newSessionShortcut']){
  background:transparent;
  border:1px solid var(--cc-pill-border);
  border-radius:8px;
  overflow:visible;
}
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_newSession']:not([class*='_newSessionRow']):not([class*='_newSessionLabel']):not([class*='_newSessionContent']):not([class*='_newSessionShortcut'])::before,
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_newSession']:not([class*='_newSessionRow']):not([class*='_newSessionLabel']):not([class*='_newSessionContent']):not([class*='_newSessionShortcut'])::after{
  content:'';
  position:absolute;
  width:10px;height:10px;
  pointer-events:none;
}
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_newSession']:not([class*='_newSessionRow']):not([class*='_newSessionLabel']):not([class*='_newSessionContent']):not([class*='_newSessionShortcut'])::before{
  left:-1px;top:-1px;
  border-left:2px solid var(--cc-accent);
  border-top:2px solid var(--cc-accent);
}
body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_newSession']:not([class*='_newSessionRow']):not([class*='_newSessionLabel']):not([class*='_newSessionContent']):not([class*='_newSessionShortcut'])::after{
  right:-1px;bottom:-1px;
  border-right:2px solid var(--cc-accent);
  border-bottom:2px solid var(--cc-accent);
}
@media (hover:hover){
  body[data-dsh-crimson-classroom] :is([class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root']):not([class*='collapsed']) [class*='_newSession']:not([class*='_newSessionRow']):not([class*='_newSessionLabel']):not([class*='_newSessionContent']):not([class*='_newSessionShortcut']):hover{
    background-color:var(--cc-hover-bg);
  }
}
/* Vertically centred in the workspace column: no bottom pinning, no gradient
   fade — one uniform opacity over the whole character. */
body[data-dsh-crimson-classroom] > [data-skin-chrome='mascot']{
  position:fixed;left:0;top:50%;transform:translateY(-50%);
  width:min(176px,13vw);aspect-ratio:620/553;
  background-image:var(--cc-mascot);background-size:contain;
  background-repeat:no-repeat;background-position:center left;
  z-index:3;opacity:var(--cc-mascot-opacity);pointer-events:none;
}
@media (max-width:900px){
  /* Scaled from the master value, so hiding/restoring only needs one edit. */
  body[data-dsh-crimson-classroom] > [data-skin-chrome='mascot']{width:120px;opacity:calc(var(--cc-mascot-opacity) * .75)}
}
@media (max-width:640px){
  body[data-dsh-crimson-classroom] > [data-skin-chrome='mascot']{display:none}
}
/* ---- Appearance gallery ---------------------------------------------------
   A small glass pill pinned to the top-right corner (below the 48px Windows
   titlebar). Clicking it opens THREE independent sections — 主背景 / 侧边栏
   背景 / 角框 — each a grid of thumbnails named after the source file. Picking
   a thumbnail rewrites only that section's CSS variable, so a new backdrop
   never forces a new sidebar or frame. Choices are stored separately.
   Everything is namespaced under [data-skin-chrome='gallery-switcher'] and
   hits no host component. The node is removed wholesale on teardown. */
body[data-dsh-crimson-classroom] > [data-skin-chrome='gallery-switcher']{
  position:fixed;top:54px;right:14px;
  z-index:2147482999;
  font:12px/1.4 "Segoe UI",system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;
  color:var(--cc-text);
  -webkit-font-smoothing:antialiased;
  /* The pill is draggable: touch panning must not scroll the page instead,
     and a drag must never start a text selection. */
  touch-action:none;
  user-select:none;
  -webkit-user-select:none;
}
/* A dragged pill owns left/top inline; right must be released or the fixed
   box would be over-constrained and stretch to the right edge. */
body[data-dsh-crimson-classroom] > [data-skin-chrome='gallery-switcher'][data-cc-dock='custom']{
  right:auto;
}
/* The Windows shell declares a 40px window-drag band across the top of the
   frame (Electron's -webkit-app-region: drag, a ::before on .frame). Those
   regions are hit-tested by GEOMETRY, not by stacking order: with the pill
   dropped onto that row every press became a window drag and the button could
   never be grabbed again. The host's own chrome in that row (toggle, menubar,
   new-session) all opt out the same way; so does the whole pill, popover
   included, since the panel can flip up into the band on a short window. */
body[data-dsh-crimson-classroom] > [data-skin-chrome='gallery-switcher'],
body[data-dsh-crimson-classroom] > [data-skin-chrome='gallery-switcher'] *{
  -webkit-app-region:no-drag;
}
body[data-dsh-crimson-classroom] > [data-skin-chrome='gallery-switcher'].cc-dragging .cc-bg-button{
  cursor:grabbing;
}
/* Keep the grabbing cursor while the pointer travels over the artwork. */
body[data-dsh-crimson-classroom].cc-is-dragging,
body[data-dsh-crimson-classroom].cc-is-dragging *{
  cursor:grabbing !important;
  user-select:none !important;
}
body[data-dsh-crimson-classroom] > [data-skin-chrome='gallery-switcher'] button{
  appearance:none;-webkit-appearance:none;
  margin:0;font:inherit;color:inherit;
}
body[data-dsh-crimson-classroom] .cc-bg-button{
  display:inline-flex;align-items:center;gap:7px;
  height:30px;padding:0 12px 0 10px;
  border-radius:15px;
  border:1px solid var(--cc-pill-border);
  background:var(--cc-pill-bg);
  color:var(--cc-text);
  /* grab even at the default corner: the pill is movable from anywhere. */
  cursor:grab;
  backdrop-filter:blur(12px) saturate(1.1);
  box-shadow:var(--cc-pill-shadow);
  transition:background .16s,border-color .16s,box-shadow .16s;
  white-space:nowrap;
}
body[data-dsh-crimson-classroom] .cc-bg-button:hover{
  background:var(--cc-pill-bg-hover);
  border-color:var(--cc-pill-border-hover);
  box-shadow:var(--cc-pill-shadow-hover);
}
body[data-dsh-crimson-classroom] .cc-bg-button:focus-visible{
  outline:2px solid var(--cc-accent);outline-offset:2px;
}
body[data-dsh-crimson-classroom] .cc-bg-icon{
  position:relative;flex:none;
  width:15px;height:12px;
  border:1.5px solid currentColor;border-radius:2.5px;
  opacity:.9;
}
body[data-dsh-crimson-classroom] .cc-bg-icon::before{
  content:'';position:absolute;left:2px;bottom:1px;
  border-left:3px solid transparent;border-right:3px solid transparent;
  border-bottom:4px solid currentColor;
}
body[data-dsh-crimson-classroom] .cc-bg-icon::after{
  content:'';position:absolute;right:2.5px;top:2px;
  width:2.5px;height:2.5px;border-radius:50%;background:currentColor;
}
body[data-dsh-crimson-classroom] .cc-bg-label{
  max-width:7em;overflow:hidden;text-overflow:ellipsis;
}
body[data-dsh-crimson-classroom] .cc-gal-panel{
  position:absolute;top:calc(100% + 8px);right:0;
  width:min(304px,calc(100vw - 28px));
  /* Tall enough to show all three sections on a normal desktop window;
     on short windows it still scrolls rather than overflowing. */
  max-height:min(88vh,900px);
  overflow-y:auto;overscroll-behavior:contain;
  padding:9px;
  border-radius:14px;
  border:1px solid var(--cc-panel-border);
  background:var(--cc-panel-bg);
  box-shadow:var(--cc-panel-shadow);
  backdrop-filter:blur(16px) saturate(1.15);
}
/* A dragged pill can sit at the bottom or the left edge: open the panel toward
   whatever room is actually left, instead of off the window. placePanel() adds
   these attributes per open and also caps the height to the free space. */
body[data-dsh-crimson-classroom] .cc-gal-panel[data-flip-y]{
  top:auto;bottom:calc(100% + 8px);
}
body[data-dsh-crimson-classroom] .cc-gal-panel[data-flip-x]{
  right:auto;left:0;
}
body[data-dsh-crimson-classroom] .cc-gal-panel::-webkit-scrollbar{width:6px}
body[data-dsh-crimson-classroom] .cc-gal-panel::-webkit-scrollbar-thumb{background:var(--cc-scrollbar);border-radius:3px}
body[data-dsh-crimson-classroom] .cc-gal-panel[hidden]{display:none}
body[data-dsh-crimson-classroom] .cc-gal-group + .cc-gal-group{
  margin-top:8px;padding-top:8px;
  border-top:1px solid var(--cc-divider);
}
body[data-dsh-crimson-classroom] .cc-gal-head{
  display:flex;align-items:baseline;gap:8px;
  padding:0 3px 6px;
}
body[data-dsh-crimson-classroom] .cc-gal-title{
  flex:none;
  font-size:11px;letter-spacing:.04em;
  color:var(--cc-title);
}
body[data-dsh-crimson-classroom] .cc-gal-current{
  flex:1;min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;
  font-size:10.5px;font-style:normal;
  color:var(--cc-current);
}
body[data-dsh-crimson-classroom] .cc-gal-grid{
  display:grid;gap:5px;
}
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='backdrop']{grid-template-columns:repeat(3,1fr)}
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='sidebar']{grid-template-columns:repeat(4,1fr)}
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='corner']{grid-template-columns:repeat(4,1fr)}
body[data-dsh-crimson-classroom] .cc-gal-card{
  position:relative;display:block;width:100%;
  padding:0;border:1px solid transparent;border-radius:8px;
  background:transparent;cursor:pointer;
  transition:background .14s,border-color .14s,box-shadow .14s;
}
body[data-dsh-crimson-classroom] .cc-gal-card:hover{background:var(--cc-hover-bg)}
body[data-dsh-crimson-classroom] .cc-gal-card[data-active]{
  border-color:var(--cc-active-ring);
  box-shadow:var(--cc-active-glow);
}
body[data-dsh-crimson-classroom] .cc-gal-thumb{
  display:block;width:100%;border-radius:7px;
  background-color:var(--cc-thumb-bg);
  background-size:cover;
  background-position:center center;
  background-repeat:no-repeat;
  border:1px solid var(--cc-thumb-border);
  box-shadow:var(--cc-thumb-inset);
}
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='backdrop'] .cc-gal-thumb{
  aspect-ratio:16/10;
}
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='sidebar'] .cc-gal-thumb{
  aspect-ratio:3/4;background-position:50% 12%;
}
/* The corner sheet is mostly transparent margin, so a contain-fit thumbnail
   would show four tiny specks. Show its top-right ornament at the SAME crop
   the live frame uses (art 124 : box 62 ≈ 190%) on a pale tile, so black
   linework stays readable inside the dark panel. */
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='corner'] .cc-gal-thumb{
  aspect-ratio:1/1;
  background-color:rgba(230,224,242,.84);
  background-size:190% auto;
  background-position:100% 0;
}
/* The 关闭 tile: dashed outline + one diagonal stroke, so "no artwork" reads
   at a glance next to real thumbnails in either palette. It has no picture, so
   the corner group's ornament crop is reset here. */
body[data-dsh-crimson-classroom] .cc-gal-thumb-off{
  border-style:dashed;
  border-color:var(--cc-off-line);
  background-image:linear-gradient(135deg,
    transparent calc(50% - .5px),
    var(--cc-off-line) 50%,
    transparent calc(50% + .5px));
}
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='corner'] .cc-gal-thumb-off{
  background-color:var(--cc-thumb-bg);
  background-size:auto;
  background-position:center center;
}
/* 双线 tile: the frame's own recipe shrunk to a 1/1 tile. The corner group's
   pale plate and 190% ornament crop are reset here — this one has no picture,
   so the two hairlines ARE the thumbnail. */
body[data-dsh-crimson-classroom] .cc-gal-grid[data-group='corner'] .cc-gal-thumb.cc-gal-thumb-double{
  background-image:none;
  background-color:var(--cc-thumb-bg);
  background-size:auto;
  background-position:center center;
  border-color:var(--cc-frame-double-outer);
  border-radius:5px;
  box-shadow:
    inset 0 0 0 2px var(--cc-frame-double-gap),
    inset 0 0 0 3px var(--cc-frame-double-inner);
}
body[data-dsh-crimson-classroom] .cc-gal-name{
  display:block;
  padding:3px 2px 4px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;
  font-size:10px;line-height:1.3;color:var(--cc-name);
}
body[data-dsh-crimson-classroom] .cc-gal-card[data-active] .cc-gal-name{color:var(--cc-name-active)}
body[data-dsh-crimson-classroom] .cc-gal-tick{
  position:absolute;top:3px;right:3px;
  width:13px;height:13px;border-radius:50%;
  background:var(--cc-tick-bg);
  color:var(--cc-tick-ink);font-size:9px;line-height:13px;text-align:center;
  box-shadow:0 0 0 1px var(--cc-tick-ring);
  opacity:0;
}
body[data-dsh-crimson-classroom] .cc-gal-card[data-active] .cc-gal-tick{opacity:1}
body[data-dsh-crimson-classroom] .cc-gal-empty{
  padding:5px 4px 7px;
  font-size:10.5px;color:var(--cc-note);
}
body[data-dsh-crimson-classroom] .cc-gal-note{
  margin-top:8px;padding:7px 4px 2px;
  font-size:10px;line-height:1.5;
  color:var(--cc-note);
  border-top:1px solid var(--cc-divider);
}
/* Footer: the "put it back" escape hatch for a dragged pill. The note owns a
   full line (it wraps at this width) and the link sits under it, right-aligned
   — inline, it used to hang beside the first line and read as a stray label. */
body[data-dsh-crimson-classroom] .cc-gal-foot{
  display:flex;flex-direction:column;align-items:stretch;gap:3px;
  margin-top:8px;padding-top:7px;
  border-top:1px solid var(--cc-divider);
}
body[data-dsh-crimson-classroom] .cc-gal-foot .cc-gal-note{
  margin:0;padding:0;border-top:0;
}
body[data-dsh-crimson-classroom] .cc-gal-reset{
  align-self:flex-end;
  padding:0;
  border:0;background:none;
  font-size:10px;line-height:1.5;color:var(--cc-accent);
  cursor:pointer;white-space:nowrap;
  text-decoration:underline dotted;text-underline-offset:2px;
}
/* ---- Brightness / opacity sliders ---------------------------------------
   Each artwork section (backdrop, sidebar) owns its own pair, so the two
   layers can be toned completely independently. The sliders only rewrite
   CSS variables — no re-render, no frame re-measure. */
body[data-dsh-crimson-classroom] .cc-tune[data-layer-off]{
  opacity:.45;
}
body[data-dsh-crimson-classroom] .cc-tune{
  margin-top:7px;padding:7px 7px 5px;
  border-radius:9px;
  border:1px solid var(--cc-tune-border);
  background:var(--cc-tune-bg);
}
body[data-dsh-crimson-classroom] .cc-tune-head{
  display:flex;align-items:center;justify-content:space-between;
  gap:8px;margin-bottom:2px;
  font-size:10.5px;color:var(--cc-title);
}
body[data-dsh-crimson-classroom] .cc-tune-reset{
  flex:none;padding:0;
  border:0;background:none;
  font-size:10px;color:var(--cc-accent);
  cursor:pointer;text-decoration:underline dotted;
  text-underline-offset:2px;
}
body[data-dsh-crimson-classroom] .cc-tune-reset:disabled{
  color:var(--cc-note);opacity:.42;cursor:default;text-decoration:none;
}
body[data-dsh-crimson-classroom] .cc-tune-row{
  display:flex;align-items:center;gap:7px;
  height:22px;
}
body[data-dsh-crimson-classroom] .cc-tune-label{
  flex:none;width:3.2em;white-space:nowrap;
  font-size:10.5px;color:var(--cc-name);
}
body[data-dsh-crimson-classroom] .cc-tune-range{
  flex:1;min-width:0;
  appearance:none;-webkit-appearance:none;
  height:16px;margin:0;padding:0;
  background:transparent;cursor:pointer;
}
body[data-dsh-crimson-classroom] .cc-tune-range::-webkit-slider-runnable-track{
  height:3px;border-radius:2px;
  background-color:var(--cc-track);
  background-image:var(--cc-track-fill);
  background-repeat:no-repeat;
  background-size:var(--cc-tune-fill,100%) 100%;
}
body[data-dsh-crimson-classroom] .cc-tune-range::-webkit-slider-thumb{
  appearance:none;-webkit-appearance:none;
  width:11px;height:11px;margin-top:-4px;
  border-radius:50%;
  border:1px solid var(--cc-accent);
  background:var(--cc-slider-thumb);
  box-shadow:var(--cc-slider-shadow);
}
body[data-dsh-crimson-classroom] .cc-tune-range:focus-visible{
  outline:2px solid var(--cc-accent);outline-offset:1px;
}
body[data-dsh-crimson-classroom] .cc-tune-value{
  flex:none;width:3.1em;text-align:right;
  font-size:10.5px;font-variant-numeric:tabular-nums;
  color:var(--cc-gold);
}
`

    const inject = ['layout']

    function apply(ctx) {
      const root = document.documentElement
      const body = document.body
      // Re-applying must not stack styles or decorations.
      body.querySelectorAll(`[data-skin-owner='${SKIN_ID}']`).forEach((node) => node.remove())

      const previousBackdrop = body.style.getPropertyValue('--cc-backdrop')
      const previousSidebarArt = body.style.getPropertyValue('--cc-sidebar-art')
      const previousMascot = body.style.getPropertyValue('--cc-mascot')
      const previousCornerFrame = body.style.getPropertyValue('--cc-sidebar-corner-art')
      const previousCornerBox = body.style.getPropertyValue('--cc-corner-box')
      const previousCornerArt = body.style.getPropertyValue('--cc-corner-art')
      const previousFrameInset = body.style.getPropertyValue('--cc-frame-inset')
      const previousFrameLine = body.style.getPropertyValue('--cc-frame-line')
      // Tone variables are written inline too, so re-applying must restore
      // whatever was there before (normally: nothing).
      const previousTuning = {}
      for (const group of TUNING_GROUPS) {
        for (const suffix of ['brightness', 'opacity', 'tone', 'shade', 'veil']) {
          const name = `--cc-${group}-${suffix}`
          previousTuning[name] = body.style.getPropertyValue(name)
        }
      }
      const previousTitle = document.title
      const previousAttribute = body.getAttribute(ATTRIBUTE)
      const previousRootAttribute = root.getAttribute(ATTRIBUTE)

      // What each gallery currently points at. Filled by applyItem(), read by
      // the sidebar fallback and by the switcher's tick marks.
      const activeItems = { backdrop: null, sidebar: null, corner: null }

      /** Per-sheet CSS geometry (see scripts/build_assets.py::corner_metrics).
       *  Values are clamped; anything malformed is dropped so the stylesheet
       *  fallbacks take over instead of producing a wildly scaled frame. */
      function sanitizeFrame(raw) {
        if (!raw || typeof raw !== 'object') return null
        const read = (value, min, max, fallback) => (
          typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
            ? value
            : fallback
        )
        const box = read(raw.box, 24, 120, null)
        const art = read(raw.art, 32, 480, null)
        if (box === null || art === null) return null
        return {
          box,
          art,
          inset: read(raw.inset, 0, 12, 1.6),
          line: read(raw.line, 0.5, 4, 1.5),
        }
      }

      /** Validate one gallery item from localStorage or the JSON manifest.
       *  Filenames feed straight into the asset route, so only the same
       *  character set that route accepts is allowed through. */
      function sanitizeItem(raw, group) {
        if (!raw || typeof raw !== 'object') return null
        // The CSS frame carries no file: it is a style choice, not a sheet.
        // It only exists in the corner group, so every other group keeps the
        // strict .webp gate below.
        if (raw.css === true && group === 'corner') {
          const cssId = String(raw.id || CSS_CORNER.id).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40) || CSS_CORNER.id
          return { id: cssId, name: String(raw.name || CSS_CORNER.name).slice(0, 28), css: true }
        }
        if (typeof raw.file !== 'string' || !ASSET_FILE.test(raw.file)) return null
        const stem = raw.file.replace(/\.webp$/, '')
        const id = String(raw.id || stem).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40) || stem
        const item = {
          id,
          name: String(raw.name || stem).slice(0, 28),
          file: raw.file,
        }
        if (group === 'corner') item.frame = sanitizeFrame(raw.frame)
        return item
      }

      function readGalleryAt(key, keep) {
        const storage = window.localStorage
        const raw = storage && storage.getItem(key)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        const saved = {}
        if (parsed && typeof parsed === 'object') {
          for (const group of keep) {
            const raw = parsed[group]
            // An explicit 关闭 outranks everything: no file, no fallback.
            if (raw && typeof raw === 'object' && raw.off === true) {
              saved[group] = OFF_ITEM
              continue
            }
            const item = sanitizeItem(raw, group)
            if (item) saved[group] = item
          }
        }
        return saved
      }

      function readSavedGallery() {
        try {
          // v2 first. On the very first run after the upgrade it is missing,
          // so the two ARTWORK layers are carried over from v1 while the
          // corner pick is deliberately left to the new default (双线).
          const current = readGalleryAt(GALLERY_STORAGE_KEY, GROUP_ORDER)
          if (current) return current
          return readGalleryAt(LEGACY_GALLERY_KEY, ['backdrop', 'sidebar']) || {}
        } catch {
          return {}
        }
      }

      function isOffItem(item) {
        return !!(item && item.off)
      }

      /** The 晨光 palette shows a brighter cut of the sidebar illustration.
       *  scripts/build_assets.py writes both cuts from the same source; only
       *  the sidebar gallery has a bright twin (the backdrop fallback keeps
       *  its own file). 夜色 keeps the dimmed original, so a theme change
       *  repaints nothing on that palette. */
      function sidebarArtUrl(file) {
        const bright = !isDarkTheme() && /^sidebar-art-\d+\.webp$/.test(file)
        return skinAssetUrl(bright ? file.replace(/\.webp$/, '-light.webp') : file)
      }

      /** Point ONE gallery at another item. Never touches the other two. */
      function applyItem(group, item) {
        if (group === 'backdrop') {
          if (isOffItem(item)) {
            // 关闭: no art layer at all, the flat palette colour stays. The
            // wash gradient still rides on top of it, so the page keeps its
            // paper / night tone instead of turning into a blank window.
            body.style.setProperty('--cc-backdrop', 'none')
            body.dataset.ccBackdropUrl = 'none'
            body.dataset.ccBackdropItem = OFF_ID
            activeItems.backdrop = item
          } else if (item) {
            const url = skinAssetUrl(item.file)
            body.style.setProperty('--cc-backdrop', `url("${url}")`)
            body.dataset.ccBackdropUrl = url
            body.dataset.ccBackdropItem = item.id
            activeItems.backdrop = item
          } else {
            return
          }
          // The sidebar has no artwork of its own when its folder is empty: it
          // follows this layer. Re-point it so a backdrop swap (or 关闭) is not
          // left behind as a stale picture on the left.
          if (!activeItems.sidebar) applyItem('sidebar', null)
          return
        }
        if (group === 'sidebar') {
          // An empty 侧边栏背景 folder must not leave the column as a flat
          // fill: reuse the selected backdrop artwork instead — unless that
          // layer is off or missing, in which case 关闭 is the honest answer.
          const fallback = activeItems.backdrop && !activeItems.backdrop.off ? activeItems.backdrop : null
          const source = isOffItem(item) ? null : (item || fallback)
          if (source) {
            const url = sidebarArtUrl(source.file)
            body.style.setProperty('--cc-sidebar-art', `url("${url}")`)
            body.dataset.ccSidebarArtUrl = url
            body.dataset.ccSidebarItem = item ? item.id : 'backdrop'
          } else {
            body.style.setProperty('--cc-sidebar-art', 'none')
            body.dataset.ccSidebarArtUrl = 'none'
            body.dataset.ccSidebarItem = 'none'
          }
          activeItems.sidebar = isOffItem(item) ? item : (item || null)
          return
        }
        if (isOffItem(item) || !item) {
          body.style.setProperty('--cc-sidebar-corner-art', 'none')
          body.dataset.ccCornerUrl = 'none'
          // One value for both "folder empty" and "turned off": the stylesheet
          // hides the whole chrome (ornaments AND the four connecting rules)
          // whenever no corner sheet is painted.
          body.dataset.ccCornerItem = 'none'
          delete body.dataset.ccCornerFrame
          delete body.dataset.ccFrameStyle
          activeItems.corner = isOffItem(item) ? item : null
          return
        }
        // Pure-CSS double rule: no sheet, no per-sheet geometry. The container
        // still needs the measured sidebar rect, so syncFrameRect() keeps
        // running — only the painting changes.
        if (item.css) {
          body.style.setProperty('--cc-sidebar-corner-art', 'none')
          body.dataset.ccCornerUrl = 'css'
          body.dataset.ccCornerItem = item.id
          body.dataset.ccFrameStyle = 'double'
          delete body.dataset.ccCornerFrame
          activeItems.corner = item
          return
        }
        const url = skinAssetUrl(item.file)
        delete body.dataset.ccFrameStyle
        body.style.setProperty('--cc-sidebar-corner-art', `url("${url}")`)
        body.dataset.ccCornerUrl = url
        body.dataset.ccCornerItem = item.id
        activeItems.corner = item
        const frame = item.frame
        if (frame) {
          body.style.setProperty('--cc-corner-box', `${frame.box}px`)
          body.style.setProperty('--cc-corner-art', `${frame.art}px`)
          body.style.setProperty('--cc-frame-inset', `${frame.inset}px`)
          body.style.setProperty('--cc-frame-line', `${frame.line}px`)
          body.dataset.ccCornerFrame = `${frame.box}/${frame.art}/${frame.inset}/${frame.line}`
        } else {
          for (const name of ['--cc-corner-box', '--cc-corner-art', '--cc-frame-inset', '--cc-frame-line']) {
            body.style.removeProperty(name)
          }
          delete body.dataset.ccCornerFrame
        }
      }

      /* ---- Per-layer tone state ------------------------------------------ */

      /** Read the saved brightness/opacity pair for both artwork layers.
       *  Anything malformed or out of range is clamped, never rejected, so a
       *  hand-edited localStorage entry cannot break the whole skin. */
      function readSavedTuning() {
        const state = {}
        for (const group of TUNING_GROUPS) state[group] = { ...TUNING_DEFAULTS[group] }
        try {
          const storage = window.localStorage
          const raw = storage && storage.getItem(TUNING_STORAGE_KEY)
          if (!raw) return state
          const parsed = JSON.parse(raw)
          for (const group of TUNING_GROUPS) {
            const saved = parsed && parsed[group]
            if (!saved || typeof saved !== 'object') continue
            for (const key of ['brightness', 'opacity']) {
              const value = saved[key]
              const range = TUNING_RANGE[key]
              if (typeof value === 'number' && Number.isFinite(value)) {
                state[group][key] = Math.min(range.max, Math.max(range.min, value))
              }
            }
          }
        } catch {}
        return state
      }

      /** Brightness multiplier -> how strongly the readability wash is drawn.
       *  100% keeps the shipped look (factor 1) in BOTH palettes, but the two
       *  palettes wash in opposite directions, so "brighter" has to mean
       *  opposite things:
       *
       *    夜色  the wash is near-black. Brighter = wash OFF, so UP the slider
       *          eases it off and 160% is exactly 0: the raw file from 素材库/.
       *    晨光  the wash is tinted paper. Brighter = MORE paper on top, so it
       *          is DOWN that uncovers the original: 40% is 0, and 160% doubles
       *          the paper, which leaves a flat sheet with no art showing.
       *
       *  Either way the slider is honest — it always means luminance — only the
       *  side that reveals the artwork flips with the palette. */
      function shadeFactor(brightness) {
        if (!isDarkTheme()) {
          const factor = brightness <= 1
            ? (brightness - 0.4) / 0.6
            : 1 + (brightness - 1) * 1.6667
          return Math.max(0, Math.min(2, factor))
        }
        const factor = brightness >= 1
          ? (1.6 - brightness) / 0.6
          : 1 + (1 - brightness) * 0.0833
        return Math.max(0, Math.min(1.05, factor))
      }

      /** Which palette the host currently asks for. ThemePresenter toggles
       *  this attribute on <body> on every theme/change; the skin follows it
       *  instead of forcing one palette, so 晨光 and 夜色 are both first-class. */
      function isDarkTheme() {
        return body.hasAttribute(DARK_THEME)
      }

      /** Opacity -> veil colour. Fading toward a MID tone that is clearly
       *  lighter than the shell in 夜色 and clearly warmer than the paper in
       *  晨光 is what makes a lower 透明度 read as 淡 instead of 黑: the
       *  artwork thins out into a soft neutral card rather than being blacked
       *  out. It stays inside background-image, so the artwork host keeps the
       *  computed `sidebar-art-N.webp` URL that sidebarGeometry() finds it by.
       *
       *  The two veil tones live in JS, not CSS, because the value is written
       *  inline on <body>; syncTheme() re-emits it when the palette flips. */
      function veilColor(opacity) {
        if (opacity >= 0.999) return 'transparent'
        const veil = isDarkTheme() ? '40,46,78' : '246,238,244'
        return `rgba(${veil},${Math.max(0, 1 - opacity).toFixed(3)})`
      }

      const tuning = readSavedTuning()
      /** group -> { brightness:{range,value}, opacity:{range,value}, reset } */
      const tuneControls = {}

      function isTuningDefault(group) {
        const value = tuning[group]
        const base = TUNING_DEFAULTS[group]
        return Math.abs(value.brightness - base.brightness) < 0.005
          && Math.abs(value.opacity - base.opacity) < 0.005
      }

      /** A layer set to 关闭 has nothing to tone: its sliders are disabled and
       *  dimmed instead of silently doing nothing. The stored values are kept,
       *  so turning the artwork back on restores exactly what was there. */
      function isLayerOff(group) {
        return isOffItem(activeItems[group])
      }

      function persistTuning() {
        const state = {}
        for (const group of TUNING_GROUPS) {
          state[group] = {
            brightness: Number(tuning[group].brightness.toFixed(3)),
            opacity: Number(tuning[group].opacity.toFixed(3)),
          }
        }
        try {
          const storage = window.localStorage
          if (storage) storage.setItem(TUNING_STORAGE_KEY, JSON.stringify(state))
        } catch {}
      }

      function applyTuning(group, persist) {
        const value = tuning[group]
        const percent = (n) => `${Math.round(n * 100)}%`
        body.style.setProperty(`--cc-${group}-brightness`, String(value.brightness))
        body.style.setProperty(`--cc-${group}-opacity`, String(value.opacity))
        // 0.2.0 wrote a --cc-*-tone layer; drop it so an upgrade in place
        // cannot leave a stray white/black wash behind.
        body.style.removeProperty(`--cc-${group}-tone`)
        body.style.setProperty(`--cc-${group}-shade`, shadeFactor(value.brightness).toFixed(3))
        body.style.setProperty(`--cc-${group}-veil`, veilColor(value.opacity))
        body.dataset[group === 'backdrop' ? 'ccBackdropTuning' : 'ccSidebarTuning'] =
          `${percent(value.brightness)}/${percent(value.opacity)}`
        const ui = tuneControls[group]
        if (ui) {
          ui.brightness.range.value = String(Math.round(value.brightness * 100))
          ui.opacity.range.value = String(Math.round(value.opacity * 100))
          ui.brightness.value.textContent = percent(value.brightness)
          ui.opacity.value.textContent = percent(value.opacity)
          setRangeFill(ui.brightness.range, 'brightness', value.brightness)
          setRangeFill(ui.opacity.range, 'opacity', value.opacity)
          ui.reset.disabled = isLayerOff(group) || isTuningDefault(group)
        }
        if (persist) persistTuning()
      }

      /** Paint the "filled" part of a slider track. The range is clamped, not
       *  zero-based (brightness starts at 40%), so the fill is relative to the
       *  track, not to the raw percentage. */
      function setRangeFill(range, key, raw) {
        const limits = TUNING_RANGE[key]
        const span = limits.max - limits.min
        const ratio = span > 0 ? (raw - limits.min) / span : 1
        const clamped = Math.min(1, Math.max(0, ratio))
        range.style.setProperty('--cc-tune-fill', `${(clamped * 100).toFixed(1)}%`)
      }

      body.setAttribute(ATTRIBUTE, '')
      root.setAttribute(ATTRIBUTE, '')
      /* The host owns data-ds-dark-theme and the skin NEVER writes it: the
         two palettes in the stylesheet both key off that attribute, so the
         App's own appearance setting picks the skin's palette for free.
         syncTheme() only mirrors the choice for debugging and re-emits the
         one value CSS cannot derive (the inline veil colour). */
      function syncTheme() {
        const dark = isDarkTheme()
        body.dataset.ccTheme = dark ? 'dark' : 'light'
        // The two palettes use different cuts of the sidebar art, so the URL
        // has to follow the theme in the same frame as the host's repaint.
        // activeItems.sidebar is null while the backdrop fallback is active,
        // and applyItem() resolves that fallback from the backdrop again.
        applyItem('sidebar', activeItems.sidebar)
        for (const group of TUNING_GROUPS) applyTuning(group, false)
      }
      // Every selection must be on the body BEFORE the first frame
      // measurement: sidebarGeometry() identifies the picture host by its
      // computed background, and that URL depends on the selected sidebar art.
      const savedGallery = readSavedGallery()
      for (const group of GROUP_ORDER) {
        applyItem(group, savedGallery[group] || DEFAULT_GALLERY[group])
      }
      // Tone variables must exist before the first paint too: a saved 70%
      // brightness should never flash at 100% and then settle.
      syncTheme()
      body.style.setProperty('--cc-mascot', `url("${MASCOT_URL}")`)

      /* ---- Windows caption buttons ---------------------------------------
         The top-right ~135x40 block is not ours and cannot be reached by
         z-index: Windows paints the native minimise / maximise / close
         buttons in the window's non-client area, ABOVE the page. Its fill is
         reported by the host's preload, not read from our CSS: the preload
         keeps a hidden probe span whose background is
         var(--dsw-specific-sidebar-fill), measures it with a 1x1 canvas and
         sends the colour over the windowsAppearance IPC. That token is the
         sidebar's near-white paper, so the block stayed a flat #f9fafb while
         the band around it faded — a hard 135px window punched into the
         gradient.

         Tinting the token is not an option: it also paints menus, notices and
         list rows, and the skin's own override is deliberately scoped to the
         sidebar. So the probe is neutralised instead — it exists only to be
         measured. A transparent fill makes the preload report
         rgba(0, 0, 0, 0), Electron paints nothing over the page, and the
         caption buttons end up sitting on the same gradient as the rest of
         the band. The glyph colour still comes from the probe's `color`
         (--dsw-alias-label-primary), which is already the ink that contrasts
         with both palettes, so dark glyphs land on the light band and light
         glyphs on the night band.

         The preload caches its last payload and only re-sends when the
         measured values CHANGE, so each patch is followed by a no-op <style>
         in <head>: the host observes head children and re-measures. The
         original inline value is restored on teardown, which hands the
         native block back to the host. */
      let captionProbe = null
      let captionProbeFill = ''
      let captionProbePriority = ''
      let captionNudge = null
      const captionTimers = []

      function findCaptionProbe() {
        if (!body.children) return null
        for (const node of body.children) {
          if (!node) continue
          const tag = String(node.tagName || node.tag || '').toLowerCase()
          if (tag !== 'span') continue
          const inline = typeof node.getAttribute === 'function' ? node.getAttribute('style') : ''
          if (inline && inline.indexOf('--dsw-specific-sidebar-fill') !== -1) return node
        }
        return null
      }

      /** Wake the host's caption observer without changing anything visible.
       *  One tiny owned <style> is kept and its text toggled, so repeated
       *  patches cannot pile up nodes in <head>. */
      function nudgeCaption() {
        if (!document.head || typeof document.head.appendChild !== 'function') return
        if (!captionNudge) {
          captionNudge = document.createElement('style')
          captionNudge.setAttribute('data-skin-owner', SKIN_ID)
          captionNudge.setAttribute('data-skin-chrome', 'caption-probe')
          document.head.appendChild(captionNudge)
        }
        captionNudge.textContent = captionNudge.textContent === '' ? ' ' : ''
      }

      /** Report a transparent caption fill so the native buttons sit on the
       *  band instead of on a flat paper block. No-op outside the frameless
       *  Windows shell, where no caption row exists. */
      function clearCaptionFill() {
        if (!root || typeof root.hasAttribute !== 'function') return
        if (!root.hasAttribute('data-windows-titlebar')) return
        const probe = findCaptionProbe()
        if (!probe || !probe.style || typeof probe.style.setProperty !== 'function') return
        const style = probe.style
        if (probe !== captionProbe) {
          captionProbe = probe
          captionProbeFill = style.getPropertyValue('background-color') || ''
          captionProbePriority = typeof style.getPropertyPriority === 'function'
            ? style.getPropertyPriority('background-color') || ''
            : ''
        }
        if (style.getPropertyValue('background-color') === 'transparent') return
        style.setProperty('background-color', 'transparent', 'important')
        nudgeCaption()
      }

      const style = document.createElement('style')
      style.setAttribute('data-skin-owner', SKIN_ID)
      style.textContent = css
      document.head.appendChild(style)

      // After the stylesheet: the sheet's own <head> insertion already wakes
      // the host once, and the probe patch then needs a SECOND nudge to be
      // re-measured. Doing it in this order also keeps the skin's big sheet
      // as the first owned style node, which the tests (and devtools) expect.
      clearCaptionFill()
      // The host appends the probe from its preload on DOMContentLoaded; a
      // skin loaded before that would miss it. Retry a few times, then stop —
      // BOTH the probe and the caption colour are stable for the session.
      if (typeof setTimeout === 'function') {
        for (const delay of [120, 600, 1600]) {
          captionTimers.push(setTimeout(clearCaptionFill, delay))
        }
      }

      // The caption wash is NOT a node. It paints on the host shell's own
      // background (see the [data-skin-frame='shell'] rule): an overlay pinned
      // to the viewport loses the stacking fight with the shell and shows
      // through only for the split second before the shell mounts.

      const mascot = document.createElement('div')
      mascot.setAttribute('data-skin-owner', SKIN_ID)
      mascot.setAttribute('data-skin-chrome', 'mascot')
      body.appendChild(mascot)

      const favicon = document.createElement('link')
      favicon.setAttribute('data-skin-owner', SKIN_ID)
      favicon.rel = 'icon'
      favicon.type = 'image/png'
      favicon.href = FAVICON_URL
      document.head.appendChild(favicon)

      // One full-sheet frame: a container plus four flipped corner windows.
      // It is a DIRECT CHILD OF BODY, positioned with position:fixed against
      // the real sidebar's measured rect. Mounting it inside the sidebar and
      // using inset:0 was the bug: on the real AppFrame the host's containing
      // block is the viewport, so the frame wrapped the whole window.
      const frame = document.createElement('div')
      frame.setAttribute('data-skin-owner', SKIN_ID)
      frame.setAttribute('data-skin-chrome', 'sidebar-corners')
      // Hidden until syncFrameRect() has a real rect. The 双线 mode paints a
      // BORDER on this box, so a 0x0 default would otherwise flash a 2x2 dot
      // in the viewport's top-left corner for one frame.
      frame.style.display = 'none'
      for (const position of ['top-left', 'top-right', 'bottom-right', 'bottom-left']) {
        const corner = document.createElement('div')
        corner.setAttribute('data-skin-owner', SKIN_ID)
        corner.setAttribute('data-skin-corner', position)
        frame.appendChild(corner)
      }
      body.appendChild(frame)

      function queryAll(selector) {
        if (typeof document.querySelectorAll !== 'function') return []
        try { return Array.from(document.querySelectorAll(selector)) } catch { return [] }
      }

      /** Tag the host's AppFrame element so the caption wash can land on it.
       *
       *  Neither half of the obvious selector is a contract: the class is a
       *  CSS-module hash that changes every build, and the depth under
       *  [id='root'] depends on whether a slot wrapper happens to sit above
       *  the grid. What IS stable is what the frame renders — a bottom row,
       *  an overlay layer and the column wrappers are all its DIRECT
       *  children — so the first anchor that resolves to a parent names the
       *  frame. Idempotent and cheap: re-run on every geometry sync, writes
       *  the attribute once, never removes it. */
      function markShell() {
        const tagged = queryAll("[data-skin-frame='shell']")[0]
        if (tagged) return tagged
        for (const selector of ['[data-shell-bottom]', '[data-shell-overlay]', "[class*='sidebarCol']", "[class*='centerCol']"]) {
          const anchor = queryAll(selector)[0]
          const parent = anchor && anchor.parentElement
          if (parent && parent !== body && parent !== document.documentElement) {
            parent.setAttribute('data-skin-frame', 'shell')
            return parent
          }
        }
        return null
      }

      /** Tag the host's welcome hero row so the wordmark can replace it.
       *
       *  The row is rebuilt by React every time an empty session mounts, so
       *  the tag is refreshed from the same mutation stream the frame sync
       *  already runs on. The 预览版 pill is the anchor: it only exists while
       *  the host supplies its OWN headline (a caller-supplied headline
       *  renders none), and it is always the second child of the title group.
       *  The hero-phase attribute is checked first — one lookup — so a busy
       *  conversation never pays for the class-substring scan. Untagging is
       *  the whole undo: the stylesheet keys off the attribute, so the host's
       *  original row (fish, text, pill) comes back with its own layout. */
      let heroBrandRow = null
      function findHeroBrandRow() {
        if (typeof document.querySelector !== 'function') return null
        const scope = document.querySelector("[data-content-phase='hero']")
        if (!scope || typeof scope.querySelector !== 'function') return null
        const badge = scope.querySelector("[class*='previewBadge']")
        if (!badge) return null
        const group = badge.parentElement
        const row = group && group.parentElement
        // The row starts with the brand mark; the title group is never first.
        if (!row || row.firstElementChild === group) return null
        return row
      }
      function syncHeroBrand() {
        if (heroBrandRow && heroBrandRow.isConnected === false) heroBrandRow = null
        const next = findHeroBrandRow()
        if (next === heroBrandRow) return
        if (heroBrandRow && typeof heroBrandRow.removeAttribute === 'function') {
          heroBrandRow.removeAttribute(HERO_BRAND_ATTR)
        }
        heroBrandRow = next
        if (next) next.setAttribute(HERO_BRAND_ATTR, '')
      }

      /** Find the rectangle of the SIDEBAR ARTWORK itself.
       *
       *  The illustration is painted with background-size:cover on the
       *  content root ([class*='sidebarCol'] > div), while the outer grid
       *  column also includes the Windows titlebar gutter (the host frame
       *  has padding-top on [data-windows-titlebar]). Those are two different
       *  boxes, so measuring the column puts the four corners above/outside
       *  the picture. We resolve the art host by its computed background
       *  image, then validate every candidate by geometry: no class name is
       *  trusted on its own, so a future AppFrame rename cannot make the
       *  frame jump back to the viewport. */
      function sidebarGeometry() {
        const vw = typeof window.innerWidth === 'number' ? window.innerWidth : 0
        const vh = typeof window.innerHeight === 'number' ? window.innerHeight : 0
        if (!vw || !vh) return null
        // The host marks the shell the moment the sidebar closes: on a wide
        // window the grid column collapses to 0px (its content root keeps its
        // old width and is merely CLIPPED by `overflow:hidden`), on a narrow
        // one the drawer slides out with visibility:hidden. While that flag is
        // set there is no artwork on screen to frame — bail out before any
        // measurement, otherwise the generic sweep latches onto the main
        // column that has just taken over the left edge.
        if (queryAll('[data-sidebar-collapsed]').length) return null
        const seen = new Set()
        const hits = []
        /** The part of `el`'s box that is actually painted: the rect clipped
         *  by every ancestor that hides it or clips its overflow. Returns null
         *  when nothing of it can be seen. This is what makes a collapsed
         *  sidebar read as "gone" even though its content root still reports a
         *  full-width rect inside a zero-width column. */
        const paintedRect = (el, r) => {
          // Some hosts (and every jsdom-ish test double) report only
          // left/top/width/height, so derive the far edges when absent.
          let left = r.left
          let top = r.top
          let right = typeof r.right === 'number' ? r.right : r.left + r.width
          let bottom = typeof r.bottom === 'number' ? r.bottom : r.top + r.height
          let node = el
          let depth = 0
          while (node && node !== body && node !== root && depth < 32) {
            depth += 1
            let cs = null
            try { cs = getComputedStyle(node) } catch { cs = null }
            if (!cs) break
            if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return null
            const ox = cs.overflowX
            const oy = cs.overflowY
            if ((ox && ox !== 'visible') || (oy && oy !== 'visible')) {
              let ar = null
              try { ar = node.getBoundingClientRect() } catch { ar = null }
              if (ar && typeof ar.left === 'number' && typeof ar.top === 'number') {
                const aRight = typeof ar.right === 'number' ? ar.right : ar.left + (ar.width || 0)
                const aBottom = typeof ar.bottom === 'number' ? ar.bottom : ar.top + (ar.height || 0)
                if (ox && ox !== 'visible') {
                  if (ar.left > left) left = ar.left
                  if (aRight < right) right = aRight
                }
                if (oy && oy !== 'visible') {
                  if (ar.top > top) top = ar.top
                  if (aBottom < bottom) bottom = aBottom
                }
              }
            }
            node = node.parentElement
          }
          const width = right - left
          const height = bottom - top
          if (!(width > 0 && height > 0)) return null
          return { left, top, right, bottom, width, height }
        }
        const consider = (el, source) => {
          if (!el || seen.has(el)) return
          seen.add(el)
          if (typeof el.getBoundingClientRect !== 'function') return
          let r
          try { r = el.getBoundingClientRect() } catch { return }
          if (!(r.width > 0 && r.height > 0)) return
          // Cheap rejects first; the clipping walk only runs for the handful
          // of boxes that already look like a sidebar column.
          if (r.left > 24 || r.left < -24) return
          if (r.top > vh * 0.3) return
          const paint = paintedRect(el, r)
          if (!paint) return
          if (!(paint.width >= 120 && paint.width <= vw * 0.45)) return
          if (!(paint.height >= vh * 0.5)) return
          if (paint.left > 24 || paint.left < -24) return
          if (paint.top > vh * 0.3) return
          hits.push({ el, r: paint, source })
        }

        // 1) Authoritative: the element whose computed background actually
        //    paints a sidebar illustration. That IS the picture's on-screen
        //    rectangle. The filename changes with the selected backdrop set
        //    (sidebar.webp, sidebar-set-2.webp, …), so match the prefix.
        const artCandidates = queryAll(
          "[class*='sidebarCol'] > div, [data-slot='sidebar'] > [class*='root'], [class*='sidebarCol'], [data-slot='sidebar']"
        )
        if (typeof getComputedStyle === 'function') {
          for (const el of artCandidates) {
            let bg = ''
            try { bg = getComputedStyle(el).backgroundImage || '' } catch { continue }
            if (/\/sidebar(?:-[a-z0-9-]+)?\.webp/.test(bg)) consider(el, 'artwork-host')
          }
        }
        // 2) Known hooks, ordered content-root-first, then generic sweep.
        for (const selector of FRAME_CANDIDATE_SELECTORS) {
          queryAll(selector).forEach((el) => consider(el, 'hook'))
        }
        if (!hits.length) queryAll('div').slice(0, 800).forEach((el) => consider(el, 'geometry'))
        if (!hits.length) return null
        // Several nested hosts may inherit the art background; the LARGEST is
        // the rectangle that actually shows the whole picture.
        const art = hits
          .filter((h) => h.source === 'artwork-host')
          .sort((a, b) => (b.r.width * b.r.height) - (a.r.width * a.r.height))[0]
        if (art) return art
        // Otherwise the widest narrow candidate (the column, not inner rows).
        hits.sort((a, b) => (b.r.width - a.r.width) || (a.r.left - b.r.left))
        return hits[0]
      }

      let frameObserver = null
      let flagObserver = null
      let shellObserver = null
      let observedShells = []
      let resizeObserver = null
      let observedHost = null
      let raf = 0
      let disposed = false

      /** Watch the host's own attributes on the way up from the artwork.
       *  Reopening the sidebar is often a pure `grid-template-columns` change
       *  (or a `data-sidebar-collapsed` removal) with NO childList mutation,
       *  and if the old host was detached while collapsed the ResizeObserver
       *  is watching a dead node. Observing the few ancestors that drive the
       *  layout keeps the frame coming back without polling.
       *
       *  `body` and `<html>` are deliberately excluded: apply() writes the
       *  skin's CSS variables onto body.style, and watching that would make
       *  every slider tick re-measure. Nothing outside the skin writes to
       *  style/class/data-* on the host's ancestors, so there is no loop. */
      function watchShellAncestors(el) {
        if (typeof MutationObserver !== 'function' || !el) return
        const chain = []
        let node = el.parentElement
        let depth = 0
        while (node && node !== body && node !== root && depth < 6) {
          chain.push(node)
          node = node.parentElement
          depth += 1
        }
        if (!chain.length) return
        if (chain.length === observedShells.length && chain.every((n, i) => n === observedShells[i])) return
        if (shellObserver) shellObserver.disconnect()
        observedShells = chain
        shellObserver = new MutationObserver(scheduleSettle)
        for (const n of chain) {
          try {
            shellObserver.observe(n, {
              attributes: true,
              attributeFilter: [
                'style',
                'class',
                'hidden',
                'inert',
                'data-sidebar-collapsed',
                'data-sidebar-drawer',
                'data-sidebar-instant',
                'data-rightbar-collapsed',
              ],
            })
          } catch {}
        }
      }

      /* A sidebar collapse / expand is ANIMATED by the host: it flips
         data-sidebar-collapsed and lets `.frame[data-animating]` transition
         grid-template-columns for 300ms. NOTHING fires during that window —
         no attribute, no resize, no ResizeObserver (the artwork root keeps its
         own width and is merely clipped by the collapsing column). One
         measurement taken at flag-flip time therefore lands on a half-open
         column: if it happens to pass the >=120px validation the frame freezes
         visibly offset, and if it does not the frame disappears until some
         unrelated mutation triggers another measure. Both are the "collapse,
         reopen, corners out of place" bug.

         So every geometry trigger opens a short sampling window that keeps
         measuring across the animation, and a measurement that MOVED the frame
         (i.e. may be the first of several) opens one too. Sampling stops as
         soon as the window expires; each pass is a few getComputedStyle calls
         on elements that are already in the layout, so this is cheaper than
         one extra composite frame. */
      const SETTLE_WINDOW_MS = 900
      let settleUntil = 0
      let lastFrameKey = ''

      function requestMeasure(settleMs) {
        if (disposed) return
        if (settleMs) {
          const now = Date.now()
          settleUntil = Math.max(settleUntil, now + settleMs)
        }
        if (raf) return
        if (typeof requestAnimationFrame === 'function') {
          raf = requestAnimationFrame(syncFrameRect)
        } else if (settleMs && typeof setTimeout === 'function') {
          raf = setTimeout(syncFrameRect, 16)
        } else {
          // A single measurement is cheap and synchronous here (old hosts and
          // test doubles without rAF). The settle CONTINUATION never takes
          // this path — see continueSettle() — so it cannot recurse.
          syncFrameRect()
        }
      }
      function continueSettle() {
        if (disposed || raf) return
        if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(syncFrameRect)
        else if (typeof setTimeout === 'function') raf = setTimeout(syncFrameRect, 16)
      }
      function scheduleSync() {
        requestMeasure(0)
      }
      function scheduleSettle() {
        // Sampling across an animation needs animation frames. Without rAF
        // (test doubles, ancient hosts) one measurement is the best there is.
        if (typeof requestAnimationFrame === 'function') requestMeasure(SETTLE_WINDOW_MS)
        else scheduleSync()
      }

      function syncFrameRect() {
        raf = 0
        if (disposed) return
        // The caption wash hangs off the shell element, which React may mount
        // AFTER this skin boots (and may remount on a layout change). Tagging
        // here costs one attribute read on the common path and guarantees the
        // wash exists by the time the shell has painted.
        markShell()
        syncHeroBrand()
        const now = Date.now()
        const found = sidebarGeometry()
        let key
        if (!found) {
          // Safe degradation: hide the chrome rather than drawing a frame
          // around the entire window. Never fall back to inset:0. The
          // observers stay armed so reopening the sidebar brings it back.
          frame.style.display = 'none'
          body.dataset.ccFrameRect = 'no-sidebar'
          key = 'no-sidebar'
        } else {
          const { el, r, source } = found
          frame.style.display = ''
          frame.style.left = `${r.left}px`
          frame.style.top = `${r.top}px`
          frame.style.width = `${r.width}px`
          frame.style.height = `${r.height}px`
          key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`
          body.dataset.ccFrameRect = key
          body.dataset.ccFrameHost = String(el.className || el.tagName || '').slice(0, 120)
          body.dataset.ccFrameSource = source || 'hook'
          watchShellAncestors(el)
          if (typeof ResizeObserver === 'function' && el !== observedHost) {
            if (resizeObserver) resizeObserver.disconnect()
            try {
              resizeObserver = new ResizeObserver(scheduleSync)
              resizeObserver.observe(el)
              observedHost = el
            } catch {
              resizeObserver = null
              observedHost = null
            }
          }
        }
        const moved = key !== lastFrameKey
        lastFrameKey = key
        if (now < settleUntil) {
          continueSettle()
          return
        }
        if (moved && found) scheduleSettle()
      }

      // The host's transition also ends with a transitionend on the shell
      // (grid-template-columns) or on the drawer (transform). One measure at
      // that point is exact, and it reopens a settle window if the rect moved.
      function onGeometryTransition(event) {
        const name = event && event.propertyName
        if (name !== 'grid-template-columns' && name !== 'transform' && name !== 'width' && name !== 'flex-basis') return
        // Only the sidebar's own transition (or the shell's columns) matters.
        // A button easing its transform must not schedule a measurement.
        const target = event.target
        if (target && typeof target.closest === 'function' &&
          !target.closest("[class*='sidebarCol'],[data-slot='sidebar'],[data-animating],[data-sidebar-collapsed],[data-sidebar-drawer],[data-sidebar-instant]")) return
        scheduleSync()
      }
      if (typeof document.addEventListener === 'function') {
        document.addEventListener('transitionend', onGeometryTransition, true)
      }

      // Boot: measure immediately (first paint must not wait a timer), then
      // keep sampling for a moment — the shell often animates its first layout
      // (restored window size, drawer) and a single early measurement would
      // keep that offset until the next unrelated mutation.
      syncFrameRect()
      scheduleSettle()
      if (typeof window.addEventListener === 'function') {
        window.addEventListener('resize', scheduleSettle)
      }
      // React can replace the sidebar subtree (drawer/collapse/resize). Only
      // childList is watched here: our own inline-style writes are attributes
      // on `body` / the frame overlay, so syncing the rect cannot retrigger
      // this observer in a loop. The shell's own attributes (grid columns,
      // data-sidebar-collapsed) are covered by watchShellAncestors(), which
      // deliberately stops below `body`.
      if (typeof MutationObserver === 'function') {
        frameObserver = new MutationObserver(scheduleSync)
        frameObserver.observe(document.body, { childList: true, subtree: true })
        // The app can also START with the sidebar closed: no host is measured
        // yet, so watchShellAncestors() has nothing to observe. Watching the
        // host's own collapse flags (none of them is ever written by the skin)
        // makes the first "open sidebar" measure the artwork without waiting
        // for a window resize.
        //
        // The same observer follows `data-ds-dark-theme`: the host toggles it
        // on theme/change, and both skin palettes (plus the inline veil
        // colour) hang off it. Re-emitting the veil here lands in the same
        // frame as the host's own repaint, so no halfway colour is painted.
        flagObserver = new MutationObserver(() => {
          syncTheme()
          // Collapse / expand / drawer: the columns animate from here, so keep
          // sampling until the transition has actually finished.
          scheduleSettle()
        })
        flagObserver.observe(document.body, {
          attributes: true,
          subtree: true,
          attributeFilter: ['data-sidebar-collapsed', 'data-sidebar-drawer', 'data-sidebar-instant', DARK_THEME],
        })
      }

      /* ---- Appearance gallery ---------------------------------------------
         A glass pill plus a popover with THREE independent sections. Each
         thumbnail is the real asset and takes its label from the filename.
         Picking one rewrites only that section's CSS variable, remembers all
         three choices separately, and re-measures the frame (its rect depends
         on the sidebar artwork host). The manifest is fetched lazily, so
         adding artwork to 素材库/ only needs a rebuild, never a code edit. */
      const gallery = { backdrop: new Map(), sidebar: new Map(), corner: new Map() }
      const cards = { backdrop: new Map(), sidebar: new Map(), corner: new Map() }
      const offCards = {}
      const grids = {}
      const empties = {}
      const tuneSections = {}
      const currentLabels = {}

      /* ---- Draggable pill --------------------------------------------------
         The pill floats over the artwork, so wherever it lands it may cover a
         label the user wants to read. Pointer-drag moves it anywhere inside
         the viewport; a normal click still opens the panel, while a drag past
         a few pixels swallows that trailing click. The position is stored in
         viewport pixels and re-clamped on resize, so shrinking the window can
         never strand the pill outside the visible area. */
      const ANCHOR_STORAGE_KEY = 'dsh-skin:crimson-classroom:anchor'
      const DRAG_THRESHOLD = 3
      let dock = null
      let drag = null
      let swallowClick = false

      const switcher = document.createElement('div')
      switcher.setAttribute('data-skin-owner', SKIN_ID)
      switcher.setAttribute('data-skin-chrome', 'gallery-switcher')

      const switchButton = document.createElement('button')
      switchButton.type = 'button'
      switchButton.className = 'cc-bg-button'
      switchButton.setAttribute('aria-haspopup', 'true')
      switchButton.setAttribute('aria-expanded', 'false')
      switchButton.setAttribute('title', '切换主背景 / 侧边栏背景 / 角框')

      const switchIcon = document.createElement('span')
      switchIcon.className = 'cc-bg-icon'
      const switchLabel = document.createElement('span')
      switchLabel.className = 'cc-bg-label'
      switchLabel.textContent = '外观'
      switchButton.appendChild(switchIcon)
      switchButton.appendChild(switchLabel)

      const panel = document.createElement('div')
      panel.className = 'cc-gal-panel'
      panel.setAttribute('role', 'menu')
      panel.setAttribute('hidden', '')

      const GROUP_LABEL = { backdrop: '主背景', sidebar: '侧边栏背景', corner: '角框' }
      for (const group of GROUP_ORDER) {
        const section = document.createElement('div')
        section.className = 'cc-gal-group'

        const head = document.createElement('div')
        head.className = 'cc-gal-head'
        const title = document.createElement('span')
        title.className = 'cc-gal-title'
        title.textContent = GROUP_LABEL[group]
        const current = document.createElement('em')
        current.className = 'cc-gal-current'
        current.textContent = '默认'
        head.appendChild(title)
        head.appendChild(current)
        currentLabels[group] = current

        const grid = document.createElement('div')
        grid.className = 'cc-gal-grid'
        grid.setAttribute('data-group', group)
        const empty = document.createElement('div')
        empty.className = 'cc-gal-empty'
        empty.textContent = '这个分类还没有素材'
        empty.style.display = 'none'

        section.appendChild(head)
        section.appendChild(grid)
        section.appendChild(empty)
        // Artwork layers only: the corner frame is chrome, not a backdrop.
        if (group !== 'corner') {
          const tune = buildTuningBlock(group)
          section.appendChild(tune)
          tuneSections[group] = tune
        }
        panel.appendChild(section)
        grids[group] = grid
        empties[group] = empty
        // 关闭 is always the first tile: "none of these" is a first-class
        // choice, not a hidden escape hatch at the end of the grid.
        grid.appendChild(buildOffCard(group))
      }

      const note = document.createElement('div')
      note.className = 'cc-gal-note'
      note.textContent = '新增素材：放进 素材库/主背景、侧边栏背景、角框 后重跑 build_assets.py；「关闭」只留配色底色'

      const resetDock = document.createElement('button')
      resetDock.type = 'button'
      resetDock.className = 'cc-gal-reset'
      resetDock.textContent = '回到右上角'
      resetDock.setAttribute('title', '把外观按钮放回初始位置')

      const footer = document.createElement('div')
      footer.className = 'cc-gal-foot'
      footer.appendChild(note)
      footer.appendChild(resetDock)
      panel.appendChild(footer)
      switcher.appendChild(switchButton)
      switcher.appendChild(panel)
      body.appendChild(switcher)

      /* ---- Drag / dock -----------------------------------------------------
         clampDock() keeps the WHOLE pill on screen (8px breathing room), so a
         drop at the edge can never leave half a button unreachable. x/y are the
         pill's top-left in viewport pixels; the default dock (no stored value)
         stays the CSS top-right corner. */

      /** Height of the shell's top strip that belongs to the WINDOW rather
       *  than to the page (Windows draws the caption there and declares the
       *  band as a drag region). 0 when the host is not a frameless Windows
       *  window, in which case nothing needs to be avoided. */
      function titlebarBand() {
        const root = document.documentElement
        if (!root || typeof root.hasAttribute !== 'function') return 0
        if (!root.hasAttribute('data-windows-titlebar')) return 0
        const raw = root.style && root.style.getPropertyValue
          ? parseFloat(root.style.getPropertyValue('--dsh-windows-titlebar-height'))
          : NaN
        return Number.isFinite(raw) ? raw : 40
      }

      /** Width reserved for the native minimise / maximise / close buttons,
       *  painted by the OS ABOVE the page: no z-index can beat them and no CSS
       *  drag opt-out applies, so the pill simply must not park underneath.
       *  138px is three 46px caption buttons on Windows 11; a little slack on
       *  top keeps high-DPI rounding from clipping a corner. */
      const CAPTION_BUTTONS_WIDTH = 150

      function clampDock(x, y) {
        const rect = switcher.getBoundingClientRect()
        const width = rect.width || switchButton.offsetWidth || 72
        const height = rect.height || switchButton.offsetHeight || 30
        const maxX = Math.max(8, window.innerWidth - width - 8)
        const maxY = Math.max(8, window.innerHeight - height - 8)
        let nextX = Math.min(maxX, Math.max(8, Math.round(x)))
        let nextY = Math.min(maxY, Math.max(8, Math.round(y)))
        // Inside the caption row the rightmost strip is not ours: clicks there
        // go to the window controls. Treat it as a solid block and push the
        // pill out along the SHALLOWER axis — entering from below stops it
        // under the band, entering from the right slides it left. Deciding by
        // axis instead of always sliding left keeps the pill under the cursor
        // (no 100px teleport when crossing the band edge).
        const band = titlebarBand()
        if (band > 0 && nextY < band) {
          const capLeft = window.innerWidth - CAPTION_BUTTONS_WIDTH
          const overlapX = nextX + width - capLeft
          if (overlapX > 0) {
            const pushLeft = overlapX
            const pushDown = band - nextY
            if (pushLeft <= pushDown) nextX = Math.max(8, capLeft - width - 8)
            else nextY = band
          }
        }
        return { x: nextX, y: nextY }
      }

      function readDock() {
        try {
          const storage = window.localStorage
          const raw = storage && storage.getItem(ANCHOR_STORAGE_KEY)
          if (!raw) return null
          const saved = JSON.parse(raw)
          if (!saved || !Number.isFinite(saved.x) || !Number.isFinite(saved.y)) return null
          return { x: saved.x, y: saved.y }
        } catch {
          return null
        }
      }

      function applyDock(next, persist) {
        // Keep the REQUESTED position while dragging/resizing and clamp only
        // for painting: shrinking the window pulls the pill in, and growing it
        // back lets the pill return to where it was actually dropped. The
        // clamped value is what gets persisted, so a reload always restores
        // something that is visible.
        const view = next ? clampDock(next.x, next.y) : null
        dock = persist ? view : (next ? { x: next.x, y: next.y } : null)
        if (view) {
          switcher.setAttribute('data-cc-dock', 'custom')
          switcher.style.left = `${view.x}px`
          switcher.style.top = `${view.y}px`
        } else {
          switcher.removeAttribute('data-cc-dock')
          switcher.style.left = ''
          switcher.style.top = ''
        }
        if (!persist) return
        try {
          const storage = window.localStorage
          if (!storage) return
          if (view) storage.setItem(ANCHOR_STORAGE_KEY, JSON.stringify(view))
          else storage.removeItem(ANCHOR_STORAGE_KEY)
        } catch {}
      }

      dock = readDock()
      applyDock(dock, false)

      /** Point the popover at the free half of the window. Measured on every
       *  open, because the pill can be dragged anywhere between two opens. */
      function placePanel() {
        if (panel.getAttribute('hidden') !== null) return
        panel.removeAttribute('data-flip-y')
        panel.removeAttribute('data-flip-x')
        panel.style.maxHeight = ''
        const pill = switcher.getBoundingClientRect()
        const box = panel.getBoundingClientRect()
        const below = window.innerHeight - pill.bottom - 16
        const above = pill.top - 16
        const flipY = box.height > below && above > below
        if (flipY) panel.setAttribute('data-flip-y', '')
        if (pill.right - box.width < 10) panel.setAttribute('data-flip-x', '')
        const room = Math.max(200, flipY ? above : below)
        panel.style.maxHeight = `${Math.min(900, Math.round(room))}px`
      }

      function endDrag(pointerId) {
        if (!drag) return
        const moved = drag.moved
        drag = null
        if (typeof switchButton.releasePointerCapture === 'function') {
          try { switchButton.releasePointerCapture(pointerId) } catch {}
        }
        switcher.classList.remove('cc-dragging')
        body.classList.remove('cc-is-dragging')
        if (!moved) return
        // The click that follows pointerup belongs to the drag, not to the
        // button. Clear the flag on the next task, after that click ran.
        swallowClick = true
        setTimeout(() => { swallowClick = false }, 0)
        applyDock(dock, true)
      }

      switchButton.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.isPrimary === false) return
        const rect = switcher.getBoundingClientRect()
        drag = {
          pointerId: event.pointerId,
          offsetX: event.clientX - rect.left,
          offsetY: event.clientY - rect.top,
          startX: event.clientX,
          startY: event.clientY,
          moved: false,
        }
        if (typeof switchButton.setPointerCapture === 'function') {
          try { switchButton.setPointerCapture(event.pointerId) } catch {}
        }
      })

      switchButton.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return
        if (!drag.moved) {
          const dx = Math.abs(event.clientX - drag.startX)
          const dy = Math.abs(event.clientY - drag.startY)
          if (dx < DRAG_THRESHOLD && dy < DRAG_THRESHOLD) return
          drag.moved = true
          switcher.classList.add('cc-dragging')
          body.classList.add('cc-is-dragging')
          closePanel()
        }
        applyDock({
          x: event.clientX - drag.offsetX,
          y: event.clientY - drag.offsetY,
        }, false)
      })

      switchButton.addEventListener('pointerup', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return
        endDrag(event.pointerId)
      })

      switchButton.addEventListener('pointercancel', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return
        endDrag(event.pointerId)
      })

      // Capture can also be stolen (window blur, a host overlay taking the
      // pointer). Without this the grab cursor would stick until reload.
      switchButton.addEventListener('lostpointercapture', (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return
        endDrag(event.pointerId)
      })

      resetDock.addEventListener('click', (event) => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
        applyDock(null, true)
        placePanel()
      })

      /** A resized window moves the safe area: pull the pill back inside and
       *  re-aim an open panel. Lives apart from scheduleSync so the frame
       *  measurement pass stays purely about the sidebar rectangle. */
      function onViewportChange() {
        if (dock) applyDock(dock, false)
        placePanel()
      }
      if (typeof window.addEventListener === 'function') {
        window.addEventListener('resize', onViewportChange)
      }

      function isPanelOpen() {
        return panel.getAttribute('hidden') === null
      }
      function openPanel() {
        panel.removeAttribute('hidden')
        switchButton.setAttribute('aria-expanded', 'true')
        placePanel()
      }
      function closePanel() {
        panel.setAttribute('hidden', '')
        switchButton.setAttribute('aria-expanded', 'false')
      }
      function syncActiveItems() {
        for (const group of GROUP_ORDER) {
          const active = activeItems[group]
          const off = isOffItem(active)
          for (const [id, entry] of cards[group]) {
            if (active && !off && id === active.id) entry.node.setAttribute('data-active', '')
            else entry.node.removeAttribute('data-active')
          }
          const offCard = offCards[group]
          if (offCard) {
            if (off) offCard.setAttribute('data-active', '')
            else offCard.removeAttribute('data-active')
          }
          currentLabels[group].textContent = active ? active.name : '默认'
          // Disabled, not merely empty-handed: a slider that moves but paints
          // nothing is worse than one that is visibly switched off.
          const tune = tuneSections[group]
          const controls = tuneControls[group]
          if (tune) {
            if (off) tune.setAttribute('data-layer-off', '')
            else tune.removeAttribute('data-layer-off')
          }
          if (controls) {
            controls.brightness.range.disabled = off
            controls.opacity.range.disabled = off
            controls.reset.disabled = off || isTuningDefault(group)
          }
        }
        const names = GROUP_ORDER.map((group) => {
          const active = activeItems[group]
          return `${GROUP_LABEL[group]}：${active ? active.name : '默认'}`
        })
        switchButton.setAttribute('title', `${names.join(' · ')}（点击切换，可拖动）`)
      }

      /** Persist all three picks. Ids allow exact matches; names survive a
       *  file rename; the corner metrics make the first paint after a reload
       *  correct before the manifest has even been fetched. */
      function persistGallery() {
        const state = {}
        for (const group of GROUP_ORDER) {
          const item = activeItems[group]
          if (!item) continue
          if (isOffItem(item)) {
            state[group] = { id: OFF_ID, off: true }
            continue
          }
          // The CSS frame has no file: persist the marker, not a fake path.
          if (item.css) {
            state[group] = { id: item.id, name: item.name, css: true }
            continue
          }
          state[group] = { id: item.id, name: item.name, file: item.file }
          if (item.frame) state[group].frame = item.frame
        }
        try {
          const storage = window.localStorage
          if (storage) storage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(state))
        } catch {}
      }

      function selectItem(group, item, persist) {
        if (!item) return
        applyItem(group, item)
        syncActiveItems()
        if (persist) persistGallery()
        // Only the two background layers can change the sidebar host's
        // computed background; a new corner sheet never moves the geometry.
        // Either way a fresh sample confirms the frame before it is shown
        // again (关闭 -> 显示 flips the whole chrome back on).
        scheduleSettle()
      }

      /** Build the brightness / opacity pair for ONE artwork section.
       *  Both sliders write CSS variables only — no image swap, no frame
       *  re-measure, so they can be dragged continuously without a flicker. */
      function buildTuningBlock(group) {
        const wrap = document.createElement('div')
        wrap.className = 'cc-tune'
        wrap.setAttribute('data-tune-group', group)

        const head = document.createElement('div')
        head.className = 'cc-tune-head'
        const caption = document.createElement('span')
        caption.textContent = '亮度 / 透明度'
        const reset = document.createElement('button')
        reset.type = 'button'
        reset.className = 'cc-tune-reset'
        reset.textContent = '恢复默认'
        head.appendChild(caption)
        head.appendChild(reset)
        wrap.appendChild(head)

        const controls = { reset }
        const who = group === 'backdrop' ? '主背景' : '侧边栏背景'
        for (const key of ['brightness', 'opacity']) {
          const limits = TUNING_RANGE[key]
          const row = document.createElement('label')
          row.className = 'cc-tune-row'

          const label = document.createElement('span')
          label.className = 'cc-tune-label'
          label.textContent = key === 'brightness' ? '亮度' : '透明度'

          const range = document.createElement('input')
          range.type = 'range'
          range.className = 'cc-tune-range'
          range.setAttribute('data-tune-key', key)
          range.setAttribute('aria-label', `${who}${label.textContent}`)
          range.setAttribute('title', key === 'brightness'
            ? (isDarkTheme()
              ? `${who}亮度：往右逐步撤掉压暗，最右端就是素材原图`
              : `${who}亮度：往左逐步撤掉纸色蒙层，最左端就是素材原图`)
            : `${who}透明度：往左逐渐变淡，往右恢复原图浓度`)
          range.min = String(Math.round(limits.min * 100))
          range.max = String(Math.round(limits.max * 100))
          range.step = String(Math.max(1, Math.round(limits.step * 100)))
          range.value = String(Math.round(tuning[group][key] * 100))

          const readout = document.createElement('span')
          readout.className = 'cc-tune-value'
          readout.textContent = `${Math.round(tuning[group][key] * 100)}%`
          setRangeFill(range, key, tuning[group][key])

          range.addEventListener('input', () => {
            const next = Number(range.value)
            if (!Number.isFinite(next)) return
            tuning[group][key] = Math.min(limits.max, Math.max(limits.min, next / 100))
            applyTuning(group, true)
          })

          row.appendChild(label)
          row.appendChild(range)
          row.appendChild(readout)
          wrap.appendChild(row)
          controls[key] = { range, value: readout }
        }

        reset.addEventListener('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
          tuning[group] = { ...TUNING_DEFAULTS[group] }
          applyTuning(group, true)
        })

        reset.disabled = isLayerOff(group) || isTuningDefault(group)
        if (isLayerOff(group)) {
          wrap.setAttribute('data-layer-off', '')
          controls.brightness.range.disabled = true
          controls.opacity.range.disabled = true
        }
        tuneControls[group] = controls
        return wrap
      }

      /** The 关闭 tile. Not part of `gallery` / `cards`: it points at no file,
       *  so it must not be pruned when the manifest lists the real artwork. */
      function buildOffCard(group) {
        const card = document.createElement('button')
        card.type = 'button'
        card.className = 'cc-gal-card'
        card.setAttribute('role', 'menuitemradio')
        card.setAttribute('data-group', group)
        card.setAttribute('data-item-id', OFF_ID)
        card.setAttribute('title', '关闭这一层（不显示任何素材）')

        const thumb = document.createElement('span')
        thumb.className = 'cc-gal-thumb cc-gal-thumb-off'

        const name = document.createElement('span')
        name.className = 'cc-gal-name'
        name.textContent = '关闭'

        const tick = document.createElement('span')
        tick.className = 'cc-gal-tick'
        tick.textContent = '✓'

        card.appendChild(thumb)
        card.appendChild(name)
        card.appendChild(tick)
        card.addEventListener('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
          selectItem(group, OFF_ITEM, true)
        })
        offCards[group] = card
        if (isOffItem(activeItems[group])) card.setAttribute('data-active', '')
        return card
      }

      function appendCard(group, item) {
        const card = document.createElement('button')
        card.type = 'button'
        card.className = 'cc-gal-card'
        card.setAttribute('role', 'menuitemradio')
        card.setAttribute('data-group', group)
        card.setAttribute('data-item-id', item.id)
        card.setAttribute('title', item.name)

        // A plain span with a background image: the corner thumbnail needs a
        // different crop from the other two, which object-fit cannot express.
        // The CSS frame has no image at all — its tile is drawn with the same
        // border + inset shadows as the real frame.
        const thumb = document.createElement('span')
        if (item.css) {
          thumb.className = 'cc-gal-thumb cc-gal-thumb-double'
        } else {
          thumb.className = 'cc-gal-thumb'
          thumb.style.backgroundImage = `url("${skinAssetUrl(item.file)}")`
        }

        const name = document.createElement('span')
        name.className = 'cc-gal-name'
        name.textContent = item.name

        const tick = document.createElement('span')
        tick.className = 'cc-gal-tick'
        tick.textContent = '✓'

        card.appendChild(thumb)
        card.appendChild(name)
        card.appendChild(tick)
        card.addEventListener('click', (event) => {
          if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
          selectItem(group, item, true)
        })

        cards[group].set(item.id, { node: card, name, thumb })
        if (activeItems[group] && activeItems[group].id === item.id) card.setAttribute('data-active', '')
        // 关闭 stays tile #0; the CSS frame is the natural second choice, so it
        // sits ahead of the sheets rather than at the end of the shelf.
        const grid = grids[group]
        if (item.css && grid.children.length > 1) grid.insertBefore(card, grid.children[1])
        else grid.appendChild(card)
        if (empties[group]) empties[group].style.display = 'none'
      }

      function registerItem(group, item) {
        const known = gallery[group].get(item.id)
        if (known) {
          // Same id, refreshed label/artwork (a file was renamed or rebuilt).
          const entry = cards[group].get(item.id)
          known.name = item.name
          known.file = item.file
          known.frame = item.frame
          if (entry) {
            entry.name.textContent = item.name
            entry.thumb.style.backgroundImage = `url("${skinAssetUrl(item.file)}")`
            entry.node.setAttribute('title', item.name)
          }
          return known
        }
        gallery[group].set(item.id, item)
        appendCard(group, item)
        return item
      }

      function pruneGroup(group, list) {
        const keep = new Set(list.map((item) => item.id))
        // 双线 is injected by this script, not listed in gallery.json, so a
        // manifest refresh must not prune it away (and then re-append a
        // second copy on the very next injection).
        if (group === 'corner') keep.add(CSS_CORNER.id)
        for (const [id, entry] of cards[group]) {
          if (keep.has(id)) continue
          entry.node.remove()
          cards[group].delete(id)
          gallery[group].delete(id)
        }
        if (empties[group]) empties[group].style.display = cards[group].size ? 'none' : ''
      }

      function loadGalleryManifest() {
        if (typeof fetch !== 'function') return
        Promise.resolve()
          .then(() => fetch(GALLERY_URL, { cache: 'no-cache' }))
          .then((response) => (response && response.ok ? response.json() : null))
          .then((data) => {
            if (disposed || !data || !Array.isArray(data.groups)) return
            const available = {}
            const repaired = []
            for (const group of data.groups) {
              if (!group || !GROUP_ORDER.includes(group.id) || !Array.isArray(group.items)) continue
              const list = []
              for (const raw of group.items) {
                const item = sanitizeItem(raw, group.id)
                if (!item) continue
                list.push(item)
                registerItem(group.id, item)
              }
              available[group.id] = list
              pruneGroup(group.id, list)
            }
            // 双线 is chrome, not a sheet: it must exist even when 素材库/角框
            // is empty, and it goes first so the default pick resolves to it.
            // Prune has already run for this group, so it is not removed.
            const cornerList = available.corner || (available.corner = [])
            cornerList.unshift(CSS_CORNER)
            if (!cards.corner.has(CSS_CORNER.id)) appendCard('corner', CSS_CORNER)
            for (const group of GROUP_ORDER) {
              const list = available[group]
              if (!list) continue
              // 关闭 is a first-class choice: a refresh that finds new files
              // must not switch the layer back on behind the user's back.
              if (isOffItem(activeItems[group])) continue
              if (!list.length) {
                // An empty folder must clear that one layer, not leave the
                // first-paint fallback pointing at a 404.
                if (group !== 'backdrop') applyItem(group, null)
                continue
              }
              const active = activeItems[group]
              // Saved choice first by id, then by name (the file may have been
              // renamed), and finally the first item of the folder.
              const match = (active && (list.find((item) => item.id === active.id) || list.find((item) => item.name === active.name))) || list[0]
              const changed = !active || match.id !== active.id || match.file !== active.file
              if (changed) {
                applyItem(group, match)
                repaired.push(group)
              }
            }
            // Rewrite the stored picks when a section was repaired, so the
            // next reload does not point at the missing artwork again.
            if (repaired.length) persistGallery()
            syncActiveItems()
            scheduleSync()
          })
          .catch(() => {})
      }

      switchButton.addEventListener('click', (event) => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation()
        if (swallowClick) {
          swallowClick = false
          return
        }
        if (isPanelOpen()) closePanel()
        else openPanel()
      })

      function onDocumentClick(event) {
        if (!isPanelOpen()) return
        const target = event && event.target
        if (target && typeof switcher.contains === 'function' && switcher.contains(target)) return
        closePanel()
      }
      function onDocumentKeydown(event) {
        if (event && event.key === 'Escape' && isPanelOpen()) {
          closePanel()
          if (typeof switchButton.focus === 'function') switchButton.focus()
        }
      }
      if (typeof document.addEventListener === 'function') {
        document.addEventListener('click', onDocumentClick)
        document.addEventListener('keydown', onDocumentKeydown)
      }

      // Seed each grid with whatever is already applied, so the panel is
      // usable even before (or without) the manifest fetch. Entries that no
      // longer exist are pruned as soon as the manifest lands.
      for (const group of GROUP_ORDER) {
        const item = activeItems[group]
        // 关闭 already owns its tile; it must not also be seeded as artwork.
        if (item && !isOffItem(item)) registerItem(group, item)
      }
      syncActiveItems()
      loadGalleryManifest()

      document.title = TITLE

      ctx.effect(() => () => {
        disposed = true
        if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
        else if (raf && typeof clearTimeout === 'function') clearTimeout(raf)
        if (frameObserver) {
          frameObserver.disconnect()
          frameObserver = null
        }
        if (flagObserver) {
          flagObserver.disconnect()
          flagObserver = null
        }
        if (shellObserver) {
          shellObserver.disconnect()
          shellObserver = null
          observedShells = []
        }
        if (resizeObserver) {
          resizeObserver.disconnect()
          resizeObserver = null
        }
        if (typeof window.removeEventListener === 'function') {
          window.removeEventListener('resize', scheduleSync)
          window.removeEventListener('resize', onViewportChange)
        }
        if (typeof document.removeEventListener === 'function') {
          document.removeEventListener('click', onDocumentClick)
          document.removeEventListener('keydown', onDocumentKeydown)
          document.removeEventListener('transitionend', onGeometryTransition, true)
        }
        // Hand the native caption row back to the host: without this the
        // window controls would stay transparent after the skin is switched
        // off, floating over the bare app. The nudge makes the preload
        // re-measure and re-send the original (opaque) fill.
        for (const timer of captionTimers) {
          if (typeof clearTimeout === 'function') clearTimeout(timer)
        }
        captionTimers.length = 0
        if (captionProbe && captionProbe.style && typeof captionProbe.style.setProperty === 'function') {
          if (captionProbeFill) captionProbe.style.setProperty('background-color', captionProbeFill, captionProbePriority || '')
          else captionProbe.style.removeProperty('background-color')
          captionProbe = null
          nudgeCaption()
        }
        // Remove every owned node (style, mascot, favicon, frame, corners,
        // gallery switcher). The stored gallery picks are deliberately KEPT so
        // the next apply() restores them.
        body.querySelectorAll(`[data-skin-owner='${SKIN_ID}']`).forEach((node) => node.remove())
        // The shell is the HOST'S node, so it is untagged rather than removed.
        // Stale tags would keep the caption wash on a frame this skin no
        // longer owns (and on the next apply() they would short-circuit
        // markShell before it verifies the shape).
        queryAll("[data-skin-frame='shell']").forEach((node) => node.removeAttribute('data-skin-frame'))
        // The hero row belongs to the host as well: drop the tag so the
        // stylesheet stops hiding its children and the fish / 探索未至之境 /
        // 预览版 row comes back exactly as the host rendered it.
        if (heroBrandRow && typeof heroBrandRow.removeAttribute === 'function') {
          heroBrandRow.removeAttribute(HERO_BRAND_ATTR)
        }
        heroBrandRow = null
        const restore = (name, value) => {
          if (value) body.style.setProperty(name, value)
          else body.style.removeProperty(name)
        }
        restore('--cc-backdrop', previousBackdrop)
        restore('--cc-sidebar-art', previousSidebarArt)
        restore('--cc-mascot', previousMascot)
        restore('--cc-sidebar-corner-art', previousCornerFrame)
        restore('--cc-corner-box', previousCornerBox)
        restore('--cc-corner-art', previousCornerArt)
        restore('--cc-frame-inset', previousFrameInset)
        restore('--cc-frame-line', previousFrameLine)
        for (const name of Object.keys(previousTuning)) restore(name, previousTuning[name])
        delete body.dataset.ccBackdropUrl
        delete body.dataset.ccSidebarArtUrl
        delete body.dataset.ccBackdropItem
        delete body.dataset.ccSidebarItem
        delete body.dataset.ccCornerUrl
        delete body.dataset.ccCornerItem
        delete body.dataset.ccCornerFrame
        delete body.dataset.ccFrameStyle
        delete body.dataset.ccFrameRect
        delete body.dataset.ccFrameHost
        delete body.dataset.ccFrameSource
        delete body.dataset.ccBackdropTuning
        delete body.dataset.ccSidebarTuning
        delete body.dataset.ccTheme
        body.classList.remove('cc-is-dragging')
        if (previousAttribute === null) body.removeAttribute(ATTRIBUTE)
        else body.setAttribute(ATTRIBUTE, previousAttribute)
        if (previousRootAttribute === null) root.removeAttribute(ATTRIBUTE)
        else root.setAttribute(ATTRIBUTE, previousRootAttribute)
        // data-ds-dark-theme belongs to the host and is never written by the
        // skin, so there is nothing to restore here.
        document.title = previousTitle
      }, `${SKIN_ID}: teardown`)
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
