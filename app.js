
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];

const today=()=>{
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

const weekDates=()=>{
  const d=new Date();
  const day=(d.getDay()+6)%7;
  d.setDate(d.getDate()-day);
  return Array.from({length:7},(_,i)=>{
    const x=new Date(d);
    x.setDate(d.getDate()+i);
    return dateKey(x);
  });
};

const days=['MON','TUE','WED','THU','FRI','SAT','SUN'];

const defaultData=()=>({
  habits:[
    {id:crypto.randomUUID(),name:'Wake up early',emoji:'🌅',checks:{}},
    {id:crypto.randomUUID(),name:'Exercise',emoji:'💪',checks:{}},
    {id:crypto.randomUUID(),name:'Read 20 minutes',emoji:'📚',checks:{}},
    {id:crypto.randomUUID(),name:'Learn something',emoji:'🧠',checks:{}},
    {id:crypto.randomUUID(),name:'Plan tomorrow',emoji:'📝',checks:{}}
  ],
  tasks:[],
  mindset:{}
});

let data;
try{
  data=JSON.parse(localStorage.getItem('htpro_data'))||defaultData();
}catch{
  data=defaultData();
}

data.habits=data.habits||[];
data.tasks=data.tasks||[];
data.mindset=data.mindset||{};

data.habits.forEach(h=>{
  h.checks=h.checks||{};
});

function save(){
  localStorage.setItem('htpro_data',JSON.stringify(data));
  render();
}

function toast(msg){
  const t=$('#toast');
  if(!t)return;
  t.textContent=msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),1900);
}

