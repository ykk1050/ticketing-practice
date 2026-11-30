'use strict';
const VERSION = 'v1.006';
const EVENT = '2027 SAMPLE TOUR CONCERT 〈PRACTICE〉 in 가상 아레나';
const DATES = { 1: { w: '금', t: '18:00', ap: '6:00 PM' }, 2: { w: '토', t: '17:00', ap: '5:00 PM' }, 3: { w: '일', t: '17:00', ap: '5:00 PM' } };
const dateTxt = d => `27.01.${String(d).padStart(2, "0")}(${DATES[d].w}) ${DATES[d].ap}`;
const PRICE = { VIP: 198000, R: 165000 };
const FEE = 5000, DELIV = 3700;
const DIFF = {
  easy:   { thr: .60, rate: .8, queue: 800,  time: 1.5, noise: 15, label: '쉬움',   hint: '남은 좌석이 조금 더 있고, 아주 천천히 사라져요.' },
  normal: { thr: .52, rate: 1.6, queue: 2000, time: 1,   noise: 40, label: '보통',   hint: '선예매 후 남은 자리뿐! 오픈 직후부터 중앙 자리가 조금씩 사라져요.' },
  hard:   { thr: .46, rate: 3.2, queue: 4000, time: .6,  noise: 90, label: '어려움', hint: '남은 자리가 아주 적고 꾸준히 빨리 사라져요. 제한 시간도 짧아요.' }
};

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const won = n => n.toLocaleString('ko-KR') + '원';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800);
}

