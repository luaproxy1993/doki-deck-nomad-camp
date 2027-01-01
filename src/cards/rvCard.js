// Card 1: NOMAD-09 Warm High-Tech RV (2D Video Loops + Foreground Mask OC Visits)
import { deckLedger, OC_NAMES } from '../deck/deckLedger.js';
import { OC_PROFILES } from './dialogueData.js';
import { viewportSize, pointerPoint } from '../deck/viewport.js';

// Measured with PIL from each 512x896 sprite (alpha > 16).
// Bottom is exclusive; waist is the visible waistband of each character.
export const OC_PORTRAIT_METRICS = {
  ache:    { top: 24, bottom: 890, waist: 422, left: 109, right: 402, upperLeft: 119, upperRight: 402, center: 260 },
  linxi:   { top: 24, bottom: 890, waist: 405, left: 98,  right: 413, upperLeft: 126, upperRight: 383, center: 257.5 },
  zhou:    { top: 24, bottom: 890, waist: 431, left: 100, right: 412, upperLeft: 100, upperRight: 412, center: 267.5 },
  xiaoman: { top: 24, bottom: 890, waist: 440, left: 63,  right: 448, upperLeft: 106, upperRight: 425, center: 256.5 },
};

// AVG composition is independent of the smaller perspective slots used in portrait.
const LANDSCAPE_RV_FRAMING = {
  rv01_cockpit: { x: 24, bubbleY: 20 },
  rv02_kitchen: { x: 22, bubbleY: 17 },
  rv03_desk:    { x: 20, bubbleY: 18 },
  rv04_bedroom: { x: 80, bubbleY: 18 },
  rv05_shower:  { x: 76, bubbleY: 18 },
  rv06_storage: { x: 22, bubbleY: 18 },
  rv07_airlock: { x: 42, bubbleY: 18 },
  rv08_lounge:  { x: 77, bubbleY: 18 },
};

function isLandscapeRv() {
  const { w, h } = viewportSize();
  return w > h;
}

export const RV_SCENES = [
  {
    id: 'rv01_cockpit',
    num: '01',
    name: '驾驶室',
    short: '驾驶室',
    video: './videos/rv01_cockpit_camp.mp4',
    ocSlot: null,
    hotspots: [
      { x: 44, y: 58, label: '营地中控电台', closeup: 'radio' },
      { x: 58, y: 78, label: '啜一口热饮', action: 'sipMug' },
    ],
  },
  {
    id: 'rv02_kitchen',
    num: '02',
    name: '开放式小厨房',
    short: '小厨房',
    video: './videos/rv02_kitchen_camp.mp4',
    ocSlot: {
      x: 23,
      y: 114,
      heightPct: 106,
      fgMask: null,
      tint: 'brightness(0.93) saturate(1.05) sepia(0.14)',
    },
    hotspots: [
      { x: 43, y: 60, label: '自热餐盒补给', closeup: 'kitchen' },
      { x: 71, y: 62, label: '恒温烧水壶', closeup: 'kitchen' },
    ],
  },
  {
    id: 'rv03_desk',
    num: '03',
    name: '双屏工作台',
    short: '工作台',
    video: './videos/rv03_desk_camp.mp4',
    ocSlot: {
      x: 35,
      y: 112,
      heightPct: 100,
      fgMask: './assets/masks/rv03_desk_fg.png',
      tint: 'brightness(0.92) saturate(1.04) sepia(0.15)',
    },
    hotspots: [
      { x: 82, y: 57, label: '黄铜咖啡机', closeup: 'coffee' },
      { x: 54, y: 44, label: '营地共享动态', closeup: 'ledger' },
    ],
  },
  {
    id: 'rv04_bedroom',
    num: '04',
    name: '温馨卧室',
    short: '卧室',
    video: './videos/rv04_bedroom_camp.mp4',
    ocSlot: {
      x: 84,
      y: 116,
      heightPct: 104,
      fgMask: null,
      tint: 'brightness(0.91) saturate(1.06) sepia(0.18)',
    },
    hotspots: [
      { x: 53, y: 64, label: '近景撸橘猫', closeup: 'cat' },
      { x: 28, y: 52, label: '抱一抱毛绒熊', action: 'hugPlush' },
    ],
  },
  {
    id: 'rv05_shower',
    num: '05',
    name: '天窗淋浴间',
    short: '淋浴间',
    video: './videos/rv05_shower_camp.mp4',
    ocSlot: null,
    hotspots: [
      { x: 49, y: 20, label: '天窗听雨', action: 'listenSkylight' },
      { x: 33, y: 64, label: '擦擦雾气镜', action: 'wipeMirror' },
    ],
  },
  {
    id: 'rv06_storage',
    num: '06',
    name: '智能收纳仓',
    short: '收纳仓',
    video: './videos/rv06_storage_camp.mp4',
    ocSlot: null,
    hotspots: [
      { x: 28, y: 46, label: '查看共享物资账本', closeup: 'ledger' },
      { x: 66, y: 74, label: '补充自热餐盒', closeup: 'kitchen' },
    ],
  },
  {
    id: 'rv07_airlock',
    num: '07',
    name: '回收玄关',
    short: '玄关',
    video: './videos/rv07_airlock_camp.mp4',
    ocSlot: {
      x: 47,
      y: 93,
      heightPct: 75,
      fgMask: null,
      tint: 'brightness(0.92) saturate(1.04) sepia(0.14)',
    },
    hotspots: [
      { x: 22, y: 46, label: '推门前往雨夜营地', action: 'goCamp' },
      { x: 75, y: 64, label: '拆开补给箱', closeup: 'kitchen' },
    ],
  },
  {
    id: 'rv08_lounge',
    num: '08',
    name: '全景观景卡座',
    short: '观景卡座',
    video: './videos/rv08_lounge_camp.mp4',
    ocSlot: {
      x: 68,
      y: 95,
      heightPct: 76,
      fgMask: './assets/masks/rv08_lounge_fg.png',
      tint: 'brightness(0.94) saturate(1.05) sepia(0.15)',
    },
    hotspots: [
      { x: 56, y: 64, label: '黑胶电台频道', closeup: 'radio' },
      { x: 22, y: 74, label: '窝进卡座发呆', action: 'relaxLounge' },
    ],
  },
];

