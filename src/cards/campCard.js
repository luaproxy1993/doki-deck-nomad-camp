// Card 2: Rainy Night Fancy Camp (Three.js 3D Lazy-Loaded & Cached)
import * as THREE from 'three';
import { buildCampScene, CAMERA_VANTAGES } from './campScene.js';
import { OcSystem } from './ocSystemDeck.js';
import { deckLedger } from '../deck/deckLedger.js';
import { viewportSize, pointerPoint, localElementPoint } from '../deck/viewport.js';
import { ICONS } from '../icons.js';

export class CampCardController {
  constructor({ wrapEl, bubbleLayerEl, camBarEl, vantageLabelEl, loaderEl, loaderTextEl, onSelectOc, onEnterRv, onToast }) {
    this.wrapEl = wrapEl;
    this.bubbleLayerEl = bubbleLayerEl;
    this.camBarEl = camBarEl;
    this.vantageLabelEl = vantageLabelEl;
    this.loaderEl = loaderEl;
    this.loaderTextEl = loaderTextEl;
    this.onSelectOc = onSelectOc;
    this.onEnterRv = onEnterRv;
    this.onToast = onToast;

    this.mounted = false;
    this.active = false;
    this.rafId = null;

    this.currentVantageIdx = 0;
    this.focusedOcId = 'zhou';
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;
    this.velYaw = 0;
    this.velPitch = 0;

    this.camPosCur = new THREE.Vector3(...CAMERA_VANTAGES[0].pos);
    this.camTargetCur = new THREE.Vector3(...CAMERA_VANTAGES[0].target);
    this.camPosGoal = new THREE.Vector3(...CAMERA_VANTAGES[0].pos);
    this.camTargetGoal = new THREE.Vector3(...CAMERA_VANTAGES[0].target);
  }

  mount() {
    if (this.mounted) return;
    this.mounted = true;

    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 768;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    { const vs = viewportSize(); this.renderer.setSize(vs.w, vs.h); }
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.touchAction = 'none';
    this.wrapEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.BASE_FOV = 39;
    this.camera = new THREE.PerspectiveCamera(this.BASE_FOV, viewportSize().w / Math.max(1, viewportSize().h), 0.1, 150);
    this.updateCameraProjection();
    window.addEventListener('resize', () => this.updateCameraProjection());

    window.__CAMP_READY__ = false;
    if (this.loaderEl) this.loaderEl.classList.remove('hidden');

    this.camp = buildCampScene(this.scene, {
      isMobile,
      onProgress: (info) => {
        window.__CAMP_LOAD_STATS__ = info;
        if (this.loaderTextEl) {
          this.loaderTextEl.textContent = info.done
            ? `营地已就绪 ${info.loaded}/${info.total}`
            : `正在搭建营地 ${info.loaded}/${info.total}…`;
        }
        if (info.done && this.loaderEl) {
          setTimeout(() => this.loaderEl.classList.add('hidden'), 320);
        }
      },
    });
    this.camp.ready.then((summary) => {
      window.__CAMP_READY__ = true;
      window.__CAMP_LOAD_STATS__ = summary;
      if (this.loaderEl) this.loaderEl.classList.add('hidden');
    });

    this.ocSystem = new OcSystem(
      this.scene,
      this.camera,
      this.bubbleLayerEl,
      this.camp.catWorldPos,
      (ocId) => this.onSelectOc(ocId)
    );
    this.ocSystem.syncConservedOcs(deckLedger.getState().npcLocations, { immediate: true });

    this.unsubLedger = deckLedger.subscribe((state) => {
      if (this.ocSystem) {
        this.ocSystem.syncConservedOcs(state.npcLocations);
      }
    });

    this.renderCameraBar();
    this.bindInput();
    this.clock = new THREE.Clock();
  }

  updateCameraProjection() {
    if (!this.camera || !this.renderer) return;
    const vs = viewportSize();
    const w = vs.w;
    const h = Math.max(1, vs.h);
    const aspect = w / h;
    if (aspect < 1.0) {
      const targetH = 1.12;
      const baseRad = THREE.MathUtils.degToRad(this.BASE_FOV);
      const wideRad = 2 * Math.atan(Math.tan(baseRad / 2) * (targetH / Math.max(0.45, aspect)));
      this.camera.fov = Math.min(68, THREE.MathUtils.radToDeg(wideRad));
    } else {
      this.camera.fov = this.BASE_FOV;
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  renderCameraBar() {
    this.camBarEl.innerHTML = '';
    CAMERA_VANTAGES.forEach((v, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cam-btn' + (idx === this.currentVantageIdx ? ' is-active' : '');
      btn.dataset.vantageIdx = String(idx);
      btn.innerHTML = `${ICONS[v.ico || v.icon] || ''}<span>${v.short || v.label || v.name || ''}</span>`;
      btn.addEventListener('click', () => this.selectVantage(idx));
      this.camBarEl.appendChild(btn);
    });
  }

  selectVantage(idx) {
    this.currentVantageIdx = idx;
    const v = CAMERA_VANTAGES[idx];
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.velYaw = 0;
    this.velPitch = 0;
    if (this.vantageLabelEl) {
      this.vantageLabelEl.textContent = v.label || v.name || '全景';
    }
    this.camBarEl.querySelectorAll('.cam-btn').forEach((b, i) => {
      b.classList.toggle('is-active', i === idx);
    });
  }

  getCurrentVantageId() {
    const v = CAMERA_VANTAGES[this.currentVantageIdx];
    return v ? v.id : 'overview';
  }

  selectVantageById(vantageId) {
    const idx = CAMERA_VANTAGES.findIndex((v) => v.id === vantageId);
    if (idx >= 0) {
      this.selectVantage(idx);
    }
  }

  focusOc(ocId) {
    if (!ocId) return;
    this.focusedOcId = ocId;
    if (this.ocSystem) {
      this.ocSystem.setFocused(ocId);
    }
    this.selectVantageById('follow');
  }

  toggleGather() {
    if (!this.ocSystem) return false;
    const next = !this.ocSystem.gathered;
    this.ocSystem.setGatherMode(next);
    return next;
  }

  bindInput() {
    const dom = this.renderer.domElement;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    dom.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      this.isDragging = true;
      this.dragMoved = false;
      const p0 = pointerPoint(e);
      this.lastX = p0.x;
      this.lastY = p0.y;
      this.velYaw = 0;
      this.velPitch = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || !this.active) return;
      const p1 = pointerPoint(e);
      const dx = p1.x - this.lastX;
      const dy = p1.y - this.lastY;
      this.lastX = p1.x;
      this.lastY = p1.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.dragMoved = true;

      const yawDelta = -dx * 0.0046;
      const pitchDelta = dy * 0.0028;
      this.targetOrbitYaw = THREE.MathUtils.clamp(this.targetOrbitYaw + yawDelta, -0.78, 0.78);
      this.targetOrbitPitch = THREE.MathUtils.clamp(this.targetOrbitPitch + pitchDelta, -0.22, 0.24);
      this.velYaw = yawDelta * 0.65;
      this.velPitch = pitchDelta * 0.65;
    });

