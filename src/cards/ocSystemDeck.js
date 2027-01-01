import * as THREE from 'three';
import { OC_PROFILES, GROUP_BANTERS, SOLO_MUTTERS } from './dialogueData.js';
import { getCampGroundY } from './campScene.js';
import { viewportSize } from '../deck/viewport.js';

export const WAYPOINTS = [
  { id: 'fire_left', label: '火炉左', x: -1.65, z: 1.55, zone: 'fire' },
  { id: 'fire_right', label: '火炉右', x: 1.35, z: 1.55, zone: 'fire' },
  { id: 'tipi_front', label: '尖顶帐前', x: 1.05, z: 0.15, zone: 'tipi' },
  { id: 'bar_lounge', label: '咖啡吧台', x: 2.55, z: -0.15, zone: 'tipi' },
  { id: 'left_bistro', label: '露台茶座', x: -3.15, z: 0.35, zone: 'fire' },
  { id: 'deck_steps', label: '草坪步道', x: -0.15, z: 3.35, zone: 'fire' },
  { id: 'safari_deck', label: '狩猎帐露台', x: 6.15, z: 0.65, zone: 'safari' },
  { id: 'safari_path', label: '石板小径', x: 3.85, z: 2.35, zone: 'safari' },
  { id: 'rv_lawn', label: '林间草坪', x: -5.35, z: 1.15, zone: 'trail' },
];

const INITIAL_WP = {
  zhou: 'bar_lounge',
  linxi: 'fire_left',
  ache: 'safari_deck',
  xiaoman: 'tipi_front',
};

const SHEET_COLS = 5;
const SHEET_ROWS = 4;
const SHEET_FRAMES = SHEET_COLS * SHEET_ROWS;
const SHEET_FPS = 5;
const OC_FADE_SPEED = 1.25; // ~0.8s full fade-in / fade-out

export class OcSystem {
  constructor(scene, camera, bubbleLayer, catWorldPos, onSelectOc) {
    this.scene = scene;
    this.camera = camera;
    this.bubbleLayer = bubbleLayer;
    this.onSelectOc = onSelectOc;
    this.loader = new THREE.TextureLoader();

    this.ocs = [];
    this.ocMap = {};
    this.pickMeshes = [];
    this.gathered = false;

    // Active speech bubbles: Map<ocId, { el, textEl, timer, priority }>
    this.bubbles = new Map();
    this.banterQueue = [];
    this.banterTimer = 0.25; // Kick off first natural banter immediately!
    this.usedBanters = new Set();

    // Xiao Man's subtle warm-white 35mm shutter micro-flash
    this.shutterLight = new THREE.PointLight(0xfff1d6, 0, 5.5, 2.0);
    scene.add(this.shutterLight);
    this.shutterTimer = 0;

    this.buildOcs();
    this.buildCat(catWorldPos);
  }

