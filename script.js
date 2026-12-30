/* ===== PENGATURAN — ubah di sini ===== */
const CONFIG = {
  // Waktu akad (WITA = +08:00), dipakai untuk hitung mundur
  weddingDate: '2027-01-10T09:00:00+08:00',
  // Nomor WhatsApp penerima RSVP, format 62812xxxxxxx. Kosongkan jika tidak dipakai.
  whatsapp: '',
  // Letakkan file lagu di folder yang sama dengan index.html, dengan nama berikut
  tracks: [
    { title: 'Risk It All', artist: 'Bruno Mars', src: 'lagu-1.mp3', duration: 222 },
    { title: 'Young and Beautiful', artist: 'Lana Del Rey', src: 'lagu-2.mp3', duration: 236 },
    { title: 'My All', artist: 'Mariah Carey', src: 'lagu-3.mp3', duration: 232 }
  ],
  events: {
    akad: { title: 'Akad Nikah Rebecca & Adam', start: '20270110T010000Z', end: '20270110T030000Z',
      place: 'The Glasshouse, Jl. Pura Goa Lempeh, Uluwatu, Bali' },
    resepsi: { title: 'Resepsi Pernikahan Rebecca & Adam', start: '20270110T103000Z', end: '20270110T133000Z',
      place: 'Pavilion Utama, The Glasshouse, Uluwatu, Bali' }
  }
};

document.documentElement.classList.add('js');
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const setIcon = (el, name) => el.querySelector('use').setAttribute('href', '#i-' + name);
const pad = (n) => String(n).padStart(2, '0');
const time = (s) => pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));

/* Nama tamu dari link: index.html?to=Budi+Santoso */
const guest = (new URLSearchParams(location.search).get('to') || '').trim().slice(0, 60);
if (guest) {
  $('#guest-display').textContent = guest;
  $('#guest-name').value = guest;
}

/* Hitung mundur */
const target = new Date(CONFIG.weddingDate).getTime();
function countdown() {
  const diff = target - Date.now();
  if (diff <= 0) {
    const box = $('#countdown');
    box.classList.add('done');
    box.textContent = 'Hari bahagia telah tiba';
    clearInterval(timer);
    return;
  }
  const values = {
    days: diff / 86400000, hours: (diff / 3600000) % 24,
    mins: (diff / 60000) % 60, secs: (diff / 1000) % 60
  };
  Object.entries(values).forEach(([k, v]) => { $('#cd-' + k).textContent = pad(Math.floor(v)); });
}
const timer = setInterval(countdown, 1000);
countdown();

/* Pemutar musik */
const audio = $('#audio');
let current = 0;

function load(index) {
  current = (index + CONFIG.tracks.length) % CONFIG.tracks.length;
  audio.src = CONFIG.tracks[current].src;
  $('#audio-note').hidden = true;
  render();
}
function play() {
  audio.play().catch((err) => {
    // Autoplay yang diblokir browser cukup diabaikan
    if (err.name === 'NotSupportedError') missing();
    render();
  });
}
function missing() {
  const note = $('#audio-note');
  note.textContent = 'File lagu ini belum tersedia.';
  note.hidden = false;
}
const toggle = () => (audio.paused ? play() : audio.pause());

function render() {
  const t = CONFIG.tracks[current];
  const playing = !audio.paused;
  const duration = audio.duration || t.duration;
  $('#now-title').textContent = t.title + ' — ' + t.artist;
  $('#now-state').textContent = playing ? 'Sedang Diputar' : 'Siap Diputar';
  $('#elapsed').textContent = time(audio.currentTime);
  $('#duration').textContent = time(duration);
  $('#seek').value = (audio.currentTime / duration) * 100;
  $('#music-label').textContent = t.title;
  $('#music-toggle').setAttribute('aria-label', (playing ? 'Jeda' : 'Putar') + ' musik latar: ' + t.title);
  $('#play').setAttribute('aria-label', playing ? 'Jeda lagu' : 'Putar lagu');
  setIcon($('#play'), playing ? 'pause' : 'play');
  setIcon($('#music-toggle'), playing ? 'pause' : 'play');
  $$('.track').forEach((btn, i) => {
    const active = i === current;
    btn.classList.toggle('active', active);
    setIcon(btn, active && playing ? 'pause' : 'play');
    const pill = btn.querySelector('.pill');
    pill.hidden = !(active && playing);
    pill.textContent = 'Diputar';
  });
}

