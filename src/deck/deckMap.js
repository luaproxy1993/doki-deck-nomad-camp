// Doki Deck Real-Time Character Locator Interactive Map (MapModule)
// Warm 0px hard-edge graphic aesthetic; portrait-first stacked dual-zone plan (Camp top / RV bottom),
// desktop side-by-side (RV left / Camp right), with live OC circular avatar badges and 1-click cross-card jump.

import { deckLedger, OC_NAMES } from './deckLedger.js';
import { OC_PROFILES } from '../cards/dialogueData.js';

const CAMP_NODES = [
  {
    id: 'overview',
    num: '01',
    name: '全景庄园',
    sub: '水洼倒影 · 庄园入口',
    zones: ['deck_steps', 'rv_lawn'],
  },
  {
    id: 'campfire',
    num: '02',
    name: '围炉露台',
    sub: '野奢火炉 · 原木吧台',
    zones: ['fire_left', 'fire_right', 'bar_lounge', 'left_bistro'],
  },
  {
    id: 'tipi',
    num: '03',
    name: '尖顶主帐',
    sub: '毛绒软床 · 暖灯帐内',
    zones: ['tipi_front'],
  },
  {
    id: 'safari',
    num: '04',
    name: '狩猎宿营帐',
    sub: '交叉木梁 · 宿营露台',
    zones: ['safari_deck', 'safari_path'],
  },
];

const RV_NODES = [
  { id: 'rv01_cockpit', num: '01', name: '驾驶室', sub: '中控电台' },
  { id: 'rv02_kitchen', num: '02', name: '小厨房', sub: '自热餐盒' },
  { id: 'rv03_desk', num: '03', name: '工作台', sub: '黄铜咖啡机' },
  { id: 'rv04_bedroom', num: '04', name: '卧室', sub: '暖灯与橘猫' },
  { id: 'rv05_shower', num: '05', name: '淋浴间', sub: '天窗听雨' },
  { id: 'rv06_storage', num: '06', name: '收纳仓', sub: '补给与燃料' },
  { id: 'rv07_airlock', num: '07', name: '玄关', sub: '上下车气闸' },
  { id: 'rv08_lounge', num: '08', name: '观景卡座', sub: '落地窗黑胶' },
];

function shortenActivity(activity = '') {
  const s = String(activity)
    .replace(/^在(小厨房|工作台|双屏前|卧室床边|暖光卧室里|玄关|观景卡座|营地火炉边|火炉边|尖顶主帐门口|原木吧台|狩猎帐露台)/, '')
    .replace(/^(偷偷|窝着|靠着毛绒枕)/, '')
    .trim();
  if (!s) return '待着';
  return s.length > 7 ? s.slice(0, 7) : s;
}

function mapCampZoneToNodeId(zone) {
  for (const node of CAMP_NODES) {
    if (node.zones.includes(zone)) return node.id;
  }
  return 'campfire';
}

export class DeckMapController {
  constructor({ overlayEl, getActiveCard, getActiveRvRoom, getActiveCampVantage, onNavigate, onTickWorld }) {
    this.overlayEl = overlayEl;
    this.getActiveCard = getActiveCard;
    this.getActiveRvRoom = getActiveRvRoom;
    this.getActiveCampVantage = getActiveCampVantage;
    this.onNavigate = onNavigate;
    this.onTickWorld = onTickWorld;
    this.isOpen = false;

    this.buildShell();
    this.unsub = deckLedger.subscribe(() => {
      if (this.isOpen) this.render();
    });
  }

