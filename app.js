// ----- 引导页 -----
const overlay = document.getElementById('onboarding-overlay');
const cityInput = document.getElementById('city-input');
const langInput = document.getElementById('lang-input');
const saveBtn = document.getElementById('save-btn');

window.onload = function() {
  const savedCity = localStorage.getItem('vibe_city');
  const savedLang = localStorage.getItem('vibe_lang');
  if (!savedCity || !savedLang) {
    overlay.classList.remove('hidden');
  }
  saveBtn.onclick = function() {
    const city = cityInput.value.trim();
    const lang = langInput.value;
    if (city) {
      localStorage.setItem('vibe_city', city);
      localStorage.setItem('vibe_lang', lang);
      overlay.classList.add('hidden');
    } else {
      cityInput.style.border = '2px solid red';
      cityInput.placeholder = '请输入城市名';
    }
  };
};

// ----- 琴弦滑动 -----
const strings = document.querySelectorAll('.string');
const textDisplay = document.getElementById('text-display');
const audio = new Audio('chord.wav');
audio.volume = 1;

let done = false;
let strumSet = new Set();

function handleStrum(e) {
  if (done) return;
  e.preventDefault();
  let x, y;
  if (e.touches) { x = e.touches[0].clientX; y = e.touches[0].clientY; }
  else { x = e.clientX; y = e.clientY; }

  strings.forEach(s => {
    const r = s.getBoundingClientRect();
    if (x >= r.left-15 && x <= r.right+15 && y >= r.top && y <= r.bottom) {
      const idx = s.getAttribute('data-index');
      if (!strumSet.has(idx)) {
        strumSet.add(idx);
        s.classList.add('strummed');
        if (navigator.vibrate) navigator.vibrate(15);
        setTimeout(() => s.classList.remove('strummed'), 200);
        if (strumSet.size === 1) {
          audio.currentTime = 0;
          audio.play().catch(()=>{});
        }
        if (strumSet.size >= 5) {
          done = true;
          startMagic();
        }
      }
    }
  });
}

function resetStrum() { if (!done) strumSet.clear(); }

const container = document.getElementById('strings-container');
container.addEventListener('touchmove', handleStrum, {passive: false});
container.addEventListener('mousemove', (e) => { if (e.buttons===1) handleStrum(e); });
document.addEventListener('touchend', resetStrum);
document.addEventListener('mouseup', resetStrum);

// ----- 请求云函数 -----
async function startMagic() {
  textDisplay.style.opacity = 0;
  container.classList.add('fade-out');
  const city = localStorage.getItem('vibe_city');
  const lang = localStorage.getItem('vibe_lang');
  try {
    const resp = await fetch('/api/get-song', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({city, language: lang})
    });
    const data = await resp.json();
    setTimeout(() => {
      textDisplay.classList.add('playing-state');
      if (data.success) {
        document.getElementById('bilibili-player').src =
          'https://player.bilibili.com/player.html?bvid=' + data.bvid + '&autoplay=1&muted=0&danmaku=0';
        textDisplay.innerHTML = '<div style="font-size:1.6rem;margin-bottom:12px;">' + data.vibe_reason + '</div><div style="font-size:1rem;opacity:0.7;">🎵 ' + data.title + '</div>';
      } else {
        textDisplay.innerText = data.error || '出错了';
      }
      textDisplay.style.opacity = 1;
    }, 1000);
  } catch(e) {
    setTimeout(() => {
      textDisplay.classList.add('playing-state');
      textDisplay.innerText = '无法连接氛围…';
      textDisplay.style.opacity = 1;
    }, 1000);
  }
}