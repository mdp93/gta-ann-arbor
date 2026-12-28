// On-screen mobile / touch controls module for GTA: Ann Arbor.
// Automatically activates only on touch-capable devices or compact screens
// and feeds the unified `input` object used by keyboard controls.

const DEADZONE = 0.22;

export class TouchControls {
  /**
   * @param {Object} opts
   * @param {Object} opts.input - Shared keyboard/touch input state object
   * @param {Object} opts.actions - Callback hooks into main.js actions
   */
  constructor({ input, actions, lookSurface = null }) {
    this.input = input;
    this.actions = actions;
    this.lookSurface = lookSurface;

    this.enabled = TouchControls.detectTouchDevice();
    this.visible = false;
    this.inVehicle = false;
    this.hasActiveTask = false;
    this.hasJetpack = false;

    this.root = null;
    this.joyBase = null;
    this.joyThumb = null;
    this.onFootGroup = null;
    this.inVehicleGroup = null;
    this.cancelBtn = null;
    this.jumpBtn = null;
    this.dropJetpackBtn = null;

    this.joyPointerId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.joyMaxRadius = 46;
    this.joyInput = { forward: false, backward: false, left: false, right: false };

    this.lookPointerId = null;
    this.lookLastX = 0;
    this.lookLastY = 0;

    this.heldPointers = new Map(); // pointerId -> actionKey

    if (this.enabled) {
      this._buildDom();
      this._bindEvents();
    }
  }

  static detectTouchDevice() {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const hasTouch = 'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    const compact = window.innerWidth <= 900;
    return Boolean(coarse || hasTouch || compact);
  }

  _buildDom() {
    const root = document.createElement('div');
    root.id = 'touch-controls';
    root.className = 'touch-controls hidden';
    root.setAttribute('aria-label', 'Touch Controls');

    root.innerHTML = `
      <div class="touch-top-bar">
        <button type="button" class="touch-util-btn" data-tap="map" title="Map">MAP</button>
        <button type="button" class="touch-util-btn" data-tap="shop" title="Shop / Interact">SHOP</button>
        <button type="button" class="touch-util-btn" data-tap="radio" title="Radio">RADIO</button>
        <button type="button" class="touch-util-btn touch-drop-jp-btn hidden" data-tap="dropJetpack" title="Drop Jetpack">DROP JP</button>
        <button type="button" class="touch-util-btn touch-cancel-btn hidden" data-tap="cancel" title="Cancel">CANCEL</button>
      </div>

      <div class="touch-left-zone">
        <div class="touch-joy-base" id="touch-joy-base">
          <div class="touch-joy-thumb" id="touch-joy-thumb"></div>
        </div>
      </div>

      <div class="touch-right-zone">
        <div class="touch-btn-cluster" id="touch-onfoot-cluster">
          <button type="button" class="touch-btn touch-btn-small" data-tap="weapon">WEP</button>
          <button type="button" class="touch-btn touch-btn-small touch-btn-accent" data-tap="vehicle">CAR</button>
          <button type="button" class="touch-btn" data-hold="sprint">RUN</button>
          <button type="button" class="touch-btn" data-hold="jump">JUMP</button>
          <button type="button" class="touch-btn touch-btn-primary" data-hold="attack">FIRE</button>
        </div>

        <div class="touch-btn-cluster hidden" id="touch-vehicle-cluster">
          <button type="button" class="touch-btn touch-btn-small touch-btn-accent" data-tap="vehicle">EXIT</button>
          <button type="button" class="touch-btn touch-btn-small" data-hold="sprint">NOS</button>
          <button type="button" class="touch-btn" data-hold="jump">DRIFT</button>
          <button type="button" class="touch-btn touch-btn-warn" data-hold="backward">BRK</button>
          <button type="button" class="touch-btn touch-btn-primary" data-hold="forward">GAS</button>
        </div>
      </div>
    `;

    document.body.appendChild(root);

    this.root = root;
    this.joyBase = root.querySelector('#touch-joy-base');
    this.joyThumb = root.querySelector('#touch-joy-thumb');
    this.onFootGroup = root.querySelector('#touch-onfoot-cluster');
    this.inVehicleGroup = root.querySelector('#touch-vehicle-cluster');
    this.cancelBtn = root.querySelector('.touch-cancel-btn');
    this.jumpBtn = root.querySelector('#touch-onfoot-cluster [data-hold="jump"]');
    this.dropJetpackBtn = root.querySelector('.touch-drop-jp-btn');
  }