/* ---------- 좌석 데이터 ---------- */
const rect = (x, y, w, h) => `${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}`;
const SECS = [
  { id: '2', cls: 'VIP', rows: 20, cols: 16, pts: '219,290 307,250 307,365 219,365', deco: '219,250 307,250 219,296' },
  { id: '3', cls: 'VIP', rows: 12, cols: 10, pts: '320,248 388,248 388,285 345,285 345,365 320,365', lx: 354, ly: 267 },
  { id: '4', cls: 'VIP', rows: 12, cols: 10, pts: '440,248 508,248 508,365 483,365 483,285 440,285', lx: 474, ly: 267 },
  { id: '5', cls: 'VIP', rows: 20, cols: 16, pts: '608,290 520,250 520,365 608,365', deco: '608,250 520,250 608,296' },
  { id: '8', cls: 'VIP', rows: 20, cols: 16, pts: rect(219, 379, 88, 121) },
  { id: '9', cls: 'VIP', rows: 16, cols: 14, pts: '320,379 345,379 345,404 405,404 405,500 320,500', lx: 362, ly: 452 },
  { id: '10', cls: 'VIP', rows: 16, cols: 14, pts: '507,379 482,379 482,404 422,404 422,500 507,500', lx: 464, ly: 452 },
  { id: '11', cls: 'VIP', rows: 20, cols: 16, pts: rect(520, 379, 88, 121) },
  { id: '7', cls: 'R', rows: 14, cols: 12, pts: '125,368 208,400 208,500 125,470', deco: '125,342 208,342 208,386 125,350', lx: 165, ly: 440 },
  { id: '12', cls: 'R', rows: 14, cols: 12, pts: '705,368 622,400 622,500 705,470', deco: '705,342 622,342 622,386 705,350', lx: 665, ly: 440 },
  { id: '13', cls: 'R', rows: 14, cols: 12, pts: '125,472 208,500 208,572 125,543', lx: 166, ly: 523 },
  { id: '18', cls: 'R', rows: 14, cols: 12, pts: '705,472 622,500 622,572 705,543', lx: 664, ly: 523 },
  { id: '14', cls: 'R', rows: 10, cols: 14, pts: rect(219, 514, 88, 58) },
  { id: '15', cls: 'R', rows: 10, cols: 14, pts: rect(320, 514, 85, 58) },
  { id: '16', cls: 'R', rows: 10, cols: 14, pts: rect(425, 514, 83, 58) },
  { id: '17', cls: 'R', rows: 10, cols: 14, pts: rect(520, 514, 88, 58) },
  { id: 'A', cls: 'R', rows: 12, cols: 10, pts: rect(147, 586, 65, 111) },
  { id: 'B', cls: 'R', rows: 12, cols: 10, pts: rect(217, 586, 65, 111) },
  { id: 'C', cls: 'R', rows: 12, cols: 10, pts: rect(287, 586, 65, 111) },
  { id: 'D', cls: 'R', rows: 12, cols: 10, pts: rect(476, 586, 65, 111) },
  { id: 'E', cls: 'R', rows: 12, cols: 10, pts: rect(546, 586, 65, 111) },
  { id: 'F', cls: 'R', rows: 12, cols: 10, pts: rect(616, 586, 65, 111) }
];
const SEC_BY = Object.fromEntries(SECS.map(s => [s.id, s]));
function hash01(a, b, c) {
  let h = 2166136261;
  for (const ch of `${a}|${b}|${c}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
const exists = (sec, r, c) => hash01(sec, r, c) >= 0.03;
const ALL = [];
SECS.forEach(s => {
  const pts = s.pts.split(' ').map(q => q.split(',').map(Number));
  const x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0]));
  const y0 = Math.min(...pts.map(q => q[1])), y1 = Math.max(...pts.map(q => q[1]));
  const G = Math.min(1, Math.max(0, ((y0 + y1) / 2 - 250) / 447));      // 구역이 무대에서 얼마나 먼가 (0 가까움 ~ 1 멀리)
  for (let r = 1; r <= s.rows; r++) for (let c = 1; c <= s.cols; c++) if (exists(s.id, r, c)) {
    const rf = s.rows > 1 ? (r - 1) / (s.rows - 1) : 0;                   // 구역 안에서 앞줄 0 ~ 뒷줄 1
    const x = x0 + (c - .5) / s.cols * (x1 - x0);
    const d = Math.min(1, Math.abs(x - 414) / 290);                        // 중앙에서 얼마나 바깥인가
    const gd = .5 * G + .5 * rf;
    ALL.push({ sec: s.id, r, c, id: `${s.id}-${r}-${c}`, A: .45 * (1 - gd) + .55 * (1 - d) });
  }
});
const seatLabel = s => `${s.sec}구역 ${s.r}열 ${s.c}번`;

const FLOW = new URLSearchParams(location.search).get('flow') === '1';
/* ---------- 상태 ---------- */
let S = {};
function resetState() {
  try { if (S.clockWin) S.clockWin.close(); } catch (e) {}
  clearInterval(S.ot); clearInterval(S.tm); clearInterval(S.sn); clearInterval(S.cd); clearTimeout(S.qt);
  S = { diff: S.diff || 'normal', count: S.count || 2, want: S.want || 2, date: null, openSec: S.openSec || 5, taken: new Set(), sel: [], pc: { n: 0, s: 0 }, T: {}, sec: null, zoom: 40 };
}
function show(id) {
  $$('.page').forEach(p => p.classList.remove('on'));
  $('#' + id).classList.add('on');
  const flow = ['p-seat', 'p-info', 'p-ready', 'p-pay'].includes(id);
  $('#flowbar').hidden = !flow;
}

/* ---------- 홈 ---------- */
function bestKey() { return 'tkp_best_' + S.diff; }
function renderHome() {
  $('#h-title').textContent = EVENT;
  $('#fb-event').textContent = EVENT;
  $('#diff-hint').textContent = DIFF[S.diff].hint;
  const b = store.get(bestKey());
  $('#best').textContent = b ? `${DIFF[S.diff].label} 최고 기록: ${(+b).toFixed(2)}초` : `${DIFF[S.diff].label} 최고 기록이 아직 없어요`;
  $$('#seg-diff button').forEach(x => x.classList.toggle('on', x.dataset.v === S.diff));
  $$('#seg-count button').forEach(x => x.classList.toggle('on', +x.dataset.v === S.count));
  $$('#seg-date button').forEach(x => x.classList.toggle('on', +x.dataset.v === S.want));
  $$('#seg-sec button').forEach(x => x.classList.toggle('on', +x.dataset.v === S.openSec));
}
function goHome() {
  resetState();
  $('#btn-clock').hidden = true; $('#btn-book').classList.remove('go');
  $('#bk-title').textContent = '오픈 예정'; $('#bk-desc').textContent = '아래에서 연습을 설정하고 시작해 보세요.';
  $('#btn-start').hidden = false; $('#btn-cancel').hidden = true;
  $('#open-time').textContent = '연습을 시작하면 오픈 시간이 정해져요';
  $('#setup-card').style.opacity = 1; $('#setup-card').style.pointerEvents = '';
  renderHome(); show('p-home');
}
function seg(sel, key, num) {
  $(sel).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || S.openAt) return;
    S[key] = num ? +b.dataset.v : b.dataset.v; renderHome();
  });
}
function startPractice() {
  S.openAt = Date.now() + S.openSec * 1000; S.opened = false;
  $('#btn-start').hidden = true; $('#btn-cancel').hidden = false;
  $('#setup-card').style.opacity = .55; $('#setup-card').style.pointerEvents = 'none';
  $('#btn-cancel').style.pointerEvents = 'auto';
  $('#open-time').textContent = '오늘 20:00';
  $('#bk-desc').textContent = '공지된 일정에 맞춰 예매를 시작할 수 있어요. 서버 시간 창에서 20:00:00이 되면 눌러 보세요.';
  $('#btn-clock').hidden = false;
  openClock();
  S.ot = setInterval(() => {
    if (Date.now() >= S.openAt) {
      clearInterval(S.ot); S.opened = true;
      $('#bk-title').textContent = '지금 예매하세요!'; $('#btn-book').classList.add('go');
    }
  }, 50);
}
/* 서버 시간 창 (연습 시작 때 새 창으로 뜸) */
function openClock() {
  const url = `clock.html?t=${S.openAt}`;
  if (S.clockWin && !S.clockWin.closed) { S.clockWin.focus(); return; }
  S.clockWin = window.open(url, 'tkp_clock', 'popup,width=780,height=560');
  if (!S.clockWin) toast('서버 시간 창이 막혔어요. “서버 시간 창 열기”를 눌러 주세요');
}
/* 예매하기 → 오픈 시각(20:00)이 되어야 눌림. 그 전에는 아무 반응 없음 */
function onBook() {
  if (!S.openAt) return toast('먼저 아래에서 “연습 시작”을 눌러 주세요');
  if (!S.opened) return;
  const url = `index.html?flow=1&d=${S.diff}&n=${S.count}&w=${S.want}&t=${S.openAt}`;
  if (S.win && !S.win.closed) { S.win.focus(); return; }
  S.win = window.open(url, 'tkp_booking', 'popup,width=1100,height=800');
  if (!S.win) { location.href = url + '&nw=1'; return; }   // 새 창이 막히면 같은 창에서 연다
  clearInterval(S.cd);
  S.cd = setInterval(() => { if (S.win.closed) { clearInterval(S.cd); goHome(); } }, 500);
}
/* 새 창 안: 바로 대기열로 들어간다 */
function startFlow() {
  document.title = '예매 · 티켓팅 연습장';
  S.T.open = performance.now() - Math.max(0, Date.now() - S.openAt);
  S.T.click = performance.now();
  enterQueue();
}
function exitFlow() {
  if (window.opener) { window.close(); setTimeout(() => { location.href = 'index.html'; }, 300); }
  else location.href = 'index.html';
}
/* 날짜·회차 선택 (달력) */
function renderCal() {
  const first = new Date(2027, 0, 1).getDay(); let h = '';
  const cells = [];
  for (let i = first - 1; i >= 0; i--) cells.push({ d: 31 - i, out: true });
  for (let d = 1; d <= 31; d++) cells.push({ d });
  for (let d = 1; cells.length % 7; d++) cells.push({ d, out: true });
  cells.forEach((c, i) => {
    const ok = !c.out && DATES[c.d], sun = i % 7 === 0;
    h += `<button class="cal-d${ok ? ' ok' : ''}${sun ? ' sun' : ''}${S.date === c.d && ok ? ' sel' : ''}" ${ok ? `data-d="${c.d}"` : 'disabled'}>${c.d}</button>`;
  });
  $('#cal-grid').innerHTML = h;
  $('#cal-times').innerHTML = S.date ? `<button class="time-chip">${DATES[S.date].t}</button>` : '<span class="time-hint">날짜를 선택해 주세요</span>';
  $('#btn-date-go').disabled = !S.date;
}
function dateGo() {
  if (!S.date) return;
  S.T.date = performance.now(); enterSeat();
}
function exitFlow() {
  if (window.opener) { window.close(); setTimeout(() => { location.href = 'index.html'; }, 300); }
  else location.href = 'index.html';
}

/* ---------- 대기열 ---------- */
function enterQueue() {
  show('p-queue');
  const d = DIFF[S.diff]; let n = Math.round(d.queue / 20 + Math.random() * 40);
  $('#q-n').textContent = n;
  const start = Date.now();
  const step = () => {
    const left = d.queue - (Date.now() - start);
    if (left <= 0) { S.T.queue = performance.now(); S.date = null; renderCal(); return show('p-date'); }
    n = Math.max(0, Math.round(n * .7 - 1)); $('#q-n').textContent = n;
    S.qt = setTimeout(step, 350);
  };
  S.qt = setTimeout(step, 350);
}

/* ---------- 좌석 선택 ---------- */
function initSeats() {
  // 선예매 뒤 남은 좌석: 앞줄·중앙은 거의 없고 뒷줄·바깥쪽만 남아 있다
  const d = DIFF[S.diff];
  const free = [];
  S.cnt = {};
  SECS.forEach(x => { S.cnt[x.id] = 0; });
  ALL.forEach(a => {
    const A = a.A + (Math.random() - .5) * .12;
    if (Math.random() < Math.min(.9, Math.max(0, (d.thr - A) * 2.4))) { free.push({ a, key: a.A + (Math.random() - .5) * .16 }); S.cnt[a.sec]++; }
    else S.taken.add(a.id);
  });
  // 오픈 시각부터 좋은 자리(앞·중앙)가 서서히 한 자리씩 팔려 나간다
  S.order = free.sort((x, y) => y.key - x.key).map(x => x.a);
  S.sold = 0;
  S.floor = Math.max(30, Math.round(S.order.length * .08));
  sellDown();                     // 대기열·날짜 선택에 걸린 시간만큼 이미 팔렸다
  S.sn = setInterval(sellDown, 250);
}
function sellDown() {
  const d = DIFF[S.diff];
  const elapsed = Math.max(0, (Date.now() - S.openAt) / 1000);
  const target = Math.min(S.order.length - S.floor, Math.floor(elapsed * d.rate));
  while (S.sold < target) {
    const a = S.order[S.sold++];
    if (S.sel.some(x => x.id === a.id)) continue;      // 내가 잡은 좌석은 지켜진다
    S.taken.add(a.id); S.cnt[a.sec]--;
    if (S.sec === a.sec && !$('#seatview').hidden) {
      const b = $(`#grid .s[data-id="${a.id}"]`);
      if (b) { b.classList.remove('free'); b.classList.add('taken'); b.setAttribute('aria-label', '선택 불가'); }
    }
  }
  $$('#map-svg .sec').forEach(g => g.classList.toggle('sold', S.cnt[g.dataset.id] === 0));
}
function enterSeat() {
  initSeats(); renderOverview(); $('#fb-date').textContent = dateTxt(S.date);
  $('#overview').hidden = false; $('#seatview').hidden = true;
  $('#panel-seats').hidden = false; $('#panel-price').hidden = true;
  $('#maparea').style.pointerEvents = '';
  renderSel(); show('p-seat');
  startTimer('좌석 선택 시간', 600);
  newCaptcha(); $('#cap-modal').hidden = false; $('#cap-in').value = ''; $('#cap-ok').disabled = true; $('#cap-err').hidden = true;
  S.T.capStart = performance.now();
  setTimeout(() => $('#cap-in').focus(), 50);
}
function remain(id) { return S.cnt[id]; }
function renderOverview() {
  let h = `<polygon class="deco" points="277,170 562,170 562,228 277,228" rx="8"/><text class="deco-t" x="419" y="199">STAGE</text>
  <polygon class="deco" points="358,228 418,228 418,302 358,302"/><polygon class="deco" points="410,228 430,228 430,302 410,302"/>
  <polygon class="deco" points="358,302 470,302 470,390 358,390"/>
  <polygon class="deco" points="369,610 460,610 460,668 369,668"/><text class="deco-t" style="font-size:12px" x="414" y="639">CONSOLE</text>`;
  SECS.forEach(s => {
    const xs = s.pts.split(' ').map(p => p.split(',').map(Number));
    const cx = s.lx ?? (Math.min(...xs.map(p => p[0])) + Math.max(...xs.map(p => p[0]))) / 2;
    const cy = s.ly ?? (Math.min(...xs.map(p => p[1])) + Math.max(...xs.map(p => p[1]))) / 2;
    const sold = remain(s.id) === 0;
    if (s.deco) h += `<polygon class="deco" points="${s.deco}"/>`;
    h += `<g class="sec ${s.cls === 'VIP' ? 'vip' : 'r'}${sold ? ' sold' : ''}" data-id="${s.id}" role="button" aria-label="${s.id}구역"><polygon points="${s.pts}"/><text x="${cx}" y="${cy}">${s.id}${/\d/.test(s.id) ? '구역' : ''}</text></g>`;
  });
  $('#map-svg').innerHTML = h;
}
function openSection(id) {
  if (remain(id) === 0) return toast('매진된 구역이에요');
  S.sec = id; S.zoom = 40;
  $('#overview').hidden = true; $('#seatview').hidden = false;
  renderGrid();
}
function renderGrid() {
  const s = SEC_BY[S.sec];
  $('#sv-title').textContent = `${s.id}구역 · ${s.cls}석 ${won(PRICE[s.cls])}`;
  document.documentElement.style.setProperty('--cell', S.zoom + 'px');
  const cls = s.cls === 'VIP' ? 'vip' : 'r';
  let h = '';
  for (let r = 1; r <= s.rows; r++) {
    h += `<div class="srow"><span class="rl">${r}</span>`;
    for (let c = 1; c <= s.cols; c++) {
      if (!exists(s.id, r, c)) { h += '<span class="s gap"></span>'; continue; }
      const id = `${s.id}-${r}-${c}`;
      const st = S.sel.some(x => x.id === id) ? 'mine' : S.taken.has(id) ? 'taken' : 'free';
      h += `<button class="s ${st} ${cls}" data-id="${id}" data-r="${r}" data-c="${c}" aria-label="${r}열 ${c}번 ${st === 'taken' ? '선택 불가' : ''}"></button>`;
    }
    h += '</div>';
  }
  $('#grid').innerHTML = h;
}
function clickSeat(btn) {
  const id = btn.dataset.id; const r = +btn.dataset.r, c = +btn.dataset.c;
  const at = S.sel.findIndex(x => x.id === id);
  if (at >= 0) { S.sel.splice(at, 1); btn.classList.remove('mine'); btn.classList.add('free'); return renderSel(); }
  if (S.taken.has(id)) return toast('이미 선택된 좌석입니다');
  if (S.sel.length >= S.count) return toast(`최대 ${S.count}매까지 선택할 수 있어요`);
  if (S.sel.length && SEC_BY[S.sel[0].sec].cls !== SEC_BY[S.sec].cls) return toast('같은 등급 좌석만 함께 선택할 수 있어요');
  S.sel.push({ sec: S.sec, r, c, id });
  btn.classList.remove('free'); btn.classList.add('mine');
  renderSel();
}
function renderSel() {
  $('#sel-n').textContent = S.sel.length;
  $('#btn-seat-done').disabled = !S.sel.length;
  $('#sel-list').innerHTML = S.sel.length ? S.sel.map(x => {
    const cls = SEC_BY[x.sec].cls;
    return `<div class="sel-item"><div><b>${cls}석</b><small>${seatLabel(x)}</small></div><span class="pr">${won(PRICE[cls])}</span><button data-rm="${x.id}" aria-label="삭제">✕</button></div>`;
  }).join('') : '<p class="empty">선택한 좌석이 없습니다.</p>';
}
function removeSeat(id) {
  S.sel = S.sel.filter(x => x.id !== id); renderSel();
  const b = $(`#grid .s[data-id="${id}"]`); if (b) { b.classList.remove('mine'); b.classList.add(S.taken.has(id) ? 'taken' : 'free'); }
}

