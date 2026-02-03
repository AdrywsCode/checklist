// Diário estilo "Notion": data + campos + checklist com % do dia.
// Salva tudo por data no localStorage.

(() => {
  'use strict';

  const STORAGE_KEY = 'diario_checklist_v1';

  // Edite aqui suas tarefas fixas:
  const TASKS = [
    '500 ml de água',
    'Café sem açúcar',
    'Banho',
    'Café da manhã (se tiver fome) — 2 ovos OU iogurte natural OU 1 ovo + 1 fruta',
    'Água ao longo da manhã (meta: 1,5 L até 12h)',
    'Estudo (manhã)',
    'Almoço: proteína + salada/legumes + pouco sal (evitar arroz/macarrão/fritura)',
    '500 ml de água (pré-treino)',
    'Treino: cardio + musculação + água (consistência > heroísmo)',
    'Pós-treino (1 opção)',
    'Estudo (noite)',
    'Água (meta total do dia: 3,5–4 L)',
    'Jantar: proteína + salada/legumes (sem beliscos depois)',
    'Encerrar o dia: chá/água e nada de beliscar',
    'Dormir (22:30 ideal | 23:30 máx)',
    'Pesar 1x ao acordar + anotar + observar tendência',
    'Regras fixas: sem álcool/açúcar/refrigerante/suco/dia do lixo/jejum extremo/loucura',
    'Espelho melhora antes da balança'
  ].map((text, idx) => ({ id: `t_${idx+1}`, text }));

  // ---- Elements
  const elDate = document.getElementById('datePicker');
  const elWake = document.getElementById('wakeTime');
  const elWater = document.getElementById('waterLiters');
  const elDrops = document.getElementById('waterDrops');
  const elHours = document.getElementById('hoursCode');

  const elList = document.getElementById('taskList');
  const elTpl = document.getElementById('taskItemTemplate');

  const elProgressPercent = document.getElementById('progressPercent');
  const elProgressDetail = document.getElementById('progressDetail');

  const elReset = document.getElementById('resetDayBtn');

  const moodButtons = Array.from(document.querySelectorAll('[data-mood]'));
  const sleepButtons = Array.from(document.querySelectorAll('[data-sleep]'));

  // ---- DB shape:
  // db[dateISO] = { mood, sleep, wakeTime, waterLiters, hoursCode, tasks: {taskId: true/false} }
  let db = {};

  function todayISO() {
    const d = new Date();
    const tz = d.getTimezoneOffset();
    const local = new Date(d.getTime() - tz * 60000);
    return local.toISOString().slice(0, 10);
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveDB() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Falha ao salvar:', e);
    }
  }

  function getDay(dateISO) {
    if (!db[dateISO]) {
      db[dateISO] = {
        mood: 'produtivo',
        sleep: 'bom',
        wakeTime: '',
        waterLiters: 0,
        hoursCode: 0,
        tasks: {}
      };
    }
    return db[dateISO];
  }

  function setChipActive(buttons, key, value) {
    buttons.forEach(b => {
      const active = b.dataset[key] === value;
      b.classList.toggle('isActive', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function waterToDrops(liters) {
    // 1 gota a cada 0.5L (máximo 10 gotas pra não ficar enorme)
    const n = Math.max(0, Math.min(10, Math.round(Number(liters || 0) * 2)));
    return '💧'.repeat(n);
  }

  function isDone(dateISO, taskId) {
    const day = getDay(dateISO);
    return Boolean(day.tasks[taskId]);
  }

  function setDone(dateISO, taskId, done) {
    const day = getDay(dateISO);
    day.tasks[taskId] = Boolean(done);
    saveDB();
  }

  function computeProgress(dateISO) {
    let done = 0;
    for (const t of TASKS) if (isDone(dateISO, t.id)) done++;
    const total = TASKS.length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    return { done, total, percent };
  }

  function updateProgressUI(dateISO) {
    const { done, total, percent } = computeProgress(dateISO);
    elProgressPercent.textContent = `${percent}%`;
    elProgressDetail.textContent = `${done} de ${total}`;
  }

  function render(dateISO) {
    const day = getDay(dateISO);

    // campos
    elWake.value = day.wakeTime || '';
    elWater.value = String(day.waterLiters ?? 0);
    elHours.value = String(day.hoursCode ?? 0);
    elDrops.textContent = waterToDrops(day.waterLiters);

    // chips
    setChipActive(moodButtons, 'mood', day.mood);
    setChipActive(sleepButtons, 'sleep', day.sleep);

    // lista
    elList.innerHTML = '';
    const frag = document.createDocumentFragment();

    for (const t of TASKS) {
      const node = elTpl.content.cloneNode(true);
      const li = node.querySelector('li.item');
      const checkbox = node.querySelector('input.checkbox');
      const text = node.querySelector('.text');

      li.dataset.id = t.id;
      text.textContent = t.text;

      const done = isDone(dateISO, t.id);
      checkbox.checked = done;
      if (done) li.classList.add('isDone');

      checkbox.addEventListener('change', () => {
        setDone(dateISO, t.id, checkbox.checked);
        render(dateISO);
      });

      frag.appendChild(node);
    }

    elList.appendChild(frag);
    updateProgressUI(dateISO);
  }

  function resetDay(dateISO) {
    db[dateISO] = {
      mood: 'produtivo',
      sleep: 'bom',
      wakeTime: '',
      waterLiters: 0,
      hoursCode: 0,
      tasks: {}
    };
    saveDB();
    render(dateISO);
  }

  // ---- Events
  moodButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const dateISO = elDate.value;
      const day = getDay(dateISO);
      day.mood = btn.dataset.mood;
      saveDB();
      render(dateISO);
    });
  });

  sleepButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const dateISO = elDate.value;
      const day = getDay(dateISO);
      day.sleep = btn.dataset.sleep;
      saveDB();
      render(dateISO);
    });
  });

  elWake.addEventListener('change', () => {
    const dateISO = elDate.value;
    const day = getDay(dateISO);
    day.wakeTime = elWake.value || '';
    saveDB();
  });

  elWater.addEventListener('input', () => {
    const dateISO = elDate.value;
    const day = getDay(dateISO);
    const v = Number(elWater.value || 0);
    day.waterLiters = Number.isFinite(v) ? v : 0;
    elDrops.textContent = waterToDrops(day.waterLiters);
    saveDB();
  });

  elHours.addEventListener('input', () => {
    const dateISO = elDate.value;
    const day = getDay(dateISO);
    const v = Number(elHours.value || 0);
    day.hoursCode = Number.isFinite(v) ? v : 0;
    saveDB();
  });

  elDate.addEventListener('change', () => render(elDate.value));
  elReset.addEventListener('click', () => resetDay(elDate.value));

  // ---- Init
  db = loadDB();
  elDate.value = todayISO();
  render(elDate.value);
})();
