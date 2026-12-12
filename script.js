const $ = selector => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function toggleMenu(open) {
  $('header').classList.toggle('open', open);
  $('.menu').setAttribute('aria-expanded', open);
}

$('.menu').addEventListener('click', () => toggleMenu(!$('header').classList.contains('open')));
document.addEventListener('click', event => {
  if (!event.target.closest('.menu')) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('header').classList.contains('open')) {
    toggleMenu(false);
    $('.menu').focus();
  }
});

const dialog = $('dialog');
$('.detail').addEventListener('click', () => dialog.showModal());
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
});

const reveals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      entry.target.classList.remove('waiting');
      reveals.unobserve(entry.target);
    }
  }
}, {rootMargin:'0px 0px -24px'});
document.querySelectorAll('[data-enter]').forEach(element => {
  if (element.getBoundingClientRect().top > innerHeight) element.classList.add('waiting');
  reveals.observe(element);
});

// The contour drawings share a coordinate system, but have independent gradients.
function illustration(selector, content) {
  const name = selector.slice(1);
  $(selector).innerHTML = `<svg viewBox="0 0 600 300">
    <defs>
      <linearGradient id="${name}" x1="0" x2="1" y1="0" y2="0.8">
        <stop stop-color="currentColor"/><stop offset=".38" stop-color="#fff"/>
        <stop offset=".6" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".28"/>
      </linearGradient>
    </defs>
    <g class="float" stroke="url(#${name})">${content}</g>
  </svg>`;
}

const repeat = (count, generate) => Array.from({length:count}, (_, i) => generate(i)).join('');
illustration('.database', `
  <g transform="rotate(-12 300 150)">
    <ellipse class="orbit" cx="300" cy="158" rx="224" ry="63" stroke-dasharray="3 7"/>
    ${repeat(3, i => `<g transform="translate(0 ${113-i*52})">
      ${repeat(14, j => `<ellipse cx="300" cy="${104-j*2.35}" rx="92" ry="32" fill="#141028" fill-opacity=".29"/>`)}
      ${repeat(12, j => `<ellipse cx="300" cy="73" rx="${j*7.4}" ry="${j*2.54}" opacity=".72"/>`)}
    </g>`)}
    <ellipse class="trace" cx="300" cy="158" rx="224" ry="63" stroke-width="3" stroke-dasharray="12 788"/>
  </g>`);
illustration('.calendar', `
  <g transform="translate(300 160) rotate(14) skewX(-9) scale(.9)">
    ${repeat(12, i => `<rect x="-115" y="${-61-i*2.4}" width="226" height="164" rx="18" fill="#0b1c2b" fill-opacity=".32"/>`)}
    <path stroke="currentColor" d="M-115-45H110"/>
    ${repeat(4, i => `<rect x="${-80+i*49}" y="-110" width="13" height="40" rx="6.5" fill="#123046" stroke-width="2"/>`)}
    ${repeat(15, i => `<rect x="${-93+i%5*39}" y="${-28+Math.floor(i/5)*31}" rx="5" width="26" height="22" fill="currentColor" fill-opacity="${i===8 ? 1 : .12}"/>`)}
    <rect class="trace" x="-115" y="-87" width="226" height="164" rx="18" stroke-width="3" stroke-dasharray="45 755"/>
  </g>`);
illustration('.activity', repeat(64, i => {
  const y = 119 + i*1.2;
  const x = 278 + i*.72;
  return `<path opacity="${.35 + i/100}" d="M35 ${y} H${x-123} q20 0 32 -26 t25 18 t22 12 L${x} ${y-85-i*.48} l32 180 28 -100 q14 -48 31 -10 t32 11 H565"/>`;
}) + '<path class="trace" stroke-width="3" stroke-dasharray="28 772" d="M35 158H222L256 175 299 46 330 231 372 122 421 158H565"/>');
illustration('.docs', `
  <g transform="translate(300 156) rotate(-18) skewX(9) scale(.97 .74)">
    ${repeat(18, i => `<rect x="${-117+i*2.7}" y="${-78-i*4}" width="177" height="216" rx="13" fill="#09201f" fill-opacity=".52"/>`)}
    ${repeat(10, i => `<path stroke="currentColor" stroke-width="${i ? 2 : 7}" d="M-41 ${i*16-112} h${i%3 ? 120 : 70}"/>`)}
    <rect class="trace" x="-71" y="-146" width="177" height="216" rx="13" stroke-width="3" stroke-dasharray="38 762"/>
  </g>`);

