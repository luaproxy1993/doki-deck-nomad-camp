// Doki Deck Orchestrator: NOMAD-09 Warm RV (Card 1) <-> Rainy Night Camp (Card 2)
import './styles.css';
import { ICONS, mountIcons } from './icons.js';
import { deckLedger, OC_NAMES, RV_ROOM_NAMES } from './deck/deckLedger.js';
import { DeckMapController } from './deck/deckMap.js';
import { sharedAudio } from './deck/sharedAudio.js';
import { isForceLandscape } from './deck/viewport.js';
import { RvCardController } from './cards/rvCard.js';
import { CampCardController } from './cards/campCard.js';
import { OC_PROFILES, generateOcReply } from './cards/dialogueData.js';

mountIcons();

// ==================== DOM References ====================
const rvView = document.getElementById('rv-view');
const campView = document.getElementById('camp-view');
const deckVeil = document.getElementById('deck-veil');
const hudDock = document.getElementById('hud-dock');
const hudCardTag = document.getElementById('hud-card-tag');
const hudSubLabel = document.getElementById('hud-sub-label');
const hudResText = document.getElementById('hud-res-text');
const btnLedger = document.getElementById('btn-ledger');
const btnGather = document.getElementById('btn-gather');
const gatherLabel = document.getElementById('gather-label');
const btnMap = document.getElementById('btn-map');
const mapOverlay = document.getElementById('map-overlay');
const btnAudio = document.getElementById('btn-audio');
const btnSwitchCard = document.getElementById('btn-switch-card');
const switchCardIcon = document.getElementById('switch-card-icon');
const switchCardLabel = document.getElementById('switch-card-label');
const rvRoomBar = document.getElementById('rv-room-bar');
const campCamBar = document.getElementById('camp-cam-bar');
const toastEl = document.getElementById('toast');

const audioPanel = document.getElementById('audio-panel');
const audioEnvTag = document.getElementById('audio-env-tag');
const closeAudio = document.getElementById('close-audio');
const btnPlayToggle = document.getElementById('btn-play-toggle');
const btnPrevTrack = document.getElementById('btn-prev-track');
const btnNextTrack = document.getElementById('btn-next-track');
const trackNameEl = document.getElementById('track-name');

const closeupModal = document.getElementById('closeup-modal');
const closeCloseup = document.getElementById('close-closeup');

const chatDrawer = document.getElementById('chat-drawer');
const chatNameEl = document.getElementById('chat-name');
const chatRoleEl = document.getElementById('chat-role');
const chatLogEl = document.getElementById('chat-log');
const chatQuickEl = document.getElementById('chat-quick');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const closeChat = document.getElementById('close-chat');

let toastTimer = null;
function showToast(msg) {
  if (!msg) return;
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
}

function updateHudOffset() {
  // offsetHeight is unaffected by the manual 90deg rotation (getBoundingClientRect would swap axes).
  const h = hudDock ? Math.ceil(hudDock.offsetHeight) : 96;
  document.documentElement.style.setProperty('--hud-offset', `${h}px`);
}
window.addEventListener('resize', updateHudOffset);

// ==================== Card Controllers ====================
let activeCard = 'rv';
let switching = false;

const rvCard = new RvCardController({
  stageEl: document.getElementById('rv-stage'),
  roomBarEl: rvRoomBar,
  roomLabelEl: hudSubLabel,
  modalEl: closeupModal,
  onSelectOc: (ocId) => openChat(ocId),
  onGoCamp: () => switchCard('camp'),
  onToast: showToast,
});

const campCard = new CampCardController({
  wrapEl: document.getElementById('camp-canvas-wrap'),
  bubbleLayerEl: document.getElementById('camp-bubble-layer'),
  camBarEl: campCamBar,
  vantageLabelEl: hudSubLabel,
  loaderEl: document.getElementById('camp-loader'),
  loaderTextEl: document.getElementById('camp-loader-text'),
  onSelectOc: (ocId) => openChat(ocId),
  onEnterRv: () => switchCard('rv'),
  onToast: showToast,
});

