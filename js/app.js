/* ============ 通用工具 ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const todayIdx = () => (new Date().getDay() + 6) % 7; // 周一=0
const fmtTime = (ts) => {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const state = { view: 'home', currentTag: null, newTags: new Set(), movieStatus: 'watched', movieRating: 0 };

/* ============ 视图切换 ============ */
function switchView(v) {
  state.view = v;
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  $$('.view').forEach(s => s.classList.toggle('active', s.id === 'view-' + v));
  const titles = { home: '工作台', flash: '闪念', fitness: '健身', food: '咪西', movie: '电影' };
  $('#topbarTitle').textContent = titles[v];
  if (v === 'flash') renderFlash();
  if (v === 'fitness') renderFitness();
  if (v === 'food') renderFood();
  if (v === 'movie') renderMovie();
  if (v === 'home') renderHome();
  window.scrollTo(0, 0);
}

/* ============ 双模式 ============ */
function renderMode() {
  const m = Store.get().mode;
  $('#modeToggle .mode-text').textContent = m === 'daily' ? '每日重置' : '累积模式';
  $('#topbarMode').textContent = m === 'daily' ? '每日重置' : '累积记录';
}
function toggleMode() {
  const m = Store.get().mode === 'daily' ? 'cumulative' : 'daily';
  Store.set({ mode: m });
  renderMode();
}

/* ============ 时钟 ============ */
function tickClock() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  $('#clockTime').textContent = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  $('#clockDate').textContent = `${d.getFullYear()}年${p(d.getMonth() + 1)}月${p(d.getDate())}日 星期${wk}`;
}

/* ============ 每日打卡 ============ */
function renderCheckin() {
  const d = Store.get();
  const t = Store.today();
  const done = !!d.checkin[t];
  const btn = $('#checkinBtn');
  btn.classList.toggle('done', done);
  btn.querySelector('.checkin-txt').textContent = done ? '今日已打卡' : '今日打卡';
  // 连续天数
  let streak = 0;
  let cur = new Date();
  while (d.checkin[cur.toISOString().slice(0, 10)]) {
    streak++; cur.setDate(cur.getDate() - 1);
  }
  $('#checkinStreak').textContent = `连续 ${streak} 天`;
  const month = Object.keys(d.checkin).filter(k => k.slice(0, 7) === t.slice(0, 7)).length;
  $('#checkinMonth').textContent = `本月 ${month} 次`;
}
function doCheckin() {
  const d = Store.get();
  const t = Store.today();
  if (d.checkin[t]) { delete d.checkin[t]; } else { d.checkin[t] = true; }
  Store.save(); renderCheckin(); renderHome();
}

/* ============ 励志语 ============ */
function renderQuote() {
  const idx = Math.floor(Date.now() / 86400000) % QUOTES.length;
  const q = QUOTES[idx];
  $('#quoteCn').textContent = q.cn;
  $('#quoteEn').textContent = q.en;
  $('#quoteTag').textContent = q.tag;
}

/* ============ 首页概览 ============ */
function renderHome() {
  const d = Store.get();
  $('#miniFlashSub').textContent = `${d.flash.length} 条记录`;
  const todayPlan = d.fitness[todayIdx()];
  $('#miniFitnessSub').textContent = todayPlan && todayPlan.focus
    ? `${todayPlan.focus} · ${todayPlan.items.length} 个动作` : '休息日';
  const kcal = d.food.reduce((s, f) => s + (f.kcal || 0), 0);
  $('#miniFoodSub').textContent = `${kcal} kcal`;
  $('#miniMovieSub').textContent = `${d.movies.length} 部`;
  renderCheckin();
}