/* ---------- 캡차 ---------- */
let capText = '';
function newCaptcha() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; capText = '';
  for (let i = 0; i < 6; i++) capText += L[Math.floor(Math.random() * L.length)];
  const cv = $('#cap'), g = cv.getContext('2d'), n = DIFF[S.diff].noise;
  g.fillStyle = '#142086'; g.fillRect(0, 0, 176, 58);
  for (let i = 0; i < n * 5; i++) { g.fillStyle = `rgba(120,${150 + Math.random() * 100 | 0},255,${Math.random() * .7})`; g.fillRect(Math.random() * 176, Math.random() * 58, 1.5, 1.5); }
  g.font = 'bold 22px monospace'; g.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) {
    g.save(); g.translate(20 + i * 24, 29 + (Math.random() - .5) * (n / 8)); g.rotate((Math.random() - .5) * n / 150);
    g.fillStyle = '#35e0ff'; g.fillText(capText[i], -8, 0); g.restore();
  }
  g.strokeStyle = '#ff5a8a'; g.lineWidth = 1.2;
  for (let i = 0; i < 1 + n / 40; i++) { g.beginPath(); g.moveTo(8, 12 + Math.random() * 34); g.lineTo(168, 12 + Math.random() * 34); g.stroke(); }
}
function submitCaptcha() {
  const v = $('#cap-in').value.trim().toUpperCase();
  if (v.length < 6) return;
  if (v !== capText) {
    $('#cap-err').hidden = false; const m = $('.modal-card'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake');
    $('#cap-in').value = ''; $('#cap-ok').disabled = true; newCaptcha(); return;
  }
  S.T.cap = performance.now(); $('#cap-modal').hidden = true;
}

/* ---------- 타이머 ---------- */
function startTimer(label, sec) {
  clearInterval(S.tm);
  S.deadline = Date.now() + sec * 1000 * DIFF[S.diff].time;
  $('#tlabel').textContent = label; tick();
  S.tm = setInterval(tick, 250);
}
function tick() {
  const ms = S.deadline - Date.now();
  if (ms <= 0) { clearInterval(S.tm); return fail('시간 초과', '제한 시간이 지나 좌석이 풀렸어요. 조금 더 빠르게 해 봐요!'); }
  const s = Math.ceil(ms / 1000);
  $('#tval').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function fail(t, m) {
  clearInterval(S.tm); clearInterval(S.sn); clearInterval(S.cd); clearTimeout(S.qt);
  $('#fail-title').textContent = t; $('#fail-msg').textContent = m; show('p-fail');
}

/* ---------- 가격 선택 ---------- */
function seatsDone() {
  if (!S.sel.length) return;
  S.T.seat = performance.now();
  S.pc = { n: S.sel.length, s: 0 };
  const cls = SEC_BY[S.sel[0].sec].cls, p = PRICE[cls];
  $('#pr-cls').textContent = cls + '석';
  $('#pr-seats').textContent = seatLabel(S.sel[0]) + (S.sel.length > 1 ? ` 외 ${S.sel.length - 1}건` : '');
  $('#pr-n-price').textContent = won(p); $('#pr-s-price').textContent = won(Math.round(p * .7));
  $('#panel-seats').hidden = true; $('#panel-price').hidden = false;
  $('#maparea').style.pointerEvents = 'none';
  S.pc = { n: 0, s: 0 }; renderPrice();
  startTimer('예매 가능 시간', 420);
}
function renderPrice() {
  const L = S.sel.length, sum = S.pc.n + S.pc.s, p = PRICE[SEC_BY[S.sel[0].sec].cls];
  $('#pr-n').textContent = S.pc.n; $('#pr-s').textContent = S.pc.s; $('#pr-cnt').textContent = `${sum}/${L}`;
  $$('.stepper button').forEach(b => { const d = +b.dataset.d; b.disabled = d > 0 ? sum >= L : S.pc[b.dataset.t] <= 0; });
  const tot = S.pc.n * p + S.pc.s * Math.round(p * .7);
  $('#pr-total').textContent = won(tot);
  $('#btn-price-done').disabled = sum !== L;
  $('#btn-price-done').textContent = sum === L ? `${L}매 예매하기` : '예매하기';
}
const ticketTotal = () => { const p = PRICE[SEC_BY[S.sel[0].sec].cls]; return S.pc.n * p + S.pc.s * Math.round(p * .7); };

/* ---------- 정보 입력 ---------- */
function priceDone() {
  S.T.price = performance.now(); clearInterval(S.sn);
  $('#agree-all').checked = false; $$('.ag').forEach(x => x.checked = false); $('#btn-info-done').disabled = true;
  show('p-info'); $('#p-info').scrollTop = 0;
}
function packFee() { const r = $('#pack input:checked'); return r ? +r.value : 0; }
function infoDone() {
  S.T.info = performance.now();
  const L = S.sel.length, p = PRICE[SEC_BY[S.sel[0].sec].cls], t = ticketTotal(), pk = packFee() * 1;
  S.fee = FEE * L; S.pack = pk; S.total = t + S.fee + DELIV + pk;
  $('#rd-date').textContent = `2027.01.${String(S.date).padStart(2, "0")}(${DATES[S.date].w}) 오후 ${DATES[S.date].ap.replace(' PM', '')}`; $('#rd-title').textContent = EVENT;
  $('#rd-cls').textContent = SEC_BY[S.sel[0].sec].cls + '석 ' + L;
  $('#rd-seats').innerHTML = S.sel.map(seatLabel).join('<br>');
  const lines = []; if (S.pc.n) lines.push(...Array(S.pc.n).fill('일반 ' + won(p))); if (S.pc.s) lines.push(...Array(S.pc.s).fill('수험생할인 ' + won(Math.round(p * .7))));
  $('#rd-prices').innerHTML = lines.join('<br>');
  $('#sm-t').textContent = won(t); $('#sm-f').textContent = '+' + won(S.fee); $('#sm-d').textContent = '+' + won(DELIV); $('#sm-p').textContent = '+' + won(pk); $('#sm-all').textContent = won(S.total);
  startTimer('결제 가능 시간', 600);
  show('p-ready');
}
function toPay() { S.T.ready = performance.now(); $$('.pay-amt').forEach(e => e.textContent = won(S.total)); show('p-pay'); }
function drawQR() {
  const g = $('#qr').getContext('2d'), n = 25, u = 180 / n;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 180, 180); g.fillStyle = '#111';
  const fin = (x, y) => { g.fillRect(x * u, y * u, 7 * u, 7 * u); g.fillStyle = '#fff'; g.fillRect((x + 1) * u, (y + 1) * u, 5 * u, 5 * u); g.fillStyle = '#111'; g.fillRect((x + 2) * u, (y + 2) * u, 3 * u, 3 * u); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) continue;
    if (Math.random() < .5) g.fillRect(x * u, y * u, u, u);
  }
  fin(0, 0); fin(18, 0); fin(0, 18);
}
function payGo() {
  const m = $('#pay-list input:checked').value;
  if (m === 'X') return toast('연습에서는 선택할 수 없어요');
  if (m === 'Q') { drawQR(); show('p-qr'); $('#flowbar').hidden = true; } else complete();
}