function escapeHTML(s){
  return String(s).replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

function currentHabitStreak(h){
  let d=new Date();
  if(!h.checks[dateKey(d)])d.setDate(d.getDate()-1);
  let n=0;
  while(n<366&&h.checks[dateKey(d)]){
    n++;
    d.setDate(d.getDate()-1);
  }
  return n;
}

function bestHabitStreak(h){
  const dates=Object.keys(h.checks||{}).filter(k=>h.checks[k]).sort();
  let best=0,run=0,prev=null;

  for(const key of dates){
    const d=new Date(key+'T12:00:00');
    if(prev){
      const diff=Math.round((d-prev)/86400000);
      run=diff===1?run+1:1;
    }else{
      run=1;
    }
    best=Math.max(best,run);
    prev=d;
  }
  return best;
}

function streak(){
  let n=0,d=new Date();
  while(n<365){
    const key=dateKey(d);
    if(!data.habits.some(h=>h.checks[key]))break;
    n++;
    d.setDate(d.getDate()-1);
  }
  return n;
}

function renderHeatmap(){
  const host=$('#habitHeatmap');
  if(!host)return;

  const end=new Date();
  end.setHours(12,0,0,0);

  const start=new Date(end);
  start.setDate(start.getDate()-83);

  const cells=[];

  for(let i=0;i<84;i++){
    const d=new Date(start);
    d.setDate(start.getDate()+i);

    const key=dateKey(d);
    const total=data.habits.filter(h=>h.checks[key]).length;
    const level=total===0?0:total===1?1:total<=3?2:3;

    cells.push(
      `<div class="heat-cell level-${level}" title="${key}: ${total} completed"></div>`
    );
  }

  host.innerHTML=cells.join('');

  const range=$('#heatmapRange');
  const summary=$('#heatmapSummary');

  if(range){
    range.textContent=
      `${start.toLocaleDateString(undefined,{month:'short',day:'numeric'})} – ${end.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}`;
  }

  if(summary){
    summary.textContent=data.habits.length
      ?data.habits.reduce((sum,h)=>sum+Object.values(h.checks||{}).filter(Boolean).length,0)+' total completions'
      :'Add a habit to start your heatmap.';
  }
}

function habitTable(id){
  const table=$(id);
  if(!table)return;

  const dates=weekDates();

  table.querySelector('thead').innerHTML=
    `<tr><th>HABIT</th>${days.map((d,i)=>`<th>${d}<br><small>${dates[i].slice(8)}</small></th>`).join('')}<th>DONE</th><th>STREAK</th><th></th></tr>`;

  table.querySelector('tbody').innerHTML=data.habits.length
    ?data.habits.map(h=>{
      const n=dates.filter(d=>h.checks[d]).length;
      const current=currentHabitStreak(h);
      const best=bestHabitStreak(h);

      return `<tr>
        <td><div class="habit-name"><span class="habit-emoji">${escapeHTML(h.emoji||'✨')}</span>${escapeHTML(h.name)}</div></td>
        ${dates.map(d=>`<td><input class="day-check" type="checkbox" aria-label="${escapeHTML(h.name)} ${d}" data-habit="${h.id}" data-date="${d}" ${h.checks[d]?'checked':''}></td>`).join('')}
        <td>${n}/7</td>
        <td><span class="streak-pill" title="Best streak: ${best} days">🔥 ${current}</span></td>
        <td><div class="row-actions">
          <button data-edit-habit="${h.id}" title="Edit">✎</button>
          <button data-delete-habit="${h.id}" title="Delete">×</button>
        </div></td>
      </tr>`;
    }).join('')
    :`<tr><td colspan="11" style="color:#8793ad;padding:25px">No habits yet. Add your first habit.</td></tr>`;
}

function taskCard(t){
  return `<div class="task-card">
    <div class="task-card-title">${escapeHTML(t.name)}</div>
    <div class="task-meta">
      <span class="priority ${t.priority}">${escapeHTML(t.priority)}</span>
      <span>${t.due?`Due ${t.due}`:'No due date'}</span>
    </div>
    <div class="task-actions">
      <button data-status="${t.id}" title="Move status">↻ Move</button>
      <button data-edit-task="${t.id}" title="Edit">✎</button>
      <button data-delete-task="${t.id}" title="Delete">×</button>
    </div>
  </div>`;
}

function renderTasks(){
  const groups=[
    ['To do','#todoList','#todoCount'],
    ['In progress','#doingList','#doingCount'],
    ['Completed','#doneList','#doneCount']
  ];

  groups.forEach(([status,list,count])=>{
    const a=data.tasks.filter(t=>t.status===status);
    const target=$(list);
    const counter=$(count);

    if(target){
      target.innerHTML=a.length
        ?a.map(taskCard).join('')
        :'<p style="color:#72809b;font-size:11px">Nothing here yet.</p>';
    }
    if(counter)counter.textContent=a.length;
  });

  const todayTasks=$('#todayTasks');
  if(todayTasks){
    todayTasks.innerHTML=data.tasks
      .filter(t=>t.status!=='Completed')
      .slice(0,5)
      .map(t=>`<label class="preview-task"><input type="checkbox" data-complete-task="${t.id}">${escapeHTML(t.name)}</label>`)
      .join('')
      ||'<span style="color:#7f8ca6;font-size:11px">No open tasks. Add one from the task board.</span>';
  }
}

function render(){
  habitTable('#habitTable');
  habitTable('#habitTableFull');
  renderTasks();
  renderHeatmap();

  const dates=weekDates();
  const total=data.habits.length*7;
  const done=data.habits.reduce((s,h)=>s+dates.filter(d=>h.checks[d]).length,0);
  const todayDone=data.habits.filter(h=>h.checks[today()]).length;

  $('#statHabits').textContent=data.habits.length;
  $('#statProgress').textContent=(data.habits.length?Math.round(todayDone/data.habits.length*100):0)+'%';
  $('#statDone').textContent=`${todayDone} of ${data.habits.length} completed`;
  $('#statTasks').textContent=data.tasks.filter(t=>t.status!=='Completed').length;
  $('#statStreak').textContent=streak()+' days';

  $('#insCompletions').textContent=data.habits.reduce(
    (s,h)=>s+Object.values(h.checks).filter(Boolean).length,0
  );

  $('#insWeekly').textContent=(total?Math.round(done/total*100):0)+'%';
  $('#insTasks').textContent=data.tasks.filter(t=>t.status==='Completed').length;

  $('#habitBars').innerHTML=data.habits.map(h=>{
    const n=dates.filter(d=>h.checks[d]).length;
    return `<div class="bar-row">
      <span>${escapeHTML(h.emoji)} ${escapeHTML(h.name)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${n/7*100}%"></div></div>
      <b>${n}/7</b>
    </div>`;
  }).join('')||'<p style="color:#7f8ca6">Add habits to see your insights.</p>';

  const m=data.mindset[today()];
  $('#mindsetMini').textContent=m
    ?`Energy: ${m.energy||'—'} · Focus: ${m.focus||'—'} · Motivation: ${m.motivation||'—'}${m.note?' — '+m.note:''}`
    :'No check-in saved for today.';
}

function showView(v){
  $$('.view').forEach(x=>x.classList.toggle('active',x.id===`view-${v}`));
  $$('.nav[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===v));

  $('#pageTitle').textContent=({
    dashboard:'Dashboard',
    habits:'Habit tracker',
    tasks:'Task board',
    mindset:'Mindset check-in',
    insights:'Insights'
  })[v];

  $('#sidebar').classList.remove('open');
  if(v==='mindset')loadMindset();
}

let modalType='',editingId=null;

function openModal(type,id=null){
  modalType=type;
  editingId=id;

  const task=type==='task';
  const item=id?(task?data.tasks:data.habits).find(x=>x.id===id):null;

  $('#modalTitle').textContent=(item?'Edit ':'Add ')+(task?'task':'habit');
  $('#nameLabel').textContent=task?'Task name':'Habit name';
  $('#itemName').value=item?.name||'';
  $('#itemEmoji').value=item?.emoji||'✨';
  $('#emojiLabel').hidden=task;
  $('#taskFields').hidden=!task;

  if(task){
    $('#itemPriority').value=item?.priority||'Medium';
    $('#itemStatus').value=item?.status||'To do';
    $('#itemDue').value=item?.due||'';
  }

  $('#modalBackdrop').hidden=false;
  $('#itemName').focus();
}

function closeModal(){
  $('#modalBackdrop').hidden=true;
}

$('#itemForm').addEventListener('submit',e=>{
  e.preventDefault();

  const name=$('#itemName').value.trim();
  if(!name)return;

  const id=editingId||crypto.randomUUID();

  if(modalType==='habit'){
    const old=data.habits.find(x=>x.id===id);
    const h={
      id,
      name,
      emoji:$('#itemEmoji').value.trim()||'✨',
      checks:old?.checks||{}
    };

    if(old)Object.assign(old,h);
    else data.habits.push(h);
  }else{
    const old=data.tasks.find(x=>x.id===id);
    const t={
      id,
      name,
      priority:$('#itemPriority').value,
      status:$('#itemStatus').value,
      due:$('#itemDue').value
    };

    if(old)Object.assign(old,t);
    else data.tasks.push(t);
  }

  closeModal();
  save();
  toast('Saved successfully');
});

document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;

  if(b.dataset.view)showView(b.dataset.view);
  if(b.dataset.action==='add-habit')openModal('habit');
  if(b.dataset.action==='add-task')openModal('task');

  if(b.dataset.editHabit)openModal('habit',b.dataset.editHabit);

  if(b.dataset.deleteHabit){
    if(confirm('Delete this habit and its history?')){
      data.habits=data.habits.filter(h=>h.id!==b.dataset.deleteHabit);
      save();
      toast('Habit deleted');
    }
  }

  if(b.dataset.editTask)openModal('task',b.dataset.editTask);

  if(b.dataset.deleteTask){
    if(confirm('Delete this task?')){
      data.tasks=data.tasks.filter(t=>t.id!==b.dataset.deleteTask);
      save();
      toast('Task deleted');
    }
  }

  if(b.dataset.status){
    const t=data.tasks.find(x=>x.id===b.dataset.status);
    t.status=({
      'To do':'In progress',
      'In progress':'Completed',
      'Completed':'To do'
    })[t.status];
    save();
    toast('Task moved');
  }
});