['play', 'pause', 'timeupdate', 'loadedmetadata'].forEach((e) => audio.addEventListener(e, render));
audio.addEventListener('ended', () => { load(current + 1); play(); });
audio.addEventListener('error', missing);
$('#play').addEventListener('click', toggle);
$('#music-toggle').addEventListener('click', toggle);
$('#prev').addEventListener('click', () => { load(current - 1); play(); });
$('#next').addEventListener('click', () => { load(current + 1); play(); });
$$('.track').forEach((btn, i) => btn.addEventListener('click', () => {
  if (i !== current) load(i);
  else if (!audio.paused) return audio.pause();
  play();
}));
$('#seek').addEventListener('input', (e) => {
  if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration;
});
$('#open-invite').addEventListener('click', play);
load(0);

/* Simpan tanggal (.ics) */
const esc = (s) => s.replace(/([,;\\])/g, '\\$1');
$$('[data-ics]').forEach((btn) => btn.addEventListener('click', () => {
  const key = btn.dataset.ics;
  const ev = CONFIG.events[key];
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Undangan//Rebecca Adam//ID', 'BEGIN:VEVENT',
    'UID:' + key + '-rebecca-adam@undangan', 'DTSTAMP:20260101T000000Z',
    'DTSTART:' + ev.start, 'DTEND:' + ev.end,
    'SUMMARY:' + esc(ev.title), 'LOCATION:' + esc(ev.place), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  link.download = key + '-rebecca-adam.ics';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}));

/* Salin rekening */
$('#copy').addEventListener('click', async () => {
  const number = $('#copy').dataset.rek;
  let ok = false;
  try {
    await navigator.clipboard.writeText(number);
    ok = true;
  } catch (e) {
    const area = document.createElement('textarea');
    area.value = number;
    document.body.appendChild(area);
    area.select();
    ok = document.execCommand('copy');
    area.remove();
  }
  $('#copy-label').textContent = ok ? 'Nomor Rekening Tersalin' : 'Salin manual: ' + number;
  setTimeout(() => { $('#copy-label').textContent = 'Salin Nomor Rekening'; }, 2500);
});

/* RSVP & ucapan */
const STORE = 'wishes-rebecca-adam';
function readWishes() {
  try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; }
}
function addWish({ name, status, wish }) {
  const card = document.createElement('article');
  card.className = 'wish';
  card.innerHTML = '<div><h3></h3><span class="pill"></span></div><p></p>';
  card.querySelector('h3').textContent = name;
  card.querySelector('span').textContent = status;
  card.querySelector('p').textContent = wish;
  $('#wishes').prepend(card);
}
readWishes().forEach(addWish);

$('#rsvp-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const data = {
    name: $('#guest-name').value.trim(),
    status: $('#guest-status').value,
    wish: $('#guest-wish').value.trim()
  };
  if (!data.name || !data.wish) return;
  addWish(data);
  try { localStorage.setItem(STORE, JSON.stringify([...readWishes(), data])); } catch (err) { /* mode privat */ }
  if (CONFIG.whatsapp) {
    const text = `RSVP Pernikahan Rebecca & Adam\nNama: ${data.name}\nKehadiran: ${data.status}\nUcapan: ${data.wish}`;
    window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  $('#guest-wish').value = '';
});

/* Galeri diperbesar */
const box = $('#lightbox');
$$('.photo').forEach((btn) => btn.addEventListener('click', () => {
  const img = btn.querySelector('img');
  $('#lightbox-img').src = img.src;
  $('#lightbox-img').alt = img.alt;
  box.showModal();
}));
$('#lightbox-close').addEventListener('click', () => box.close());
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });

/* Animasi muncul & menu aktif */
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('visible'); reveal.unobserve(en.target); }
  }), { threshold: 0.08 });
  $$('.reveal').forEach((el) => reveal.observe(el));

  const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    $$('.topnav a').forEach((a) => a.setAttribute('aria-current', a.hash === '#' + en.target.id));
  }), { rootMargin: '-30% 0px -60% 0px' });
  $$('main section[id]').forEach((el) => spy.observe(el));
} else {
  $$('.reveal').forEach((el) => el.classList.add('visible'));
}