/* ============ 闪念 ============ */
function allTags() {
  const set = new Set();
  Store.get().flash.forEach(f => f.tags.forEach(t => set.add(t)));
  return [...set];
}
function renderFlash() {
  const d = Store.get();
  const tags = allTags();
  // 标签筛选栏
  const bar = $('#tagBar');
  bar.innerHTML = '';
  const allChip = el('div', 'tag-chip' + (state.currentTag === null ? ' active' : ''), '全部');
  allChip.onclick = () => { state.currentTag = null; renderFlash(); };
  bar.appendChild(allChip);
  tags.forEach(t => {
    const standalone = d.tagPages.includes(t);
    const chip = el('div', 'tag-chip' + (state.currentTag === t ? ' active' : ''));
    chip.appendChild(document.createTextNode((standalone ? '★ ' : '') + t));
    const star = el('span', 'tag-x', standalone ? '取消页面' : '设页面');
    star.onclick = (e) => { e.stopPropagation(); toggleTagPage(t); };
    chip.appendChild(star);
    chip.onclick = () => { state.currentTag = t; renderFlash(); };
    bar.appendChild(chip);
  });

  // 列表
  const list = $('#flashList');
  list.innerHTML = '';
  let items = [...d.flash].sort((a, b) => b.ts - a.ts);
  if (state.currentTag) items = items.filter(f => f.tags.includes(state.currentTag));
  if (state.currentTag) {
    const head = el('div', 'view-desc', `📄 独立页面：${state.currentTag}（共 ${items.length} 条）`);
    list.appendChild(head);
  }
  if (!items.length) {
    list.appendChild(el('div', 'day-empty', state.currentTag ? '这个标签下还没有内容～' : '还没有闪念，在下面写一条吧。'));
  }
  items.forEach(f => {
    const item = el('div', 'flash-item');
    item.appendChild(el('div', 'flash-text', f.text));
    const meta = el('div', 'flash-meta');
    f.tags.forEach(t => meta.appendChild(el('span', 'flash-tag', t)));
    meta.appendChild(el('span', 'flash-time', fmtTime(f.ts)));
    const acts = el('div', 'flash-actions');
    const ed = el('button', '', '编辑'); ed.onclick = () => editFlash(f.id);
    const del = el('button', 'del', '删除'); del.onclick = () => delFlash(f.id);
    acts.append(ed, del); meta.appendChild(acts);
    item.appendChild(meta); list.appendChild(item);
  });

  renderTagPick();
}
function renderTagPick() {
  const pick = $('#tagPick');
  pick.innerHTML = '';
  allTags().forEach(t => {
    const o = el('span', 'tag-opt' + (state.newTags.has(t) ? ' on' : ''), t);
    o.onclick = () => { state.newTags.has(t) ? state.newTags.delete(t) : state.newTags.add(t); renderTagPick(); };
    pick.appendChild(o);
  });
  const add = el('span', 'tag-opt', '＋新标签');
  add.onclick = () => {
    const v = prompt('输入新标签名：');
    if (v && v.trim()) { state.newTags.add(v.trim()); renderTagPick(); }
  };
  pick.appendChild(add);
}
function addFlash() {
  const txt = $('#flashText').value.trim();
  if (!txt) return;
  const d = Store.get();
  d.flash.push({ id: uid(), text: txt, tags: [...state.newTags], ts: Date.now() });
  Store.save();
  $('#flashText').value = ''; state.newTags.clear();
  renderFlash(); renderHome();
}
function editFlash(id) {
  const d = Store.get();
  const f = d.flash.find(x => x.id === id); if (!f) return;
  const text = prompt('编辑内容：', f.text);
  if (text === null) return;
  const tags = prompt('编辑标签（逗号分隔）：', f.tags.join(','));
  if (tags === null) return;
  f.text = text.trim() || f.text;
  f.tags = tags.split(',').map(s => s.trim()).filter(Boolean);
  Store.save(); renderFlash(); renderHome();
}
function delFlash(id) {
  if (!confirm('确定删除这条闪念？')) return;
  const d = Store.get();
  d.flash = d.flash.filter(x => x.id !== id);
  Store.save(); renderFlash(); renderHome();
}
function toggleTagPage(t) {
  const d = Store.get();
  if (d.tagPages.includes(t)) d.tagPages = d.tagPages.filter(x => x !== t);
  else d.tagPages.push(t);
  Store.save(); renderFlash();
}