export class RvCardController {
  constructor({ stageEl, roomBarEl, roomLabelEl, modalEl, onSelectOc, onGoCamp, onToast }) {
    this.stageEl = stageEl;
    this.roomBarEl = roomBarEl;
    this.roomLabelEl = roomLabelEl;
    this.modalEl = modalEl;
    this.onSelectOc = onSelectOc;
    this.onGoCamp = onGoCamp;
    this.onToast = onToast;

    this.active = true;
    this.currentRoomId = deckLedger.getState().activeRvRoom || 'rv01_cockpit';
    this.activeVisitor = null;
    this._fgMaskHideTimer = null;

    // Horizontal pan + inertial momentum state (for portrait mobile & narrow screens)
    this.panX = 0;
    this.panMin = 0;
    this.panMax = 0;
    this.dragging = false;
    this.dragMoved = false;
    this.lastClientX = 0;
    this.velocity = 0;
    this.momentumRaf = null;

    this.buildDom();
    this.bindPanEvents();
    this.renderRoomButtons();
    this.selectRoom(this.currentRoomId, { silent: true });

    this.unsubLedger = deckLedger.subscribe(() => {
      this.renderVisitingOc({ fromLedger: true });
      this.updateRoomPresenceDots();
      if (!this.modalEl.classList.contains('hidden') && this.openCloseupId) {
        this.renderCloseupContent(this.openCloseupId);
      }
    });
  }

  buildDom() {
    this.stageEl.innerHTML = `
      <div class="rv-pan-canvas" id="rv-pan-canvas">
        <video class="rv-video" id="rv-video" autoplay loop muted playsinline preload="auto"></video>
        <div class="rv-oc-layer" id="rv-oc-layer"></div>
        <img class="rv-fg-mask hidden" id="rv-fg-mask" alt="" draggable="false" />
        <div class="rv-hotspot-layer" id="rv-hotspot-layer"></div>
      </div>
      <div class="rv-landscape-layer" id="rv-landscape-layer"></div>
    `;
    this.canvasEl = this.stageEl.querySelector('#rv-pan-canvas');
    this.videoEl = this.stageEl.querySelector('#rv-video');
    this.ocLayerEl = this.stageEl.querySelector('#rv-oc-layer');
    this.fgMaskEl = this.stageEl.querySelector('#rv-fg-mask');
    this.hotspotLayerEl = this.stageEl.querySelector('#rv-hotspot-layer');
    this.landscapeLayerEl = this.stageEl.querySelector('#rv-landscape-layer');

    window.addEventListener('resize', () => this.recomputePanBounds(true));
  }