function syncResourcePill() {
  const res = deckLedger.getState().resources;
  if (hudResText) {
    hudResText.textContent = `餐盒 ${res.food} · 猫 ${res.catMood}%`;
  }
}
syncResourcePill();

deckLedger.subscribe((state, meta) => {
  syncResourcePill();
  if (meta && meta.type === 'npc_move' && meta.toast) {
    showToast(meta.toast);
  }
});

// ==================== Smooth 0.35s Cross-Card Switch ====================
function switchCard(target, afterSwitch) {
  if (switching) return;
  if (target === activeCard) {
    if (typeof afterSwitch === 'function') afterSwitch();
    return;
  }
  switching = true;

  audioPanel.classList.add('hidden');
  closeupModal.classList.add('hidden');
  chatDrawer.classList.add('hidden');
  deckMap.close();
  btnMap.classList.remove('is-active');

  sharedAudio.playDoorTransition();
  deckVeil.classList.add('is-active');

  setTimeout(() => {
    activeCard = target;
    deckLedger.setActiveCard(target);
    sharedAudio.setEnvironment(target);

    if (target === 'camp') {
      rvCard.pause();
      rvView.classList.add('hidden');
      campView.classList.remove('hidden');
      rvRoomBar.classList.add('hidden');
      campCamBar.classList.remove('hidden');
      btnGather.classList.remove('hidden');

      hudCardTag.textContent = '雨夜营地';
      hudSubLabel.textContent = '全景';
      switchCardLabel.textContent = '进入房车';
      switchCardIcon.innerHTML = ICONS.rv || '';

      campCard.resume();
      if (typeof afterSwitch === 'function') afterSwitch();
    } else {
      campCard.pause();
      campView.classList.add('hidden');
      rvView.classList.remove('hidden');
      campCamBar.classList.add('hidden');
      rvRoomBar.classList.remove('hidden');
      btnGather.classList.add('hidden');

      hudCardTag.textContent = 'NOMAD-09';
      const rid = deckLedger.getState().activeRvRoom || 'rv01_cockpit';
      hudSubLabel.textContent = `${rid.slice(2, 4)} ${RV_ROOM_NAMES[rid] || '驾驶室'}`;
      switchCardLabel.textContent = '前往营地';
      switchCardIcon.innerHTML = ICONS.tipi || '';

      rvCard.resume();
      if (typeof afterSwitch === 'function') afterSwitch();
    }

    updateHudOffset();
    requestAnimationFrame(() => {
      deckVeil.classList.remove('is-active');
      setTimeout(() => {
        switching = false;
      }, 220);
    });
  }, 180);
}

function navigateTo({ card, roomId, vantageId, ocId } = {}) {
  const targetCard = card || activeCard;
  const applyTarget = () => {
    if (targetCard === 'rv') {
      if (roomId) {
        rvCard.selectRoom(roomId, { silent: Boolean(ocId) });
      }
      if (ocId) {
        rvCard.panToVisitingOc();
        const nm = OC_NAMES[ocId] || ocId;
        showToast(`已定位到 ${nm}，点画面即可搭话`);
      }
    } else if (targetCard === 'camp') {
      if (ocId) {
        campCard.focusOc(ocId);
        const nm = OC_NAMES[ocId] || ocId;
        showToast(`已跟拍定位到 ${nm}，点角色即可搭话`);
      } else if (vantageId) {
        campCard.selectVantageById(vantageId);
      }
    }
  };

  if (targetCard !== activeCard) {
    switchCard(targetCard, applyTarget);
  } else {
    applyTarget();
  }
}

const deckMap = new DeckMapController({
  overlayEl: mapOverlay,
  getActiveCard: () => activeCard,
  getActiveRvRoom: () => rvCard.currentRoomId,
  getActiveCampVantage: () => campCard.getCurrentVantageId(),
  onNavigate: navigateTo,
  onTickWorld: () => deckLedger.tickDeckWorld(),
});