document.addEventListener('change',e=>{
  const el=e.target;

  if(el.matches('.day-check')){
    const h=data.habits.find(x=>x.id===el.dataset.habit);
    if(!h)return;
    h.checks[el.dataset.date]=el.checked;
    save();
  }

  if(el.matches('[data-complete-task]')){
    const t=data.tasks.find(x=>x.id===el.dataset.completeTask);
    if(!t)return;
    t.status=el.checked?'Completed':'To do';
    save();
  }
});

function loadMindset(){
  const m=data.mindset[today()]||{};
  $('#checkinDate').textContent=new Date().toLocaleDateString(undefined,{
    weekday:'long',year:'numeric',month:'long',day:'numeric'
  });
  $('#energy').value=m.energy||'';
  $('#focus').value=m.focus||'';
  $('#motivation').value=m.motivation||'';
  $('#mindNote').value=m.note||'';
}

$('#saveMindset').addEventListener('click',()=>{
  data.mindset[today()]={
    energy:$('#energy').value,
    focus:$('#focus').value,
    motivation:$('#motivation').value,
    note:$('#mindNote').value.trim()
  };

  localStorage.setItem('htpro_data',JSON.stringify(data));
  render();
  $('#mindSaved').textContent='Saved just now ✓';
  toast('Check-in saved');
});

$('#closeModal').onclick=closeModal;
$('#cancelModal').onclick=closeModal;

$('#modalBackdrop').addEventListener('click',e=>{
  if(e.target===$('#modalBackdrop'))closeModal();
});

$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');

$('#exportBtn').onclick=()=>{
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='habit-tracker-backup.json';
  a.click();
  URL.revokeObjectURL(url);
  toast('Backup exported');
};

$('#importFile').addEventListener('change',async e=>{
  const f=e.target.files[0];
  if(!f)return;

  try{
    const x=JSON.parse(await f.text());
    if(!Array.isArray(x.habits)||!Array.isArray(x.tasks)||typeof x.mindset!=='object')throw Error();

    data=x;
    data.habits.forEach(h=>h.checks=h.checks||{});
    save();
    toast('Backup imported');
  }catch{
    alert('This backup file is not valid.');
  }

  e.target.value='';
});

$('#todayLabel').textContent=new Date().toLocaleDateString(undefined,{
  weekday:'short',day:'numeric',month:'short',year:'numeric'
});

$('#themeHint').onclick=()=>toast('Dark theme is active');

if('serviceWorker'in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  });
}

render();
loadMindset();
          