/* ---------- 결과 ---------- */
function complete() {
  clearInterval(S.tm); S.T.pay = performance.now();
  const T = S.T, sec = (a, b) => ((b - a) / 1000).toFixed(2) + '초';
  const total = (T.pay - T.open) / 1000;
  const bk = bestKey(), old = parseFloat(store.get(bk));
  const isBest = !(old > 0) || total < old; if (isBest) store.set(bk, String(total));
  $('#rs-total').textContent = total.toFixed(2) + '초';
  $('#rs-best').textContent = isBest ? '🏆 새 최고 기록!' : `최고 기록 ${old.toFixed(2)}초`;
  $('#rs-tbl').innerHTML = [
    ['예매하기 누르기 (오픈 후)', sec(T.open, T.click)], ['대기열 통과', sec(T.click, T.queue)], ['날짜 선택', sec(T.queue, T.date)], ['보안문자 입력', sec(T.capStart, T.cap)],
    ['좌석 고르기', sec(T.cap, T.seat)], ['가격 선택', sec(T.seat, T.price)], ['정보 입력·약관', sec(T.price, T.info)], ['결제', sec(T.info, T.pay)]
  ].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  const sel = S.sel, cls = SEC_BY[sel[0].sec].cls;
  const together = sel.length > 1 && sel.every(x => x.sec === sel[0].sec && x.r === sel[0].r) && Math.max(...sel.map(x => x.c)) - Math.min(...sel.map(x => x.c)) === sel.length - 1;
  $('#rs-seat').innerHTML = `${dateTxt(S.date)} · ${S.date === S.want ? '희망 날짜 ✅' : `희망 날짜(${S.want}일)와 달라요 ⚠️`}<br>${cls}석 ${sel.length}매 (${DIFF[S.diff].label})<br>${sel.map(seatLabel).join(' · ')}<br>` + (sel.length > 1 ? (together ? '✅ 연석(붙은 자리) 성공!' : '연석은 아니에요. 붙은 자리를 노려 봐요!') : '');
  show('p-result');
}