  buildShell() {
    this.overlayEl.innerHTML = `
      <div class="map-backdrop" id="map-backdrop"></div>
      <section class="panel-box map-panel" role="dialog" aria-modal="true" aria-label="实时角色定位地图">
        <div class="panel-head map-head">
          <div class="map-head-left">
            <span class="map-title">实时定位地图</span>
            <em class="map-subtitle" id="map-counts">房车 2 · 营地 2</em>
          </div>
          <button type="button" class="icon-close" id="close-map" aria-label="关闭地图">×</button>
        </div>

        <div class="map-body" id="map-body">
          <div class="map-zones-layout">
            <!-- Camp Zone (Top on mobile portrait, Right on desktop) -->
            <div class="map-zone map-zone-camp" id="map-zone-camp">
              <div class="map-zone-head">
                <span class="map-zone-tag">CARD 02</span>
                <span class="map-zone-name">雨夜营地庄园</span>
                <span class="map-zone-count" id="map-camp-count">2 人</span>
              </div>
              <div class="map-camp-grid" id="map-camp-grid"></div>
            </div>

            <!-- Dashed Walkway Bridge -->
            <button type="button" class="map-bridge" id="map-bridge" title="点击推门切换房车与营地">
              <span class="map-bridge-line" aria-hidden="true"></span>
              <span class="map-bridge-label">推门上下车</span>
              <span class="map-bridge-line" aria-hidden="true"></span>
            </button>

            <!-- RV Cabin Zone (Bottom on mobile portrait, Left on desktop) -->
            <div class="map-zone map-zone-rv" id="map-zone-rv">
              <div class="map-zone-head">
                <span class="map-zone-tag">CARD 01</span>
                <span class="map-zone-name">NOMAD-09 房车舱室剖面</span>
                <span class="map-zone-count" id="map-rv-count">2 人</span>
              </div>
              <div class="map-rv-grid" id="map-rv-grid"></div>
            </div>
          </div>
        </div>

        <div class="map-footer">
          <div class="map-ticker-wrap">
            <div class="map-res-line" id="map-res-line">餐盒 4 · 咖啡 6 · 猫 84%</div>
            <div class="map-event-line" id="map-event-line">正在同步共享账本…</div>
          </div>
          <button type="button" class="map-tick-btn" id="btn-map-tick">推进时间</button>
        </div>
      </section>
    `;

    this.campGridEl = this.overlayEl.querySelector('#map-camp-grid');
    this.rvGridEl = this.overlayEl.querySelector('#map-rv-grid');
    this.countsEl = this.overlayEl.querySelector('#map-counts');
    this.campCountEl = this.overlayEl.querySelector('#map-camp-count');
    this.rvCountEl = this.overlayEl.querySelector('#map-rv-count');
    this.resLineEl = this.overlayEl.querySelector('#map-res-line');
    this.eventLineEl = this.overlayEl.querySelector('#map-event-line');

    this.overlayEl.querySelector('#map-backdrop').addEventListener('click', () => this.close());
    this.overlayEl.querySelector('#close-map').addEventListener('click', () => this.close());
    this.overlayEl.querySelector('#map-bridge').addEventListener('click', () => {
      const targetCard = this.getActiveCard() === 'rv' ? 'camp' : 'rv';
      this.close();
      this.onNavigate({ card: targetCard });
    });
    this.overlayEl.querySelector('#btn-map-tick').addEventListener('click', () => {
      if (this.onTickWorld) this.onTickWorld();
      this.render();
    });
  }

  open() {
    this.isOpen = true;
    this.render();
    this.overlayEl.classList.remove('hidden');
  }

  close() {
    this.isOpen = false;
    this.overlayEl.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
    return this.isOpen;
  }