/* ============ 健身 ============ */
function renderFitness() {
  const d = Store.get();
  const grid = $('#weekGrid');
  grid.innerHTML = '';
  WEEK.forEach((name, i) => {
    const cell = el('div', 'day-cell' + (i === todayIdx() ? ' active' : ''));
    const plan = d.fitness[i];
    cell.appendChild(el('div', 'day-name', name));
    cell.appendChild(el('div', 'day-focus', plan && plan.focus ? plan.focus : '—'));
    cell.appendChild(el('div', 'day-count', plan ? `${plan.items.length} 动作` : ''));
    cell.onclick = () => renderDayDetail(i);
    grid.appendChild(cell);
  });
  renderDayDetail(todayIdx());
}
function renderDayDetail(i) {
  const d = Store.get();
  const box = $('#dayDetail');
  const plan = d.fitness[i] || (d.fitness[i] = { focus: '', items: [] });
  box.innerHTML = '';
  box.appendChild(el('h3', '', `${WEEK[i]} 安排`));
  if (!plan.focus) {
    box.appendChild(el('div', 'day-empty', '选择今天练哪里：'));
    const groups = Object.keys(EXERCISE_DB);
    const wrap = el('div', '');
    groups.forEach(g => {
      const b = el('button', 'add-ex-btn', g);
      b.style.margin = '6px 0';
      b.onclick = () => { plan.focus = g; Store.save(); renderDayDetail(i); renderHome(); };
      wrap.appendChild(b);
    });
    box.appendChild(wrap);
    return;
  }
  box.appendChild(el('div', 'view-desc', `训练部位：${plan.focus}`));
  plan.items.forEach((it, idx) => {
    const row = el('div', 'ex-row');
    row.appendChild(el('div', 'ex-name', it.name));
    const sets = el('div', 'ex-sets');
    const si = document.createElement('input'); si.type = 'number'; si.value = it.sets; si.min = 1;
    si.onchange = () => { it.sets = +si.value; Store.save(); renderHome(); };
    const ri = document.createElement('input'); ri.type = 'number'; ri.value = it.reps; ri.min = 1;
    ri.onchange = () => { it.reps = +ri.value; Store.save(); };
    sets.append('组', si, '×', ri, '次');
    row.appendChild(sets);
    const del = el('button', 'ex-del', '删除');
    del.onclick = () => { plan.items.splice(idx, 1); Store.save(); renderDayDetail(i); renderHome(); };
    row.appendChild(del);
    box.appendChild(row);
  });
  const add = el('button', 'add-ex-btn', '＋ 添加动作');
  add.onclick = () => openExercisePicker(i);
  box.appendChild(add);
}
function openExercisePicker(i) {
  const d = Store.get();
  const plan = d.fitness[i];
  const list = EXERCISE_DB[plan.focus] || [];
  const checked = new Set(plan.items.map(x => x.name));
  const body = el('div', '');
  body.appendChild(el('h3', '', `选择「${plan.focus}」动作`));
  list.forEach(ex => {
    const item = el('label', 'pick-item');
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = checked.has(ex.name);
    cb.onchange = () => { cb.checked ? checked.add(ex.name) : checked.delete(ex.name); };
    item.appendChild(cb);
    item.appendChild(el('div', 'pi-name', ex.name));
    item.appendChild(el('div', 'pi-meta', ex.meta));
    body.appendChild(item);
  });
  const acts = el('div', 'modal-actions');
  const ok = el('button', 'modal-ok', '加入今日计划');
  ok.onclick = () => {
    list.forEach(ex => {
      if (checked.has(ex.name) && !plan.items.some(x => x.name === ex.name))
        plan.items.push({ name: ex.name, sets: 3, reps: 12 });
    });
    Store.save(); closeModal(); renderDayDetail(i); renderHome();
  };
  const cancel = el('button', 'modal-cancel', '取消'); cancel.onclick = closeModal;
  acts.append(ok, cancel); body.appendChild(acts);
  openModal(body);
}