  buildOcs() {
    const order = ['zhou', 'linxi', 'ache', 'xiaoman'];
    order.forEach((id, idx) => {
      const profile = OC_PROFILES[id];
      const wp = WAYPOINTS.find((w) => w.id === INITIAL_WP[id]) || WAYPOINTS[idx];

      const h = profile.height;
      const w = h * (512 / 768);
      const geo = new THREE.PlaneGeometry(w, h);
      geo.translate(0, h * 0.5, 0); // Pivot exactly at feet!
      const useSheet = Boolean(profile.sheet);
      const tex = this.loader.load(useSheet ? profile.sheet : profile.sprite, (loadedTex) => {
        const img = loadedTex.image;
        if (img && img.width && img.height) {
          const cellW = useSheet ? img.width / SHEET_COLS : img.width;
          const cellH = useSheet ? img.height / SHEET_ROWS : img.height;
          const aspect = cellW / cellH;
          const baseAspect = 512 / 768;
          const sx = aspect / baseAspect;
          body.scale.x = sx;
          shadowMesh.scale.x = sx;
        }
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.generateMipmaps = !useSheet;
      tex.minFilter = useSheet ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      if (useSheet) {
        tex.repeat.set(1 / SHEET_COLS, 1 / SHEET_ROWS);
        tex.offset.set(0, (SHEET_ROWS - 1) / SHEET_ROWS);
      }

      // Solid HD-2D billboard material (no ghostly wash, no green/magenta fringe)
      const mat = new THREE.MeshLambertMaterial({
        map: tex,
        alphaTest: 0.5,
        transparent: false,
        depthWrite: true,
        depthTest: true,
        side: THREE.FrontSide,
        emissive: new THREE.Color(0xa6896b),
        emissiveMap: tex,
        emissiveIntensity: 0.66,
      });

      const root = new THREE.Group();
      root.position.set(wp.x, getCampGroundY(wp.x, wp.z), wp.z);

      const animPivot = new THREE.Group();
      root.add(animPivot);

      const body = new THREE.Mesh(geo, mat);
      body.castShadow = false;
      body.receiveShadow = true;
      body.userData = { ocId: id, noAO: true };
      animPivot.add(body);
      this.pickMeshes.push(body);

      // Independent invisible alphaTest ground shadow caster
      const shadowMat = new THREE.MeshBasicMaterial({
        map: tex,
        alphaTest: 0.5,
        colorWrite: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const shadowMesh = new THREE.Mesh(geo, shadowMat);
      shadowMesh.position.z = -0.08;
      shadowMesh.castShadow = true;
      animPivot.add(shadowMesh);

      // Subtle warm ground contact disc under boots
      const contactDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 16),
        new THREE.MeshBasicMaterial({
          color: 0x090705,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      contactDisc.rotation.x = -Math.PI / 2;
      contactDisc.position.y = 0.015;
      root.add(contactDisc);

      // Selection indicator ring (hard-edge square bracket on ground when focused)
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.36, 0.42, 4),
        new THREE.MeshBasicMaterial({
          color: 0xc84b28,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = Math.PI / 4;
      ring.position.y = 0.025;
      ring.visible = false;
      root.add(ring);

      this.scene.add(root);

      const oc = {
        id,
        profile,
        presentInCamp: true,
        root,
        animPivot,
        body,
        mat,
        shadowMesh,
        contactDisc,
        tex,
        ring,
        useSheet,
        animTime: idx * 0.95,
        frameIdx: 0,
        currentOpacity: 1,
        targetOpacity: 1,
        pendingTeleportWp: null,
        height: h,
        wpId: wp.id,
        targetWp: null,
        path: [],
        state: 'idle', // 'idle' | 'walk'
        idleTimer: 4.5 + idx * 2.7,
        walkPhase: idx * 1.4,
        facing: idx % 2 === 0 ? 1 : -1,
        actionTimer: 2.0 + idx * 1.8,
        actionDur: 0,
        actionType: null,
        pausedForChat: false,
      };
      this.applyFacing(oc);
      this.ocs.push(oc);
      this.ocMap[id] = oc;
    });
  }

  buildCat(catWorldPos) {
    const tex = this.loader.load('./assets/oc/cat.png', (loadedTex) => {
      const img = loadedTex.image;
      if (img && img.width && img.height && this.catMesh) {
        const baseAspect = 0.68 / 0.5;
        this.catMesh.scale.x = (img.width / img.height) / baseAspect;
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    const h = 0.42;
    const w = h * (602 / 384);
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h * 0.48, 0);

    const mat = new THREE.MeshLambertMaterial({
      map: tex,
      alphaTest: 0.5,
      transparent: false,
      emissive: new THREE.Color(0x9a7550),
      emissiveMap: tex,
      emissiveIntensity: 0.62,
    });

    const catRoot = new THREE.Group();
    catRoot.position.copy(catWorldPos);

    const catMesh = new THREE.Mesh(geo, mat);
    catMesh.userData = { ocId: 'cat', noAO: true };
    catRoot.add(catMesh);
    this.pickMeshes.push(catMesh);

    const catShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 14),
      new THREE.MeshBasicMaterial({ color: 0x090705, transparent: true, opacity: 0.42, depthWrite: false })
    );
    catShadow.rotation.x = -Math.PI / 2;
    catShadow.position.y = 0.012;
    catRoot.add(catShadow);

    this.scene.add(catRoot);
    this.cat = { root: catRoot, mesh: catMesh, height: h };
  }

  applySpriteUV(oc) {
    if (oc.useSheet) {
      const col = oc.frameIdx % SHEET_COLS;
      const row = Math.floor(oc.frameIdx / SHEET_COLS);
      oc.tex.repeat.y = 1 / SHEET_ROWS;
      oc.tex.offset.y = (SHEET_ROWS - 1 - row) / SHEET_ROWS;
      if (oc.facing >= 0) {
        oc.tex.repeat.x = 1 / SHEET_COLS;
        oc.tex.offset.x = col / SHEET_COLS;
      } else {
        oc.tex.repeat.x = -1 / SHEET_COLS;
        oc.tex.offset.x = (col + 1) / SHEET_COLS;
      }
    } else if (oc.facing >= 0) {
      oc.tex.repeat.x = 1;
      oc.tex.offset.x = 0;
    } else {
      oc.tex.repeat.x = -1;
      oc.tex.offset.x = 1;
    }
  }

  applyFacing(oc) {
    this.applySpriteUV(oc);
  }

  applyOcOpacity(oc) {
    const op = Math.max(0, Math.min(1, oc.currentOpacity));
    if (op <= 0.004) {
      oc.root.visible = false;
      oc.shadowMesh.visible = false;
      oc.contactDisc.material.opacity = 0;
      return;
    }
    oc.root.visible = true;
    if (op >= 0.996) {
      if (oc.mat.transparent) {
        oc.mat.transparent = false;
        oc.mat.depthWrite = true;
        oc.mat.alphaTest = 0.5;
        oc.mat.needsUpdate = true;
      }
      oc.mat.opacity = 1;
      oc.shadowMesh.visible = true;
    } else {
      if (!oc.mat.transparent) {
        oc.mat.transparent = true;
        oc.mat.depthWrite = false;
        oc.mat.alphaTest = 0.02;
        oc.mat.needsUpdate = true;
      }
      oc.mat.opacity = op;
      oc.shadowMesh.visible = op > 0.35;
    }
    oc.contactDisc.material.opacity = 0.42 * op;
    oc.ring.material.opacity = 0.9 * op;
  }

  setFocused(ocId) {
    for (const oc of this.ocs) {
      if (!oc.presentInCamp) continue;
      oc.ring.visible = oc.id === ocId;
    }
  }

  getOcWorldPos(ocId) {
    const oc = this.ocMap[ocId];
    return oc ? oc.root.position.clone() : new THREE.Vector3();
  }

  getOcLocationLabel(ocId) {
    const oc = this.ocMap[ocId];
    if (!oc) return '';
    const wp = WAYPOINTS.find((w) => w.id === oc.wpId);
    return oc.state === 'walk' ? '走动中' : wp ? wp.label : '营地';
  }

  syncConservedOcs(npcLocations, { immediate = false } = {}) {
    this.ocs.forEach((oc) => {
      const loc = npcLocations && npcLocations[oc.id];
      const isHere = !loc || loc.card === 'camp';
      const changed = oc.presentInCamp !== isHere;
      const targetWp = loc && loc.roomOrZone ? WAYPOINTS.find((w) => w.id === loc.roomOrZone) : null;
      oc.presentInCamp = isHere;

      if (immediate) {
        oc.pendingTeleportWp = null;
        if (isHere && targetWp) {
          oc.root.position.set(targetWp.x, getCampGroundY(targetWp.x, targetWp.z), targetWp.z);
          oc.wpId = targetWp.id;
          oc.targetWp = null;
          oc.path = [];
          oc.state = 'idle';
        }
        oc.currentOpacity = isHere ? 1 : 0;
        oc.targetOpacity = isHere ? 1 : 0;
        if (!isHere) {
          this.removeBubble(oc.id);
          oc.ring.visible = false;
        }
        this.applyOcOpacity(oc);
        return;
      }

      if (!isHere) {
        oc.pendingTeleportWp = null;
        oc.targetOpacity = 0;
        this.removeBubble(oc.id);
        oc.ring.visible = false;
      } else if (changed) {
        oc.pendingTeleportWp = null;
        if (targetWp) {
          oc.root.position.set(targetWp.x, getCampGroundY(targetWp.x, targetWp.z), targetWp.z);
          oc.wpId = targetWp.id;
          oc.targetWp = null;
          oc.path = [];
          oc.state = 'idle';
          oc.idleTimer = 4 + Math.random() * 4;
        }
        if (oc.currentOpacity <= 0.01) oc.currentOpacity = 0;
        oc.targetOpacity = 1;
        this.applyOcOpacity(oc);
      } else if (targetWp && targetWp.id !== oc.wpId && oc.state !== 'walk') {
        this.removeBubble(oc.id);
        oc.pendingTeleportWp = targetWp;
        oc.targetOpacity = 0;
      } else {
        oc.targetOpacity = 1;
      }
    });
    this.banterQueue = this.banterQueue.filter((item) => {
      const o = this.ocMap[item.who];
      return o && o.presentInCamp;
    });
  }

  getActivePickMeshes() {
    return this.pickMeshes.filter((m) => {
      const id = m.userData && m.userData.ocId;
      if (!id || id === 'cat') return true;
      return Boolean(this.ocMap[id] && this.ocMap[id].presentInCamp);
    });
  }

  getPresentOcIds() {
    return this.ocs.filter((o) => o.presentInCamp).map((o) => o.id);
  }

  // Gather present OCs around the campfire or let them wander freely
  setGatherMode(gather) {
    this.gathered = gather;
    const fireSpots = ['fire_left', 'fire_right', 'tipi_front', 'deck_steps'];
    const spread = ['bar_lounge', 'left_bistro', 'safari_deck', 'rv_lawn'];
    const present = this.ocs.filter((o) => o.presentInCamp);
    present.forEach((oc, i) => {
      const pool = gather ? fireSpots : spread;
      this.assignWalk(oc, WAYPOINTS.find((w) => w.id === pool[i % pool.length]));
    });
  }

  assignWalk(oc, destWp) {
    if (!destWp || destWp.id === oc.wpId) return;
    oc.targetWp = destWp;
    oc.state = 'walk';
    // Build obstacle-safe 2-segment path if direct line passes through campfire (0, 0)
    const start = new THREE.Vector3(oc.root.position.x, 0, oc.root.position.z);
    const end = new THREE.Vector3(destWp.x, 0, destWp.z);
    const fireCenter = new THREE.Vector3(-0.2, 0, 1.15);
    const seg = new THREE.Vector3().subVectors(end, start);
    const lenSq = seg.lengthSq();
    const path = [];
    if (lenSq > 0.01) {
      const toFire = new THREE.Vector3().subVectors(fireCenter, start);
      const t = Math.max(0, Math.min(1, toFire.dot(seg) / lenSq));
      const closest = new THREE.Vector3().copy(start).addScaledVector(seg, t);
      const offsetFromFire = new THREE.Vector3().subVectors(closest, fireCenter);
      if (offsetFromFire.length() < 1.35) {
        const perp = new THREE.Vector3(-seg.z, 0, seg.x).normalize();
        const side = offsetFromFire.dot(perp) >= 0 ? 1 : -1;
        const detour = new THREE.Vector3().copy(fireCenter).addScaledVector(perp, side * 1.85);
        path.push(detour);
      }
    }
    path.push(end);
    oc.path = path;
  }

  pickNextWaypoint(oc) {
    const occupied = new Set(this.ocs.map((o) => (o.targetWp ? o.targetWp.id : o.wpId)));
    let candidates = WAYPOINTS.filter((w) => !occupied.has(w.id));
    if (this.gathered) {
      const fireCands = candidates.filter((w) => w.zone === 'fire');
      if (fireCands.length > 0) candidates = fireCands;
    }
    if (candidates.length === 0) return;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.assignWalk(oc, chosen);
  }

  showBubble(ocId, text, duration = 4.6, priority = false) {
    // Limit simultaneous bubbles to 2 so faces stay clean
    if (!this.bubbles.has(ocId) && this.bubbles.size >= 2) {
      const firstKey = this.bubbles.keys().next().value;
      this.removeBubble(firstKey);
    }

    let entry = this.bubbles.get(ocId);
    if (!entry) {
      const el = document.createElement('div');
      el.className = 'oc-bubble';
      const head = document.createElement('div');
      head.className = 'oc-bubble-head';
      const nameSpan = document.createElement('span');
      const tagSpan = document.createElement('span');
      tagSpan.className = 'oc-bubble-tag';

      if (ocId === 'cat') {
        nameSpan.textContent = '橘猫';
        tagSpan.textContent = 'DECK';
      } else {
        nameSpan.textContent = OC_PROFILES[ocId].name;
        tagSpan.textContent = OC_PROFILES[ocId].tag;
      }

      head.appendChild(nameSpan);
      head.appendChild(tagSpan);

      const textEl = document.createElement('div');
      textEl.className = 'oc-bubble-text';
      el.appendChild(head);
      el.appendChild(textEl);

      if (ocId !== 'cat') {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onSelectOc(ocId);
        });
      }

      this.bubbleLayer.appendChild(el);
      entry = { el, textEl, timer: duration, priority };
      this.bubbles.set(ocId, entry);
      requestAnimationFrame(() => el.classList.add('is-visible'));
    }
    entry.textEl.textContent = text;
    entry.timer = duration;
    entry.priority = priority;
  }

  removeBubble(ocId) {
    const entry = this.bubbles.get(ocId);
    if (!entry) return;
    entry.el.remove();
    this.bubbles.delete(ocId);
  }

  triggerCatPurr() {
    const purrs = [
      '呼噜呼噜……（把爪子往干毯子里又缩了一寸）',
      '喵呜～（耳朵抖了一下，继续睡）',
      '呼噜……外头下雨，坚决不下门廊。',
    ];
    this.showBubble('cat', purrs[Math.floor(Math.random() * purrs.length)], 3.8, true);
  }

  scheduleNextBanter() {
    // Check for pairs/trios standing near each other (within 4.6m)
    const idleOcs = this.ocs.filter((o) => o.presentInCamp && o.state === 'idle');
    const eligible = GROUP_BANTERS.filter((b, idx) => {
      if (this.usedBanters.has(idx)) return false;
      const present = b.cast.every((id) => {
        const o = this.ocMap[id];
        return o && o.presentInCamp && o.state === 'idle';
      });
      if (!present) return false;
      // Check max distance between cast members
      for (let i = 0; i < b.cast.length; i++) {
        for (let j = i + 1; j < b.cast.length; j++) {
          const d = this.ocMap[b.cast[i]].root.position.distanceTo(this.ocMap[b.cast[j]].root.position);
          if (d > 5.4) return false;
        }
      }
      return true;
    });

    if (eligible.length > 0) {
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      const idx = GROUP_BANTERS.indexOf(picked);
      this.usedBanters.add(idx);
      if (this.usedBanters.size >= GROUP_BANTERS.length - 3) this.usedBanters.clear();

      // Face participants slightly toward each other
      if (picked.cast.length >= 2) {
        const a = this.ocMap[picked.cast[0]];
        const b = this.ocMap[picked.cast[1]];
        const camRight = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
        const dir = new THREE.Vector3().subVectors(b.root.position, a.root.position);
        const dot = dir.dot(camRight);
        a.facing = dot >= 0 ? 1 : -1;
        b.facing = dot >= 0 ? -1 : 1;
        this.applyFacing(a);
        this.applyFacing(b);
      }

      this.banterQueue = picked.lines.map((l, i) => ({
        who: l.who,
        text: l.text,
        delay: i === 0 ? 0.1 : 3.2,
      }));
      return;
    }

    // Fallback: solo mutter from a random idle OC
    if (idleOcs.length > 0) {
      const oc = idleOcs[Math.floor(Math.random() * idleOcs.length)];
      const pool = SOLO_MUTTERS[oc.id];
      const line = pool[Math.floor(Math.random() * pool.length)];
      this.showBubble(oc.id, line, 4.4);
      this.banterTimer = 4.2 + Math.random() * 2.5;
    } else {
      this.banterTimer = 2.0;
    }
  }

  update(dt, elapsed) {
    const camPos = this.camera.position;
    const camRight = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);

    const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    // Update 4 OCs
    for (const oc of this.ocs) {
      if (oc.pendingTeleportWp) {
        oc.currentOpacity = Math.max(0, oc.currentOpacity - dt * OC_FADE_SPEED * 1.4);
        if (oc.currentOpacity <= 0.008) {
          const wp = oc.pendingTeleportWp;
          oc.root.position.set(wp.x, getCampGroundY(wp.x, wp.z), wp.z);
          oc.wpId = wp.id;
          oc.targetWp = null;
          oc.path = [];
          oc.state = 'idle';
          oc.idleTimer = 4 + Math.random() * 4;
          oc.pendingTeleportWp = null;
          oc.targetOpacity = oc.presentInCamp ? 1 : 0;
        }
        this.applyOcOpacity(oc);
      } else if (Math.abs(oc.currentOpacity - oc.targetOpacity) > 0.002) {
        const dir = oc.targetOpacity > oc.currentOpacity ? 1 : -1;
        oc.currentOpacity = Math.max(0, Math.min(1, oc.currentOpacity + dir * dt * OC_FADE_SPEED));
        this.applyOcOpacity(oc);
      }

      if (!oc.root.visible) continue;

      if (oc.useSheet && !prefersReduced) {
        oc.animTime = (oc.animTime + dt) % (SHEET_FRAMES / SHEET_FPS);
        const nextFrame = Math.floor(oc.animTime * SHEET_FPS) % SHEET_FRAMES;
        if (nextFrame !== oc.frameIdx) {
          oc.frameIdx = nextFrame;
          this.applySpriteUV(oc);
        }
      }

      // Y-axis yaw-only billboard facing active camera
      const dx = camPos.x - oc.root.position.x;
      const dz = camPos.z - oc.root.position.z;
      oc.root.rotation.y = Math.atan2(dx, dz);

      if (oc.state === 'walk' && oc.path.length > 0) {
        const nextPt = oc.path[0];
        const move = new THREE.Vector3().subVectors(nextPt, oc.root.position);
        move.y = 0;
        const dist = move.length();
        const speed = 1.18;

        if (dist <= speed * dt + 0.04) {
          oc.root.position.x = nextPt.x;
          oc.root.position.z = nextPt.z;
          oc.root.position.y = getCampGroundY(oc.root.position.x, oc.root.position.z);
          oc.path.shift();
          if (oc.path.length === 0) {
            oc.state = 'idle';
            oc.wpId = oc.targetWp ? oc.targetWp.id : oc.wpId;
            oc.targetWp = null;
            oc.idleTimer = this.gathered ? 11 + Math.random() * 8 : 6.5 + Math.random() * 7.5;
            oc.animPivot.position.y = 0;
            oc.animPivot.rotation.z = 0;
          }
        } else {
          move.normalize();
          oc.root.position.addScaledVector(move, speed * dt);
          // Flip horizontal UV according to camera-space left/right movement
          const screenDot = move.dot(camRight);
          if (Math.abs(screenDot) > 0.12) {
            const newFace = screenDot > 0 ? 1 : -1;
            if (newFace !== oc.facing) {
              oc.facing = newFace;
              this.applyFacing(oc);
            }
          }
          // Lively two-step bouncy walk gait
          oc.walkPhase += dt * 9.5;
          oc.animPivot.position.y = Math.abs(Math.sin(oc.walkPhase)) * 0.075;
          oc.animPivot.rotation.z = Math.sin(oc.walkPhase) * 0.042;
          oc.animPivot.scale.set(1, 1 - Math.abs(Math.sin(oc.walkPhase)) * 0.018, 1);
        }
      } else {
        // Idle timer -> decide next walk
        if (!oc.pausedForChat) {
          oc.idleTimer -= dt;
          if (oc.idleTimer <= 0) {
            this.pickNextWaypoint(oc);
          }
        }

        // Distinct personality idle micro-animations!
        oc.actionTimer -= dt;
        if (oc.actionTimer <= 0 && oc.actionDur <= 0) {
          oc.actionDur = 1.6 + Math.random() * 1.1;
          oc.actionTimer = 4.2 + Math.random() * 4.5;
          oc.actionType = oc.id;
          // Xiao Man's subtle warm-white 35mm shutter micro-flash!
          if (oc.id === 'xiaoman') {
            this.shutterLight.position.set(oc.root.position.x, oc.height * 0.72, oc.root.position.z + 0.18);
            this.shutterTimer = 0.11;
          }
        }

        let posY = 0;
        let rotZ = 0;
        let scaleX = 1;
        let scaleY = 1;

        if (oc.id === 'zhou') {
          // Lao Zhou: gentle steady warmth + occasional small tilt-back sipping hot tea
          const breath = Math.sin(elapsed * 1.5) * 0.008;
          scaleY = 1 + breath;
          if (oc.actionDur > 0) {
            const p = Math.sin((oc.actionDur / 2.2) * Math.PI);
            rotZ = -0.045 * p * oc.facing; // subtle tilt back sipping tea
            posY = 0.018 * p;
          } else {
            rotZ = Math.sin(elapsed * 0.9) * 0.014; // slight side-warm by fire
          }
        } else if (oc.id === 'linxi') {
          // Lin Xi: Lofi-rhythm shoulder sway + gentle head tilt gazing at rain
          rotZ = Math.sin(elapsed * 2.15) * 0.026;
          scaleY = 1 + Math.sin(elapsed * 4.3) * 0.007;
          if (oc.actionDur > 0) {
            const p = Math.sin((oc.actionDur / 2.0) * Math.PI);
            rotZ += 0.042 * p;
          }
        } else if (oc.id === 'ache') {
          // A Che: relaxed weight shift + occasional casual little stretch / foot-tap
          rotZ = Math.sin(elapsed * 1.1 + 1.0) * 0.018;
          if (oc.actionDur > 0) {
            const p = Math.sin((oc.actionDur / 1.9) * Math.PI);
            scaleY = 1 + 0.042 * p; // casual little stretch
            scaleX = 1 - 0.02 * p;
            posY = Math.abs(Math.sin(elapsed * 14)) * 0.022 * p; // subtle rainwater foot-tap
          }
        } else if (oc.id === 'xiaoman') {
          // Xiao Man: lively curiosity + camera raise & subtle shutter flash
          rotZ = Math.sin(elapsed * 2.5 + 0.7) * 0.02;
          if (oc.actionDur > 0) {
            const p = Math.sin((oc.actionDur / 1.8) * Math.PI);
            posY = 0.032 * p;
            rotZ = 0.035 * p * oc.facing;
          }
        }

        if (oc.actionDur > 0) oc.actionDur = Math.max(0, oc.actionDur - dt);
        oc.animPivot.position.y = THREE.MathUtils.lerp(oc.animPivot.position.y, posY, 0.16);
        oc.animPivot.rotation.z = THREE.MathUtils.lerp(oc.animPivot.rotation.z, rotZ, 0.16);
        oc.animPivot.scale.set(
          THREE.MathUtils.lerp(oc.animPivot.scale.x, scaleX, 0.16),
          THREE.MathUtils.lerp(oc.animPivot.scale.y, scaleY, 0.16),
          1
        );
      }
    }

    // Xiao Man's restrained 35mm shutter micro-flash decay
    if (this.shutterTimer > 0) {
      this.shutterTimer = Math.max(0, this.shutterTimer - dt);
      this.shutterLight.intensity = (this.shutterTimer / 0.11) * 4.2;
    } else {
      this.shutterLight.intensity = 0;
    }

    // Napping Orange Cat yaw billboard + cozy purr breathing
    if (this.cat) {
      const cdx = camPos.x - this.cat.root.position.x;
      const cdz = camPos.z - this.cat.root.position.z;
      this.cat.root.rotation.y = Math.atan2(cdx, cdz);
      const purr = Math.sin(elapsed * 2.0) * 0.032;
      this.cat.mesh.scale.set(1 + purr * 0.5, 1 + purr, 1);
    }

    // Banter Director
    if (this.banterQueue.length > 0) {
      this.banterQueue[0].delay -= dt;
      if (this.banterQueue[0].delay <= 0) {
        const line = this.banterQueue.shift();
        this.showBubble(line.who, line.text, 4.3);
        if (this.banterQueue.length === 0) {
          this.banterTimer = 4.6 + Math.random() * 2.8;
        }
      }
    } else {
      this.banterTimer -= dt;
      if (this.banterTimer <= 0) {
        this.scheduleNextBanter();
      }
    }

    // Project active speech bubbles onto screen above each OC's head
    const { w: vw, h: vh } = viewportSize();
    for (const [id, entry] of this.bubbles.entries()) {
      entry.timer -= dt;
      if (entry.timer <= 0) {
        this.removeBubble(id);
        continue;
      }
      const worldHead = new THREE.Vector3();
      if (id === 'cat' && this.cat) {
        worldHead.copy(this.cat.root.position);
        worldHead.y += this.cat.height + 0.12;
      } else if (this.ocMap[id]) {
        worldHead.copy(this.ocMap[id].root.position);
        worldHead.y += this.ocMap[id].height + 0.16;
      }
      worldHead.project(this.camera);
      if (worldHead.z > 1) {
        entry.el.style.display = 'none';
      } else {
        entry.el.style.display = 'block';
        const sx = Math.max(96, Math.min(vw - 96, (worldHead.x * 0.5 + 0.5) * vw));
        const hudOffset = parseFloat(document.documentElement.style.getPropertyValue('--hud-offset')) || 90;
        const sy = Math.max(98, Math.min(vh - Math.max(90, hudOffset + 12), (-worldHead.y * 0.5 + 0.5) * vh));
        entry.el.style.left = `${sx.toFixed(1)}px`;
        entry.el.style.top = `${sy.toFixed(1)}px`;
      }
    }
  }
}