    const onEnd = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.dragMoved && this.active && e.clientX != null) {
        const lp = localElementPoint(dom, e.clientX, e.clientY);
        pointer.x = lp.x * 2 - 1;
        pointer.y = -(lp.y * 2 - 1);
        raycaster.setFromCamera(pointer, this.camera);

        // 1. Check active (entity-conserved!) OCs & cat
        const activeMeshes = this.ocSystem.getActivePickMeshes();
        const ocHits = raycaster.intersectObjects(activeMeshes, false);
        if (ocHits.length > 0) {
          const ocId = ocHits[0].object.userData.ocId;
          if (ocId === 'cat') {
            this.ocSystem.triggerCatPurr();
          } else if (ocId) {
            this.focusedOcId = ocId;
            this.ocSystem.setFocused(ocId);
            this.onSelectOc(ocId);
          }
          return;
        }

        // 2. Check parked NOMAD-09 RV on the left lawn -> click to enter Card 1!
        if (this.camp.rvPickMeshes && this.camp.rvPickMeshes.length > 0) {
          const rvHits = raycaster.intersectObjects(this.camp.rvPickMeshes, false);
          if (rvHits.length > 0) {
            this.onEnterRv();
          }
        }
      }
    };

    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  animate = () => {
    if (!this.active) {
      this.rafId = null;
      return;
    }
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (!this.isDragging) {
      this.targetOrbitYaw = THREE.MathUtils.clamp(this.targetOrbitYaw + this.velYaw, -0.78, 0.78);
      this.targetOrbitPitch = THREE.MathUtils.clamp(this.targetOrbitPitch + this.velPitch, -0.22, 0.24);
      this.velYaw *= 0.90;
      this.velPitch *= 0.90;
    }
    this.orbitYaw = THREE.MathUtils.lerp(this.orbitYaw, this.targetOrbitYaw, 0.14);
    this.orbitPitch = THREE.MathUtils.lerp(this.orbitPitch, this.targetOrbitPitch, 0.14);

    const v = CAMERA_VANTAGES[this.currentVantageIdx];
    if (v.id === 'follow' || v.follow) {
      const present = this.ocSystem.getPresentOcIds();
      if (!present.includes(this.focusedOcId) && present.length > 0) {
        this.focusedOcId = present[0];
      }
      const p = this.ocSystem.getOcWorldPos(this.focusedOcId);
      // Low eye-level medium shot so 2D anime billboards blend naturally
      this.camTargetGoal.set(p.x, p.y + 1.12, p.z);
      const dist = 5.4;
      const baseAngle = 0.22 + this.orbitYaw;
      this.camPosGoal.set(
        p.x + Math.sin(baseAngle) * dist,
        Math.max(1.38, p.y + 1.48 + this.orbitPitch * 2.2),
        p.z + Math.cos(baseAngle) * dist
      );
    } else {
      const basePos = new THREE.Vector3(...v.pos);
      const baseTgt = new THREE.Vector3(...v.target);
      const offset = basePos.clone().sub(baseTgt);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.orbitYaw);
      offset.y = THREE.MathUtils.clamp(offset.y + this.orbitPitch * 4.5, 0.95, 9.5);
      this.camPosGoal.copy(baseTgt).add(offset);
      this.camTargetGoal.copy(baseTgt);
    }

    this.camPosCur.lerp(this.camPosGoal, Math.min(1, dt * 4.2));
    this.camTargetCur.lerp(this.camTargetGoal, Math.min(1, dt * 4.5));
    this.camera.position.copy(this.camPosCur);
    this.camera.lookAt(this.camTargetCur);

    this.camp.update(dt, elapsed);
    this.ocSystem.update(dt, elapsed);
    this.renderer.render(this.scene, this.camera);
  };

  resume() {
    if (!this.mounted) this.mount();
    this.active = true;
    this.ocSystem.syncConservedOcs(deckLedger.getState().npcLocations);
    this.updateCameraProjection();
    this.clock.getDelta();
    if (!this.rafId) {
      this.rafId = requestAnimationFrame(this.animate);
    }
  }

  pause() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getPresentOcIds() {
    return this.ocSystem ? this.ocSystem.getPresentOcIds() : [];
  }
}