/* ============ 咪西 ============ */
function renderFoodPicker() {
  const sel = $('#foodPicker');
  sel.innerHTML = '';
  FOOD_DB.forEach(f => {
    const o = document.createElement('option');
    o.value = f.label; o.textContent = `${f.label}（${f.kcal}kcal）`;
    sel.appendChild(o);
  });
}
function renderFood() {
  const d = Store.get();
  const t = Store.today();
  const list = $('#foodList'); list.innerHTML = '';
  const todays = d.food; // 已按日重置逻辑处理
  const kcal = todays.reduce((s, f) => s + (f.kcal || 0), 0);
  $('#foodKcalNum').textContent = kcal;
  if (!todays.length) list.appendChild(el('li', '', '今天还没记录餐食～'));
  todays.forEach(f => {
    const li = el('li', '');
    if (f.img) { const im = el('img', ''); im.src = f.img; im.style.width = '36px'; im.style.height = '36px'; im.style.objectFit = 'cover'; im.style.borderRadius = '8px'; li.appendChild(im); }
    li.appendChild(el('div', 'f-name', f.label));
    li.appendChild(el('div', 'f-cal', `${f.kcal} kcal`));
    const del = el('button', 'f-del', '✕');
    del.onclick = () => { d.food = d.food.filter(x => x.id !== f.id); Store.save(); renderFood(); renderHome(); };
    li.appendChild(del);
    list.appendChild(li);
  });
  // 体重体脂
  const last = d.body[d.body.length - 1];
  $('#bodyLatest').textContent = last ? `最近记录：${last.date} · 体重 ${last.weight || '--'}kg · 体脂 ${last.fat || '--'}%` : '还没有体重/体脂记录';
  renderAdvice();
}
function addFood() {
  const d = Store.get();
  const label = $('#foodPicker').value;
  const qty = parseFloat($('#foodQty').value) || 1;
  const base = FOOD_DB.find(f => f.label === label);
  if (!base) return;
  d.food.push({ id: uid(), label, kcal: Math.round(base.kcal * qty), img: state.foodImg || '', ts: Date.now() });
  state.foodImg = '';
  $('#foodPhotoPrev').innerHTML = '';
  Store.save(); renderFood(); renderHome();
}
function onPhoto(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state.foodImg = reader.result;
    $('#foodPhotoPrev').innerHTML = '';
    const im = el('img', ''); im.src = reader.result;
    $('#foodPhotoPrev').appendChild(im);
    // 说明：本地版暂用人工选择食物估算热量；如需“拍照识别热量”，
    // 可在此接入视觉识别 API（见代码注释 analyzeMealPhoto）。
  };
  reader.readAsDataURL(file);
}
function saveBody() {
  const d = Store.get();
  const w = parseFloat($('#weightInput').value);
  const f = parseFloat($('#fatInput').value);
  if (isNaN(w) && isNaN(f)) return;
  d.body.push({ date: Store.today(), weight: isNaN(w) ? '' : w, fat: isNaN(f) ? '' : f });
  Store.save(); renderFood();
}
function renderAdvice() {
  const d = Store.get();
  const plan = d.fitness[todayIdx()];
  const kcal = d.food.reduce((s, f) => s + (f.kcal || 0), 0);
  const training = plan && plan.focus && plan.focus !== '休息';
  const lines = [];

  if (training) {
    lines.push(`💪 今天练【${plan.focus}】，共 ${plan.items.length} 个动作，记得训练后 30 分钟内补充蛋白质（鸡蛋/牛奶/鸡胸）。`);
    lines.push('🍚 训练日可适当提高碳水，给肌肉充能，建议总热量约 2000–2300 kcal。');
  } else {
    lines.push('🌿 今天是休息日，饮食以清淡均衡为主，建议总热量约 1700–1900 kcal。');
    lines.push('🚶 不妨散步或拉伸，帮助恢复。');
  }

  const last = d.body[d.body.length - 1];
  const prev = d.body[d.body.length - 2];
  if (last && last.weight !== '') {
    if (prev && prev.weight !== '' && parseFloat(last.weight) > parseFloat(prev.weight))
      lines.push(`⚠️ 体重较上次上升（${prev.weight}→${last.weight}kg），注意控制总热量与精制碳水。`);
    else if (prev && prev.weight !== '' && parseFloat(last.weight) < parseFloat(prev.weight))
      lines.push(`✅ 体重较上次下降（${prev.weight}→${last.weight}kg），保持蛋白质摄入以留住肌肉。`);
    else
      lines.push(`📉 当前体重 ${last.weight}kg，持续记录才能看到趋势。`);
    if (last.fat !== '' && parseFloat(last.fat) >= 22)
      lines.push(`🔥 体脂 ${last.fat}% 偏高，建议加入有氧并制造适度热量缺口。`);
  } else {
    lines.push('⏱️ 记录体重/体脂后，我能给出更精准的建议。');
  }

  if (kcal > 0) {
    const target = training ? 2300 : 1900;
    if (kcal > target) lines.push(`🍽️ 今日已摄入 ${kcal} kcal，超过建议 ${target} kcal，晚餐宜清淡。`);
    else lines.push(`🍽️ 今日已摄入 ${kcal} kcal，距离建议目标还有空间。`);
  }

  $('#adviceBody').textContent = lines.join('\n');
}

