const STORAGE_KEY = 'daily_habit_2026_v1';

function getLocalTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

let currentDate = getLocalTodayStr();
let calendarViewDate = new Date();
let activeTab = 'ibadah';

const DEFAULT_IBADAH = [
  { id: 'sholat-subuh', title: 'Sholat Subuh', note: '04:35 • Tepat waktu & dzikir pagi', done: false },
  { id: 'sholat-dzuhur', title: 'Sholat Dzuhur', note: '12:00 WIB', done: false },
  { id: 'sholat-ashar', title: 'Sholat Ashar', note: '15:15 WIB', done: false },
  { id: 'sholat-maghrib', title: 'Sholat Maghrib', note: '18:00 • Lanjut dzikir petang', done: false },
  { id: 'sholat-isya', title: 'Sholat Isya', note: '19:15 WIB', done: false },
  { id: 'tilawah', title: 'Baca Al-Qur’an / Dzikir', note: 'Minimal 1 halaman', done: false }
];

const DEFAULT_GYM = [
  { id: 'gym-main', title: 'Sesi Latihan Utama (Strength)', note: 'Fokus progressive overload & form', done: false, photo: null },
  { id: 'gym-core', title: 'Core / Leg Finisher', note: '15 menit intensif', done: false, photo: null },
  { id: 'gym-creatine', title: 'Creatine & Hidrasi 2.5L', note: '5g creatine + air mineral', done: false, photo: null },
  { id: 'gym-sleep', title: 'Recovery & Tidur 7-8 Jam', note: 'Pemulihan otot optimal', done: false, photo: null }
];

const DEFAULT_KARIR_CHECKLIST = [
  { id: 'karir-apply', title: 'Kirim Minimal 2 Lamaran Kerja', note: 'Sesuaikan CV & portfolio', done: false },
  { id: 'karir-portfolio', title: 'Rapikan / Update Showcase Karya', note: '3D, branding, atau social media design', done: false },
  { id: 'karir-followup', title: 'Follow-up HRD / Recruiter', note: 'Cek email & LinkedIn', done: false }
];

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg, type = 'info') {
  const box = document.getElementById('toast-box');
  if (!box) return;
  const el = document.createElement('div');
  const dotColor =
    type === 'success' ? 'bg-emerald-400' : type === 'error' ? 'bg-rose-400' : 'bg-sky-400';
  el.className = 'liquid-glass-modal px-4 py-2.5 rounded-full flex items-center gap-2 text-xs font-semibold text-white transition-all duration-300';
  el.innerHTML = `<span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span><span class="truncate">${escapeHtml(msg)}</span>`;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    setTimeout(() => el.remove(), 250);
  }, 2200);
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        targets: parsed.targets || { cal: 2300, pro: 120 },
        days: parsed.days || {}
      };
    }
  } catch (e) {}
  return {
    targets: { cal: 2300, pro: 120 },
    days: {}
  };
}

let store = loadStore();

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    showToast('Memori lokal penuh, pertimbangkan backup & hapus foto lama.', 'error');
  }
}

function ensureDay(dateStr) {
  if (!store.days[dateStr]) {
    store.days[dateStr] = {
      ibadah: JSON.parse(JSON.stringify(DEFAULT_IBADAH)),
      gym: JSON.parse(JSON.stringify(DEFAULT_GYM)),
      meals: [],
      karirChecklist: JSON.parse(JSON.stringify(DEFAULT_KARIR_CHECKLIST)),
      jobs: []
    };
    saveStore();
  }
  return store.days[dateStr];
}

function formatIndoDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return {
    full: `${days[dt.getDay()]}, ${d} ${months[m - 1]} ${y}`,
    short: `${d} ${months[m - 1]}`
  };
}

function shiftDate(offset) {
  const [y, m, d] = currentDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + offset);
  currentDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  renderAll();
}

function goToday() {
  currentDate = getLocalTodayStr();
  renderAll();
}

function pickDate(val) {
  if (!val) return;
  currentDate = val;
  renderAll();
}

const HABIT_TAB_ORDER = ['ibadah', 'gym', 'nutrisi', 'karir', 'kalender'];
let habitSliderStretchTimer = null;

