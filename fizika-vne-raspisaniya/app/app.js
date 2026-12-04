const DATA_URL = "../data/tasks.json";
const labels = {
 "medical-detective":"Медицинский детектив","medical-debate":"Дебаты","medical-case":"Медицинский кейс",
 "paradox":"Парадокс","myths":"Мифы и факты","everyday-physics":"Физика вокруг нас",
 "creative":"Творческая лаборатория","debate":"Дискуссия","team-game":"Командная игра"
};
const STORE={role:"fvr-role",favorites:"fvr-favorites",history:"fvr-history",recent:"fvr-recent"};
let tasks=[],category="all",duration="all",searchText="",favoritesOnly=false,historyOnly=false;
let role=readStore(STORE.role,"teacher"),timerHandle=null,secondsLeft=0,activeTask=null;
const $=s=>document.querySelector(s),grid=$("#taskGrid");
function readStore(key,fallback){try{const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v)}catch{return fallback}}
function writeStore(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function getList(key){const v=readStore(key,[]);return Array.isArray(v)?v:[]}
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function plural(n,forms){const a=n%10,b=n%100;return forms[(a===1&&b!==11)?0:(a>=2&&a<=4&&(b<12||b>14))?1:2]}
function filteredTasks(){
 const fav=getList(STORE.favorites),hist=getList(STORE.history);
 return tasks.filter(t=>(category==="all"||t.category===category)&&(duration==="all"||t.duration===Number(duration))&&(!favoritesOnly||fav.includes(t.id))&&(!historyOnly||hist.includes(t.id))&&(!searchText||[t.title,t.scenario,t.id,...(t.tags||[]),labels[t.category]||""].join(" ").toLowerCase().includes(searchText)));
}
function renderCards(){
 const list=filteredTasks(),fav=getList(STORE.favorites),hist=getList(STORE.history);
 $("#resultCount").textContent=list.length+" "+plural(list.length,["задание","задания","заданий"]);
 if(!list.length){grid.innerHTML='<div class="loading">Ничего не найдено. Измени фильтры или поисковый запрос.</div>';return}
 grid.innerHTML=list.map(t=>`<article class="task-card" tabindex="0" role="button" data-id="${escapeHtml(t.id)}" aria-label="Открыть ${escapeHtml(t.title)}">
 <div class="task-top"><span class="task-id">${escapeHtml(t.id)}</span><span class="task-time">${t.duration} МИН</span></div>
 <h3>${escapeHtml(t.title)}</h3><p>${escapeHtml(t.scenario)}</p>
 <div class="task-bottom"><span class="task-category">${escapeHtml(labels[t.category]||t.category)}</span><span class="card-actions">${hist.includes(t.id)?'<span class="done-mark" title="Проводилось">✓</span>':""}<button class="favorite-btn ${fav.includes(t.id)?"is-favorite":""}" data-favorite="${escapeHtml(t.id)}" aria-label="Добавить в избранное">${fav.includes(t.id)?"★":"☆"}</button><span class="arrow">↗</span></span></div></article>`).join("");
 grid.querySelectorAll(".task-card").forEach(card=>{
  card.addEventListener("click",e=>{if(e.target.closest("[data-favorite]"))return;openTask(card.dataset.id)});
  card.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target===card){e.preventDefault();openTask(card.dataset.id)}});
 });
 grid.querySelectorAll("[data-favorite]").forEach(btn=>btn.addEventListener("click",e=>{e.stopPropagation();toggleFavorite(btn.dataset.favorite)}));
}
function toggleFavorite(id){const f=getList(STORE.favorites),next=f.includes(id)?f.filter(x=>x!==id):[...f,id];writeStore(STORE.favorites,next);renderCards()}
function setRole(next){
 role=next;writeStore(STORE.role,role);
 document.querySelectorAll(".role-btn").forEach(b=>b.classList.toggle("active",b.dataset.role===role));
 const teacher=role==="teacher";
 $("#catalogHeading").textContent=teacher?"Выбери формат открытия":"Выбери своё испытание";
 $("#roleHint").textContent=teacher?"Управляй занятиями, сохраняй избранное и открывай методические ответы.":"Выбирай задачу, записывай гипотезу и отправляй ответ преподавателю.";
 $("#favoritesOnly").textContent=teacher?"☆ Избранное":"☆ Мои избранные";
 $("#historyOnly").hidden=!teacher;
 if(activeTask)renderSession(activeTask);
 renderCards();
}
function formatName(v){return({teams:"Команды",pairs:"Работа в парах","whole-class":"Вся группа","role-play":"Ролевая игра"})[v]||v}
function formatTime(n){return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
function stopTimer(){if(timerHandle)clearInterval(timerHandle);timerHandle=null}
function updateTimer(){const d=$("#timerDisplay");if(d)d.textContent=formatTime(secondsLeft)}
function toggleTimer(){const b=$("#timerToggle");if(timerHandle){stopTimer();b.textContent="▶ Продолжить";return}if(secondsLeft<=0)return;b.textContent="Ⅱ Пауза";timerHandle=setInterval(()=>{secondsLeft=Math.max(0,secondsLeft-1);updateTimer();if(secondsLeft===0){stopTimer();b.textContent="Время вышло"}},1000)}
function renderSession(t){
 const teacher=role==="teacher";
 $("#sessionContent").innerHTML=`
 <div class="section-kicker">${escapeHtml(t.id)} · ${escapeHtml(labels[t.category]||t.category)}</div>
 <h2 class="session-title">${escapeHtml(t.title)}</h2>
 <div class="session-meta"><span class="meta-pill">◷ ${t.duration} минут</span><span class="meta-pill">Формат: ${escapeHtml(formatName(t.format))}</span><span class="meta-pill">Сложность: ${escapeHtml(t.difficulty)}</span></div>
 <div class="session-block"><h3>Ситуация</h3><p>${escapeHtml(t.scenario)}</p></div>
 <div class="session-block"><h3>Вопросы для группы</h3><ol>${t.questions.map(q=>`<li>${escapeHtml(q)}</li>`).join("")}</ol></div>
 <div class="session-block"><h3>Творческий вызов</h3><p>${escapeHtml(t.challenge)}</p></div>
 <div class="session-block"><h3>Связь с медициной</h3><p>${escapeHtml(t.medicalLink)}</p></div>
 ${teacher?`<details class="teacher-answer"><summary>Открыть ответ и подсказку преподавателю</summary><p>${escapeHtml(t.teacherAnswer)}</p><p><b>Методическая осторожность:</b> ${escapeHtml(t.safety||"Проверяйте условия применимости физической модели.")}</p></details>
 <div class="teacher-actions"><button class="btn btn-primary" id="markDone">✓ Отметить как проведённое</button><button class="timer-btn" id="favoriteCurrent">${getList(STORE.favorites).includes(t.id)?"★ В избранном":"☆ В избранное"}</button></div>`
 :`<div class="student-work"><span class="section-kicker">ТВОЯ ГИПОТЕЗА</span><h3>Как ты объяснишь это явление?</h3><p>Запиши свою версию. Сначала подумай самостоятельно, затем обсуди её с группой.</p><textarea id="studentAnswer" rows="5" placeholder="Моя гипотеза и аргументы…"></textarea><button class="btn btn-primary" id="submitStudent">Сохранить ответ на устройстве</button><p class="student-note" id="studentFeedback" aria-live="polite"></p></div>`}`
 <div class="timer-row"><span class="section-kicker">ТАЙМЕР ЗАНЯТИЯ</span><strong class="timer-display" id="timerDisplay">${formatTime(secondsLeft)}</strong><button class="timer-btn" id="timerToggle">▶ Старт</button><button class="timer-btn" id="timerReset">↺ Сбросить</button></div>`;
 if(teacher){
  $("#markDone").addEventListener("click",()=>{const h=getList(STORE.history);if(!h.includes(t.id))writeStore(STORE.history,[...h,t.id]);$("#markDone").textContent="✓ Проведено";$("#markDone").disabled=true;renderCards()});
  $("#favoriteCurrent").addEventListener("click",()=>{toggleFavorite(t.id);$("#favoriteCurrent").textContent=getList(STORE.favorites).includes(t.id)?"★ В избранном":"☆ В избранное"});
 }else{
  $("#submitStudent").addEventListener("click",()=>{const answer=$("#studentAnswer").value.trim();const fb=$("#studentFeedback");if(answer.length<10){fb.textContent="Добавь немного больше рассуждений — хотя бы одно-два предложения.";return}fb.textContent="Ответ сохранён на этом устройстве. В этой версии он ещё не отправляется преподавателю автоматически — обсуди его с группой.";writeStore("fvr-student-draft-"+t.id,answer)});
 }
 $("#timerToggle").addEventListener("click",toggleTimer);
 $("#timerReset").addEventListener("click",()=>{stopTimer();secondsLeft=t.duration*60;updateTimer();$("#timerToggle").textContent="▶ Старт"});
}
function openTask(id){const t=tasks.find(x=>x.id===id);if(!t)return;activeTask=t;stopTimer();secondsLeft=t.duration*60;renderSession(t);$("#session").hidden=false;$("#session").scrollIntoView({behavior:"smooth",block:"start"})}
function randomTask(){
 let list=filteredTasks();if(!list.length)return;
 const recent=getList(STORE.recent),fresh=list.filter(t=>!recent.includes(t.id));
 if(fresh.length)list=fresh;
 const chosen=list[Math.floor(Math.random()*list.length)];
 writeStore(STORE.recent,[...getList(STORE.recent),chosen.id].slice(-8));openTask(chosen.id);
}
$("#randomBtn").addEventListener("click",randomTask);
$("#closeSession").addEventListener("click",()=>{stopTimer();$("#session").hidden=true;activeTask=null});
$("#categoryFilters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;category=b.dataset.category;$("#categoryFilters").querySelectorAll(".chip").forEach(x=>x.classList.toggle("selected",x===b));renderCards()});
document.querySelectorAll(".duration").forEach(b=>b.addEventListener("click",()=>{duration=b.dataset.duration;document.querySelectorAll(".duration").forEach(x=>x.classList.toggle("active",x===b));renderCards()}));
document.querySelectorAll(".role-btn").forEach(b=>b.addEventListener("click",()=>setRole(b.dataset.role)));
$("#searchInput").addEventListener("input",e=>{searchText=e.target.value.trim().toLowerCase();renderCards()});
$("#favoritesOnly").addEventListener("click",()=>{favoritesOnly=!favoritesOnly;$("#favoritesOnly").classList.toggle("selected",favoritesOnly);$("#favoritesOnly").setAttribute("aria-pressed",String(favoritesOnly));renderCards()});
$("#historyOnly").addEventListener("click",()=>{historyOnly=!historyOnly;$("#historyOnly").classList.toggle("selected",historyOnly);$("#historyOnly").setAttribute("aria-pressed",String(historyOnly));renderCards()});
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("Офлайн-режим не активирован",err)));}\nfetch(DATA_URL).then(r=>{if(!r.ok)throw new Error("Не удалось загрузить каталог");return r.json()}).then(data=>{tasks=data.items||[];$("#totalCount").textContent=tasks.length;setRole(role)}).catch(error=>{grid.innerHTML='<div class="loading">Не удалось загрузить каталог. Запустите приложение через локальный веб-сервер и проверьте путь к data/tasks.json.</div>';console.error(error)});