btnMap.addEventListener('click', () => {
  audioPanel.classList.add('hidden');
  closeupModal.classList.add('hidden');
  chatDrawer.classList.add('hidden');
  const open = deckMap.toggle();
  btnMap.classList.toggle('is-active', open);
});

btnSwitchCard.addEventListener('click', () => {
  switchCard(activeCard === 'rv' ? 'camp' : 'rv');
});

btnLedger.addEventListener('click', () => {
  audioPanel.classList.add('hidden');
  chatDrawer.classList.add('hidden');
  deckMap.close();
  btnMap.classList.remove('is-active');
  rvCard.openCloseup('ledger');
});

closeCloseup.addEventListener('click', () => rvCard.closeCloseup());

btnGather.addEventListener('click', () => {
  const gathered = campCard.toggleGather();
  btnGather.classList.toggle('is-active', gathered);
  gatherLabel.textContent = gathered ? '散开' : '围炉';
  showToast(gathered ? '大家往营地火炉边凑了过来' : '大家各自在营地溜达去了');
});

// ==================== Shared Audio UI & First-Gesture Unlock ====================
function buildAudioMeters() {
  for (const key of ['music', 'rain', 'fire']) {
    const wrap = document.getElementById(`meter-${key}`);
    if (!wrap) continue;
    wrap.innerHTML = '';
    for (let i = 1; i <= 8; i++) {
      const seg = document.createElement('button');
      seg.type = 'button';
      seg.className = 'meter-seg';
      seg.dataset.level = String(i);
      seg.addEventListener('click', () => {
        const cur = sharedAudio.levels[key];
        sharedAudio.setLevel(key, cur === i ? i - 1 : i);
      });
      wrap.appendChild(seg);
    }
  }
}

function syncAudioUi() {
  trackNameEl.textContent = sharedAudio.getTrackName();
  btnPlayToggle.textContent = sharedAudio.enabled && sharedAudio.isPlaying ? '播放中' : '已暂停';
  audioEnvTag.textContent = sharedAudio.mode === 'rv' ? '车内低通' : '室外通透';
  btnAudio.classList.toggle('is-active', !audioPanel.classList.contains('hidden'));
  for (const key of ['music', 'rain', 'fire']) {
    const wrap = document.getElementById(`meter-${key}`);
    if (!wrap) continue;
    const lv = sharedAudio.levels[key];
    wrap.querySelectorAll('.meter-seg').forEach((seg, idx) => {
      seg.classList.toggle('is-on', idx < lv);
    });
  }
}

buildAudioMeters();
sharedAudio.subscribe(syncAudioUi);
syncAudioUi();

btnAudio.addEventListener('click', () => {
  closeupModal.classList.add('hidden');
  chatDrawer.classList.add('hidden');
  audioPanel.classList.toggle('hidden');
  syncAudioUi();
});
closeAudio.addEventListener('click', () => {
  audioPanel.classList.add('hidden');
  syncAudioUi();
});
btnPlayToggle.addEventListener('click', () => sharedAudio.togglePlay());
btnPrevTrack.addEventListener('click', () => sharedAudio.prevTrack());
btnNextTrack.addEventListener('click', () => sharedAudio.nextTrack());

// Default playback on first open + instant unlock on first touch/drag/click
sharedAudio.start({ fromUserGesture: false });
const unlockOnce = () => {
  if (!sharedAudio.userPaused && (!sharedAudio.isPlaying || sharedAudio.audioEl.paused || (sharedAudio.ctx && sharedAudio.ctx.state !== 'running'))) {
    sharedAudio.start({ fromUserGesture: true });
  }
};
for (const ev of ['pointerdown', 'touchstart', 'keydown', 'click']) {
  window.addEventListener(ev, unlockOnce, { capture: true, passive: true });
}

// ==================== Unified Cross-Card AI Chat ====================
let activeChatOcId = null;
const chatHistories = { zhou: [], linxi: [], ache: [], xiaoman: [] };