  _bindEvents() {
    // Prevent default context menu / selection on touch buttons
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());

    // Joystick multi-touch handling using Pointer Events
    this.joyBase.addEventListener('pointerdown', (e) => {
      if (this.joyPointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      this.joyPointerId = e.pointerId;
      this.joyBase.setPointerCapture?.(e.pointerId);
      const rect = this.joyBase.getBoundingClientRect();
      this.joyOrigin.x = rect.left + rect.width / 2;
      this.joyOrigin.y = rect.top + rect.height / 2;
      this.joyMaxRadius = Math.max(32, rect.width * 0.36);
      this._updateJoystick(e.clientX, e.clientY);
    });

    this.joyBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      this._updateJoystick(e.clientX, e.clientY);
    });

    const releaseJoy = (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      this.joyPointerId = null;
      this._resetJoystick();
    };
    this.joyBase.addEventListener('pointerup', releaseJoy);
    this.joyBase.addEventListener('pointercancel', releaseJoy);
    this.joyBase.addEventListener('lostpointercapture', releaseJoy);

    // Hold buttons (multi-touch safe via pointerId map)
    this.root.querySelectorAll('[data-hold]').forEach((btn) => {
      const actionKey = btn.dataset.hold;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.setPointerCapture?.(e.pointerId);
        this.heldPointers.set(e.pointerId, actionKey);
        this.input[actionKey] = true;
        btn.classList.add('active');
      });

      const releaseBtn = (e) => {
        const key = this.heldPointers.get(e.pointerId);
        if (!key) return;
        this.heldPointers.delete(e.pointerId);
        btn.classList.remove('active');
        // Only clear if no other pointer is holding the same action
        const stillHeld = Array.from(this.heldPointers.values()).includes(key);
        if (!stillHeld) {
          this.input[key] = false;
        }
      };

      btn.addEventListener('pointerup', releaseBtn);
      btn.addEventListener('pointercancel', releaseBtn);
      btn.addEventListener('lostpointercapture', releaseBtn);
    });

    // One-shot tap buttons
    this.root.querySelectorAll('[data-tap]').forEach((btn) => {
      const tapAction = btn.dataset.tap;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        btn.classList.add('active');
        this._triggerTap(tapAction);
      });
      const clearActive = () => btn.classList.remove('active');
      btn.addEventListener('pointerup', clearActive);
      btn.addEventListener('pointercancel', clearActive);
      btn.addEventListener('pointerleave', clearActive);
    });

    // Open right-side touch drag-to-look when on foot (multi-touch safe)
    if (this.lookSurface) {
      this.lookSurface.style.touchAction = 'none';
      this.lookSurface.addEventListener('pointerdown', (e) => {
        if (!this.visible || this.inVehicle) return;
        if (e.pointerType === 'mouse') return;
        if (this.lookPointerId !== null) return;
        if (e.pointerId === this.joyPointerId || this.heldPointers.has(e.pointerId)) return;
        // Ignore touches starting on the left side (joystick area)
        if (e.clientX < window.innerWidth * 0.42) return;
        this.lookPointerId = e.pointerId;
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;
        this.lookSurface.setPointerCapture?.(e.pointerId);
      });

      this.lookSurface.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.lookPointerId) return;
        if (!this.visible || this.inVehicle) {
          this.lookPointerId = null;
          return;
        }
        e.preventDefault();
        const dx = e.clientX - this.lookLastX;
        const dy = e.clientY - this.lookLastY;
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;
        this.actions.onLookDelta?.(dx, dy);
      });

      const releaseLook = (e) => {
        if (e.pointerId !== this.lookPointerId) return;
        this.lookPointerId = null;
      };
      this.lookSurface.addEventListener('pointerup', releaseLook);
      this.lookSurface.addEventListener('pointercancel', releaseLook);
      this.lookSurface.addEventListener('lostpointercapture', releaseLook);
    }

    // Clean reset on blur / visibility change
    window.addEventListener('blur', () => this.resetAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetAll();
    });
  }

  _updateJoystick(clientX, clientY) {
    const dx = clientX - this.joyOrigin.x;
    const dy = clientY - this.joyOrigin.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.joyMaxRadius);
    const angle = Math.atan2(dy, dx);
    const tx = Math.cos(angle) * clamped;
    const ty = Math.sin(angle) * clamped;

    this.joyThumb.style.transform = `translate(${tx}px, ${ty}px)`;

    const nx = dx / this.joyMaxRadius;
    const ny = dy / this.joyMaxRadius;

    const nextLeft = nx < -DEADZONE;
    const nextRight = nx > DEADZONE;
    const nextForward = !this.inVehicle && ny < -DEADZONE;
    const nextBackward = !this.inVehicle && ny > DEADZONE;

    this._applyJoyFlag('left', nextLeft);
    this._applyJoyFlag('right', nextRight);
    this._applyJoyFlag('forward', nextForward);
    this._applyJoyFlag('backward', nextBackward);
  }

  _applyJoyFlag(key, value) {
    if (this.joyInput[key] === value) return;
    this.joyInput[key] = value;
    // Do not clobber a held button for the same key (e.g. GAS/BRK)
    const heldByBtn = Array.from(this.heldPointers.values()).includes(key);
    if (!heldByBtn) {
      this.input[key] = value;
    }
  }

  _resetJoystick() {
    if (this.joyThumb) {
      this.joyThumb.style.transform = 'translate(0px, 0px)';
    }
    this._applyJoyFlag('left', false);
    this._applyJoyFlag('right', false);
    this._applyJoyFlag('forward', false);
    this._applyJoyFlag('backward', false);
  }

  _triggerTap(action) {
    switch (action) {
      case 'map':
        this.actions.onMap?.();
        break;
      case 'shop':
        this.actions.onShop?.();
        break;
      case 'radio':
        this.actions.onRadio?.();
        break;
      case 'cancel':
        this.actions.onCancel?.();
        break;
      case 'weapon':
        this.actions.onCycleWeapon?.();
        break;
      case 'vehicle':
        this.actions.onVehicleToggle?.();
        break;
      case 'dropJetpack':
        this.actions.onDropJetpack?.();
        break;
    }
  }

  resetAll() {
    this.joyPointerId = null;
    this.lookPointerId = null;
    this._resetJoystick();
    for (const key of new Set(this.heldPointers.values())) {
      this.input[key] = false;
    }
    this.heldPointers.clear();
    if (this.root) {
      this.root.querySelectorAll('.active').forEach((el) => el.classList.remove('active'));
    }
  }

  /**
   * Sync visibility and context (on-foot vs in-vehicle, modal open/closed).
   */
  sync({ visible, inVehicle, hasActiveTask, hasJetpack = false }) {
    if (!this.enabled || !this.root) return;

    const shouldShow = Boolean(visible);
    if (shouldShow !== this.visible) {
      this.visible = shouldShow;
      this.root.classList.toggle('hidden', !shouldShow);
      if (!shouldShow) this.resetAll();
    }

    if (Boolean(inVehicle) !== this.inVehicle) {
      this.inVehicle = Boolean(inVehicle);
      this.onFootGroup.classList.toggle('hidden', this.inVehicle);
      this.inVehicleGroup.classList.toggle('hidden', !this.inVehicle);
      this._resetJoystick();
      if (this.inVehicle) this.lookPointerId = null;
    }

    if (Boolean(hasActiveTask) !== this.hasActiveTask) {
      this.hasActiveTask = Boolean(hasActiveTask);
      this.cancelBtn.classList.toggle('hidden', !this.hasActiveTask);
    }

    if (Boolean(hasJetpack) !== this.hasJetpack) {
      this.hasJetpack = Boolean(hasJetpack);
      if (this.jumpBtn) {
        this.jumpBtn.textContent = this.hasJetpack ? 'THRUST' : 'JUMP';
        this.jumpBtn.classList.toggle('touch-btn-accent', this.hasJetpack);
      }
      if (this.dropJetpackBtn) {
        this.dropJetpackBtn.classList.toggle('hidden', !this.hasJetpack);
      }
    }
  }
}