/* ---------- 연결 ---------- */
function init() {
  $$('.ver').forEach(e => e.textContent = VERSION);
  resetState(); renderHome();
  if (FLOW) { const q = new URLSearchParams(location.search); S.diff = DIFF[q.get('d')] ? q.get('d') : 'normal'; S.count = Math.min(4, Math.max(1, +q.get('n') || 2)); S.want = DATES[+q.get('w')] ? +q.get('w') : 2; S.openAt = +q.get('t') || Date.now(); startFlow(); if (q.get('nw')) setTimeout(() => toast('새 창이 막혀서 이 창에서 열렸어요. 주소창 옆에서 팝업을 허용하면 새 창으로 열려요.'), 400); }
  else show('p-home');
  seg('#seg-diff', 'diff', false); seg('#seg-count', 'count', true); seg('#seg-sec', 'openSec', true); seg('#seg-date', 'want', true);
  $('#cal-grid').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { S.date = +b.dataset.d; renderCal(); } });
  $('#cal-prev').onclick = $('#cal-next').onclick = () => toast('공연일이 있는 달만 볼 수 있어요');
  $('#btn-date-go').onclick = dateGo;
  $('#btn-start').onclick = startPractice;
  $('#btn-cancel').onclick = goHome;
  $('#btn-book').onclick = onBook;
  $('#btn-quit').onclick = () => { if (confirm('연습을 그만할까요?')) FLOW ? exitFlow() : goHome(); };
  $('#btn-again').onclick = () => FLOW ? exitFlow() : goHome(); $('#btn-retry').onclick = $('#btn-again').onclick;
  $('#btn-clock').onclick = openClock;
  $('#map-svg').addEventListener('click', e => { const g = e.target.closest('.sec'); if (g) openSection(g.dataset.id); });
  $('#btn-sv-back').onclick = () => { $('#seatview').hidden = true; $('#overview').hidden = false; S.sec = null; renderOverview(); };
  $('#z-in').onclick = () => { S.zoom = Math.min(60, S.zoom + 8); renderGrid(); };
  $('#z-out').onclick = () => { S.zoom = Math.max(26, S.zoom - 8); renderGrid(); };
  $('#grid').addEventListener('click', e => { const b = e.target.closest('.s'); if (b && b.dataset.id) clickSeat(b); });
  $('#sel-list').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) removeSeat(b.dataset.rm); });
  $('#btn-clear').onclick = () => [...S.sel].forEach(x => removeSeat(x.id));
  $('#btn-seat-done').onclick = seatsDone;
  $('#btn-price-back').onclick = () => { $('#panel-price').hidden = true; $('#panel-seats').hidden = false; $('#maparea').style.pointerEvents = ''; startTimer('좌석 선택 시간', 420); };
  $('#panel-price').addEventListener('click', e => { const b = e.target.closest('.stepper button'); if (!b || b.disabled) return; S.pc[b.dataset.t] += +b.dataset.d; renderPrice(); });
  $('#btn-price-done').onclick = priceDone;
  $('#cap-refresh').onclick = () => { newCaptcha(); $('#cap-in').focus(); };
  $('#cap-in').addEventListener('input', e => { e.target.value = e.target.value.replace(/[^a-zA-Z]/g, ''); $('#cap-ok').disabled = e.target.value.length < 6; });
  $('#cap-in').addEventListener('keydown', e => { if (e.key === 'Enter') submitCaptcha(); });
  $('#cap-ok').onclick = submitCaptcha;
  $('#btn-info-back').onclick = () => { show('p-seat'); };
  $('#agree-all').onchange = e => { $$('.ag').forEach(x => x.checked = e.target.checked); chkAgree(); };
  $$('.ag').forEach(x => x.onchange = chkAgree);
  $('#btn-info-done').onclick = infoDone;
  $$('[data-toast]').forEach(b => b.onclick = () => toast(b.dataset.toast));
  $('#btn-ready-go').onclick = toPay;
  $('#btn-pay').onclick = payGo;
  $('#btn-qr-done').onclick = complete;
}
function chkAgree() {
  const a = $$('.ag'); $('#agree-all').checked = a.every(x => x.checked);
  $('#btn-info-done').disabled = !a.every(x => x.checked);
}
init();