const QUICK_PROMPTS = {
  ache: ['我厨房里的自热锅是不是你吃的？', '怎么溜进房车里了', '外头雨还大吗'],
  linxi: ['房车卡座看雨舒服吗', '电台现在放的什么频道', '一会儿回营地烤火不'],
  zhou: ['陈皮普洱煮好了吗', '刚才阿澈是不是溜进房车了', '橘猫今晚乖不乖'],
  xiaoman: ['尖顶帐篷拍得怎么样', '要去房车卧室撸猫吗', '这雨夜光线还行吧'],
};

function appendChatBubble(role, text, extraClass = '') {
  const div = document.createElement('div');
  div.className = `chat-msg ${role === 'user' ? 'is-user' : 'is-oc'} ${extraClass}`.trim();
  div.textContent = text;
  chatLogEl.appendChild(div);
  chatLogEl.scrollTop = chatLogEl.scrollHeight;
  return div;
}

function openChat(ocId) {
  const profile = OC_PROFILES[ocId];
  if (!profile) return;
  activeChatOcId = ocId;
  audioPanel.classList.add('hidden');
  closeupModal.classList.add('hidden');
  deckMap.close();
  btnMap.classList.remove('is-active');

  const loc = deckLedger.getOcLocation(ocId);
  chatNameEl.textContent = profile.name;
  chatRoleEl.textContent = loc
    ? `${loc.card === 'rv' ? '房车·' + loc.roomName : '营地·' + loc.roomName}`
    : profile.role;

  chatLogEl.innerHTML = '';
  const hist = chatHistories[ocId];
  if (hist.length === 0) {
    const greeting = (loc && loc.bubble) || profile.greeting || '来了？外头雨挺密的。';
    hist.push({ role: 'assistant', content: greeting });
  }
  hist.forEach((m) => appendChatBubble(m.role, m.content));

  chatQuickEl.innerHTML = '';
  (QUICK_PROMPTS[ocId] || []).forEach((q) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quick-btn';
    b.textContent = q;
    b.addEventListener('click', () => sendChatMessage(q));
    chatQuickEl.appendChild(b);
  });

  chatDrawer.classList.remove('hidden');
}

closeChat.addEventListener('click', () => chatDrawer.classList.add('hidden'));

async function requestCrossCardAiReply(ocId, userText, history) {
  const deckContext = deckLedger.buildAiContext(ocId);

  // 1. Xiaohongshu Minitool native free AI container (when hosted in XHS)
  if (window.xhs && window.xhs.AI && typeof window.xhs.AI.createModel === 'function') {
    try {
      const model = window.xhs.AI.createModel('DeepSeek-V4.1-Flash-1017');
      const res = await model.chat({
        messages: [
          {
            role: 'system',
            content: `你是${OC_NAMES[ocId]}，此刻在${deckContext.ocLocation.card === 'rv' ? '房车' : '营地'}${deckContext.ocLocation.roomName}（${deckContext.ocLocation.activity}）。物资：自热锅剩${deckContext.resources.food}份。近期动态：${deckContext.recentEvents.join('；')}。请用1-3句自然口语中文回复，绝不写括号动作和旁白。`,
          },
          ...history.slice(-8),
          { role: 'user', content: userText },
        ],
      });
      const txt = String(res?.content || res?.text || '').trim();
      if (txt) return { reply: txt, provider: 'xhs-ai' };
    } catch {}
  }

  // 2. Cloudflare Pages Function -> DeepSeek API
  try {
    const resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ocId,
        userText,
        history: history.slice(-10),
        deckContext,
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.reply) {
        return { reply: data.reply, provider: data.provider || 'deepseek' };
      }
    }
  } catch {}

  // 3. Offline fallback
  return { reply: generateOcReply(ocId, userText), provider: 'local-fallback' };
}

