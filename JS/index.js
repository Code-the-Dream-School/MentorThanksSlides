// ── Class titles (slug -> display name). Slugs must match the index.html links ──
const TITLES = {
  'javascript-intro':     'JavaScript Intro',
  'python-intro':         'Python Intro',
  'react':                'React',
  'python-data-analysis': 'Python for Data Analysis',
  'node':                 'Node',
  'python-ai-cloud':      'Python AI and Cloud Computing'
};

const thanks = [
  "Thank You! 🎉", "So Grateful! 💛", "Thanks! 🙌", "We Appreciate You! ⭐",
  "Grateful for You! 🧡", "You're Amazing! 🌟", "Thank You! 💙", "Big Thanks! 🎊",
  "You Rock! 🙏", "Thank You So Much! ✨"
];

let current = 0;
let people  = [];

// Escape text before putting it into innerHTML
const esc = (s) => String(s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// ── Load this class's saved data (written by the GitHub Action) ──
async function loadPeople(slug) {
  const res = await fetch(`data/${encodeURIComponent(slug)}.json`);
  if (!res.ok) throw new Error('Could not load this class. Please go back and try again.');
  return res.json();
}

// ── Build slides ──
function buildSlides(list) {
  const deck = document.getElementById('deck');
  deck.innerHTML = '';
  people = list;

  people.forEach((p, i) => {
    const msg   = thanks[i % thanks.length];
    const slide = document.createElement('div');
    slide.className = 'slide' + (i === 0 ? ' active' : '');
    slide.innerHTML = `
      <div class="slide-header">
        <span class="dot dot-o"></span>
        <span class="dot dot-g"></span>
        <span class="dot dot-b"></span>
        <span class="slide-counter">${i + 1} / ${people.length}</span>
      </div>
      <div class="stripe"></div>
      <div class="slide-body">
        <div class="photo-ring">
          ${p.photo
            ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" onerror="this.style.background='#c8d8ea'">`
            : `<img alt="${esc(p.name)}" style="background:#c8d8ea">`}
        </div>
        <div class="info">
          <div class="name">${esc(p.name)}</div>
          ${p.role ? `<span class="role-badge">${esc(p.role)}</span>` : ''}
        </div>
        <div class="thankyou">${msg}</div>
      </div>
      <div class="stripe"></div>
    `;
    deck.appendChild(slide);
  });
}

function updateNav() {
  document.getElementById('prev').disabled = current === 0;
  document.getElementById('next').disabled = current === people.length - 1;
  document.getElementById('progress-fill').style.width =
    ((current + 1) / people.length * 100) + '%';
}

function changeSlide(dir) {
  if (!people.length) return;
  const slides = document.querySelectorAll('.slide');
  slides[current].classList.remove('active');
  current = Math.max(0, Math.min(people.length - 1, current + dir));
  slides[current].classList.add('active');
  updateNav();
}

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') changeSlide(1);
  if (e.key === 'ArrowLeft')  changeSlide(-1);
});

// ── Music button ──
const audio  = document.getElementById('music');
const button = document.getElementById('play-button');
button.addEventListener('click', () => {
  audio.play().then(() => {
    button.style.display = 'none';
  }).catch(error => console.log('Playback prevented: ', error));
});

// ── Init ──
(async () => {
  try {
    const slug = new URLSearchParams(location.search).get('class');
    if (!slug) throw new Error('No class selected. Please go back and choose one.');

    const title = TITLES[slug] || slug;
    document.title = `Thank You — ${title}`;

    const list = await loadPeople(slug);
    if (!Array.isArray(list) || !list.length) {
      throw new Error('No mentors were found for this class yet.');
    }
    buildSlides(list);

    const heading = document.getElementById('class-title');
    heading.textContent = title;
    heading.style.display = 'block';

    document.getElementById('loader').style.display = 'none';
    document.getElementById('deck').style.display   = 'block';
    document.getElementById('nav').classList.add('visible');
    document.getElementById('hint').classList.add('visible');
    updateNav();
  } catch (err) {
    document.getElementById('loader').style.display  = 'none';
    document.getElementById('error').style.display   = 'flex';
    document.getElementById('error-msg').textContent = err.message;
    console.error('Load error:', err);
  }
})();