function positionDockSlider(tabName, animate = true) {
  const dock = document.getElementById('habit-dock-bar');
  const slider = document.getElementById('dock-liquid-slider');
  const targetBtn = document.getElementById(`nav-${tabName}`);
  if (!dock || !slider || !targetBtn) return;

  const x = targetBtn.offsetLeft;
  const w = targetBtn.offsetWidth;
  slider.style.width = `${w}px`;

  if (animate) {
    slider.classList.add('is-stretching');
    slider.style.transform = `translate3d(${x}px, 0, 0) scaleX(1.16) scaleY(0.90)`;
    clearTimeout(habitSliderStretchTimer);
    habitSliderStretchTimer = setTimeout(() => {
      slider.style.transform = `translate3d(${x}px, 0, 0) scaleX(1) scaleY(1)`;
    }, 110);
  } else {
    slider.classList.remove('is-stretching');
    slider.style.transform = `translate3d(${x}px, 0, 0) scaleX(1) scaleY(1)`;
  }
}

function switchTab(tabName, forceAnimate = true) {
  const prevIdx = HABIT_TAB_ORDER.indexOf(activeTab);
  const nextIdx = HABIT_TAB_ORDER.indexOf(tabName);
  const isSame = activeTab === tabName;
  activeTab = tabName;

  HABIT_TAB_ORDER.forEach(t => {
    const panel = document.getElementById(`tab-${t}`);
    const btn = document.getElementById(`nav-${t}`);
    if (panel) {
      panel.classList.remove('tab-enter-next', 'tab-enter-prev');
      panel.classList.toggle('hidden', t !== tabName);
      if (t === tabName && forceAnimate && !isSame) {
        void panel.offsetWidth;
        panel.classList.add(nextIdx >= prevIdx ? 'tab-enter-next' : 'tab-enter-prev');
      }
    }
    if (btn) btn.classList.toggle('is-active', t === tabName);
  });

  positionDockSlider(tabName, forceAnimate && !isSame);
  if (tabName === 'kalender') renderCalendarAndChart();
}