  recomputePanBounds(center = false) {
    const { w: vw, h: vhRaw } = viewportSize();
    const vh = Math.max(1, vhRaw);
    const aspect = vw / vh;
    const videoAspect = 16 / 9;

    let canvasW, canvasH;
    if (aspect >= videoAspect) {
      canvasW = vw;
      canvasH = vw / videoAspect;
    } else {
      canvasH = vh;
      canvasW = vh * videoAspect;
    }

    this.canvasEl.style.width = `${Math.ceil(canvasW)}px`;
    this.canvasEl.style.height = `${Math.ceil(canvasH)}px`;

    const overflowX = Math.max(0, canvasW - vw);
    this.panMin = -overflowX;
    this.panMax = 0;

    if (center) {
      this.panX = -overflowX * 0.5;
    } else {
      this.panX = Math.max(this.panMin, Math.min(this.panMax, this.panX));
    }
    this.applyPanTransform();
    if (this.renderedLandscape !== undefined && this.renderedLandscape !== isLandscapeRv()) {
      this.renderVisitingOc();
      if (!isLandscapeRv()) this.panToVisitingOc();
    } else {
      this.layoutLandscapeOc();
    }
  }

  applyPanTransform() {
    const vh = viewportSize().h;
    const ch = parseFloat(this.canvasEl.style.height) || vh;
    const offsetY = Math.min(0, (vh - ch) * 0.5);
    this.canvasEl.style.transform = `translate3d(${this.panX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
  }

  layoutLandscapeOc() {
    if (!this.landscapeLayerEl) return;
    const wrap = this.landscapeLayerEl.querySelector('.rv-oc-wrap:not(.is-leaving)');
    const bubble = this.landscapeLayerEl.querySelector('.rv-oc-bubble:not(.is-leaving)');
    if (!wrap || !bubble) return;

    const { w: vw, h: vhRaw } = viewportSize();
    const vh = Math.max(1, vhRaw);
    const landscape = vw > vh;
    const m = OC_PORTRAIT_METRICS[wrap.dataset.ocId] || OC_PORTRAIT_METRICS.ache;
    const frame = LANDSCAPE_RV_FRAMING[this.currentRoomId] || LANDSCAPE_RV_FRAMING.rv02_kitchen;
    // Landscape: waist-up AVG framing, head->waist = 75% of height, head at 7.5%.
    // Portrait: Galgame framing, head->waist = 70% of height, head at 6.5%.
    const span = landscape ? 0.75 : 0.70;
    const headTop = landscape ? 0.075 : 0.065;
    const spriteH = vh * span * 896 / (m.waist - m.top);
    const spriteW = spriteH * 512 / 896;
    const leftExtent = (m.center - m.left) / 512 * spriteW;
    const rightExtent = (m.right - m.center) / 512 * spriteW;
    const margin = Math.min(12, vw * 0.015);
    let center = landscape ? vw * frame.x / 100 : vw * 0.5;
    if (landscape && leftExtent + rightExtent + margin * 2 <= vw) {
      center = Math.max(leftExtent + margin, Math.min(vw - rightExtent - margin, center));
    }
    const left = center - spriteW * m.center / 512;
    const top = vh * headTop - spriteH * m.top / 896;
    wrap.style.left = left + 'px';
    wrap.style.top = top + 'px';
    wrap.style.height = spriteH + 'px';
    wrap.style.width = spriteW + 'px';

    const hud = document.getElementById('hud-dock');
    const hudH = hud ? hud.offsetHeight : 84;
    const hudTop = vh - hudH;
    const bubbleH = bubble.offsetHeight || 90;

    if (!landscape) {
      // Portrait: bubble sits below the waist / above the bottom dock, never over the face.
      const bubbleW = Math.min(260, vw - 24);
      bubble.style.width = bubbleW + 'px';
      bubble.style.left = ((vw - bubbleW) / 2) + 'px';
      const waistY = vh * (headTop + span);
      const maxTop = Math.max(12, hudTop - bubbleH - 8);
      bubble.style.top = Math.min(maxTop, Math.max(12, waistY + 10)) + 'px';
      return;
    }

    const visibleLeft = center - (m.center - m.upperLeft) / 512 * spriteW;
    const visibleRight = center + (m.upperRight - m.center) / 512 * spriteW;
    const gap = Math.max(12, vw * 0.014);
    const rightSpace = vw - visibleRight - gap - margin;
    const leftSpace = visibleLeft - gap - margin;
    const preferredRight = frame.x < 50;
    const placeRight = preferredRight
      ? (rightSpace >= 180 || rightSpace >= leftSpace)
      : !(leftSpace >= 180 || leftSpace >= rightSpace);
    const available = Math.max(100, placeRight ? rightSpace : leftSpace);
    const bubbleW = Math.min(308, available);
    bubble.style.width = bubbleW + 'px';
    bubble.style.left = (placeRight ? visibleRight + gap : visibleLeft - gap - bubbleW) + 'px';

    const maxTop = Math.max(12, hudTop - bubbleH - 12);
    // On short landscape phones, put the dialogue beside the lower torso.
    const desiredTop = vh < 500 ? vh * 0.43 : vh * frame.bubbleY / 100;
    bubble.style.top = Math.min(maxTop, Math.max(12, desiredTop)) + 'px';
  }

  bindPanEvents() {
    const onDown = (e) => {
      if (!this.active) return;
      if (e.target.closest('.rv-hotspot, .rv-oc-bubble')) return;
      // Transparent margins around a portrait sprite must still allow panning.
      if (e.target.closest('.rv-oc-wrap')) return;
      this.dragging = true;
      this.dragMoved = false;
      this.velocity = 0;
      this.lastClientX = pointerPoint(e).x;
      if (this.momentumRaf) {
        cancelAnimationFrame(this.momentumRaf);
        this.momentumRaf = null;
      }
    };

    const onMove = (e) => {
      if (!this.dragging || !this.active) return;
      const px = pointerPoint(e).x;
      const dx = px - this.lastClientX;
      this.lastClientX = px;
      if (Math.abs(dx) > 2) this.dragMoved = true;
      // Strictly clamped inside current room — never switches room on swipe!
      const next = Math.max(this.panMin, Math.min(this.panMax, this.panX + dx));
      this.velocity = dx * 0.85 + this.velocity * 0.15;
      this.panX = next;
      this.applyPanTransform();
    };

    const onUp = () => {
      if (!this.dragging) return;
      this.dragging = false;
      if (Math.abs(this.velocity) > 0.6 && this.panMin < 0) {
        const step = () => {
          this.velocity *= 0.92;
          if (Math.abs(this.velocity) < 0.35) {
            this.momentumRaf = null;
            return;
          }
          const next = this.panX + this.velocity;
          if (next <= this.panMin || next >= this.panMax) {
            this.panX = Math.max(this.panMin, Math.min(this.panMax, next));
            this.applyPanTransform();
            this.momentumRaf = null;
            return;
          }
          this.panX = next;
          this.applyPanTransform();
          this.momentumRaf = requestAnimationFrame(step);
        };
        this.momentumRaf = requestAnimationFrame(step);
      }
    };

    this.stageEl.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  renderRoomButtons() {
    this.roomBarEl.innerHTML = '';
    RV_SCENES.forEach((sc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cam-btn rv-room-btn';
      btn.dataset.roomId = sc.id;
      btn.innerHTML = `
        <span class="rv-room-num">${sc.num}</span>
        <span class="rv-room-short">${sc.short}</span>
        <span class="rv-presence-dot hidden" aria-hidden="true"></span>
      `;
      btn.addEventListener('click', () => this.selectRoom(sc.id));
      this.roomBarEl.appendChild(btn);
    });
    this.updateRoomPresenceDots();
  }

  updateRoomPresenceDots() {
    const btns = this.roomBarEl.querySelectorAll('.rv-room-btn');
    btns.forEach((btn) => {
      const rid = btn.dataset.roomId;
      const visitors = deckLedger.getOcsInRvRoom(rid);
      const dot = btn.querySelector('.rv-presence-dot');
      if (dot) {
        dot.classList.toggle('hidden', visitors.length === 0);
        if (visitors.length > 0) {
          btn.title = `${visitors.map((v) => v.name).join('、')}正在这里`;
        } else {
          btn.title = '';
        }
      }
    });
  }

  selectRoom(roomId, { silent = false } = {}) {
    const scene = RV_SCENES.find((s) => s.id === roomId) || RV_SCENES[0];
    this.currentRoomId = scene.id;
    deckLedger.setActiveRvRoom(scene.id);

    if (this.roomLabelEl) {
      this.roomLabelEl.textContent = `${scene.num} ${scene.name}`;
    }

    this.roomBarEl.querySelectorAll('.rv-room-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.roomId === scene.id);
    });

    if (this.videoEl.getAttribute('src') !== scene.video) {
      this.videoEl.src = scene.video;
      this.videoEl.load();
      this.videoEl.play().catch(() => {});
    }

    this.recomputePanBounds(true);
    this.renderHotspots(scene);
    this.renderVisitingOc({ roomChanged: true });
    this.updateRoomPresenceDots();

    // If a visiting OC is in this room on mobile, softly pan toward them
    const visitors = deckLedger.getOcsInRvRoom(scene.id);
    if (visitors.length > 0 && scene.ocSlot && this.panMin < 0) {
      const cw = parseFloat(this.canvasEl.style.width) || viewportSize().w;
      const targetX = -(scene.ocSlot.x / 100) * cw + viewportSize().w * 0.5;
      this.panX = Math.max(this.panMin, Math.min(this.panMax, targetX));
      this.applyPanTransform();
    }

    if (!silent && visitors.length > 0) {
      const v = visitors[0];
      this.onToast(`${v.name}正在${scene.short}：${v.activity}`);
    }
  }

  renderHotspots(scene) {
    this.hotspotLayerEl.innerHTML = '';
    scene.hotspots.forEach((hs, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rv-hotspot';
      btn.style.left = `${hs.x}%`;
      btn.style.top = `${hs.y}%`;
      btn.style.animationDelay = `${(idx * 2.1).toFixed(1)}s`;
      btn.setAttribute('aria-label', hs.label);
      btn.title = hs.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (hs.closeup) {
          this.openCloseup(hs.closeup);
        } else if (hs.action) {
          this.runAction(hs.action);
        }
      });
      this.hotspotLayerEl.appendChild(btn);
    });
  }

  _fadeOutVisitorNodes(state, immediate = false) {
    if (!state) return;
    const { wrap, bubble } = state;
    if (immediate) {
      wrap?.remove();
      if (bubble && bubble.parentElement !== wrap) bubble.remove();
      return;
    }
    wrap?.classList.remove('is-entering');
    wrap?.classList.add('is-leaving');
    if (bubble) {
      bubble.classList.remove('is-entering');
      bubble.classList.add('is-leaving');
    }
    window.setTimeout(() => {
      wrap?.remove();
      if (bubble && bubble.parentElement !== wrap) bubble.remove();
    }, 760);
  }

  renderVisitingOc({ roomChanged = false, fromLedger = false } = {}) {
    const scene = RV_SCENES.find((s) => s.id === this.currentRoomId);
    const visitors = deckLedger.getOcsInRvRoom(this.currentRoomId);
    const landscape = isLandscapeRv();
    const orientationChanged = this.renderedLandscape !== undefined && this.renderedLandscape !== landscape;
    this.renderedLandscape = landscape;

    const slot = scene && (scene.ocSlot || {
      x: (LANDSCAPE_RV_FRAMING[scene.id] || LANDSCAPE_RV_FRAMING.rv02_kitchen).x,
      y: 114,
      heightPct: 106,
      fgMask: null,
      tint: 'brightness(0.93) saturate(1.05) sepia(0.14)',
    });

    const nextVisitor = (scene && slot && visitors.length > 0) ? visitors[0] : null;
    const prev = this.activeVisitor;

    // Fast path: same room, same visitor, same orientation -> update bubble in place without restarting animation
    if (
      !roomChanged &&
      !orientationChanged &&
      prev &&
      nextVisitor &&
      prev.roomId === this.currentRoomId &&
      prev.ocId === nextVisitor.id &&
      prev.wrap?.isConnected
    ) {
      const actEl = prev.bubble?.querySelector('.rv-oc-bubble-act');
      const txtEl = prev.bubble?.querySelector('.rv-oc-bubble-text');
      if (actEl && actEl.textContent !== nextVisitor.activity) actEl.textContent = nextVisitor.activity;
      if (txtEl && txtEl.textContent !== nextVisitor.bubble) txtEl.textContent = nextVisitor.bubble;
      this.layoutLandscapeOc();
      return;
    }

    // Clear or smoothly fade out previous visitor
    if (roomChanged || orientationChanged) {
      this.ocLayerEl.innerHTML = '';
      this.landscapeLayerEl.querySelectorAll('.rv-oc-wrap, .rv-oc-bubble').forEach((el) => el.remove());
      this.activeVisitor = null;
    } else if (prev) {
      this._fadeOutVisitorNodes(prev, false);
      this.activeVisitor = null;

      // Gentle status toast when a visitor leaves the current room during a ledger shift
      if (fromLedger && this.stageEl && !this.stageEl.closest('.hidden') && deckLedger.getState().activeCard === 'rv') {
        const dest = deckLedger.getState().npcLocations?.[prev.ocId];
        const prevName = OC_NAMES[prev.ocId] || prev.ocId;
        if (dest && dest.card === 'camp') {
          this.onToast(`${prevName}出门去营地了`);
        } else if (dest && dest.card === 'rv' && dest.roomOrZone !== this.currentRoomId) {
          const destScene = RV_SCENES.find((s) => s.id === dest.roomOrZone);
          this.onToast(`${prevName}去了${destScene ? destScene.short : '别的舱室'}`);
        }
      }
    }

    if (this._fgMaskHideTimer) {
      window.clearTimeout(this._fgMaskHideTimer);
      this._fgMaskHideTimer = null;
    }

    if (!nextVisitor) {
      if (roomChanged || orientationChanged || !prev) {
        this.fgMaskEl.classList.add('hidden');
        this.fgMaskEl.removeAttribute('src');
      } else {
        this._fgMaskHideTimer = window.setTimeout(() => {
          if (!this.activeVisitor) {
            this.fgMaskEl.classList.add('hidden');
            this.fgMaskEl.removeAttribute('src');
          }
        }, 760);
      }
      return;
    }

    const visitor = nextVisitor;
    const profile = OC_PROFILES[visitor.id];
    const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const useAnimated = !prefersReduced && Boolean(profile.idleAnim);

    // Framed Galgame / AVG overlay portraits are not occluded by foreground masks.
    if (false && slot.fgMask && !landscape) {
      if (this.fgMaskEl.getAttribute('src') !== slot.fgMask) {
        this.fgMaskEl.src = slot.fgMask;
      }
      this.fgMaskEl.classList.remove('hidden');
    } else {
      this.fgMaskEl.classList.add('hidden');
    }

    const wrap = document.createElement('div');
    wrap.className = 'rv-oc-wrap';
    wrap.dataset.ocId = visitor.id;
    wrap.style.left = `${slot.x}%`;
    wrap.style.top = `${slot.y}%`;
    wrap.style.height = `${slot.heightPct}%`;

    const img = document.createElement('img');
    img.className = useAnimated ? 'rv-oc-sprite is-animated' : 'rv-oc-sprite';
    img.src = useAnimated ? profile.idleAnim : profile.sprite;
    img.alt = profile.name;
    img.draggable = false;
    img.onerror = () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = '1';
      img.classList.remove('is-animated');
      img.src = profile.sprite;
    };
    img.style.filter = `${slot.tint} drop-shadow(0 10px 18px rgba(10, 6, 3, 0.55))`;

    const bubble = document.createElement('div');
    const isHighSlot = slot.y - slot.heightPct < 18;
    bubble.className = isHighSlot ? 'rv-oc-bubble is-high-slot' : 'rv-oc-bubble';
    bubble.innerHTML = `
      <div class="rv-oc-bubble-head">
        <span>${profile.name}</span>
        <span class="rv-oc-bubble-act">${visitor.activity}</span>
      </div>
      <div class="rv-oc-bubble-text">${visitor.bubble}</div>
    `;

    wrap.appendChild(img);
    // Both portrait (70% Galgame) and landscape (75% waist-up) use the framed overlay layer.
    wrap.classList.add('is-landscape');
    wrap.classList.toggle('is-portrait-gal', !landscape);
    bubble.className = 'rv-oc-bubble is-landscape' + (landscape ? '' : ' is-portrait-gal');

    const shouldFadeIn = !orientationChanged;
    if (shouldFadeIn) {
      wrap.classList.add('is-entering');
      bubble.classList.add('is-entering');
    }

    const openChat = (e) => {
      e.stopPropagation();
      if (this.dragMoved) return;
      this.onSelectOc(visitor.id);
    };
    wrap.addEventListener('click', openChat);
    bubble.addEventListener('click', openChat);

    this.landscapeLayerEl.appendChild(wrap);
    this.landscapeLayerEl.appendChild(bubble);
    this.layoutLandscapeOc();

    this.activeVisitor = {
      roomId: this.currentRoomId,
      ocId: visitor.id,
      wrap,
      bubble,
    };

    if (shouldFadeIn) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          wrap.classList.remove('is-entering');
          bubble.classList.remove('is-entering');
        });
      });
    }

    if (fromLedger && (!prev || prev.ocId !== visitor.id) && deckLedger.getState().activeCard === 'rv') {
      this.onToast(`${profile.name}来到${scene.short}`);
    }
  }

  runAction(action) {
    if (action === 'goCamp') {
      this.onGoCamp();
    } else if (action === 'sipMug') {
      this.onToast('抿了一口暖热饮，窗外雨滴正打在挡风玻璃上');
    } else if (action === 'hugPlush') {
      deckLedger.petCatByPlayer();
      this.onToast('顺手捏了捏床头毛绒熊，旁边的橘猫翻了个身');
    } else if (action === 'listenSkylight') {
      this.onToast('雨点轻轻敲着天窗玻璃，绿萝叶子沾着水汽');
    } else if (action === 'wipeMirror') {
      this.onToast('抹开一层热雾，镜子里透出琥珀色壁灯光');
    } else if (action === 'relaxLounge') {
      this.onToast('窝进卡座毛毯里看松林夜雨，舒服得不想动');
    }
  }

  openCloseup(id) {
    this.openCloseupId = id;
    this.renderCloseupContent(id);
    this.modalEl.classList.remove('hidden');
  }

  closeCloseup() {
    this.openCloseupId = null;
    this.modalEl.classList.add('hidden');
  }

  renderCloseupContent(id) {
    const st = deckLedger.getState();
    const res = st.resources;
    const titleEl = this.modalEl.querySelector('#closeup-title');
    const bodyEl = this.modalEl.querySelector('#closeup-body');

    if (id === 'kitchen') {
      titleEl.textContent = '小厨房 · 自热料理台';
      bodyEl.innerHTML = `
        <div class="cu-stat-row">
          <span>当前自热餐盒库存</span>
          <strong class="cu-accent">${res.food} 份</strong>
        </div>
        <p class="cu-desc">营地里的朋友溜进车里串门时，嘴馋会顺手炫掉小厨房的自热锅，库存与共享账本实时同步。</p>
        <div class="cu-actions">
          <button type="button" class="cu-btn is-primary" id="cu-heat-meal" ${res.food <= 0 ? 'disabled' : ''}>热一盒番茄牛腩 (-1)</button>
          <button type="button" class="cu-btn" id="cu-restock-meal">无人机补货 (+3)</button>
        </div>
      `;
      bodyEl.querySelector('#cu-heat-meal')?.addEventListener('click', () => {
        deckLedger.consumeFoodByPlayer('番茄牛腩自热锅');
        this.onToast('自热锅开始冒热气，满车都是番茄牛腩香');
      });
      bodyEl.querySelector('#cu-restock-meal')?.addEventListener('click', () => {
        deckLedger.restockFood(3);
        this.onToast('蜂鸟-04 刚往收纳仓补了 3 盒自热餐');
      });
    } else if (id === 'cat') {
      titleEl.textContent = '暖光卧室 · 熟睡橘猫';
      bodyEl.innerHTML = `
        <div class="cu-stat-row">
          <span>橘猫心情值</span>
          <strong class="cu-accent">${res.catMood}%</strong>
        </div>
        <p class="cu-desc">这只橘猫白天在营地火炉边打盹，下雨就钻回房车粗针织毛毯里当暖手宝。</p>
        <div class="cu-actions">
          <button type="button" class="cu-btn is-primary" id="cu-pet-cat">轻轻挠下巴 (+4%)</button>
        </div>
      `;
      bodyEl.querySelector('#cu-pet-cat')?.addEventListener('click', () => {
        deckLedger.petCatByPlayer();
        this.onToast('橘猫发出拖拉机一样的呼噜声');
      });
    } else if (id === 'coffee') {
      titleEl.textContent = '双屏工位 · 黄铜咖啡机';
      bodyEl.innerHTML = `
        <div class="cu-stat-row">
          <span>剩余咖啡豆 / 胶囊</span>
          <strong class="cu-accent">${res.coffee} 杯</strong>
        </div>
        <p class="cu-desc">中深烘坚果焦糖风味，老周和阿澈串门时常来这里蹭一杯。</p>
        <div class="cu-actions">
          <button type="button" class="cu-btn is-primary" id="cu-brew-coffee" ${res.coffee <= 0 ? 'disabled' : ''}>萃取一杯焦糖拿铁 (-1)</button>
        </div>
      `;
      bodyEl.querySelector('#cu-brew-coffee')?.addEventListener('click', () => {
        deckLedger.brewCoffeeByPlayer();
        this.onToast('黄铜喷头萃出绵密油脂，拿铁好了');
      });
    } else if (id === 'radio') {
      const stations = ['FM 94.7 雨夜松林', 'FM 102.3 海岸灯火', 'FM 88.5 深夜黑胶'];
      titleEl.textContent = '中控电台 · 跨卡频道';
      bodyEl.innerHTML = `
        <div class="cu-stat-row">
          <span>当前频道</span>
          <strong class="cu-accent">${res.radioStation}</strong>
        </div>
        <p class="cu-desc">在房车里调好的电台频道会写入共享账本，下车到营地和林汐聊天时她会记得。</p>
        <div class="cu-actions">
          ${stations
            .map(
              (s) =>
                `<button type="button" class="cu-btn ${s === res.radioStation ? 'is-primary' : ''}" data-station="${s}">${s}</button>`
            )
            .join('')}
        </div>
      `;
      bodyEl.querySelectorAll('[data-station]').forEach((b) => {
        b.addEventListener('click', () => {
          deckLedger.setRadioStation(b.dataset.station);
          this.onToast(`电台已切到 ${b.dataset.station}`);
        });
      });
    } else if (id === 'ledger') {
      const rvList = deckLedger.getOcsInCard('rv');
      const campList = deckLedger.getOcsInCard('camp');
      titleEl.textContent = 'DOKI DECK · 跨卡共享账本';
      bodyEl.innerHTML = `
        <div class="cu-stat-row">
          <span>房车内串门 (${rvList.length})</span>
          <strong>${rvList.map((o) => o.name).join('、') || '暂无'}</strong>
        </div>
        <div class="cu-stat-row">
          <span>雨夜营地 (${campList.length})</span>
          <strong>${campList.map((o) => o.name).join('、') || '暂无'}</strong>
        </div>
        <div class="cu-stat-row">
          <span>物资状态</span>
          <strong>餐盒 ${res.food} · 咖啡 ${res.coffee} · 猫 ${res.catMood}%</strong>
        </div>
        <div class="cu-events">
          ${st.recentEvents.slice(0, 5).map((e) => `<div class="cu-event-item">• ${e.text}</div>`).join('')}
        </div>
      `;
    }
  }

  pause() {
    this.active = false;
    this.videoEl.pause();
    this.closeCloseup();
  }

  panToVisitingOc() {
    const scene = RV_SCENES.find((s) => s.id === this.currentRoomId);
    const visitors = deckLedger.getOcsInRvRoom(this.currentRoomId);
    if (visitors.length > 0 && scene && scene.ocSlot && this.panMin < 0) {
      const cw = parseFloat(this.canvasEl.style.width) || viewportSize().w;
      const targetX = -(scene.ocSlot.x / 100) * cw + viewportSize().w * 0.5;
      this.panX = Math.max(this.panMin, Math.min(this.panMax, targetX));
      this.applyPanTransform();
    }
  }

  resume() {
    this.active = true;
    this.recomputePanBounds(false);
    this.renderVisitingOc();
    this.panToVisitingOc();
    this.updateRoomPresenceDots();
    this.videoEl.play().catch(() => {});
  }
}