/* ============ 电影 ============ */
function starStr(n) { return '★'.repeat(n) + '☆'.repeat(5 - n); }
function renderMovie() {
  const d = Store.get();
  const list = $('#movieList');
  list.innerHTML = '';
  const items = [...d.movies].sort((a, b) => b.ts - a.ts);
  if (!items.length) list.appendChild(el('div', 'day-empty', '还没有记录电影，上传一张剧照开始吧。'));
  items.forEach(m => {
    const card = el('div', 'movie-card');
    if (m.img) { const im = el('img', 'movie-thumb'); im.src = m.img; card.appendChild(im); }
    const body = el('div', 'movie-body');
    const head = el('div', 'movie-title', m.title || '未命名');
    if (m.status === 'wish') { const b = el('span', 'movie-badge wish', '想看'); head.appendChild(b); }
    else if (m.rating) { const b = el('span', 'movie-badge rate', starStr(m.rating)); head.appendChild(b); }
    body.appendChild(head);
    if (m.note) body.appendChild(el('div', 'movie-note', m.note));
    const meta = el('div', 'movie-meta');
    meta.appendChild(el('span', 'movie-time', fmtTime(m.ts)));
    const acts = el('div', 'movie-actions');
    const ed = el('button', '', '编辑'); ed.onclick = () => editMovie(m.id);
    const del = el('button', 'del', '删除'); del.onclick = () => delMovie(m.id);
    acts.append(ed, del); meta.appendChild(acts);
    body.appendChild(meta); card.appendChild(body);
    list.appendChild(card);
  });
}
function onMoviePhoto(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state.movieImg = reader.result;
    $('#moviePhotoPrev').innerHTML = '';
    const im = el('img', ''); im.src = reader.result;
    $('#moviePhotoPrev').appendChild(im);
  };
  reader.readAsDataURL(file);
}
function bindMovieControls() {
  $$('#movieStatus .st').forEach(b => b.onclick = () => {
    state.movieStatus = b.dataset.st;
    $$('#movieStatus .st').forEach(x => x.classList.toggle('active', x === b));
  });
  const stars = $$('#movieStars span');
  stars.forEach(s => s.onclick = () => {
    const v = +s.dataset.v;
    state.movieRating = (state.movieRating === v) ? 0 : v; // 再次点击同一颗可取消
    stars.forEach(x => x.classList.toggle('on', +x.dataset.v <= state.movieRating));
  });
}
function addMovie() {
  const d = Store.get();
  const title = $('#movieTitle').value.trim();
  const note = $('#movieNote').value.trim();
  if (!title && !note) return;
  d.movies.push({
    id: uid(), title, note, img: state.movieImg || '', ts: Date.now(),
    status: state.movieStatus, rating: state.movieRating
  });
  state.movieImg = ''; state.movieRating = 0; state.movieStatus = 'watched';
  $('#movieTitle').value = ''; $('#movieNote').value = '';
  $('#moviePhotoPrev').innerHTML = ''; $('#moviePhoto').value = '';
  $$('#movieStars span').forEach(x => x.classList.remove('on'));
  $$('#movieStatus .st').forEach(x => x.classList.toggle('active', x.dataset.st === 'watched'));
  Store.save(); renderMovie();
}
function editMovie(id) {
  const d = Store.get();
  const m = d.movies.find(x => x.id === id); if (!m) return;
  const title = prompt('片名：', m.title);
  if (title === null) return;
  const note = prompt('想法：', m.note);
  if (note === null) return;
  const rating = parseInt(prompt('评分（0-5）：', m.rating || 0));
  if (isNaN(rating)) return;
  const wish = confirm('标记为「想看」？（取消则「已看」）');
  m.title = title.trim(); m.note = note.trim();
  m.rating = Math.max(0, Math.min(5, rating)); m.status = wish ? 'wish' : 'watched';
  Store.save(); renderMovie();
}
function delMovie(id) {
  if (!confirm('确定删除这部电影记录？')) return;
  const d = Store.get();
  d.movies = d.movies.filter(x => x.id !== id);
  Store.save(); renderMovie();
}

/* ============ 弹层 ============ */
function openModal(node) { $('#modal').innerHTML = ''; $('#modal').appendChild(node); $('#modalMask').classList.add('open'); }
function closeModal() { $('#modalMask').classList.remove('open'); }

/* ============ 通用 ============ */
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

/* ============ 初始化 ============ */
function init() {
  Store.resetDailyIfNeeded();
  // 导航
  $$('.nav-item').forEach(b => b.onclick = () => switchView(b.dataset.view));
  $('#miniFlash').onclick = () => switchView('flash');
  $('#miniFitness').onclick = () => switchView('fitness');
  $('#miniFood').onclick = () => switchView('food');
  $('#miniMovie').onclick = () => switchView('movie');
  $('#modeToggle').onclick = toggleMode;
  $('#checkinBtn').onclick = doCheckin;
  $('#flashAdd').onclick = addFlash;
  $('#flashText').addEventListener('keydown', e => { if (e.key === 'Enter') addFlash(); });
  $('#foodPhoto').onchange = onPhoto;
  $('#foodAdd').onclick = addFood;
  $('#moviePhoto').onchange = onMoviePhoto;
  $('#movieAdd').onclick = addMovie;
  bindMovieControls();
  $('#bodySave').onclick = saveBody;
  $('#modalMask').onclick = (e) => { if (e.target.id === 'modalMask') closeModal(); };

  renderMode();
  tickClock(); setInterval(tickClock, 1000);
  renderQuote();
  renderFoodPicker();
  renderHome();
  switchView('home');
  // 注册 Service Worker，支持“安装为 App”与离线使用
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
}
init();
