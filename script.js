// ---------- Seed Data with Bike Photos ----------
const AREAS = ['Railway Station', 'Bus Stand', 'City Centre', 'College Road', 'Airport Road'];
const TYPES = ['Cruiser', 'Sports', 'Commuter', 'Scooter'];

const bikeFallbackSvg = (title, accent) =>
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1c1917"/>
        <stop offset="100%" stop-color="#292524"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <circle cx="240" cy="335" r="68" fill="none" stroke="#a8a29e" stroke-width="14"/>
    <circle cx="560" cy="335" r="68" fill="none" stroke="#a8a29e" stroke-width="14"/>
    <path d="M240 335 L360 235 L480 235 L560 335 M360 235 L410 335 L495 335" fill="none" stroke="${accent}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="415" cy="215" rx="68" ry="22" fill="${accent}"/>
    <path d="M480 235 L515 165 L555 165" fill="none" stroke="#f5f5f4" stroke-width="12" stroke-linecap="round"/>
    <text x="400" y="95" fill="#ffffff" font-family="system-ui, sans-serif" font-size="32" font-weight="800" text-anchor="middle">${title}</text>
    <text x="400" y="445" fill="#d6d3d1" font-family="system-ui, sans-serif" font-size="20" font-weight="600" text-anchor="middle">RIDE KARO · HOURLY TWO-WHEELER FLEET</text>
  </svg>`);

const DEFAULT_IMAGES = {
  Cruiser:  bikeFallbackSvg('Cruiser Fleet', '#f97316'),
  Sports:   bikeFallbackSvg('Sports Fleet', '#ef4444'),
  Commuter: bikeFallbackSvg('Commuter Fleet', '#22c55e'),
  Scooter:  bikeFallbackSvg('Scooter Fleet', '#38bdf8')
};

const bike = (id, name, type, rate, deposit, area, image) => ({
  id, name, type, rate, deposit, area, image, status: 'Available',
  owner: 'owner@ridekaro.in', ownerName: 'Rajesh Kumar', phone: '9876543210'
});

const seedBikes = [
  bike('b1', 'Royal Enfield Bullet 350', 'Cruiser', 150, 3000, 'City Centre',
    'https://images.unsplash.com/photo-1749827398021-b4507a34e90d?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D'),
  bike('b2', 'Royal Enfield Classic 350', 'Cruiser', 160, 3000, 'Railway Station',
    'https://images.pexels.com/photos/28758298/pexels-photo-28758298/free-photo-of-royal-enfield-motorcycle-parked-on-urban-street.jpeg?auto=compress&w=1260&h=750&dpr=1'),
  bike('b3', 'Bajaj Pulsar NS200', 'Sports', 130, 2500, 'College Road',
    'https://images.unsplash.com/photo-1766820758907-3ce28e4e9625?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D'),
  bike('b4', 'TVS Apache RTR 160', 'Sports', 100, 2000, 'Bus Stand',
    'https://images.pexels.com/photos/15146883/pexels-photo-15146883/free-photo-of-motorcycles-parked-on-asphalt-road.jpeg?auto=compress&w=1260&h=750&dpr=1'),
  bike('b5', 'Honda Shine 125', 'Commuter', 70, 1500, 'Airport Road',
    'https://rgnt-motorcycles.com/wp-content/uploads/2026/09/urban-commuter-motorcycle-review-for-city-riders-featured.webp'),
  bike('b6', 'Hero Splendor Plus', 'Commuter', 60, 1500, 'Bus Stand',
    'https://rgnt-motorcycles.com/wp-content/uploads/2026/09/urban-commuter-motorcycle-review-for-city-riders-featured.webp'),
  bike('b7', 'Honda Activa 6G', 'Scooter', 50, 1000, 'City Centre',
    'https://images.pexels.com/photos/17939185/pexels-photo-17939185/free-photo-of-motor-scooters-parked-by-house.jpeg'),
  bike('b8', 'TVS Jupiter', 'Scooter', 50, 1000, 'College Road',
    'https://images.pexels.com/photos/17939185/pexels-photo-17939185/free-photo-of-motor-scooters-parked-by-house.jpeg')
];

const demoUsers = {
  Renter: { name: 'Amit Singh', email: 'renter@ridekaro.in', role: 'Renter' },
  Owner:  { name: 'Rajesh Kumar', email: 'owner@ridekaro.in', role: 'Owner' }
};

// ---------- IndexedDB Database Layer ----------
const RideKaroDB = {
  dbName: 'RideKaroDB',
  version: 2,
  db: null,

  init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, this.version);

      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('bikes')) {
          const bikeStore = db.createObjectStore('bikes', { keyPath: 'id' });
          bikeStore.createIndex('status', 'status', { unique: false });
          bikeStore.createIndex('owner', 'owner', { unique: false });
        }
        if (!db.objectStoreNames.contains('bookings')) {
          const bookStore = db.createObjectStore('bookings', { keyPath: 'id' });
          bookStore.createIndex('renterEmail', 'renterEmail', { unique: false });
          bookStore.createIndex('bikeId', 'bikeId', { unique: false });
        }
        if (!db.objectStoreNames.contains('session')) {
          db.createObjectStore('session', { keyPath: 'key' });
        }
      };

      req.onsuccess = async e => {
        this.db = e.target.result;
        const existingBikes = await this.getAll('bikes');
        if (existingBikes.length === 0) {
          for (const b of seedBikes) await this.put('bikes', b);
        } else {
          for (const seed of seedBikes) {
            const found = existingBikes.find(x => x.id === seed.id);
            if (found && (!found.image || found.image.startsWith('data:image/svg+xml'))) {
              await this.put('bikes', { ...found, image: seed.image });
            }
          }
        }
        resolve();
      };

      req.onerror = () => reject(req.error);
    });
  },

  getAll(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  get(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },

  put(storeName, item) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  delete(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  async reset() {
    const clearStore = name => new Promise(res => {
      const tx = this.db.transaction(name, 'readwrite');
      tx.objectStore(name).clear().onsuccess = res;
    });
    await clearStore('bikes');
    await clearStore('bookings');
    await clearStore('session');
    for (const b of seedBikes) await this.put('bikes', b);
  }
};

// ---------- State & Helpers ----------
let state = { user: null, bikes: [], bookings: [] };
let filter = 'All';

async function syncStateFromDB() {
  const [bikes, bookings, sessionRec] = await Promise.all([
    RideKaroDB.getAll('bikes'),
    RideKaroDB.getAll('bookings'),
    RideKaroDB.get('session', 'currentUser')
  ]);
  state.bikes = bikes.sort((a, b) => a.id.localeCompare(b.id));
  state.bookings = bookings.sort((a, b) => b.start - a.start);
  state.user = sessionRec ? sessionRec.user : null;
}

const $ = id => document.getElementById(id);
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const when = ms => new Date(ms).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const available = () => state.bikes.filter(b => b.status === 'Available');
const fillSelect = (el, items) => { el.innerHTML = items.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); };
const closeModals = () => document.querySelectorAll('.modal').forEach(m => m.classList.remove('open'));
const bikeImg = b => esc(b.image || DEFAULT_IMAGES[b.type] || DEFAULT_IMAGES.Commuter);
const bikeFallback = b => esc(DEFAULT_IMAGES[b.type] || DEFAULT_IMAGES.Commuter);

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), 3500);
}

function localInput(date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

// ---------- Public Site ----------
function renderFilters() {
  $('filters').innerHTML = ['All', ...TYPES]
    .map(t => `<button class="${t === filter ? 'active' : ''}" data-filter="${t}">${t}</button>`).join('');
}

function renderFleet() {
  const availBikes = available();
  if ($('stat-total-bikes')) $('stat-total-bikes').textContent = availBikes.length + '+';

  const bikes = availBikes.filter(b => filter === 'All' || b.type === filter);
  $('fleet-grid').innerHTML = bikes.length ? bikes.map(b => `
    <div class="card bike-card">
      <div class="bike-img-wrap">
        <img src="${bikeImg(b)}" alt="${esc(b.name)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${bikeFallback(b)}'">
        <span class="bike-badge">${esc(b.type)}</span>
        <span class="bike-area-pill">📍 ${esc(b.area)}</span>
      </div>
      <div class="bike-body">
        <h3>${esc(b.name)}</h3>
        <div class="price-row">
          <div class="price">${money(b.rate)}<span>/hr</span></div>
          <div class="deposit-tag">Deposit ${money(b.deposit)}</div>
        </div>
        <button class="btn" data-book="${b.id}">Book this bike</button>
      </div>
    </div>`).join('') : '<p class="muted">No bikes available in this category right now.</p>';
}

function showHome() {
  $('dashboard').classList.add('hidden');
  $('home').classList.remove('hidden');
  renderFilters();
  renderFleet();
}

// ---------- Booking ----------
function openBooking(bikeId) {
  fillSelect($('b-bike'), available().map(b => [b.id, `${b.name} (${money(b.rate)}/hr)`]));
  $('b-bike').value = bikeId;
  const start = new Date(Date.now() + 60 * 60000);
  $('b-pickup').min = localInput(new Date());
  $('b-pickup').value = localInput(start);
  $('b-hours').value = 3;
  $('b-name').value = state.user ? state.user.name : '';
  $('b-phone').value = '';
  $('b-dl').value = '';
  $('booking-form').classList.remove('hidden');
  $('booking-done').classList.add('hidden');
  updateTotal();
  $('booking-modal').classList.add('open');
}

function updateTotal() {
  const b = state.bikes.find(x => x.id === $('b-bike').value);
  const hours = Math.min(24, Math.max(1, parseInt($('b-hours').value) || 1));
  if (!b) return;
  $('b-total').textContent = money(b.rate * hours);
  $('b-info').textContent = `Pickup at ${b.area} · Refundable deposit ${money(b.deposit)} · Helmet included, fuel extra.`;
}

function isClashing(bikeId, start, end) {
  return state.bookings.some(b => b.bikeId === bikeId && ['Pending', 'Confirmed'].includes(b.status) && start < b.end && end > b.start);
}

async function confirmBooking(e) {
  e.preventDefault();
  const b = state.bikes.find(x => x.id === $('b-bike').value);
  if (!b) return toast('This bike is no longer available.');

  const hours = Math.min(24, Math.max(1, parseInt($('b-hours').value) || 1));
  const start = new Date($('b-pickup').value).getTime();
  const end = start + hours * 3600000;
  if (isNaN(start) || start < Date.now() - 60000) return toast('Please choose a pickup time in the future.');
  if (isClashing(b.id, start, end)) return toast('Bike is already booked for that time. Try another time.');

  const name = $('b-name').value.trim();
  if (!state.user) {
    state.user = { name, email: name.toLowerCase().replace(/\s+/g, '.') + '@guest.ridekaro.in', role: 'Renter' };
    await RideKaroDB.put('session', { key: 'currentUser', user: state.user });
    updateNav();
  }

  const newBooking = {
    id: 'R' + Date.now(), bikeId: b.id, bikeName: b.name, area: b.area,
    owner: b.owner, ownerName: b.ownerName, ownerPhone: b.phone,
    renterEmail: state.user.email, renterName: name, phone: $('b-phone').value, dl: $('b-dl').value.trim(),
    start, end, hours, total: b.rate * hours, deposit: b.deposit, status: 'Pending'
  };

  await RideKaroDB.put('bookings', newBooking);
  state.bookings.unshift(newBooking);

  $('done-text').textContent = `${b.name} · ${when(start)} · ${hours} hr · ${money(b.rate * hours)}. The owner will confirm soon. Check status in your dashboard.`;
  $('booking-form').classList.add('hidden');
  $('booking-done').classList.remove('hidden');
}

// ---------- Auth ----------
async function login(name, email, role) {
  state.user = { name: name || email.split('@')[0], email, role };
  await RideKaroDB.put('session', { key: 'currentUser', user: state.user });
  updateNav();
  closeModals();
  showDashboard();
  toast(`Welcome, ${state.user.name}!`);
}

async function logout() {
  state.user = null;
  await RideKaroDB.delete('session', 'currentUser');
  updateNav();
  showHome();
}

function updateNav() {
  $('btn-login').classList.toggle('hidden', !!state.user);
  $('user-box').classList.toggle('hidden', !state.user);
  if (state.user) $('user-label').textContent = `${state.user.name} (${state.user.role})`;
}

// ---------- Dashboards ----------
const tagClass = { Confirmed: 'ok', Available: 'ok', Pending: 'warn', Maintenance: 'warn', Rejected: 'bad', Cancelled: 'bad' };
const tag = s => `<span class="tag ${tagClass[s] || ''}">${s}</span>`;
const stat = (label, value) => `<div class="card stat"><span class="muted">${label}</span><strong>${value}</strong></div>`;
const panel = (title, rows, emptyText) =>
  `<div class="panel"><h3>${title}</h3>${rows.length ? rows.join('') : `<div class="empty">${emptyText}</div>`}</div>`;

function bookingRow(b, details, buttons = '') {
  return `<div class="item">
    <div><strong>${esc(b.bikeName)}</strong> ${tag(b.status)}<br>
    <span class="muted">${when(b.start)} to ${when(b.end)} · ${b.hours} hr · ${esc(b.area)}</span><br>
    <span class="muted">${details}</span></div>
    <div><strong>${money(b.total)}</strong> ${buttons}</div></div>`;
}

function showDashboard() {
  if (!state.user) return $('auth-modal').classList.add('open');
  $('home').classList.add('hidden');
  $('dashboard').classList.remove('hidden');
  window.scrollTo(0, 0);
  renderDashboard();
}

function renderDashboard() {
  const { role, name, email } = state.user;
  $('dash-title').textContent = role === 'Owner' ? 'Owner dashboard' : 'My bookings';
  $('dash-sub').textContent = `${name} (${email})`;

  if (role === 'Renter') {
    const mine = state.bookings.filter(b => b.renterEmail === email);
    $('dash-body').innerHTML =
      `<div class="stats">${stat('Total bookings', mine.length)}
        ${stat('Confirmed', mine.filter(b => b.status === 'Confirmed').length)}</div>` +
      panel('My rides', mine.map(b => bookingRow(b,
        b.status === 'Confirmed' ? `Owner: ${esc(b.ownerName)}, 📞 ${esc(b.ownerPhone)}. Carry your licence and ${money(b.deposit)} deposit.` : `Owner: ${esc(b.ownerName)}`,
        ['Pending', 'Confirmed'].includes(b.status) ? `<button class="btn btn-danger" data-act="cancel" data-id="${b.id}">Cancel</button>` : '')),
        'No bookings yet. Pick a bike from the home page.');
  } else {
    const bikes = state.bikes.filter(b => b.owner === email);
    const ids = bikes.map(b => b.id);
    const bookings = state.bookings.filter(b => ids.includes(b.bikeId));
    const earned = bookings.filter(b => b.status === 'Confirmed').reduce((s, b) => s + b.total, 0);
    $('dash-body').innerHTML =
      `<div class="stats">${stat('Confirmed earnings', money(earned))}${stat('Bikes listed', bikes.length)}
        ${stat('Pending requests', bookings.filter(b => b.status === 'Pending').length)}</div>
      <div class="panel"><h3>List a new bike</h3>
        <form id="add-bike-form">
          <label class="full">Bike name (e.g. Royal Enfield Hunter 350) <input id="n-name" required></label>
          <label>Type <select id="n-type">${TYPES.map(t => `<option>${t}</option>`).join('')}</select></label>
          <label>Pickup area <select id="n-area">${AREAS.map(a => `<option>${a}</option>`).join('')}</select></label>
          <label>Rent per hour (₹) <input id="n-rate" type="number" min="20" max="1000" value="80" required></label>
          <label>Refundable deposit (₹) <input id="n-deposit" type="number" min="0" max="20000" value="2000" required></label>
          <label>Your mobile number <input id="n-phone" type="tel" pattern="[6-9][0-9]{9}" required></label>
          <label>Bike photo URL (optional) <input id="n-image" type="url" placeholder="https://..."></label>
          <button class="btn full" type="submit">Publish bike</button>
        </form></div>` +
      panel('Booking requests', bookings.map(b => bookingRow(b,
        `Renter: ${esc(b.renterName)}, 📞 ${esc(b.phone)}, DL: ${esc(b.dl)}`,
        b.status === 'Pending'
          ? `<button class="btn btn-ok" data-act="confirm" data-id="${b.id}">Accept</button><button class="btn btn-danger" data-act="reject" data-id="${b.id}">Reject</button>` : '')),
        'No requests yet.') +
      panel('My bikes', bikes.map(b => `<div class="item">
        <div class="dash-bike-row">
          <img class="dash-thumb" src="${bikeImg(b)}" alt="${esc(b.name)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${bikeFallback(b)}'">
          <div><strong>${esc(b.name)}</strong> ${tag(b.status)}<br><span class="muted">${b.type} · ${money(b.rate)}/hr · ${esc(b.area)}</span></div>
        </div>
        <div><button class="btn btn-dark" data-act="toggle" data-id="${b.id}">${b.status === 'Available' ? 'Pause listing' : 'Make available'}</button>
        <button class="btn btn-danger" data-act="remove" data-id="${b.id}">Remove</button></div></div>`),
        'You have not listed any bikes yet.');
  }
}

async function setStatus(id, status) {
  const booking = state.bookings.find(b => b.id === id);
  if (booking) {
    booking.status = status;
    await RideKaroDB.put('bookings', booking);
  }
}

const actions = {
  cancel:  async id => { await setStatus(id, 'Cancelled'); toast('Booking cancelled.'); },
  confirm: async id => { await setStatus(id, 'Confirmed'); toast('Booking accepted. Renter can now see your number.'); },
  reject:  async id => { await setStatus(id, 'Rejected'); toast('Booking rejected.'); },
  toggle:  async id => {
    const b = state.bikes.find(x => x.id === id);
    if (b) {
      b.status = b.status === 'Available' ? 'Maintenance' : 'Available';
      await RideKaroDB.put('bikes', b);
    }
  },
  remove: async id => {
    state.bikes = state.bikes.filter(b => b.id !== id);
    await RideKaroDB.delete('bikes', id);
    toast('Bike removed.');
  }
};

async function addBike(e) {
  e.preventDefault();
  const type = $('n-type').value;
  const customImage = $('n-image').value.trim();
  const newBike = {
    id: 'b' + Date.now(), name: $('n-name').value.trim(), type, area: $('n-area').value,
    rate: Number($('n-rate').value), deposit: Number($('n-deposit').value),
    image: customImage || DEFAULT_IMAGES[type],
    owner: state.user.email, ownerName: state.user.name, phone: $('n-phone').value, status: 'Available'
  };
  await RideKaroDB.put('bikes', newBike);
  state.bikes.unshift(newBike);
  renderDashboard();
  toast('Your bike is now live on RideKaro!');
}

// ---------- Events ----------
document.addEventListener('click', async e => {
  const t = e.target;
  if (t.matches('.modal') || t.closest('[data-close]')) closeModals();

  const book = t.closest('[data-book]');
  if (book) openBooking(book.dataset.book);

  const f = t.closest('[data-filter]');
  if (f) { filter = f.dataset.filter; renderFilters(); renderFleet(); }

  const demo = t.closest('[data-demo]');
  if (demo) { const u = demoUsers[demo.dataset.demo]; await login(u.name, u.email, u.role); }

  const act = t.closest('[data-act]');
  if (act) { await actions[act.dataset.act](act.dataset.id); renderDashboard(); renderFleet(); }

  if (t.closest('.to-home')) showHome();
});

$('btn-login').onclick = () => $('auth-modal').classList.add('open');
$('btn-owner').onclick = () => { $('a-role').value = 'Owner'; $('auth-modal').classList.add('open'); };
if ($('btn-hero-owner')) $('btn-hero-owner').onclick = () => { $('a-role').value = 'Owner'; $('auth-modal').classList.add('open'); };
$('btn-dash').onclick = showDashboard;
$('btn-logout').onclick = logout;
$('btn-home').onclick = showHome;
$('logo').onclick = showHome;

$('btn-reset-db').onclick = async e => {
  e.preventDefault();
  await RideKaroDB.reset();
  await syncStateFromDB();
  updateNav();
  showHome();
  toast('Database reset to default demo bikes.');
};

$('auth-form').onsubmit = e => {
  e.preventDefault();
  login($('a-name').value.trim(), $('a-email').value.trim().toLowerCase(), $('a-role').value);
};
$('booking-form').onsubmit = confirmBooking;
$('b-bike').onchange = updateTotal;
$('b-hours').oninput = updateTotal;
$('dash-body').addEventListener('submit', e => { if (e.target.id === 'add-bike-form') addBike(e); });

// ---------- Boot App ----------
(async function boot() {
  await RideKaroDB.init();
  await syncStateFromDB();
  updateNav();
  showHome();
})();