let chatBusy = false;
async function sendChatMessage(rawText) {
  if (!activeChatOcId || chatBusy) return;
  const text = String(rawText || '').trim();
  if (!text) return;

  const ocId = activeChatOcId;
  chatBusy = true;
  chatInput.value = '';
  appendChatBubble('user', text);

  const typingEl = appendChatBubble('assistant', '正在想怎么回你…', 'is-typing');
  const hist = chatHistories[ocId];
  const prevHistory = hist.slice();
  hist.push({ role: 'user', content: text });

  const { reply, provider } = await requestCrossCardAiReply(ocId, text, prevHistory);
  typingEl.remove();
  hist.push({ role: 'assistant', content: reply });
  appendChatBubble('assistant', reply);

  window.__LAST_AI_REPLY__ = { ocId, userText: text, reply, provider };
  chatBusy = false;
}

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendChatMessage(chatInput.value);
});

// Start gentle background cross-card visit scheduler (every 42s)
deckLedger.startAutoTick(42000);
updateHudOffset();

// Expose clean QA / inspection bridge
window.__DECK_APP__ = {
  openMap: () => { deckMap.open(); btnMap.classList.add('is-active'); },
  closeMap: () => { deckMap.close(); btnMap.classList.remove('is-active'); },
  isMapOpen: () => deckMap.isOpen,
  navigateTo,
  getState: () => deckLedger.getState(),
  getActiveCard: () => activeCard,
  switchCard,
  selectRvRoom: (rid) => rvCard.selectRoom(rid),
  selectCampVantage: (idx) => campCard.selectVantage(idx),
  openChat,
  sendChat: sendChatMessage,
  tickWorld: (ocId) => deckLedger.tickDeckWorld(ocId),
  getCampPresentOcs: () => campCard.getPresentOcIds(),
  getRvPresentOcs: () => deckLedger.getOcsInCard('rv').map((o) => o.id),
  getAudioState: () => sharedAudio.getDebugState(),
};

// ==================== Manual landscape / portrait toggle (rotate button) ====================
const btnRotate = document.getElementById('btn-rotate');
const rotateLabel = document.getElementById('rotate-btn-label');

function syncForceLandscape() {
  const root = document.documentElement;
  const w = window.innerWidth || root.clientWidth;
  const h = window.innerHeight || root.clientHeight;
  if (isForceLandscape() && w >= h) document.body.classList.remove('force-landscape');
  const on = isForceLandscape();
  if (on) {
    root.style.setProperty('--vp-w', h + 'px');
    root.style.setProperty('--vp-h', w + 'px');
  }
  if (btnRotate) {
    btnRotate.classList.toggle('is-active', on);
    btnRotate.setAttribute('aria-pressed', String(on));
  }
  if (rotateLabel) rotateLabel.textContent = on ? '竖屏' : '横屏';
  window.dispatchEvent(new Event('resize'));
  updateHudOffset();
}

function setForceLandscape(on) {
  if (on && window.innerWidth >= window.innerHeight) return false;
  if (isForceLandscape() === !!on) return false;
  document.body.classList.toggle('force-landscape', !!on);
  syncForceLandscape();
  return true;
}

if (btnRotate) {
  btnRotate.addEventListener('click', () => {
    if (!isForceLandscape() && window.innerWidth >= window.innerHeight) {
      showToast('当前已是横屏宽视角');
      return;
    }
    setForceLandscape(!isForceLandscape());
  });
}
window.addEventListener('resize', () => {
  if (isForceLandscape() && window.innerWidth >= window.innerHeight) syncForceLandscape();
});
window.addEventListener('orientationchange', () => setTimeout(syncForceLandscape, 120));
document.addEventListener('focusin', (e) => {
  const t = e.target;
  if (isForceLandscape() && t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) {
    setForceLandscape(false);
    if (typeof t.focus === 'function') t.focus();
  }
});
if (window.__DECK_APP__) {
  window.__DECK_APP__.setForceLandscape = setForceLandscape;
  window.__DECK_APP__.isForceLandscape = isForceLandscape;
}