  createOcBadge(ocId, loc) {
    const profile = OC_PROFILES[ocId];
    const name = OC_NAMES[ocId] || ocId;
    const shortAct = shortenActivity(loc.activity);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'map-oc-badge';
    btn.dataset.ocId = ocId;
    btn.title = `直达 ${name}（${loc.activity}）`;
    btn.innerHTML = `
      <span class="map-oc-avatar-ring">
        <img class="map-oc-avatar" src="${profile ? profile.sprite : `./assets/oc/${ocId}.png`}" alt="${name}" draggable="false" />
      </span>
      <span class="map-oc-meta">
        <span class="map-oc-name">${name}</span>
        <span class="map-oc-act">${shortAct}</span>
      </span>
    `;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
      if (loc.card === 'rv') {
        this.onNavigate({ card: 'rv', roomId: loc.roomOrZone, ocId });
      } else {
        this.onNavigate({ card: 'camp', vantageId: 'follow', ocId });
      }
    });
    return btn;
  }

  render() {
    const st = deckLedger.getState();
    const activeCard = this.getActiveCard();
    const activeRvRoom = this.getActiveRvRoom();
    const activeCampVantage = this.getActiveCampVantage();

    const rvByRoom = new Map();
    const campByNode = new Map();
    let rvCount = 0;
    let campCount = 0;

    for (const ocId of Object.keys(OC_NAMES)) {
      const loc = st.npcLocations[ocId];
      if (!loc) continue;
      if (loc.card === 'rv') {
        rvCount++;
        if (!rvByRoom.has(loc.roomOrZone)) rvByRoom.set(loc.roomOrZone, []);
        rvByRoom.get(loc.roomOrZone).push({ ocId, loc });
      } else {
        campCount++;
        const nodeId = mapCampZoneToNodeId(loc.roomOrZone);
        if (!campByNode.has(nodeId)) campByNode.set(nodeId, []);
        campByNode.get(nodeId).push({ ocId, loc });
      }
    }

    this.countsEl.textContent = `房车 ${rvCount} · 营地 ${campCount}`;
    this.campCountEl.textContent = `${campCount} 人`;
    this.rvCountEl.textContent = `${rvCount} 人`;

    // Render Camp Nodes
    this.campGridEl.innerHTML = '';
    CAMP_NODES.forEach((node) => {
      const isHere = activeCard === 'camp' && (activeCampVantage === node.id || (activeCampVantage === 'follow' && node.id === 'campfire'));
      const ocs = campByNode.get(node.id) || [];

      const el = document.createElement('div');
      el.className = `map-node map-node-camp${isHere ? ' is-player-here' : ''}${ocs.length ? ' has-oc' : ''}`;
      el.dataset.mapCard = 'camp';
      el.dataset.mapNode = node.id;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');

      el.innerHTML = `
        <div class="map-node-top">
          <span class="map-node-num">${node.num}</span>
          <span class="map-node-name">${node.name}</span>
          ${isHere ? '<span class="map-here-tag">你在这里</span>' : ''}
        </div>
        <div class="map-node-sub">${node.sub}</div>
        <div class="map-node-ocs"></div>
      `;

      const ocsWrap = el.querySelector('.map-node-ocs');
      ocs.forEach(({ ocId, loc }) => {
        ocsWrap.appendChild(this.createOcBadge(ocId, loc));
      });

      const go = () => {
        this.close();
        this.onNavigate({ card: 'camp', vantageId: node.id });
      };
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });

      this.campGridEl.appendChild(el);
    });

    // Render RV Cabin Nodes
    this.rvGridEl.innerHTML = '';
    RV_NODES.forEach((node) => {
      const isHere = activeCard === 'rv' && activeRvRoom === node.id;
      const ocs = rvByRoom.get(node.id) || [];

      const el = document.createElement('div');
      el.className = `map-node map-node-rv${isHere ? ' is-player-here' : ''}${ocs.length ? ' has-oc' : ''}`;
      el.dataset.mapCard = 'rv';
      el.dataset.mapNode = node.id;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');

      el.innerHTML = `
        <div class="map-node-top">
          <span class="map-node-num">${node.num}</span>
          <span class="map-node-name">${node.name}</span>
          ${isHere ? '<span class="map-here-tag">你在这里</span>' : ''}
        </div>
        <div class="map-node-sub">${node.sub}</div>
        <div class="map-node-ocs"></div>
      `;

      const ocsWrap = el.querySelector('.map-node-ocs');
      ocs.forEach(({ ocId, loc }) => {
        ocsWrap.appendChild(this.createOcBadge(ocId, loc));
      });

      const go = () => {
        this.close();
        this.onNavigate({ card: 'rv', roomId: node.id });
      };
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });

      this.rvGridEl.appendChild(el);
    });

    // Footer ticker
    const res = st.resources;
    this.resLineEl.textContent = `餐盒 ${res.food} · 咖啡 ${res.coffee} · 猫 ${res.catMood}%`;
    const latest = st.recentEvents && st.recentEvents[0] ? st.recentEvents[0].text : '雨夜平稳运行中';
    this.eventLineEl.textContent = latest;
  }
}
