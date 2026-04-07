/* ============================================================
   PHARMASIM · AI Anatomy Intelligence
   script.js — all original functionality preserved
   ============================================================ */

/* ── PARTICLE CANVAS ──────────────────────────────────────── */
(function(){
  const cv = document.getElementById('particles');
  const cx = cv.getContext('2d');
  let W, H, pts = [];
  const N = 65, LINK = 140;
  const COLS = ['#00e5c8','#7b6fff','#a8ffd4'];

  function init(){
    W = cv.width = innerWidth;
    H = cv.height = innerHeight;
    pts = Array.from({length: N}, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - .5) * .38,
      vy: (Math.random() - .5) * .38,
      r: Math.random() * 1.6 + .5,
      c: COLS[0 | Math.random() * COLS.length],
      a: Math.random() * .45 + .18
    }));
  }

  function frame(){
    cx.clearRect(0, 0, W, H);

    // draw connections
    for(let i = 0; i < pts.length; i++){
      for(let j = i + 1; j < pts.length; j++){
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const d = Math.hypot(dx, dy);
        if(d < LINK){
          cx.beginPath();
          cx.strokeStyle = `rgba(0,229,200,${(1 - d / LINK) * .13})`;
          cx.lineWidth = .6;
          cx.moveTo(pts[i].x, pts[i].y);
          cx.lineTo(pts[j].x, pts[j].y);
          cx.stroke();
        }
      }
    }

    // draw dots
    pts.forEach(p => {
      cx.beginPath();
      cx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      cx.fillStyle = p.c;
      cx.globalAlpha = p.a;
      cx.fill();
      cx.globalAlpha = 1;
      p.x += p.vx; p.y += p.vy;
      if(p.x < 0 || p.x > W) p.vx *= -1;
      if(p.y < 0 || p.y > H) p.vy *= -1;
    });

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', init);
  init(); frame();
})();


/* ── DECO DOTS ────────────────────────────────────────────── */
const dg = document.getElementById('decoGrid');
for(let i = 0; i < 25; i++){
  const s = document.createElement('span');
  dg.appendChild(s);
}


/* ── ELEMENT REFS ─────────────────────────────────────────── */
const chatWin  = document.getElementById('chatWin');
const chatFab  = document.getElementById('chatFab');
const chatBox  = document.getElementById('chatBox');
const inputEl  = document.getElementById('userInput');
const sendBtn  = document.getElementById('sendBtn');
const micBtn   = document.getElementById('micBtn');


/* ── WELCOME CARD ─────────────────────────────────────────── */
function injectWelcome(){
  const card = document.createElement('div');
  card.className = 'welcome-card';
  card.innerHTML = `
    <div class="wc-head">👋 Welcome to PharmaSim</div>
    <div class="wc-body">I'm your AI anatomy guide. Ask about human anatomy, drug interactions, procedures, or guided simulations.</div>
    <div class="chips">
      <div class="chip" onclick="quickAsk('Explain the cardiovascular system')">Cardiovascular</div>
      <div class="chip" onclick="quickAsk('Show nervous system overview')">Nervous System</div>
      <div class="chip" onclick="quickAsk('Digestive system walkthrough')">Digestive</div>
      <div class="chip" onclick="quickAsk('Respiratory system guide')">Respiratory</div>
    </div>`;
  chatBox.appendChild(card);
}
injectWelcome();


/* ── TOGGLE CHAT ──────────────────────────────────────────── */
function toggleChat(){
  const open = chatWin.classList.toggle('open');
  chatFab.style.display = open ? 'none' : 'flex';
  if(open) setTimeout(() => inputEl.focus(), 380);
}


/* ── QUICK ASK ────────────────────────────────────────────── */
function quickAsk(text){
  inputEl.value = text;
  sendMessage();
}


/* ── SEND ─────────────────────────────────────────────────── */
sendBtn.onclick = sendMessage;
inputEl.addEventListener('keydown', e => {
  if(e.key === 'Enter'){ e.preventDefault(); sendMessage(); }
});

function sendMessage(){
  const msg = inputEl.value.trim();
  if(!msg) return;
  addMessage(msg, 'user');
  inputEl.value = '';
  const td = addTyping();

  fetch('http://localhost:5005/webhooks/rest/webhook', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({sender: 'user', message: msg})
  })
  .then(r => r.json())
  .then(data => {
    td.remove();
    if(!data || !data.length){
      addMessage("I didn't catch that — could you rephrase?", 'bot');
      return;
    }
    data.forEach(d => { if(d.text) addMessage(d.text, 'bot'); });
  })
  .catch(() => {
    td.remove();
    addMessage('Server not responding. Please check your connection.', 'bot');
  });
}


/* ── ADD MESSAGE ──────────────────────────────────────────── */
function addMessage(text, type){
  const now = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  const wrap = document.createElement('div');
  wrap.className = 'msg-wrap';
  const div = document.createElement('div');
  div.className = `msg ${type}`;
  div.textContent = text;
  const meta = document.createElement('div');
  meta.className = `msg-meta ${type === 'user' ? 'right' : 'left'}`;
  meta.textContent = now;
  wrap.appendChild(div);
  wrap.appendChild(meta);
  chatBox.appendChild(wrap);
  chatBox.scrollTo({top: chatBox.scrollHeight, behavior: 'smooth'});
}


/* ── TYPING INDICATOR ─────────────────────────────────────── */
function addTyping(){
  const d = document.createElement('div');
  d.className = 'typing-dots';
  d.innerHTML = '<span></span><span></span><span></span>';
  chatBox.appendChild(d);
  chatBox.scrollTo({top: chatBox.scrollHeight, behavior: 'smooth'});
  return d;
}


/* ── VOICE ────────────────────────────────────────────────── */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if(SR){
  const rec = new SR();
  rec.lang = 'en-US';
  let active = false;

  micBtn.onclick = () => {
    if(active){ rec.stop(); return; }
    rec.start(); active = true;
    micBtn.classList.add('mic-active');
  };
  rec.onresult = e => {
    inputEl.value = e.results[0][0].transcript;
    sendMessage();
  };
  rec.onend = () => {
    active = false;
    micBtn.classList.remove('mic-active');
  };
} else {
  micBtn.style.opacity = '.3';
  micBtn.style.cursor  = 'not-allowed';
  micBtn.onclick = () => {};
}


/* ── TYPING INTRO STRIP ───────────────────────────────────── */
const introLines = [
  'Visualizing human anatomy in real time.',
  'Guiding pharmacy students through complex procedures.',
  'Ask via voice or text — anytime, anywhere.',
  'Powered by intelligent simulation & RASA NLU.'
];

let li = 0, ci = 0;
const te = document.getElementById('typingText');

function typeNext(){
  if(li >= introLines.length){ li = 0; te.textContent = ''; }
  if(ci < introLines[li].length){
    te.textContent += introLines[li][ci++];
    setTimeout(typeNext, 42);
  } else {
    setTimeout(() => { te.textContent += ' '; li++; ci = 0; typeNext(); }, 1500);
  }
}
setTimeout(typeNext, 2400);