function initLiquidInteractions() {
  // 1. Horizontal Swipe Between Tabs
  const stage = document.getElementById('tab-stage');
  if (stage) {
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let horizontalLocked = false;

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest('input, select, textarea, .no-scrollbar')) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
      horizontalLocked = false;
    }, { passive: true });

    stage.addEventListener('touchmove', (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (!horizontalLocked) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
          tracking = false;
          return;
        }
        if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          horizontalLocked = true;
        }
      }

      if (horizontalLocked) {
        const panel = document.getElementById(`tab-${activeTab}`);
        if (panel) {
          const damped = Math.max(-44, Math.min(44, dx * 0.28));
          const tilt = damped * 0.14;
          panel.style.transition = 'none';
          panel.style.transform = `translate3d(${damped}px, 0, 0) rotateY(${tilt}deg)`;
        }
      }
    }, { passive: true });

    const finishSwipe = (e) => {
      if (!tracking) return;
      const panel = document.getElementById(`tab-${activeTab}`);
      if (panel) {
        panel.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
        panel.style.transform = '';
      }

      if (horizontalLocked && e.changedTouches && e.changedTouches.length) {
        const dx = e.changedTouches[0].clientX - startX;
        const idx = HABIT_TAB_ORDER.indexOf(activeTab);
        if (dx < -54 && idx < HABIT_TAB_ORDER.length - 1) {
          switchTab(HABIT_TAB_ORDER[idx + 1]);
        } else if (dx > 54 && idx > 0) {
          switchTab(HABIT_TAB_ORDER[idx - 1]);
        }
      }
      tracking = false;
      horizontalLocked = false;
    };

    stage.addEventListener('touchend', finishSwipe, { passive: true });
    stage.addEventListener('touchcancel', finishSwipe, { passive: true });
  }

  // 2. Dock Liquid Scrubbing
  const dock = document.getElementById('habit-dock-bar');
  const slider = document.getElementById('dock-liquid-slider');
  if (dock && slider) {
    let scrubbing = false;
    let hoveredTab = null;

    const findTabAtPoint = (clientX, clientY) => {
      const el = document.elementFromPoint(clientX, clientY);
      const btn = el && el.closest('[data-tab]');
      return btn ? btn.getAttribute('data-tab') : null;
    };

    dock.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      const tab = findTabAtPoint(e.touches[0].clientX, e.touches[0].clientY);
      if (tab) {
        scrubbing = true;
        hoveredTab = tab;
      }
    }, { passive: true });

    dock.addEventListener('touchmove', (e) => {
      if (!scrubbing || e.touches.length !== 1) return;
      const rect = dock.getBoundingClientRect();
      const touchX = e.touches[0].clientX - rect.left;
      const sliderW = slider.offsetWidth || 72;
      const clampedX = Math.max(6, Math.min(rect.width - sliderW - 6, touchX - sliderW / 2));
      slider.style.transition = 'transform 0.06s linear';
      slider.style.transform = `translate3d(${clampedX}px, 0, 0) scaleX(1.12) scaleY(0.92)`;

      const tab = findTabAtPoint(e.touches[0].clientX, e.touches[0].clientY);
      if (tab) hoveredTab = tab;
    }, { passive: true });

    const endScrub = () => {
      if (!scrubbing) return;
      slider.style.transition = '';
      if (hoveredTab && hoveredTab !== activeTab) {
        switchTab(hoveredTab);
      } else {
        positionDockSlider(activeTab, true);
      }
      scrubbing = false;
      hoveredTab = null;
    };

    dock.addEventListener('touchend', endScrub, { passive: true });
    dock.addEventListener('touchcancel', endScrub, { passive: true });
  }

  // 3. Interactive 3D Card Tilt, Specular Caustic Light & Water Ripple
  const setCardTilt = (card, clientX, clientY) => {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    const rx = (0.5 - ny) * 5.0;
    const ry = (nx - 0.5) * 5.0;
    card.classList.add('is-tilting');
    card.style.setProperty('--gx', `${Math.round(nx * 100)}%`);
    card.style.setProperty('--gy', `${Math.round(ny * 100)}%`);
    card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    card.style.setProperty('--gs', '0.992');
  };

  const resetCardTilt = (card) => {
    if (!card) return;
    card.classList.remove('is-tilting');
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
    card.style.removeProperty('--gs');
  };

  const spawnRipple = (card, clientX, clientY) => {
    const rect = card.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'glass-ripple-wave';
    const size = Math.max(rect.width, rect.height) * 0.48;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${clientX - rect.left}px`;
    ripple.style.top = `${clientY - rect.top}px`;
    card.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  };

  let activeCard = null;

  document.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.liquid-glass');
    if (!card) return;
    activeCard = card;
    setCardTilt(card, e.clientX, e.clientY);
    spawnRipple(card, e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener('pointermove', (e) => {
    const card = activeCard || (e.pointerType === 'mouse' ? e.target.closest('.liquid-glass') : null);
    if (!card) return;
    setCardTilt(card, e.clientX, e.clientY);
  }, { passive: true });

  const releaseTilt = () => {
    if (activeCard) {
      resetCardTilt(activeCard);
      activeCard = null;
    }
  };
  document.addEventListener('pointerup', releaseTilt, { passive: true });
  document.addEventListener('pointercancel', releaseTilt, { passive: true });
  document.addEventListener('mouseout', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('liquid-glass')) {
      resetCardTilt(e.target);
    }
  }, { passive: true });

  window.addEventListener('resize', () => positionDockSlider(activeTab, false));
}

function toggleForm(id) {
  document.getElementById(id).classList.toggle('hidden');
}

function toggleTask(category, id) {
  const day = ensureDay(currentDate);
  const list = category === 'karirChecklist' ? day.karirChecklist : day[category];
  const item = list.find(i => i.id === id);
  if (item) {
    item.done = !item.done;
    saveStore();
    renderAll();
  }
}

function addTask(e, category) {
  e.preventDefault();
  const day = ensureDay(currentDate);
  const titleEl = document.getElementById(`${category}TitleInput`);
  const noteEl = document.getElementById(`${category}NoteInput`);
  if (!titleEl.value.trim()) return;

  const newItem = {
    id: `${category}-${Date.now()}`,
    title: titleEl.value.trim(),
    note: noteEl.value.trim() || 'Rutinitas tambahan',
    done: false
  };
  if (category === 'gym') newItem.photo = null;

  day[category].push(newItem);
  titleEl.value = '';
  noteEl.value = '';
  toggleForm(`${category}Form`);
  saveStore();
  renderAll();
  showToast('Item berhasil ditambahkan!', 'success');
}

function deleteTask(category, id) {
  const day = ensureDay(currentDate);
  day[category] = day[category].filter(i => i.id !== id);
  saveStore();
  renderAll();
}

// Compress & Upload Gym Photo
function handleGymPhotoUpload(event, id) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxW = 540;
      const scale = Math.min(1, maxW / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL('image/jpeg', 0.65);

      const day = ensureDay(currentDate);
      const item = day.gym.find(g => g.id === id);
      if (item) {
        item.photo = compressed;
        item.done = true;
        saveStore();
        renderAll();
        showToast('Foto progress tersimpan!', 'success');
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

function openPhotoModal(src, caption) {
  document.getElementById('modalImg').src = src;
  document.getElementById('modalCaption').textContent = caption;
  const modal = document.getElementById('photoModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closePhotoModal() {
  const modal = document.getElementById('photoModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// Nutrition Functions
function saveNutritionTargets(e) {
  e.preventDefault();
  store.targets.cal = Math.max(500, Number(document.getElementById('targetCalInput').value) || 2300);
  store.targets.pro = Math.max(20, Number(document.getElementById('targetProInput').value) || 120);
  saveStore();
  toggleForm('targetForm');
  renderAll();
  showToast('Target nutrisi diperbarui!', 'success');
}

function quickAddMeal(name, cal, pro) {
  const day = ensureDay(currentDate);
  day.meals.push({ id: `meal-${Date.now()}`, name, cal, pro });
  saveStore();
  renderAll();
  showToast(`+${cal} kcal (${name})`, 'success');
}

function addMeal(e) {
  e.preventDefault();
  const name = document.getElementById('mealNameInput').value.trim();
  const cal = Number(document.getElementById('mealCalInput').value) || 0;
  const pro = Number(document.getElementById('mealProInput').value) || 0;
  if (!name) return;

  const day = ensureDay(currentDate);
  day.meals.push({ id: `meal-${Date.now()}`, name, cal, pro });
  document.getElementById('mealNameInput').value = '';
  document.getElementById('mealCalInput').value = '';
  document.getElementById('mealProInput').value = '';
  toggleForm('mealForm');
  saveStore();
  renderAll();
  showToast('Makanan dicatat!', 'success');
}

function deleteMeal(id) {
  const day = ensureDay(currentDate);
  day.meals = day.meals.filter(m => m.id !== id);
  saveStore();
  renderAll();
}

// Career Functions
function addJob(e) {
  e.preventDefault();
  const company = document.getElementById('jobCompanyInput').value.trim();
  const role = document.getElementById('jobRoleInput').value.trim();
  const status = document.getElementById('jobStatusInput').value;
  if (!company || !role) return;

  const day = ensureDay(currentDate);
  day.jobs.push({ id: `job-${Date.now()}`, company, role, status });
  document.getElementById('jobCompanyInput').value = '';
  document.getElementById('jobRoleInput').value = '';
  toggleForm('jobForm');
  saveStore();
  renderAll();
  showToast('Lamaran tercatat!', 'success');
}

function cycleJobStatus(id) {
  const statuses = ['Terkirim', 'Follow-up', 'Interview', 'Offer'];
  const day = ensureDay(currentDate);
  const job = day.jobs.find(j => j.id === id);
  if (job) {
    const nextIdx = (statuses.indexOf(job.status) + 1) % statuses.length;
    job.status = statuses[nextIdx];
    saveStore();
    renderAll();
  }
}

function deleteJob(id) {
  const day = ensureDay(currentDate);
  day.jobs = day.jobs.filter(j => j.id !== id);
  saveStore();
  renderAll();
}

// Calendar & Weekly Chart
function changeMonth(delta) {
  calendarViewDate.setMonth(calendarViewDate.getMonth() + delta);
  renderCalendarAndChart();
}

function renderCalendarAndChart() {
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  document.getElementById('calendarMonthTitle').textContent = `${months[month]} ${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid = document.getElementById('calendarGrid');
  grid.innerHTML = '';

  for (let i = 0; i < firstDay; i++) {
    grid.innerHTML += `<div class="h-11"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayData = store.days[dateStr];
    const hasIbadah = dayData && dayData.ibadah.some(x => x.done);
    const hasGym = dayData && dayData.gym.some(x => x.done);
    const hasNutrisi = dayData && dayData.meals.length > 0;
    const hasKarir = dayData && (dayData.jobs.length > 0 || dayData.karirChecklist.some(x => x.done));
    const isSelected = dateStr === currentDate;

    grid.innerHTML += `
      <button onclick="selectCalendarDate('${dateStr}')" class="ios-press h-11 rounded-2xl flex flex-col items-center justify-center transition ${
        isSelected
          ? 'bg-white/25 border border-white/40 text-white font-bold shadow-md'
          : 'bg-white/[0.04] text-slate-200 hover:bg-white/10'
      }">
        <span class="text-[12px] tabular-nums leading-none">${d}</span>
        <div class="flex items-center gap-0.5 mt-1 h-1.5">
          ${hasIbadah ? '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>' : ''}
          ${hasGym ? '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>' : ''}
          ${hasNutrisi ? '<span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span>' : ''}
          ${hasKarir ? '<span class="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>' : ''}
        </div>
      </button>
    `;
  }

  // 7-Day Consistency Bar Chart
  const chartEl = document.getElementById('weeklyChart');
  chartEl.innerHTML = '';
  const shortDays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  let sumPct = 0;

  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const dStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const dData = store.days[dStr];
    let pct = 0;
    if (dData) {
      const totalItems = dData.ibadah.length + dData.gym.length + dData.karirChecklist.length;
      const doneItems =
        dData.ibadah.filter(x => x.done).length +
        dData.gym.filter(x => x.done).length +
        dData.karirChecklist.filter(x => x.done).length;
      pct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
    }
    sumPct += pct;
    const barH = Math.max(8, Math.round((pct / 100) * 72));
    chartEl.innerHTML += `
      <div class="flex flex-col items-center gap-1.5">
        <span class="text-[10px] text-slate-300 tabular-nums">${pct}%</span>
        <div class="w-full max-w-[26px] h-[72px] bg-white/[0.08] rounded-xl flex items-end overflow-hidden p-0.5">
          <div class="w-full rounded-lg bg-gradient-to-t from-emerald-400 to-sky-300 transition-all" style="height: ${barH}px"></div>
        </div>
        <span class="text-[10px] ${i === 0 ? 'text-sky-300 font-semibold' : 'text-slate-400'}">${i === 0 ? 'Hr ini' : shortDays[dt.getDay()]}</span>
      </div>
    `;
  }
  document.getElementById('weeklyAvgBadge').textContent = `${Math.round(sumPct / 7)}% rata-rata`;
}

function selectCalendarDate(dateStr) {
  currentDate = dateStr;
  renderAll();
  switchTab('ibadah');
}

// Export & Import JSON
function exportBackupJSON() {
  const dataStr = JSON.stringify(store, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `DailyHabit_Backup_${getLocalTodayStr()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('File backup berhasil diunduh!', 'success');
}

function importBackupJSON(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed && parsed.days) {
        store = parsed;
        saveStore();
        renderAll();
        showToast('Data backup berhasil dipulihkan!', 'success');
      } else {
        showToast('Format file backup tidak sesuai.', 'error');
      }
    } catch (err) {
      showToast('File backup tidak valid.', 'error');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}

function calculateStreak() {
  let streak = 0;
  const dt = new Date();
  while (true) {
    const dStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const dData = store.days[dStr];
    if (dData && (dData.ibadah.some(x => x.done) || dData.gym.some(x => x.done))) {
      streak++;
      dt.setDate(dt.getDate() - 1);
    } else {
      break;
    }
  }
  return Math.max(1, streak);
}

function renderAll() {
  const day = ensureDay(currentDate);
  const formatted = formatIndoDate(currentDate);
  document.getElementById('headerDateLabel').textContent = formatted.full;
  document.getElementById('shortDateLabel').textContent = formatted.short;
  document.getElementById('datePickerInput').value = currentDate;
  document.getElementById('streakBadge').textContent = `${calculateStreak()} Hari`;

  const isToday = currentDate === getLocalTodayStr();
  const btnToday = document.getElementById('btnToday');
  if (btnToday) {
    btnToday.className = isToday
      ? 'ios-press px-3.5 py-1.5 rounded-xl text-[12px] font-semibold bg-white/20 text-white border border-white/25 shadow-sm'
      : 'ios-press px-3.5 py-1.5 rounded-xl text-[12px] font-medium text-slate-300 hover:bg-white/10';
  }

  // Render Ibadah
  const ibDone = day.ibadah.filter(i => i.done).length;
  const ibPct = day.ibadah.length ? Math.round((ibDone / day.ibadah.length) * 100) : 0;
  document.getElementById('ibadahProgressText').textContent = `${ibDone} dari ${day.ibadah.length} selesai`;
  document.getElementById('ibadahPercent').textContent = `${ibPct}%`;
  document.getElementById('ibadahProgressBar').style.width = `${ibPct}%`;

  document.getElementById('ibadahList').innerHTML = day.ibadah.map(item => `
    <div class="liquid-glass rounded-2xl p-3.5 flex items-center justify-between gap-3">
      <button onclick="toggleTask('ibadah', '${escapeHtml(item.id)}')" class="ios-press flex items-center gap-3 min-w-0 flex-1 text-left">
        <span class="w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition ${item.done ? 'bg-emerald-400 border-emerald-400 text-slate-950 font-bold' : 'border-white/25 bg-white/10'}">
          ${item.done ? '✓' : ''}
        </span>
        <div class="min-w-0">
          <p class="text-[14px] font-semibold truncate ${item.done ? 'line-through text-slate-400' : 'text-white'}">${escapeHtml(item.title)}</p>
          <p class="text-[11px] text-slate-300/75 truncate">${escapeHtml(item.note)}</p>
        </div>
      </button>
      <button onclick="deleteTask('ibadah', '${escapeHtml(item.id)}')" aria-label="Hapus item" class="text-slate-400 hover:text-rose-400 p-1 text-xs">✕</button>
    </div>
  `).join('');

  // Render Gym
  const gymDone = day.gym.filter(g => g.done).length;
  const gymPct = day.gym.length ? Math.round((gymDone / day.gym.length) * 100) : 0;
  document.getElementById('gymProgressText').textContent = `${gymDone} dari ${day.gym.length} latihan selesai`;
  document.getElementById('gymPercent').textContent = `${gymPct}%`;

  document.getElementById('gymList').innerHTML = day.gym.map(item => `
    <div class="liquid-glass rounded-2xl p-3.5 space-y-2.5">
      <div class="flex items-center justify-between gap-3">
        <button onclick="toggleTask('gym', '${escapeHtml(item.id)}')" class="ios-press flex items-center gap-3 min-w-0 flex-1 text-left">
          <span class="w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition ${item.done ? 'bg-amber-400 border-amber-400 text-slate-950 font-bold' : 'border-white/25 bg-white/10'}">
            ${item.done ? '✓' : ''}
          </span>
          <div class="min-w-0">
            <p class="text-[14px] font-semibold truncate ${item.done ? 'line-through text-slate-400' : 'text-white'}">${escapeHtml(item.title)}</p>
            <p class="text-[11px] text-slate-300/75 truncate">${escapeHtml(item.note)}</p>
          </div>
        </button>
        <div class="flex items-center gap-1.5 shrink-0">
          <label class="ios-press px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-200 text-[11px] font-medium cursor-pointer">
            📷 Foto
            <input type="file" accept="image/*" onchange="handleGymPhotoUpload(event, '${escapeHtml(item.id)}')" class="hidden" />
          </label>
          <button onclick="deleteTask('gym', '${escapeHtml(item.id)}')" aria-label="Hapus latihan" class="text-slate-400 hover:text-rose-400 p-1 text-xs">✕</button>
        </div>
      </div>
      ${item.photo ? `
        <div onclick="openPhotoModal('${item.photo}', '${escapeHtml(item.title)} (${escapeHtml(formatted.short)})')" class="ios-press flex items-center gap-2.5 liquid-glass-chip p-2 rounded-xl cursor-pointer">
          <img src="${item.photo}" alt="Progress" class="w-12 h-12 rounded-lg object-cover shrink-0" />
          <div class="min-w-0">
            <p class="text-[12px] font-medium text-amber-200 truncate">Foto Progress Tersimpan</p>
            <p class="text-[11px] text-slate-300/75">Ketuk untuk perbesar</p>
          </div>
        </div>
      ` : ''}
    </div>
  `).join('');

  // Collect All Gym Photos Across Days
  const allPhotos = [];
  Object.entries(store.days).sort((a, b) => b[0].localeCompare(a[0])).forEach(([dKey, dVal]) => {
    (dVal.gym || []).forEach(g => {
      if (g.photo) allPhotos.push({ src: g.photo, label: `${g.title} • ${formatIndoDate(dKey).short}` });
    });
  });
  document.getElementById('photoCountBadge').textContent = `${allPhotos.length} Foto`;
  document.getElementById('gymGalleryStrip').innerHTML = allPhotos.length
    ? allPhotos.map(p => `
        <img onclick="openPhotoModal('${p.src}', '${escapeHtml(p.label)}')" src="${p.src}" alt="Progress" class="ios-press w-16 h-16 rounded-2xl object-cover shrink-0 border border-white/20 cursor-pointer" />
      `).join('')
    : `<p class="text-[12px] text-slate-400 italic">Belum ada foto latihan yang diunggah.</p>`;

  // Render Nutrisi
  const totalCal = day.meals.reduce((s, m) => s + Number(m.cal || 0), 0);
  const totalPro = day.meals.reduce((s, m) => s + Number(m.pro || 0), 0);
  const goalCal = store.targets.cal || 2300;
  const goalPro = store.targets.pro || 120;
  const calPct = Math.min(100, Math.round((totalCal / goalCal) * 100));
  const proPct = Math.min(100, Math.round((totalPro / goalPro) * 100));

  document.getElementById('totalCalText').textContent = totalCal;
  document.getElementById('goalCalText').textContent = goalCal;
  document.getElementById('calPercentLabel').textContent = `${calPct}%`;
  document.getElementById('calBar').style.width = `${calPct}%`;

  document.getElementById('totalProText').textContent = totalPro;
  document.getElementById('goalProText').textContent = goalPro;
  document.getElementById('proPercentLabel').textContent = `${proPct}%`;
  document.getElementById('proBar').style.width = `${proPct}%`;

  document.getElementById('mealList').innerHTML = day.meals.length
    ? day.meals.map(m => `
        <div class="liquid-glass rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="text-[13px] font-semibold text-white truncate">${escapeHtml(m.name)}</p>
            <p class="text-[11px] text-slate-300/80 tabular-nums">${Number(m.cal)} kcal • <span class="text-emerald-300 font-medium">${Number(m.pro)}g Protein</span></p>
          </div>
          <button onclick="deleteMeal('${escapeHtml(m.id)}')" aria-label="Hapus makanan" class="text-slate-400 hover:text-rose-400 p-1 text-xs">✕</button>
        </div>
      `).join('')
    : `<div class="liquid-glass rounded-2xl p-4 text-center text-[12px] text-slate-300">Belum ada catatan makan hari ini.</div>`;

  // Render Karir
  let totalAllJobs = 0;
  Object.values(store.days).forEach(d => { totalAllJobs += (d.jobs || []).length; });
  document.getElementById('totalJobsAllTime').textContent = totalAllJobs;
  document.getElementById('karirSummaryText').textContent = `${day.jobs.length} lamaran tercatat hari ini`;

  document.getElementById('karirChecklist').innerHTML = day.karirChecklist.map(item => `
    <button onclick="toggleTask('karirChecklist', '${escapeHtml(item.id)}')" class="ios-press w-full liquid-glass rounded-2xl p-3 flex items-center gap-3 text-left">
      <span class="w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition ${item.done ? 'bg-indigo-400 border-indigo-400 text-slate-950 font-bold' : 'border-white/25 bg-white/10'}">
        ${item.done ? '✓' : ''}
      </span>
      <div class="min-w-0">
        <p class="text-[13px] font-semibold truncate ${item.done ? 'line-through text-slate-400' : 'text-white'}">${escapeHtml(item.title)}</p>
        <p class="text-[11px] text-slate-300/75 truncate">${escapeHtml(item.note)}</p>
      </div>
    </button>
  `).join('');

  document.getElementById('jobList').innerHTML = day.jobs.length
    ? day.jobs.map(j => `
        <div class="liquid-glass rounded-2xl p-3.5 flex items-center justify-between gap-2.5">
          <div class="min-w-0">
            <p class="text-[14px] font-semibold text-white truncate">${escapeHtml(j.company)}</p>
            <p class="text-[12px] text-slate-300/80 truncate">${escapeHtml(j.role)}</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button onclick="cycleJobStatus('${escapeHtml(j.id)}')" class="ios-press px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/35">
              ${escapeHtml(j.status)}
            </button>
            <button onclick="deleteJob('${escapeHtml(j.id)}')" aria-label="Hapus lamaran" class="text-slate-400 hover:text-rose-400 p-1 text-xs">✕</button>
          </div>
        </div>
      `).join('')
    : `<div class="liquid-glass rounded-2xl p-4 text-center text-[12px] text-slate-300">Belum ada perusahaan yang dicatat hari ini.</div>`;

  if (activeTab === 'kalender') renderCalendarAndChart();
}

window.addEventListener('DOMContentLoaded', () => {
  renderAll();
  initLiquidInteractions();
  requestAnimationFrame(() => positionDockSlider(activeTab, false));

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
