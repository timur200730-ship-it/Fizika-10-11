const DATA_URL = "../data/tasks.json";
const labels = {
  "medical-detective":"Медицинский детектив","medical-debate":"Дебаты","medical-case":"Медицинский кейс",
  "paradox":"Парадокс","myths":"Мифы и факты","everyday-physics":"Физика вокруг нас",
  "creative":"Творческая лаборатория","debate":"Дискуссия","team-game":"Командная игра"
};
let tasks = [];
let category = "all";
let duration = "all";
let timerHandle = null;
let secondsLeft = 0;
const $ = (selector) => document.querySelector(selector);
const grid = $("#taskGrid");

function escapeHtml(value="") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function filteredTasks() {
  return tasks.filter(task =>
    (category === "all" || task.category === category) &&
    (duration === "all" || task.duration === Number(duration))
  );
}
function renderCards() {
  const list = filteredTasks();
  $("#resultCount").textContent = list.length + " " + plural(list.length, ["задание","задания","заданий"]);
  if (!list.length) {
    grid.innerHTML = '<div class="loading">В этой категории пока нет заданий с такой длительностью. Попробуйте изменить фильтр.</div>';
    return;
  }
  grid.innerHTML = list.map(task => `
    <article class="task-card" tabindex="0" role="button" data-id="${escapeHtml(task.id)}" aria-label="Открыть задание ${escapeHtml(task.title)}">
      <div class="task-top"><span class="task-id">${escapeHtml(task.id)}</span><span class="task-time">${task.duration} МИН</span></div>
      <h3>${escapeHtml(task.title)}</h3>
      <p>${escapeHtml(task.scenario)}</p>
      <div class="task-bottom"><span class="task-category">${escapeHtml(labels[task.category] || task.category)}</span><span class="arrow">↗</span></div>
    </article>`).join("");
  grid.querySelectorAll(".task-card").forEach(card => {
    card.addEventListener("click", () => openTask(card.dataset.id));
    card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openTask(card.dataset.id); } });
  });
}
function plural(n, forms) {
  const mod10=n%10, mod100=n%100;
  return forms[(mod10===1 && mod100!==11)?0:(mod10>=2 && mod10<=4 && (mod100<12 || mod100>14))?1:2];
}
function openTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  stopTimer();
  secondsLeft = task.duration * 60;
  $("#sessionContent").innerHTML = `
    <div class="section-kicker">${escapeHtml(task.id)} · ${escapeHtml(labels[task.category] || task.category)}</div>
    <h2 class="session-title">${escapeHtml(task.title)}</h2>
    <div class="session-meta"><span class="meta-pill">◷ ${task.duration} минут</span><span class="meta-pill">Формат: ${escapeHtml(formatName(task.format))}</span><span class="meta-pill">Сложность: ${escapeHtml(task.difficulty)}</span></div>
    <div class="session-block"><h3>Ситуация</h3><p>${escapeHtml(task.scenario)}</p></div>
    <div class="session-block"><h3>Вопросы для группы</h3><ol>${task.questions.map(q=>`<li>${escapeHtml(q)}</li>`).join("")}</ol></div>
    <div class="session-block"><h3>Творческий вызов</h3><p>${escapeHtml(task.challenge)}</p></div>
    <div class="session-block"><h3>Связь с медициной</h3><p>${escapeHtml(task.medicalLink)}</p></div>
    <details class="teacher-answer"><summary>Открыть ответ и подсказку преподавателю</summary><p>${escapeHtml(task.teacherAnswer)}</p><p><b>Методическая осторожность:</b> ${escapeHtml(task.safety || "Проверяйте условия применимости физической модели.")}</p></details>
    <div class="timer-row"><span class="section-kicker">ТАЙМЕР ЗАНЯТИЯ</span><strong class="timer-display" id="timerDisplay">${formatTime(secondsLeft)}</strong><button class="timer-btn" id="timerToggle">▶ Старт</button><button class="timer-btn" id="timerReset">↺ Сбросить</button></div>`;
  $("#session").hidden = false;
  $("#session").scrollIntoView({behavior:"smooth",block:"start"});
  $("#timerToggle").addEventListener("click", toggleTimer);
  $("#timerReset").addEventListener("click", () => { stopTimer(); secondsLeft=task.duration*60; updateTimer(); });
}
function formatName(value) {
  return ({teams:"Команды",pairs:"Работа в парах","whole-class":"Вся группа","role-play":"Ролевая игра"})[value] || value;
}
function formatTime(seconds) {
  const m=Math.floor(seconds/60).toString().padStart(2,"0");
  const s=(seconds%60).toString().padStart(2,"0");
  return m+":"+s;
}
function updateTimer() {
  const display=$("#timerDisplay");
  if (display) display.textContent=formatTime(secondsLeft);
}
function stopTimer() {
  if (timerHandle) clearInterval(timerHandle);
  timerHandle=null;
}
function toggleTimer() {
  const button=$("#timerToggle");
  if (timerHandle) {
    stopTimer();
    button.textContent="▶ Продолжить";
    return;
  }
  if (secondsLeft<=0) return;
  button.textContent="Ⅱ Пауза";
  timerHandle=setInterval(() => {
    secondsLeft=Math.max(0,secondsLeft-1);
    updateTimer();
    if (secondsLeft===0) {
      stopTimer();
      button.textContent="Время вышло";
    }
  },1000);
}
function randomTask() {
  const list=filteredTasks();
  if (!list.length) return;
  const task=list[Math.floor(Math.random()*list.length)];
  openTask(task.id);
}
$("#randomBtn").addEventListener("click", randomTask);
$("#closeSession").addEventListener("click", () => { stopTimer(); $("#session").hidden=true; });
$("#categoryFilters").addEventListener("click", event => {
  const button=event.target.closest("[data-category]");
  if (!button) return;
  category=button.dataset.category;
  $("#categoryFilters").querySelectorAll(".chip").forEach(chip=>chip.classList.toggle("selected",chip===button));
  renderCards();
});
document.querySelectorAll(".duration").forEach(button => button.addEventListener("click", () => {
  duration=button.dataset.duration;
  document.querySelectorAll(".duration").forEach(item=>item.classList.toggle("active",item===button));
  renderCards();
}));
fetch(DATA_URL).then(response => {
  if (!response.ok) throw new Error("Не удалось загрузить каталог");
  return response.json();
}).then(data => {
  tasks=data.items || [];
  $("#totalCount").textContent=tasks.length;
  renderCards();
}).catch(error => {
  grid.innerHTML='<div class="loading">Не удалось загрузить каталог заданий. Проверьте запуск через локальный веб-сервер и путь к data/tasks.json.</div>';
  console.error(error);
});