// Two ribbons run out to the edges of the contact section.
$('.waves').innerHTML = `<svg viewBox="0 0 1440 520" preserveAspectRatio="none">
  ${repeat(2, side => `<g>${repeat(42, i => {
    const y = 180 + i*5;
    const d = 86 * Math.cos(i*.095 + side);
    return `<path opacity="${.12 + .26*Math.sin(i*.077)}" d="M-20 ${y}
      C 240 ${y-310+d} 235 ${485-d} 720 ${454+i}
      S 1160 ${110+d} 1460 ${320-i*4}"/>`;
  })}</g>`)}
</svg>`;

// Motion stops outside the viewport. Drag offsets persist after release.
const stage = $('.stage');
const canvas = $('.sculpture canvas');
const bloom = $('.bloom').getContext('2d');
const art = new Sculpture(canvas);
let playing = !motion.matches;
let visible = false;
let frame = 0;
let last = 0;
let target = 0;
let drag = null;
let yaw = 0, pitch = 0;
let pointerX = 0, pointerY = 0;
let intro = playing ? 1 : 0;
let maxSize = 960;
let costs = [];

function resize() {
  const size = Math.min(maxSize, Math.round(stage.clientWidth * Math.min(devicePixelRatio, 1.65)));
  if (size > 0 && size !== art.size) art.resize(size);
  requestDraw();
}
function requestDraw() {
  if (visible && !document.hidden && !frame) frame = requestAnimationFrame(animate);
}
function animate(now) {
  frame = 0;
  if (!visible || document.hidden || !art.size) return;
  const dt = last ? Math.min((now-last)/1000, .08) : .016;
  last = now;
  const start = performance.now();
  const follow = playing ? 1 - Math.exp(-dt * (drag ? 22 : 6)) : 1;
  if (playing) art.time += dt * .76;
  intro = playing ? Math.max(0, intro - dt / 1.5) : 0;
  const rect = stage.getBoundingClientRect();
  const exit = playing ? Math.max(0, -rect.top / rect.height) : 0;
  art.burst = intro ** 4 * 1.45 + exit ** 2 * 1.3;
  art.shape += (target - art.shape) * (playing ? 1 - Math.exp(-dt*5) : 1);
  art.yaw += (yaw + pointerX + intro**3 * 1.4 - art.yaw) * follow;
  art.pitch += (pitch + pointerY - art.pitch) * follow;
  art.draw();
  bloom.drawImage(canvas, 0, 0, 92, 92);

  // Limit work on slower devices, retaining the same proportions and exposure.
  if (!playing) return;
  if (art.size > 460) {
    costs.push(performance.now() - start);
    if (costs.length >= 30) {
      const average = costs.reduce((a,b) => a+b, 0) / costs.length;
      costs = [];
      if (average > 16) {
        maxSize = Math.max(460, Math.round(art.size * .8));
        resize();
      }
    }
  }
  requestDraw();
}
function setPlaying(value) {
  playing = value;
  document.body.classList.toggle('paused', !playing);
  $('.pause').setAttribute('aria-label', playing ? 'Остановить анимацию' : 'Запустить анимацию');
  if (!playing) {
    intro = 0;
    yaw = art.yaw - pointerX;
    pitch = art.pitch - pointerY;
  }
  requestDraw();
}
function changeShape(direction) {
  target += direction;
  const index = (target % 3 + 3) % 3;
  $('.counter span').textContent = '0' + (index + 1);
  $('.counter').style.setProperty('--offset', index*100 + '%');
  intro = 0;
  yaw = pitch = 0;
  requestDraw();
}
$('.next').addEventListener('click', () => changeShape(1));
$('.prev').addEventListener('click', () => changeShape(-1));
$('.pause').addEventListener('click', () => setPlaying(!playing));
motion.addEventListener('change', () => setPlaying(!motion.matches));
stage.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  drag = {x:e.clientX, y:e.clientY, yaw, pitch};
  stage.setPointerCapture(e.pointerId);
  stage.classList.add('drag');
});
stage.addEventListener('lostpointercapture', () => {
  drag = null;
  stage.classList.remove('drag');
});
window.addEventListener('pointermove', e => {
  if (!e.isPrimary) return;
  if (drag) {
    yaw = drag.yaw + (e.clientX - drag.x) * 5 / stage.clientWidth;
    pitch = drag.pitch + (e.clientY - drag.y) * 5 / stage.clientWidth;
    requestDraw();
  } else if (e.pointerType === 'mouse' && playing) {
    pointerX = (e.clientX / innerWidth - .5) * .52;
    pointerY = (e.clientY / innerHeight - .5) * .4;
  }
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  last = 0;
  requestDraw();
}).observe(stage);
new ResizeObserver(resize).observe(stage);
document.addEventListener('visibilitychange', requestDraw);
resize();
setPlaying(playing);
