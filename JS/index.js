const thanks = [
    "Thank You! 🎉", "So Grateful! 💛", "Thanks! 🙌", "We Appreciate You! ⭐",
    "Grateful for You! 🧡", "You're Amazing! 🌟", "Thank You! 💙", "Big Thanks! 🎊",
    "You Rock! 🙏", "Thank You So Much! ✨"
  ];
 
  let current = 0;
  let people  = [];
 
  // ── Fetch all records from the view (handles Airtable pagination) ──
  async function fetchAllRecords() {
    let records = [];
    let offset  = null;
 
    do {
      const params = new URLSearchParams({ view: AIRTABLE_VIEW });
      if (offset) params.append('offset', offset);
 
      const url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE)}?${params}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${AIRTABLE_TOKEN}` }
      });
 
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }
 
      const data = await res.json();
      records = records.concat(data.records);
      offset  = data.offset || null;
 
    } while (offset);
 
    return records;
  }

  <a class="back-link" href="index.html">← All classes</a>
<h1 class="class-title" id="class-title"></h1>

<!-- Slides -->
<div class="deck" id="deck"></div>
 
  // ── Build slides from fetched records ──
  function buildSlides(records) {
    const deck = document.getElementById('deck');
    deck.innerHTML = '';
 
    people = records
      .map(r => ({
        name:  r.fields[FIELD_NAME]  || '(No Name)',
        role:  r.fields[FIELD_ROLE]  || '',
        // Airtable attachment fields are arrays; grab the first item's URL
        photo: Array.isArray(r.fields[FIELD_PHOTO]) && r.fields[FIELD_PHOTO].length
               ? r.fields[FIELD_PHOTO][0].url
               : ''
      }))
      .filter(p => p.name !== '(No Name)');
 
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
          ${p.photo
            ? `<div class="photo-ring"><img src="${p.photo}" alt="${p.name}" onerror="this.style.background='#c8d8ea'"></div>`
            : `<div class="photo-ring"><img alt="${p.name}" style="background:#c8d8ea"></div>`
          }
          <div class="info">
            <div class="name">${p.name}</div>
            <span class="role-badge">${p.role}</span>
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
    }).catch(error => {
      console.log("Playback prevented: ", error);
    });
  });
 
  // ── Init ──
  (async () => {
    try {
      const records = await fetchAllRecords();
      buildSlides(records);
 
      document.getElementById('loader').style.display = 'none';
      document.getElementById('deck').style.display   = 'block';
      document.getElementById('nav').classList.add('visible');
      document.getElementById('hint').classList.add('visible');
      updateNav();
    } catch (err) {
      document.getElementById('loader').style.display    = 'none';
      document.getElementById('error').style.display     = 'flex';
      document.getElementById('error-msg').textContent   = err.message;
      console.error('Airtable fetch error:', err);
    }
  })();