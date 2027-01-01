/* ==========================================================================
   LMG-Systems Design System — Studio module (JS)
   --------------------------------------------------------------------------
   Controls of the "Studio Rack" interface, extracted from URL2KeyFill:
     • <gain-slider>        linear gain 0–2 with a dB scale, horizontal or vertical
     • <audio-level-meter>  stereo LED meter in dBFS, with held peaks
     • <studio-button>      a key or button usable outside a .lmg-studio scope
     • behaviours inside .lmg-studio: drawers, toggle buttons, dB steppers,
       tooltips, meters fitted to their slot, facade height.

   Classic script, no dependencies, no modules: it also runs from file:// and
   inlined into a single HTML file. Load it with <script defer>.
   Pairs with: lmg-design-system-studio.css
   LMG-DS-STUDIO-BUILD: 2026-12-31.1
   ========================================================================== */
(function () {
  'use strict';
  if (window.lmgStudio) return;

  const BUILD = '2026-12-31.1';
  const emit = (el, ...types) => types.forEach(type => el.dispatchEvent(new Event(type, {bubbles: true, composed: true})));

  /* ── <gain-slider> ─────────────────────────────────────────────────────────
     Attributes: value (linear, 0–2), orientation="vertical", disabled, label.
     Properties: value, decibels, disabled. Events: input, change.
     Double-click resets to 0 dB; the scale marks are buttons. */
  class GainSlider extends HTMLElement {
    static observedAttributes = ['value', 'orientation', 'disabled', 'label'];
    #input;
    #scaleOrientation;
    constructor() {
      super();
      this.attachShadow({mode: 'open'}).innerHTML = `<style>
      :host{display:inline-block;width:280px;color:#9aabbd;font:12px system-ui,sans-serif}
      .track{display:flow-root;position:relative;padding-bottom:24px;margin:0 10px}
      input{-webkit-appearance:none;appearance:none;box-sizing:border-box;display:block;width:100%;min-width:0;height:6px;margin:10px 0;border:1px solid #111820;border-radius:3px;background:linear-gradient(#0d141c,#354252);box-shadow:inset 0 1px 3px #0009;cursor:pointer}
      input::-webkit-slider-thumb{box-sizing:border-box;-webkit-appearance:none;width:13px;height:25px;border:1px solid #84909e;border-radius:3px;background:linear-gradient(#9da7b3,#56616e 45%,#d6dde5 48%,#d6dde5 52%,#53606e 55%,#727e8b);box-shadow:0 2px 4px #0008}
      input::-moz-range-thumb{box-sizing:border-box;width:13px;height:25px;border:1px solid #84909e;border-radius:3px;background:linear-gradient(#9da7b3,#56616e 45%,#d6dde5 48%,#d6dde5 52%,#53606e 55%,#727e8b);box-shadow:0 2px 4px #0008}
      .scale{position:absolute;left:7.5px;right:7.5px;top:29px;height:16px}
      .tick{position:absolute;transform:translateX(-50%);white-space:nowrap;border:0;padding:0;background:transparent;color:inherit;font:inherit;line-height:16px;cursor:pointer}
      .tick:disabled{cursor:default;opacity:.45}
      .tick:focus-visible{outline:1px solid #edc06b;outline-offset:2px}
      .tick:before{content:'';position:absolute;left:50%;top:-9px;height:5px;width:2px;background:#c6d3e4;transform:translateX(-50%)}
      :host([orientation="vertical"]){width:60px;height:200px}
      :host([orientation="vertical"]) .track{padding:0;margin:0;height:180px}
      :host([orientation="vertical"]) input{writing-mode:vertical-lr;direction:rtl;flex:none;width:6px;height:180px;margin:0 10px;background:linear-gradient(90deg,#0d141c,#354252);box-shadow:inset 1px 0 3px #0009}
      :host([orientation="vertical"]) input::-webkit-slider-thumb{width:25px;height:13px;background:linear-gradient(#9da7b3,#56616e 40%,#d6dde5 44%,#d6dde5 56%,#53606e 60%,#727e8b)}
      :host([orientation="vertical"]) input::-moz-range-thumb{width:25px;height:13px}
      :host([orientation="vertical"]) .scale{left:29px;right:auto;top:7.5px;bottom:7.5px;height:auto}
      :host([orientation="vertical"]) .tick{transform:translateY(50%)}
      :host([orientation="vertical"]) .tick:before{left:-9px;top:50%;width:4px;height:2px;transform:translateY(-50%)}
      :host([orientation="vertical"]) .tick.zero{padding-left:1ch}
      /* Horizontal track: remove native input borders/padding from thumb travel. */
      :host(:not([orientation="vertical"])) input{padding:0;border:0;background:transparent;box-shadow:none}
      :host(:not([orientation="vertical"])) input::-webkit-slider-runnable-track{box-sizing:border-box;height:6px;border:1px solid #111820;border-radius:3px;background:linear-gradient(#0d141c,#354252);box-shadow:inset 0 1px 3px #0009}
      :host(:not([orientation="vertical"])) input::-webkit-slider-thumb{margin-top:-10.5px}
      :host(:not([orientation="vertical"])) input::-moz-range-track{box-sizing:border-box;height:6px;border:1px solid #111820;border-radius:3px;background:linear-gradient(#0d141c,#354252);box-shadow:inset 0 1px 3px #0009}
      :host(:not([orientation="vertical"])) .scale{left:7.5px;right:7.5px}
      input:disabled{opacity:.45;cursor:default}
      </style><div class="track"><input type="range" min="0" max="2" step="any" value="1"><span class="scale"></span></div>`;
      this.#input = this.shadowRoot.querySelector('input');
      for (const type of ['input', 'change']) this.#input.addEventListener(type, event => {
        event.stopPropagation();
        this.setAttribute('value', this.#input.value);
        emit(this, type);
      });
      this.#input.addEventListener('keydown', event => {
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        if (this.disabled) return;
        const vertical = this.getAttribute('orientation') === 'vertical';
        const up = vertical ? 'ArrowUp' : 'ArrowRight', down = vertical ? 'ArrowDown' : 'ArrowLeft';
        if (event.key !== up && event.key !== down) return;
        const direction = event.key === up ? 1 : -1;
        const db = this.decibels;
        // Silence has no finite dB value; the first upward step enters at −60 dB.
        const next = db === -Infinity ? (direction > 0 ? -60 : -Infinity) : Math.round((db + direction * .1) * 10) / 10;
        this.decibels = next < -60 ? -Infinity : Math.min(20 * Math.log10(2), next);
        emit(this, 'input', 'change');
      });
      this.#input.addEventListener('dblclick', () => {
        if (this.disabled) return;
        this.value = 1;
        emit(this, 'input', 'change');
      });
    }
    connectedCallback() { this.#render(); }
    attributeChangedCallback() { this.#render(); }
    get value() { return Number(this.#input.value); }
    set value(value) { const n = Number(value); if (!Number.isFinite(n)) throw new TypeError('Gain must be finite'); this.setAttribute('value', String(Math.max(0, Math.min(2, n)))); }
    get decibels() { return this.value > 0 ? 20 * Math.log10(this.value) : -Infinity; }
    set decibels(db) { if (db !== -Infinity && !Number.isFinite(db)) throw new TypeError('Invalid dB'); this.value = db === -Infinity ? 0 : 10 ** (db / 20); }
    get disabled() { return this.hasAttribute('disabled'); }
    set disabled(value) { this.toggleAttribute('disabled', Boolean(value)); }
    #render() {
      if (!this.#input) return;
      const raw = this.getAttribute('value'); const n = raw === null ? 1 : Number(raw);
      this.#input.value = String(Number.isFinite(n) ? Math.max(0, Math.min(2, n)) : 1);
      this.#input.disabled = this.disabled;
      this.#input.setAttribute('aria-label', this.getAttribute('label') || 'Audio gain');
      this.#input.setAttribute('aria-valuetext', this.value === 0 ? '−∞ dB' : this.decibels.toFixed(1) + ' dB');
      const vertical = this.getAttribute('orientation') === 'vertical';
      const scale = this.shadowRoot.querySelector('.scale');
      if (this.#scaleOrientation === vertical) { scale.querySelectorAll('button').forEach(b => b.disabled = this.disabled); return; }
      this.#scaleOrientation = vertical; scale.replaceChildren();
      for (const db of [-Infinity, -12, -6, -3, 0, 2, 4, 5, 6]) {
        const tick = document.createElement('button'); tick.type = 'button'; tick.className = db === 0 ? 'tick zero' : 'tick'; tick.disabled = this.disabled;
        const percent = db === -Infinity ? 0 : Math.min(100, 10 ** (db / 20) * 50);
        tick.style[vertical ? 'bottom' : 'left'] = percent + '%';
        tick.textContent = db === -Infinity ? '−∞' : db > 0 ? '+' + db : db < 0 ? '−' + Math.abs(db) : '0';
        tick.setAttribute('aria-label', 'Set gain to ' + tick.textContent + ' dB');
        tick.addEventListener('click', () => {
          if (this.disabled) return;
          this.decibels = db;
          emit(this, 'input', 'change');
        });
        scale.append(tick);
      }
    }
  }

  /* ── <audio-level-meter> ───────────────────────────────────────────────────
     Display only: the host supplies levels in dBFS.
     Attributes: orientation="horizontal", compact, layer-compact, mono, muted, left, right.
     API: levels = [L, R] (peaks held 1 s), setReading(levels, peaks), resetPeaks().
     21 segments from −60 to 0 dBFS in 3 dB steps: green, yellow from −12, red from −3. */
  class AudioLevelMeter extends HTMLElement {
    static observedAttributes = ['orientation', 'compact', 'layer-compact', 'mono', 'muted', 'left', 'right'];
    #channels = [];
    #levels = [-Infinity, -Infinity];
    #peaks = [-Infinity, -Infinity];
    #expires = [0, 0];
    #timer;
    constructor() {
      super();
      const shadow = this.attachShadow({mode: 'open'});
      shadow.innerHTML = `<style>
        :host { display:inline-block; vertical-align:middle; --audio-led-size:8px; --audio-led-gap:3px; --audio-channel-gap:5px; --audio-meter-padding:7px; --audio-meter-background:#111820; --audio-meter-off:#303840; --audio-meter-green:#6bd78f; --audio-meter-yellow:#edc06b; --audio-meter-red:#ee8d80; }
        .meter { display:flex; width:max-content; min-width:calc(2 * var(--audio-led-width, var(--audio-led-size)) + var(--audio-channel-gap)); justify-content:center; gap:var(--audio-channel-gap); padding:var(--audio-meter-padding); background:var(--audio-meter-background); border-radius:3px; }
        .channel { display:flex; flex-direction:column-reverse; gap:var(--audio-led-gap); }
        .led { flex:none; width:var(--audio-led-size); height:var(--audio-led-size); border-radius:1px; background:var(--audio-meter-off); }
        .lit { background:var(--zone); opacity:.82; }
        .peak { background:var(--zone); opacity:1; box-shadow:0 0 3px var(--zone); }
        :host([orientation="horizontal"]) .meter { flex-direction:column; min-width:0; min-height:calc(2 * var(--audio-led-height, var(--audio-led-size)) + var(--audio-channel-gap)); }
        :host([orientation="horizontal"]) .channel { flex-direction:row; }
        :host([compact]) { --audio-led-size:2px; --audio-led-gap:1px; --audio-channel-gap:2px; --audio-meter-padding:4px; }
        :host([layer-compact]) { --audio-led-gap:1px; --audio-channel-gap:3px; --audio-meter-padding:2px; --audio-led-width:5px; --audio-led-height:2px; }
        :host([layer-compact]) .led { width:5px; height:2px; }
        :host([layer-compact]) .led:nth-child(n+11) { display:none; }
        /* Keep the stereo layout box; paint only the single visible channel's well. */
        :host([mono]) .meter { position:relative; isolation:isolate; background:transparent; }
        :host([mono]) .meter::before { content:''; position:absolute; z-index:-1; top:0; bottom:0; left:50%; transform:translateX(-50%); width:calc(var(--audio-led-width, var(--audio-led-size)) + 2 * var(--audio-meter-padding)); background:var(--audio-meter-background); border-radius:inherit; }
        :host([mono][orientation="horizontal"]) .meter::before { left:0; right:0; top:50%; bottom:auto; transform:translateY(-50%); width:auto; height:calc(var(--audio-led-height, var(--audio-led-size)) + 2 * var(--audio-meter-padding)); }
        :host([mono]) .channel:nth-child(2) { display:none; }
        :host([muted]) :is(.lit,.peak) { background:#a4adb8; box-shadow:none; }
      </style><div class="meter" role="img"></div>`;
      const meter = shadow.querySelector('.meter');
      this.#channels = [0, 1].map(() => {
        const channel = document.createElement('div');
        channel.className = 'channel';
        meter.append(channel);
        return Array.from({length: 21}, () => {
          const led = document.createElement('span');
          led.className = 'led';
          channel.append(led);
          return led;
        });
      });
    }
    connectedCallback() { this.#readAttributes(); }
    disconnectedCallback() { clearTimeout(this.#timer); }
    attributeChangedCallback(name) {
      if (name === 'left' || name === 'right') this.#readAttributes();
      else this.#render();
    }
    /** Set instantaneous [L, R] levels. Missing/non-finite values mean silence. */
    set levels(values) {
      if (!Array.isArray(values) || values.length !== 2) throw new TypeError('levels requires [leftDbFS, rightDbFS]');
      const now = performance.now();
      this.#levels = values.map(v => typeof v === 'number' && Number.isFinite(v) ? Math.min(0, v) : -Infinity);
      this.#levels.forEach((value, i) => {
        if (value >= this.#peaks[i] || now >= this.#expires[i]) {
          this.#peaks[i] = value;
          this.#expires[i] = now + 1000;
        }
      });
      this.#render();
      this.#schedulePeakExpiry();
    }
    get levels() { return [...this.#levels]; }
    /** Paint externally calibrated levels and held peaks (native audio adapter). */
    setReading(levels, peaks = levels) {
      if (![levels, peaks].every(v => Array.isArray(v) && v.length === 2)) throw new TypeError('Expected stereo levels and peaks');
      const clean = values => values.map(v => typeof v === 'number' && Number.isFinite(v) ? Math.min(0, v) : -Infinity);
      clearTimeout(this.#timer);
      this.#levels = clean(levels);
      this.#peaks = clean(peaks);
      this.#render();
    }
    resetPeaks() {
      this.#peaks = [...this.#levels];
      this.#expires = [0, 0];
      clearTimeout(this.#timer);
      this.#render();
    }
    #readAttributes() {
      const read = name => {
        const raw = this.getAttribute(name);
        return raw === null || raw.trim() === '' ? -Infinity : Number(raw);
      };
      this.levels = [read('left'), read('right')];
    }
    #schedulePeakExpiry() {
      clearTimeout(this.#timer);
      if (!this.isConnected) return;
      const now = performance.now();
      const pending = this.#expires.filter((expiry, i) => expiry > now && this.#peaks[i] > this.#levels[i]);
      if (!pending.length) return;
      this.#timer = setTimeout(() => {
        const time = performance.now();
        this.#peaks.forEach((_, i) => { if (time >= this.#expires[i]) this.#peaks[i] = this.#levels[i]; });
        this.#render();
        this.#schedulePeakExpiry();
      }, Math.max(1, Math.min(...pending) - now));
    }
    #render() {
      const thresholds = this.hasAttribute('layer-compact') ? [-60, -48, -36, -30, -24, -18, -12, -6, -3, 0] : Array.from({length: 21}, (_, i) => -60 + i * 3);
      this.#channels.forEach((segments, channel) => {
        const peakIndex = thresholds.findLastIndex(db => this.#peaks[channel] >= db);
        segments.forEach((led, index) => {
          const db = thresholds[index];
          led.style.setProperty('--zone', `var(--audio-meter-${db >= -3 ? 'red' : db >= -12 ? 'yellow' : 'green'})`);
          led.classList.toggle('lit', db !== undefined && this.#levels[channel] >= db);
          led.classList.toggle('peak', peakIndex >= 0 && peakIndex === index);
        });
      });
      const text = this.#levels.map((value, i) => `${i ? 'R' : 'L'}: ${value < -60 ? 'silence' : value.toFixed(1) + ' dBFS'}`).join('; ');
      this.shadowRoot.querySelector('.meter').setAttribute('aria-label', text + (this.hasAttribute('muted') ? '; muted' : ''));
    }
  }

  /* ── <studio-button> ───────────────────────────────────────────────────────
     A key or button that works anywhere, also outside .lmg-studio: its Shadow DOM
     adopts a copy of the studio stylesheet already loaded in the page, so the
     look has ONE source (the CSS file) and cannot drift.
     Attributes: square, variant="amber|green|play|delete|quit|power",
                 led="green|red", toggle, pressed, disabled, label.
     With toggle, a click flips `pressed` and emits `change`. */
  let sharedSheet; // undefined = not looked for yet, null = not found
  let sharedHref = null;
  function findStudioSheet() {
    if (sharedSheet) return sharedSheet;
    sharedSheet = null; sharedHref = null;
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch (error) {
        // Cross-origin stylesheet: its rules cannot be read; link it instead.
        if (/lmg-design-system-studio/.test(sheet.href || '')) sharedHref = sheet.href;
        continue;
      }
      if (![...rules].some(rule => rule.style && rule.style.getPropertyValue('--lmg-studio-build'))) continue;
      try {
        const copy = new CSSStyleSheet();
        copy.replaceSync([...rules].map(rule => rule.cssText).join('\n'));
        sharedSheet = copy;
      } catch (error) { sharedHref = sheet.href; }
      break;
    }
    return sharedSheet;
  }
  const POWER_PATH = 'M12 3v9M6.35 5.65a9 9 0 1 0 11.3 0';
  class StudioButton extends HTMLElement {
    static observedAttributes = ['variant', 'square', 'led', 'pressed', 'toggle', 'disabled', 'label'];
    #button;
    #styled = false;
    constructor() {
      super();
      this.attachShadow({mode: 'open'}).innerHTML = `<style>:host{display:inline-block;vertical-align:middle}</style><span class="lmg-studio"><button type="button" part="button"><i aria-hidden="true"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${POWER_PATH}"/></svg><span><slot></slot></span></button></span>`;
      this.#button = this.shadowRoot.querySelector('button');
      this.#button.addEventListener('click', () => {
        if (!this.hasAttribute('toggle')) return;
        this.pressed = !this.pressed;
        emit(this, 'change');
      });
    }
    connectedCallback() {
      this.#adopt();
      // The stylesheet may still be loading when the element is upgraded.
      if (!this.#styled) window.addEventListener('load', () => { sharedSheet = undefined; this.#adopt(); }, {once: true});
      this.#render();
    }
    attributeChangedCallback() { this.#render(); }
    get pressed() { return this.hasAttribute('pressed'); }
    set pressed(value) { this.toggleAttribute('pressed', Boolean(value)); }
    get disabled() { return this.hasAttribute('disabled'); }
    set disabled(value) { this.toggleAttribute('disabled', Boolean(value)); }
    focus(options) { this.#button.focus(options); }
    #adopt() {
      if (this.#styled) return;
      const sheet = findStudioSheet();
      if (sheet) { this.shadowRoot.adoptedStyleSheets = [sheet]; this.#styled = true; }
      else if (sharedHref) {
        const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = sharedHref;
        this.shadowRoot.prepend(link); this.#styled = true;
      }
    }
    #render() {
      if (!this.#button) return;
      const variant = this.getAttribute('variant'), led = this.getAttribute('led'), square = this.hasAttribute('square');
      const power = variant === 'power';
      this.#button.disabled = this.disabled;
      this.#button.className = [
        square ? 'sr-key' : 'sr-small-button',
        led !== null && !power ? 'sr-led-button' : '',
        led === 'red' ? 'sr-led-red' : '',
        variant === 'amber' ? 'sr-amber' : variant === 'green' ? 'sr-green' : variant === 'play' && this.pressed ? 'sr-red' : '',
        variant === 'delete' ? 'sr-delete' : variant === 'quit' ? 'sr-quit' : power ? 'sr-power' : ''
      ].filter(Boolean).join(' ');
      const light = this.shadowRoot.querySelector('i'), icon = this.shadowRoot.querySelector('svg');
      light.className = 'sr-status-led'; light.hidden = led === null || power;
      icon.setAttribute('class', 'sr-power-icon'); icon.toggleAttribute('hidden', !power);
      if (this.hasAttribute('toggle') || led !== null || variant === 'play') this.#button.setAttribute('aria-pressed', String(this.pressed));
      else this.#button.removeAttribute('aria-pressed');
      const label = this.getAttribute('label');
      if (label) this.#button.setAttribute('aria-label', label); else this.#button.removeAttribute('aria-label');
    }
  }

  for (const [name, element] of [['gain-slider', GainSlider], ['audio-level-meter', AudioLevelMeter], ['studio-button', StudioButton]])
    if (!customElements.get(name)) customElements.define(name, element);

  /* ── Behaviours inside .lmg-studio ────────────────────────────────────────── */

  /** Open or close a .sr-drawer. One drawer is open at a time in each chassis. */
  function setDrawer(drawer, open) {
    if (!drawer) return;
    const scope = drawer.closest('.sr-chassis, .lmg-studio') || document;
    if (open) scope.querySelectorAll('.sr-drawer.open').forEach(other => { if (other !== drawer) setDrawer(other, false); });
    const changed = drawer.classList.contains('open') !== open;
    drawer.classList.toggle('open', open);
    drawer.inert = !open;
    drawer.setAttribute('aria-hidden', String(!open));
    if (drawer.id) document.querySelectorAll('[data-sr-drawer="' + CSS.escape(drawer.id) + '"]').forEach(trigger => trigger.setAttribute('aria-expanded', String(open)));
    if (changed) drawer.dispatchEvent(new CustomEvent('sr-drawer', {bubbles: true, detail: {open}}));
  }

  document.addEventListener('click', event => {
    // An application handler that calls preventDefault() keeps the click for itself.
    if (event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !target.closest('.lmg-studio')) return;
    // <button data-sr-drawer="id"> opens that drawer, or closes it when it is open.
    const trigger = target.closest('[data-sr-drawer]');
    if (trigger) { const drawer = document.getElementById(trigger.dataset.srDrawer); setDrawer(drawer, !(drawer && drawer.classList.contains('open'))); return; }
    // <button data-sr-drawer-close> inside a drawer closes it.
    const close = target.closest('[data-sr-drawer-close]');
    if (close) { setDrawer(close.closest('.sr-drawer'), false); return; }
    // <button data-sr-toggle aria-pressed="false"> flips its own state and emits `change`.
    const toggle = target.closest('button[data-sr-toggle]');
    if (toggle) { toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true')); emit(toggle, 'change'); return; }
    // dB stepper: <button class="sr-gain-step" data-db-step="0.1"> beside a number input.
    const step = target.closest('.sr-gain-step[data-db-step]');
    if (step) {
      const input = step.closest('.sr-db-input-wrap')?.querySelector('input');
      if (!input || input.disabled) return;
      const limit = (name, fallback) => input.getAttribute(name) === null || !Number.isFinite(Number(input.getAttribute(name))) ? fallback : Number(input.getAttribute(name));
      const next = Math.round(((Number(input.value) || 0) + Number(step.dataset.dbStep)) * 10) / 10;
      input.value = String(Math.max(limit('min', -Infinity), Math.min(limit('max', Infinity), next)));
      emit(input, 'input', 'change');
    }
  });

  /* Tooltip: data-sr-tooltip="Title" or "Title\nDescription". One overlay on <body>,
     so scrolling panes never clip it. It appears after 1 s, above the element. */
  let tooltip, tooltipTimer, tooltipOwner;
  function hideTooltip() { clearTimeout(tooltipTimer); tooltipTimer = undefined; tooltipOwner = null; if (tooltip) tooltip.hidden = true; }
  function showTooltip(owner) {
    if (!owner.isConnected) return;
    if (!tooltip) { tooltip = document.createElement('div'); tooltip.className = 'lmg-studio sr-tooltip'; tooltip.setAttribute('role', 'tooltip'); document.body.append(tooltip); }
    const [title, ...rest] = owner.dataset.srTooltip.split('\n');
    const heading = document.createElement('strong'); heading.textContent = title;
    tooltip.replaceChildren(heading);
    if (rest.length) { const detail = document.createElement('span'); detail.textContent = rest.join(' '); tooltip.append(detail); }
    tooltip.hidden = false;
    const r = owner.getBoundingClientRect(), box = tooltip.getBoundingClientRect();
    tooltip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - box.width - 8)) + 'px';
    tooltip.style.top = Math.max(8, r.top - box.height - 8) + 'px';
  }
  function scheduleTooltip(event) {
    const owner = event.target instanceof Element ? event.target.closest('.lmg-studio [data-sr-tooltip]') : null;
    if (!owner || owner === tooltipOwner) return;
    hideTooltip(); tooltipOwner = owner;
    tooltipTimer = setTimeout(() => { tooltipTimer = undefined; showTooltip(owner); }, 1000);
  }
  function leaveTooltip(event) {
    if (!tooltipOwner) return;
    const to = event.relatedTarget;
    if (!(to instanceof Node) || !tooltipOwner.contains(to)) hideTooltip();
  }
  document.addEventListener('mouseover', scheduleTooltip);
  document.addEventListener('focusin', scheduleTooltip);
  document.addEventListener('mouseout', leaveTooltip);
  document.addEventListener('focusout', hideTooltip);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTooltip(); });
  window.addEventListener('scroll', hideTooltip, true);
  window.addEventListener('resize', hideTooltip);

  /* Layout observers. */
  // The facade gradient must end where the front ends, also when the columns stack.
  const frontLayout = new ResizeObserver(entries => {
    for (const {target} of entries) {
      const chassis = target.closest('.sr-chassis'); if (!chassis) continue;
      const height = target.getBoundingClientRect().height + 'px';
      if (chassis.style.getPropertyValue('--studio-front-height') !== height) chassis.style.setProperty('--studio-front-height', height);
    }
  });
  // Fit the same square LEDs to the space given to a meter (master column, editor row).
  const meterLayout = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      const meter = target.querySelector('audio-level-meter'); if (!meter) continue;
      const length = meter.getAttribute('orientation') === 'horizontal' ? contentRect.width : contentRect.height;
      if (length <= 0) continue;
      meter.style.setProperty('--audio-led-gap', '1px');
      meter.style.setProperty('--audio-led-size', Math.max(1, Math.min(8, (length - 34) / 21)) + 'px');
    }
  });

  /** Wire what cannot be delegated. Call it again after adding racks or meter slots. */
  function init(root = document) {
    root.querySelectorAll('.lmg-studio .sr-front').forEach(front => frontLayout.observe(front));
    root.querySelectorAll('.lmg-studio :is(.sr-master-meter-slot, .sr-drawer-meter-slot, .sr-solo-meter, [data-sr-fit-meter])').forEach(slot => meterLayout.observe(slot));
    // A closed drawer must not be reachable by keyboard or assistive technology.
    root.querySelectorAll('.lmg-studio .sr-drawer').forEach(drawer => {
      const open = drawer.classList.contains('open');
      drawer.inert = !open; drawer.setAttribute('aria-hidden', String(!open));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();

  window.lmgStudio = {build: BUILD, init, setDrawer, hideTooltip, GainSlider, AudioLevelMeter, StudioButton};
})();
