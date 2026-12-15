const SUPABASE_URL = "https://harhulwvgdvavpjvyqma.supabase.co";
const SUPABASE_KEY = "sb_publishable_ipijpYAr5uiKiO0jVbZhow_UekFxbRi";
const $ = (id) => document.getElementById(id);
let session = null, profile = null, stats = null, quests = [], completions = [];
let loginMode = false;
let weeklyCompletions = [];

const quotes = [
  "مش لازم تكون الأسرع؛ المهم تفضل بتتقدم.",
  "كل إنجاز صغير هو دليل إنك قادر تكمل.",
  "الراحة جزء من الخطة، مش عكس النجاح.",
  "ابدأ بالموجود عندك، وطوّر خطوتك مع الوقت.",
  "مفيش مستوى بيتفتح من غير ما تتعلم من الرحلة."
];

const MENTOR_RANK_WEIGHT = {E:0,D:1,C:2,B:3,A:4,S:5,SS:6};
const MENTOR_CHARACTERS = [
  {
    id:"jinwoo",name:"سونغ جين وو",world:"SOLO LEVELING",rank:"E",
    formImage:"./character-images/IMG_07d840bb-466e-431f-8c66-8c92f4f65e81.jpg",
    mentorImage:"./character-images/IMG_07d840bb-466e-431f-8c66-8c92f4f65e81.jpg",
    unlockLabel:"متاح من البداية",unlock:s=>true,
    style:"التدرّج الهادئ وبناء العادات خطوة بخطوة",
    quote:"مش مطلوب منك تبقى كامل النهارده؛ اختار خطوة واحدة تقدر تكملها.",
    focus:"التدرج وتنظيم الأولويات",
    attributes:{speed:3,functional_strength:3,endurance:3,mobility:3,balance:3,focus:4,recovery:3},
    dailyTask:"اختار مهمة صغيرة مؤجلة، ونفّذ أول خطوة منها بهدوء.",
    dailyCategory:"personal"
  },
  {
    id:"naruto",name:"ناروتو أوزوماكي",world:"NARUTO",rank:"D",
    formImage:"./character-images/IMG_9330184c-6d35-405a-b9f6-d8afe8c958d6.jpg",
    mentorImage:"./character-images/IMG_9330184c-6d35-405a-b9f6-d8afe8c958d6.jpg",
    unlockLabel:"المستوى 2 و 100 XP",unlock:s=>s.level>=2&&s.xp>=100,
    style:"الاستمرارية والتعلّم وروح الفريق",
    quote:"كل محاولة بتعلّمك حاجة جديدة. خليك ثابت، واطلب المساعدة وقت ما تحتاج.",
    focus:"المعرفة والاستمرارية",
    attributes:{speed:3,functional_strength:2,endurance:3,mobility:3,balance:3,focus:4,recovery:3},
    dailyTask:"اشرح معلومة واحدة اتعلمتها النهارده بكلماتك أو في 3 سطور.",
    dailyCategory:"study"
  },
  {
    id:"goku",name:"سون غوكو",world:"DRAGON BALL",rank:"C",
    formImage:"./character-images/IMG_45c851d6-5396-4d09-a769-99e745f13930.jpg",
    mentorImage:"./character-images/IMG_45c851d6-5396-4d09-a769-99e745f13930.jpg",
    unlockLabel:"المستوى 3 و 250 XP",unlock:s=>s.level>=3&&s.xp>=250,
    style:"حب التعلّم والتطور المتوازن",
    quote:"التطور مش سباق مع حد؛ جرّب، تعلّم، وخلي التقدم مناسبًا لظروفك.",
    focus:"التوازن والتجربة",
    attributes:{speed:3,functional_strength:3,endurance:3,mobility:3,balance:3,focus:3,recovery:3},
    dailyTask:"اختار مهارة بتحبها، واتعلم عنها فكرة جديدة واحدة.",
    dailyCategory:"skill"
  },
  {
    id:"asta",name:"أستا",world:"BLACK CLOVER",rank:"C",
    formImage:"./character-images/IMG_9cbee220-a5cc-4245-bc86-b907dc9f2e91.jpg",
    mentorImage:"./character-images/IMG_0802c1df-a8e5-49c5-82cf-abf026e81e5e.jpg",
    unlockLabel:"المستوى 4 و 350 XP",unlock:s=>s.level>=4&&s.xp>=350,
    style:"المثابرة وتقسيم الأهداف إلى خطوات",
    quote:"خلي هدفك واضح وخطوتك صغيرة؛ الاستمرار أذكى من الضغط على نفسك.",
    focus:"الانضباط والالتزام",
    attributes:{speed:3,functional_strength:3,endurance:3,mobility:2,balance:3,focus:4,recovery:3},
    dailyTask:"قسّم مهمة كبيرة إلى خطوتين صغيرتين، وابدأ بالأسهل.",
    dailyCategory:"personal"
  },
  {
    id:"luffy",name:"مونكي دي لوفي",world:"ONE PIECE",rank:"B",
    formImage:"./character-images/IMG_8ab22d29-4f57-4b1c-9185-b727623590e5.jpg",
    mentorImage:"./character-images/IMG_8ab22d29-4f57-4b1c-9185-b727623590e5.jpg",
    unlockLabel:"المستوى 6 و 600 XP",unlock:s=>s.level>=6&&s.xp>=600,
    style:"الاستمرارية وروح الفريق وحب التعلّم",
    quote:"التقدم مش لازم يكون لوحدك؛ شارك هدفك، وكمّل بخطوة مناسبة ليك.",
    focus:"الاستمرارية والتعاون",
    attributes:{speed:3,functional_strength:3,endurance:4,mobility:3,balance:3,focus:3,recovery:3},
    dailyTask:"اختار هدفًا صغيرًا، واكتب خطوة واحدة تقدر تنفذها النهارده.",
    dailyCategory:"personal"
  },
  {
    id:"tanjiro",name:"كامادو تانجيرو",world:"DEMON SLAYER",rank:"B",
    formImage:"./character-images/IMG_4f838015-5b02-4270-b013-d54f27500c81.jpg",
    mentorImage:"./character-images/IMG_4f838015-5b02-4270-b013-d54f27500c81.jpg",
    unlockLabel:"المستوى 5 و 500 XP",unlock:s=>s.level>=5&&s.xp>=500,
    style:"الهدوء والانتباه والتعلّم المتواصل",
    quote:"خد وقتك وافهم الخطوة قبل ما تبدأها؛ الهدوء جزء من القوة.",
    focus:"التركيز والوعي",
    attributes:{speed:3,functional_strength:2,endurance:3,mobility:3,balance:4,focus:4,recovery:4},
    dailyTask:"اكتب شيئًا واحدًا تعلمته اليوم وخطوة بسيطة تحب تجربها غدًا.",
    dailyCategory:"study"
  },
  {
    id:"yami",name:"يامي سوكيهيرو",world:"BLACK CLOVER",rank:"B",
    formImage:"./character-images/IMG_de40598d-a171-45f5-a697-09152865d3aa.jpg",
    mentorImage:"./character-images/IMG_de40598d-a171-45f5-a697-09152865d3aa.jpg",
    unlockLabel:"رتبة B و 1,200 XP",unlock:s=>(MENTOR_RANK_WEIGHT[s.rank]||0)>=3&&s.xp>=1200,
    style:"الثبات والتحكم وتنظيم الأولويات",
    quote:"اختار أولويتك بوضوح، واشتغل عليها بإيقاع تقدر تحافظ عليه.",
    focus:"التنظيم والثبات",
    attributes:{speed:2,functional_strength:3,endurance:3,mobility:3,balance:4,focus:4,recovery:4},
    dailyTask:"رتّب أولويتين لليوم، واختار واحدة تبدأ بها من غير استعجال.",
    dailyCategory:"personal"
  }
];
const EXTRA_CHARACTER_ART = [
  {id:"extra_02",title:"شخصية إضافية 02",image:"./character-images/IMG_21c391f2-7e15-443a-a001-23d1079cf42f.jpg"},
  {id:"extra_03",title:"شخصية إضافية 03",image:"./character-images/IMG_41ef5933-6bef-4403-8abc-6e0e629571f8.jpg"},
  {id:"extra_04",title:"شخصية إضافية 04",image:"./character-images/IMG_8aac6c5b-060d-4c1e-8640-06ee09ffad9c.jpg"}
];
function playerSnapshot(){
  return {
    xp:Number(stats?.total_xp||0),
    level:Number(stats?.level||1),
    rank:String(stats?.current_rank||"E")
  };
}
function mentorIsUnlocked(mentor,snapshot=playerSnapshot()){
  return !!mentor && !!mentor.unlock(snapshot);
}
function getSelectedMentor(){
  const wanted=profile?.player_goal?.mentor_id || $("mentorId")?.value || "jinwoo";
  const mentor=MENTOR_CHARACTERS.find(item=>item.id===wanted);
  return mentorIsUnlocked(mentor)?mentor:MENTOR_CHARACTERS[0];
}
function renderMentorChooser(){
  const host=$("mentorChooser");
  const hidden=$("mentorId");
  if(!host||!hidden)return;
  const snapshot=playerSnapshot();
  let selected=hidden.value||profile?.player_goal?.mentor_id||"jinwoo";
  if(!MENTOR_CHARACTERS.some(item=>item.id===selected&&mentorIsUnlocked(item,snapshot)))selected="jinwoo";
  hidden.value=selected;
  host.innerHTML=MENTOR_CHARACTERS.map(mentor=>{
    const unlocked=mentorIsUnlocked(mentor,snapshot);
    const chosen=selected===mentor.id;
    return '<button type="button" class="mentor-choice '+(chosen?'selected ':'')+(unlocked?'':'locked')+'" data-mentor-choice="'+mentor.id+'" '+(unlocked?'':'disabled')+' aria-pressed="'+String(chosen)+'">'+
      '<span class="mentor-choice-art"><img src="'+mentor.formImage+'" alt="" loading="lazy"></span>'+
      '<span class="mentor-choice-copy"><b>'+escapeHtml(mentor.name)+'</b><small>'+escapeHtml(mentor.world)+'</small><em>'+(unlocked?(chosen?'المرشد المختار':'متاح للاختيار'):'يفتح عند '+escapeHtml(mentor.unlockLabel))+'</em></span>'+
      (chosen?'<i class="mentor-choice-check">✓</i>':'')+'</button>';
  }).join("");
  renderDashboardRoster(selected,snapshot);
  const chosenMentor=MENTOR_CHARACTERS.find(item=>item.id===selected)||MENTOR_CHARACTERS[0];
  $("mentorPickerNote").textContent="اختيارك الحالي: "+chosenMentor.name+" — "+chosenMentor.style+". تقدر تغيّره كل ما تفتح مرشدًا جديدًا.";
}
function renderDashboardRoster(selected,snapshot){
  const list=$("dashboardCharacterList");
  const rail=$("dashboardCharacterRail");
  const cards=MENTOR_CHARACTERS.map(mentor=>{
    const unlocked=mentorIsUnlocked(mentor,snapshot);
    const chosen=selected===mentor.id;
    const label=unlocked?(chosen?"المرشد الحالي":"اختيار المرشد"):"يفتح عند "+mentor.unlockLabel;
    return '<button type="button" class="dashboard-character-card '+(chosen?'selected ':'')+(unlocked?'':'locked')+'" data-mentor-choice="'+mentor.id+'" '+(unlocked?'':'disabled')+' aria-pressed="'+String(chosen)+'">'+
      '<img src="'+mentor.formImage+'" alt="" loading="lazy"><span class="dashboard-character-copy"><b>'+escapeHtml(mentor.name)+'</b><small>'+escapeHtml(mentor.world)+'</small><em>'+escapeHtml(label)+'</em></span></button>';
  }).join("");
  const extras=EXTRA_CHARACTER_ART.map((art,index)=>
    '<div class="dashboard-character-card pending-character" aria-label="صورة شخصية إضافية، اسم غير مؤكد">'+
      '<img src="'+art.image+'" alt="صورة شخصية إضافية" loading="lazy"><span class="dashboard-character-copy"><b>'+art.title+'</b><small>صورة محفوظة</small><em>الاسم يحتاج تأكيدًا</em></span></div>'
  ).join("");
  if(list) list.innerHTML=cards+extras;
  if(rail) rail.innerHTML=MENTOR_CHARACTERS.map(mentor=>{
    const unlocked=mentorIsUnlocked(mentor,snapshot);
    const chosen=selected===mentor.id;
    return '<button type="button" class="character-rail-card '+(chosen?'selected ':'')+(unlocked?'':'locked')+'" data-mentor-choice="'+mentor.id+'" '+(unlocked?'':'disabled')+' aria-pressed="'+String(chosen)+'"><img src="'+mentor.formImage+'" alt="" loading="lazy"><b>'+escapeHtml(mentor.name)+'</b><small>'+(chosen?'المرشد الحالي':unlocked?'متاح':'مقفل')+'</small></button>';
  }).join("")+EXTRA_CHARACTER_ART.map(art=>
    '<div class="character-rail-card pending-character"><img src="'+art.image+'" alt="" loading="lazy"><b>'+art.title+'</b><small>الاسم غير مؤكد</small></div>'
  ).join("");
}
function renderMentorPanel(){
  const image=$("mentorHeroImage");
  if(!image)return;
  const mentor=getSelectedMentor();
  image.src=mentor.mentorImage;
  image.alt="صورة المرشد "+mentor.name;
  $("mentorWorldLabel").textContent=mentor.world;
  $("mentorHeroName").textContent=mentor.name;
  $("mentorHeroStyle").textContent=mentor.style;
  $("mentorQuote").textContent=mentor.quote;
  $("mentorUnlockStatus").textContent="مرشدك الحالي · "+mentor.focus;
  $("changeMentorBtn").textContent="تغيير المرشد";
}
function renderWeeklyOverview(entries=[]){
  const daysHost=$("weeklyDays");
  if(!daysHost)return;
  const today=new Date();
  const activeDates=new Set((entries||[]).map(item=>item.completed_on));
  const days=[];
  for(let offset=6;offset>=0;offset--){
    const date=new Date(today);
    date.setDate(today.getDate()-offset);
    const key=localDate(date);
    days.push({key,label:date.toLocaleDateString("ar-EG",{weekday:"short"}),done:activeDates.has(key)});
  }
  const activeCount=days.filter(day=>day.done).length;
  $("weeklySummary").textContent=activeCount+" أيام فيها إنجاز مسجل من آخر 7 أيام.";
  daysHost.innerHTML=days.map(day=>'<div class="weekly-day '+(day.done?'has-entry':'no-entry')+'"><b>'+day.label+'</b><span>'+(day.done?'إنجاز':'بدون تسجيل')+'</span><small>'+day.key.slice(5)+'</small></div>').join("");
}
async function addMentorDailyQuest(){
  const mentor=getSelectedMentor();
  const title="تحدي المرشد • "+mentor.name+" • "+localDate();
  const button=$("mentorDailyChallengeBtn");
  if(button){button.disabled=true;button.textContent="جاري إضافة التحدي...";}
  try{
    const query="/rest/v1/player_quests?select=id&user_id=eq."+session.user.id+"&title=eq."+encodeURIComponent(title)+"&limit=1";
    const existing=await api(query);
    if(existing?.length){
      showSystemToast("تحدي المرشد مضاف بالفعل اليوم");
      return;
    }
    await api("/rest/v1/player_quests",{
      method:"POST",
      headers:{"Content-Type":"application/json","Prefer":"return=minimal"},
      body:JSON.stringify({
        user_id:session.user.id,
        title,
        description:mentor.dailyTask,
        category:mentor.dailyCategory,
        difficulty:"easy",
        xp_reward:10
      })
    });
    await loadDashboard();
    showSystemToast("تمت إضافة تحدي المرشد إلى مهامك");
  }catch(err){alert(err.message);}
  finally{
    if(button){button.disabled=false;button.textContent="أضف تحدي المرشد اليومي · 10 XP";}
  }
}

function localDate(date = new Date()) {
  const d = date;
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
}
function headers(extra={}) {
  return { apikey: SUPABASE_KEY, Authorization: "Bearer " + (session?.access_token || SUPABASE_KEY), ...extra };
}
let sessionRefreshPromise = null;
async function refreshSession() {
  if (!session?.refresh_token) throw new Error("انتهت جلسة الدخول. سجّل الدخول مرة تانية.");
  if (!sessionRefreshPromise) {
    const previousUser = session.user || null;
    sessionRefreshPromise = authRequest("token?grant_type=refresh_token", {refresh_token: session.refresh_token})
      .then(data => {
        if (!data?.access_token || !data?.refresh_token) {
          throw new Error("تعذر تجديد جلسة الدخول. سجّل الدخول مرة تانية.");
        }
        const refreshed = {...data, user: data.user || previousUser};
        storeSession(refreshed);
        return refreshed;
      })
      .finally(() => { sessionRefreshPromise = null; });
  }
  return sessionRefreshPromise;
}

async function api(path, options={}) {
  const send = () => fetch(SUPABASE_URL + path, { ...options, headers: headers(options.headers || {}) });
  let res = await send();
  if (res.status === 401 && session?.refresh_token) {
    await refreshSession();
    res = await send();
  }
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) throw new Error(data?.message || data?.msg || data?.error_description || "حصلت مشكلة في الاتصال. حاول تاني.");
  return data;
}
function setMessage(id, msg, bad=false) {
  const el = $(id); if (!el) return;
  el.textContent = msg; el.style.color = bad ? "#ff9eaa" : "#9de8ff";
}
function show(view) {
  ["authView","onboardingView","dashboardView"].forEach(id => $(id).classList.toggle("hidden", id !== view));
}
function showSystemToast(message) {
  const toast = $("systemToast");
  if (!toast) return;
  toast.textContent = "SYSTEM // " + message;
  toast.classList.add("show");
  window.clearTimeout(showSystemToast.timer);
  showSystemToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}
function setConnected(on) {
  $("connection").innerHTML = on ? "<i style='background:#5de3b2'></i> متصل بالنظام" : "<i></i> غير متصل";
}
function getSession() {
  try { return JSON.parse(localStorage.getItem("solo_session") || "null"); } catch { return null; }
}
function storeSession(value) {
  session = value;
  if (value) localStorage.setItem("solo_session", JSON.stringify(value));
  else localStorage.removeItem("solo_session");
}
async function authRequest(path, body) {
  const res = await fetch(SUPABASE_URL + "/auth/v1/" + path, {
    method:"POST",
    headers:{ apikey:SUPABASE_KEY, "Content-Type":"application/json" },
    body:JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.message || data.error_description || "تعذر إتمام العملية.");
  return data;
}
function updateAuthCopy() {
  $("authTitle").textContent = loginMode ? "مرحبًا بعودتك" : "إنشاء حساب اللاعب";
  $("authSubtitle").textContent = loginMode ? "سجّل دخولك عشان تكمّل من آخر نقطة." : "ابدأ رحلتك واحفظ تقدمك على حسابك.";
  $("authSubmit").innerHTML = loginMode ? "تسجيل الدخول <span>←</span>" : "إنشاء حساب <span>←</span>";
  $("authSwitch").textContent = loginMode ? "ليس لديك حساب؟ إنشاء حساب جديد" : "لديك حساب بالفعل؟ تسجيل الدخول";
  $("password").autocomplete = loginMode ? "current-password" : "new-password";
}
$("authSwitch").addEventListener("click", () => { loginMode = !loginMode; updateAuthCopy(); setMessage("authMessage",""); });
$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault(); $("authSubmit").disabled = true; setMessage("authMessage","جاري الاتصال بالنظام...");
  try {
    const email = $("email").value.trim(), password = $("password").value;
    const data = loginMode
      ? await authRequest("token?grant_type=password",{email,password})
      : await authRequest("signup",{email,password});
    if (data.access_token) {
      storeSession(data);
      await enterPlayer();
    } else {
      setMessage("authMessage","تم إنشاء الحساب. لو طلب منك تأكيد البريد، افتح رسالة التأكيد ثم ارجع وسجّل الدخول.");
      loginMode = true; updateAuthCopy();
    }
  } catch(err) { setMessage("authMessage",err.message,true); }
  finally { $("authSubmit").disabled = false; }
});

async function enterPlayer() {
  setConnected(true); $("logoutBtn").classList.remove("hidden");
  try {
    const rows = await api("/rest/v1/player_profiles?select=*&limit=1");
    if (rows?.length) { profile = rows[0]; await loadDashboard(); }
    else { show("onboardingView"); }
  } catch(err) {
    setMessage("authMessage",err.message,true); show("authView");
  }
}
function checkedValues(name) {
  return [...document.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>x.value);
}
function defaultMissions(goals, place) {
  const list = [];
  if (goals.includes("study")) list.push({title:"جلسة تركيز قصيرة",description:"اختار جزءًا صغيرًا واشتغل عليه بهدوء.",category:"study",difficulty:"easy",xp_reward:10});
  if (goals.includes("movement")) list.push({title:"حركة خفيفة تناسب يومك",description:"نشاط مريح وآمن حسب وقتك وقدرتك، وخد راحة لو احتجت.",category:"movement",difficulty:"easy",xp_reward:10});
  if (goals.includes("wellbeing")) list.push({title:"رتّب وقت الراحة",description:"جهّز روتين هادي يساعدك تفصل قبل النوم.",category:"wellbeing",difficulty:"easy",xp_reward:10});
  if (goals.includes("skill")) list.push({title:"تعلّم حاجة جديدة",description:"خصص وقتًا بسيطًا لمهارة بتحبها.",category:"skill",difficulty:"easy",xp_reward:10});
  if (goals.includes("creative")) list.push({title:"مهمة إبداعية",description:"اكتب أو ارسم أو اصنع فكرة صغيرة.",category:"personal",difficulty:"easy",xp_reward:10});
  if (!list.length) list.push({title:"خطوة صغيرة لنفسك",description:"اختار حاجة مفيدة تقدر تنجزها النهارده.",category:"personal",difficulty:"easy",xp_reward:10});
  return list;
}
$("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; btn.disabled = true; btn.textContent = "جاري حفظ ملف اللاعب...";
  try {
    const goals = checkedValues("goal");
    const payload = {
      user_id: session.user.id,
      display_name: $("displayName").value.trim(),
      training_place: $("trainingPlace").value,
      experience_level: $("experience").value,
      goals: goals.length ? goals : ["consistency"],
      available_equipment: checkedValues("equipment"),
      weekly_activity_target: Number($("weeklyTarget").value),
      player_goal: (() => {
        const chosen=MENTOR_CHARACTERS.find(item=>item.id===$("mentorId").value&&mentorIsUnlocked(item))||MENTOR_CHARACTERS[0];
        const saved=profile?.player_goal&&typeof profile.player_goal==="object"?profile.player_goal:{};
        const savedAttributes=saved.attributes&&typeof saved.attributes==="object"?saved.attributes:chosen.attributes;
        return {
          ...saved,
          mode:saved.mode==="custom"?"custom":"template",
          template:saved.mode==="custom"?(saved.template||"custom"):chosen.id,
          name:saved.mode==="custom"?(saved.name||"شخصيتي الخاصة"):("مسار "+chosen.name),
          goal_text:saved.goal_text||"تطوير متوازن للمهارات والعادات",
          attributes:saved.mode==="custom"?savedAttributes:chosen.attributes,
          custom_note:saved.mode==="custom"?(saved.custom_note||chosen.focus):chosen.focus,
          mentor_id:chosen.id
        };
      })(),
      updated_at: new Date().toISOString()
    };
    await api("/rest/v1/player_profiles?on_conflict=user_id",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(payload)});
    const existing = await api("/rest/v1/player_quests?select=id&limit=1");
    if (!existing.length) {
      await api("/rest/v1/player_quests",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(defaultMissions(goals,payload.training_place).map(q=>({...q,user_id:session.user.id})))});
    }
    profile = payload; await loadDashboard(); showSystemToast("تم حفظ مرشدك ومسار تطورك");
  } catch(err) { alert(err.message); }
  finally { btn.disabled = false; btn.textContent = "إنشاء ملف اللاعب وبدء الرحلة ←"; }
});
async function loadDashboard() {
  const weekStart=localDate(new Date(Date.now()-6*86400000));
  const [p,s,q,c,h,ch,steps,skills,titles,inventory,week] = await Promise.all([
    api("/rest/v1/player_profiles?select=*&limit=1"),
    api("/rest/v1/player_stats?select=*&limit=1"),
    api("/rest/v1/player_quests?select=*&is_active=eq.true&order=created_at.asc"),
    api("/rest/v1/quest_completions?select=*&completed_on=eq."+localDate()),
    api("/rest/v1/quest_completions?select=id,completed_on,xp_awarded,player_quests(title)&order=created_at.desc&limit=8"),
    api("/rest/v1/player_challenges?select=*&status=eq.active&order=created_at.desc"),
    api("/rest/v1/challenge_steps?select=*&order=created_at.asc"),
    api("/rest/v1/player_skill_tracks?select=*"),
    api("/rest/v1/player_titles?select=*&order=unlocked_at.desc"),
    api("/rest/v1/player_inventory?select=*&order=unlocked_at.desc"),
    api("/rest/v1/quest_completions?select=completed_on,player_quests(title,category)&completed_on=gte."+weekStart+"&order=completed_on.asc")
  ]);
  profile = p[0]; stats = s[0] || {total_xp:0,level:1,current_rank:"E",completed_quests:0,active_days:0};
  quests = q || []; completions = c || []; weeklyCompletions = week || [];
  renderDashboard(h || [], ch || [], steps || [], skills || [], titles || [], inventory || [], weeklyCompletions);
  show("dashboardView"); setConnected(true);
}
function renderDashboard(history, challenges=[], steps=[], skills=[], titles=[], inventory=[], weekly=weeklyCompletions) {
  $("playerName").textContent = profile.display_name || "Player";
  $("rankValue").textContent = stats.current_rank || "E";
  $("levelValue").textContent = "LV. " + (stats.level || 1);
  if($("powerLevelValue")) $("powerLevelValue").textContent = stats.level || 1;
  $("xpValue").innerHTML = (stats.total_xp || 0) + ' <small>XP</small>';
  $("completedValue").textContent = stats.completed_quests || 0;
  $("activeDaysValue").textContent = stats.active_days || 0;
  const xp = stats.total_xp || 0, into = xp % 100;
  $("xpBar").style.width = into + "%";
  $("xpNext").textContent = (100-into) + " XP للمستوى التالي";
  const lines = ["كل خطوة صغيرة بتقربك من هدفك.","اختار مهمة واحدة وابدأ بيها.","التوازن والاستمرارية أهم من الضغط على نفسك."];
  $("dailyLine").textContent = lines[new Date().getDate()%lines.length];
  $("quoteText").textContent = quotes[new Date().getDate()%quotes.length];
  renderMentorPanel();
  renderWeeklyOverview(weekly);
  $("mentorId").value = profile?.player_goal?.mentor_id || $("mentorId").value || "jinwoo";
  renderMentorChooser();
  const icons = {study:"📚",movement:"⚡",wellbeing:"🌙",skill:"🧠",personal:"✦"};
  $("questList").innerHTML = quests.length ? quests.map(q=>{
    const done = completions.some(c=>c.quest_id===q.id);
    return '<article class="quest-item"><div class="quest-icon">'+(icons[q.category]||"✦")+'</div><div class="quest-info"><b>'+escapeHtml(q.title)+'</b><small>'+escapeHtml(q.description||"مهمة من اختيارك")+'</small></div><span class="quest-xp">+'+q.xp_reward+' XP</span><button class="complete-btn" data-quest="'+q.id+'" '+(done?'disabled':'')+'>'+(done?'تمت ✓':'إنجاز')+'</button></article>';
  }).join("") : '<div class="empty-state">مفيش مهام لسه. أضف أول مهمة وابدأ.</div>';
  document.querySelectorAll("[data-quest]").forEach(btn=>btn.addEventListener("click",()=>completeQuest(btn.dataset.quest,btn)));
  const place = {home:"البيت",gym:"الجيم",both:"البيت والجيم",not_sure:"لم يحدد"}[profile.training_place] || "غير محدد";
  const level = {beginner:"مبتدئ",intermediate:"متوسط",advanced:"متقدم"}[profile.experience_level] || "غير محدد";
  $("profileSummary").innerHTML = "مكان التدريب: "+place+"<br>الخبرة: "+level+"<br>الهدف الأسبوعي: "+profile.weekly_activity_target+" أيام";
  $("historyList").innerHTML = history.length ? history.map(x=>'<div class="history-item"><span>'+escapeHtml(x.player_quests?.title || "مهمة مكتملة")+'</span><small>+'+x.xp_awarded+' XP · '+x.completed_on+'</small></div>').join("") : '<p class="muted">لسه مفيش إنجازات. أول مهمة هتبدأ السجل.</p>';
  const trackNames = {
    study:{name:"المعرفة",ability:"ذاكرة مرتبة"},
    movement:{name:"الحركة",ability:"تناسق واتزان"},
    focus:{name:"التركيز",ability:"انتباه ثابت"},
    creativity:{name:"الإبداع",ability:"حلول جديدة"},
    discipline:{name:"الانضباط",ability:"تنظيم العادات"}
  };
  const thresholds=[0,10,30,60,100];
  $("skillTrackList").innerHTML = Object.keys(trackNames).map(code=>{
    const points=Number(skills.find(x=>x.track_code===code)?.points||0);
    let tier=0;
    while(tier<thresholds.length-1&&points>=thresholds[tier+1])tier++;
    const current=thresholds[tier],next=thresholds[Math.min(tier+1,thresholds.length-1)];
    const progress=tier===thresholds.length-1?100:Math.max(0,Math.min(100,((points-current)/Math.max(1,next-current))*100));
    const tierNames=["بداية","متقدم خطوة","مستمر","متقن","متميز"];
    return '<article class="skill-progress-card"><div class="skill-progress-heading"><b>'+trackNames[code].name+'</b><span>المستوى '+(tier+1)+' · '+tierNames[tier]+'</span></div><p>'+trackNames[code].ability+'</p><div class="skill-track"><i style="width:'+progress+'%"></i></div><small>'+points+' نقطة · '+(tier===thresholds.length-1?"أعلى مرحلة مفتوحة": "المرحلة التالية عند "+next+" نقطة")+'</small></article>';
  }).join("");
  $("challengeList").innerHTML = challenges.length ? challenges.map(ch=>{
    const ownSteps = steps.filter(x=>x.challenge_id===ch.id);
    const done = ownSteps.filter(x=>x.is_completed).length;
    return '<article class="challenge-card"><b>◆ '+escapeHtml(ch.title)+'</b><p>'+escapeHtml(ch.description||"تحدي طويل المدى")+' · '+done+'/'+ownSteps.length+' مراحل</p>'+ownSteps.map(st=>'<label class="step-line"><input type="checkbox" data-step="'+st.id+'" '+(st.is_completed?'checked':'')+'> '+escapeHtml(st.title)+'</label>').join("")+'</article>';
  }).join("") : '<div class="empty-state">مفيش تحديات كبرى لسه. اختار هدفًا وقسّمه لمراحل.</div>';
  document.querySelectorAll("[data-step]").forEach(box=>box.addEventListener("change",()=>toggleChallengeStep(box.dataset.step,box.checked)));
  $("titleList").innerHTML = titles.length ? titles.map(x=>'<span class="collection-chip">✦ '+escapeHtml(x.title_name)+'<small>'+escapeHtml(x.description||"لقب مفتوح")+'</small></span>').join("") : '<span class="muted small">الألقاب هتتفتح مع إنجازاتك.</span>';
  $("inventoryList").innerHTML = inventory.length ? inventory.map(x=>'<span class="collection-chip">◈ '+escapeHtml(x.item_name)+'<small>'+escapeHtml(x.item_type)+'</small></span>').join("") : '<span class="muted small">المقتنيات التجميلية هتظهر هنا مع تقدمك.</span>';
  $("animeToggle").textContent = profile.anime_mode ? "✦ إيقاف وضع الأنمي" : "✦ تفعيل وضع الأنمي";
  document.body.classList.toggle("anime-mode",!!profile.anime_mode);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
async function completeQuest(id,btn) {
  btn.disabled = true;
  try {
    await api("/rest/v1/quest_completions",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:session.user.id,quest_id:id,completed_on:localDate()})});
    await loadDashboard();
  } catch(err) { btn.disabled = false; alert(err.message); }
}
$("addQuestBtn").addEventListener("click",()=>$("questDialog").showModal());
$("addChallengeBtn").addEventListener("click",()=>$("challengeDialog").showModal());
$("closeChallenge").addEventListener("click",()=>$("challengeDialog").close());
async function toggleChallengeStep(id, checked) {
  try {
    await api("/rest/v1/challenge_steps?id=eq."+id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({is_completed:checked,completed_at:checked?new Date().toISOString():null})});
    const steps = await api("/rest/v1/challenge_steps?select=challenge_id,is_completed");
    const challengeId = (await api("/rest/v1/challenge_steps?id=eq."+id+"&select=challenge_id"))[0]?.challenge_id;
    if (challengeId) {
      const own = steps.filter(x=>x.challenge_id===challengeId);
      if (own.length && own.every(x=>x.is_completed)) {
        await api("/rest/v1/player_challenges?id=eq."+challengeId,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({status:"completed",completed_at:new Date().toISOString()})});
        showSystemToast("تم اجتياز التحدي الكبير");
      }
    }
    await loadDashboard();
  } catch(err) { alert(err.message); await loadDashboard(); }
}
$("challengeForm").addEventListener("submit",async(e)=>{
  e.preventDefault();
  const title=$("challengeTitle").value.trim();
  const stepNames=$("challengeSteps").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  try {
    const created=await api("/rest/v1/player_challenges",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=representation"},body:JSON.stringify({user_id:session.user.id,title,description:$("challengeDescription").value.trim(),category:$("challengeCategory").value})});
    if (stepNames.length && created?.[0]?.id) {
      await api("/rest/v1/challenge_steps",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(stepNames.map(name=>({challenge_id:created[0].id,user_id:session.user.id,title:name})))});
    }
    $("challengeDialog").close(); $("challengeForm").reset(); await loadDashboard();
  } catch(err) { setMessage("challengeMessage",err.message,true); }
});
$("closeQuest").addEventListener("click",()=>$("questDialog").close());
$("questForm").addEventListener("submit",async(e)=>{
  e.preventDefault(); const title=$("questTitle").value.trim(), difficulty=$("questDifficulty").value;
  const mode=$("difficultySelect")?.value||"normal"; const multiplier={easy:.8,normal:1,hard:1.2,hell:1.4}[mode]||1; const baseReward={easy:10,normal:20,challenge:35}[difficulty]; const reward=Math.min(50,Math.max(5,Math.round(baseReward*multiplier)));
  try {
    await api("/rest/v1/player_quests",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:session.user.id,title,description:"مهمة شخصية من اختيارك.",category:$("questCategory").value,difficulty,xp_reward:reward})});
    $("questDialog").close(); $("questForm").reset(); await loadDashboard();
  } catch(err) { setMessage("questMessage",err.message,true); }
});
$("animeToggle").addEventListener("click",async()=>{
  if (!session) { document.body.classList.toggle("anime-mode"); return; }
  const next = !profile.anime_mode;
  try {
    await api("/rest/v1/player_profiles?user_id=eq."+session.user.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({anime_mode:next,updated_at:new Date().toISOString()})});
    profile.anime_mode=next; await loadDashboard(); showSystemToast(next ? "تم تفعيل وضع النظام الغامر" : "تم إيقاف وضع النظام الغامر");
  } catch(err) { alert(err.message); }
});
$("editProfileBtn").addEventListener("click",()=>{
  $("displayName").value=profile.display_name||"";
  $("trainingPlace").value=profile.training_place||"home";
  $("experience").value=profile.experience_level||"beginner";
  $("weeklyTarget").value=String(profile.weekly_activity_target||3);
  document.querySelectorAll('input[name="goal"]').forEach(x=>x.checked=(profile.goals||[]).includes(x.value));
  document.querySelectorAll('input[name="equipment"]').forEach(x=>x.checked=(profile.available_equipment||[]).includes(x.value));
  $("mentorId").value=profile.player_goal?.mentor_id||"jinwoo";
  renderMentorChooser();
  show("onboardingView");
});
$("changeMentorBtn").addEventListener("click",()=>{
  $("editProfileBtn").click();
  $("mentorChooser")?.scrollIntoView({behavior:"smooth",block:"center"});
});
document.addEventListener("click",event=>{
  const card=event.target.closest("#dashboardCharacterList [data-mentor-choice], #dashboardCharacterRail [data-mentor-choice]");
  if(!card||card.disabled)return;
  $("editProfileBtn").click();
  $("mentorId").value=card.dataset.mentorChoice;
  renderMentorChooser();
  $("mentorChooser")?.scrollIntoView({behavior:"smooth",block:"center"});
});
document.addEventListener("click",event=>{
  const trigger=event.target.closest("[data-scroll-target]");
  if(!trigger)return;
  const target=$(trigger.dataset.scrollTarget);
  if(target){target.scrollIntoView({behavior:"smooth",block:"start"});}
});
$("mentorChooser").addEventListener("click",event=>{
  const card=event.target.closest("[data-mentor-choice]");
  if(!card||card.disabled)return;
  $("mentorId").value=card.dataset.mentorChoice;
  renderMentorChooser();
});
$("mentorDailyChallengeBtn").addEventListener("click",addMentorDailyQuest);
$("logoutBtn").addEventListener("click",async()=>{
  try { if(session?.access_token) await fetch(SUPABASE_URL+"/auth/v1/logout",{method:"POST",headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token}}); } catch {}
  stopFocusClock(); storeSession(null); profile=null; stats=null; $("logoutBtn").classList.add("hidden"); setConnected(false); show("authView");
});
async function boot() {
  updateAuthCopy();
  renderMentorChooser();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
  session = getSession();
  if (session?.access_token) {
    try {
      let res = await fetch(SUPABASE_URL+"/auth/v1/user",{headers:headers()});
      if (res.status === 401 && session.refresh_token) {
        await refreshSession();
        res = await fetch(SUPABASE_URL+"/auth/v1/user",{headers:headers()});
      }
      if (res.ok) {
        session.user = await res.json();
        storeSession(session);
        await enterPlayer();
        return;
      }
      if (res.status === 401 || res.status === 403) {
        storeSession(null);
      } else {
        show("authView");
        setConnected(false);
        setMessage("authMessage","تعذر التحقق من جلسة الدخول حاليًا. بيانات الجلسة محفوظة؛ تحقق من الاتصال ثم حدّث الصفحة.",true);
        return;
      }
    } catch (err) {
      if (err instanceof TypeError) {
        show("authView");
        setConnected(false);
        setMessage("authMessage","تعذر الاتصال بخدمة تسجيل الدخول. بيانات الجلسة محفوظة؛ تحقق من الاتصال وحاول مرة أخرى.",true);
        return;
      }
      storeSession(null);
    }
  }
  show("authView"); setConnected(false);
}

async function loadExpansion() {
  try {
    let settings=await api("/rest/v1/player_system_settings?select=*&user_id=eq."+session.user.id+"&limit=1");
    if(!settings.length){await api("/rest/v1/player_system_settings",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:session.user.id})});settings=[{difficulty:"normal",pantry_items:[]}];}
    $("difficultySelect").value=settings[0].difficulty||"normal"; $("pantryInput").value=(settings[0].pantry_items||[]).join("، "); $("leaderboardOptIn").checked=!!settings[0].leaderboard_opt_in; updateQuestRewardLabels();
    await api("/rest/v1/rpc/get_or_create_personal_exam",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
    const openTime=encodeURIComponent(new Date().toISOString());
    const nowUtc=new Date(); const mondayOffset=(nowUtc.getUTCDay()+6)%7; const weekDate=new Date(Date.UTC(nowUtc.getUTCFullYear(),nowUtc.getUTCMonth(),nowUtc.getUTCDate()-mondayOffset)).toISOString().slice(0,10); const monthDate=new Date(Date.UTC(nowUtc.getUTCFullYear(),nowUtc.getUTCMonth(),1)).toISOString().slice(0,10);
    const [exams,attempts,logs,leaderboard,weeklyBoard,monthlyBoard]=await Promise.all([
      api("/rest/v1/monthly_exams?select=*&is_active=eq.true&starts_at=lte."+openTime+"&order=exam_month.desc&limit=5"),
      api("/rest/v1/exam_attempts?select=*&user_id=eq."+session.user.id),
      api("/rest/v1/player_nutrition_logs?select=*&user_id=eq."+session.user.id+"&order=created_at.desc&limit=8"),
      api("/rest/v1/player_public_leaderboard?select=*&order=total_xp.desc&limit=10"),
      api("/rest/v1/player_public_leaderboard?select=*&weekly_period=eq."+weekDate+"&order=weekly_xp.desc&limit=10"),
      api("/rest/v1/player_public_leaderboard?select=*&monthly_period=eq."+monthDate+"&order=monthly_xp.desc&limit=10")
    ]);
    renderExams(exams||[],attempts||[]);renderNutrition(logs||[]);
    renderLeaderboard({total:leaderboard||[],weekly:weeklyBoard||[],monthly:monthlyBoard||[]});
  }catch(err){$("examList").innerHTML='<p class="muted">تعذر تحميل النظام الإضافي: '+escapeHtml(err.message)+'</p>';}
}
const difficultyDescriptions={easy:"مهام قصيرة وبداية مريحة.",normal:"توازن بين التحدي والراحة.",hard:"مهام تعلم أعمق ومراحل أطول.",hell:"مسار طويل يتطلب تخطيطًا وصبرًا؛ دون ضغط بدني."};

function updateQuestRewardLabels(){
 const mode=$("difficultySelect")?.value||"normal";
 const multiplier={easy:.8,normal:1,hard:1.2,hell:1.4}[mode]||1;
 const base={easy:10,normal:20,challenge:35};
 const labels={easy:"سهل",normal:"متوسط",challenge:"تحدي"};
 document.querySelectorAll("#questDifficulty option").forEach(option=>{
   const value=option.value;
   if(base[value]) option.textContent=labels[value]+" · "+Math.min(50,Math.max(5,Math.round(base[value]*multiplier)))+" XP";
 });
}

$("difficultySelect").addEventListener("change",async()=>{const value=$("difficultySelect").value;updateQuestRewardLabels();try{await api("/rest/v1/player_system_settings?user_id=eq."+session.user.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({difficulty:value,updated_at:new Date().toISOString()})});$("difficultyNote").textContent=difficultyDescriptions[value];showSystemToast("تم تحديث مستوى النظام");}catch(err){$("difficultyNote").textContent=err.message;}});
function renderExams(exams,attempts){
  const now=Date.now();
  $("examList").innerHTML=exams.length?exams.map(exam=>{
    const attempt=attempts.find(a=>a.exam_id===exam.id);
    const tasks=Array.isArray(exam.tasks)?exam.tasks:[];
    const closed=now>Date.parse(exam.closes_at)||now<Date.parse(exam.starts_at);
    const deadline=new Date(exam.closes_at).toLocaleString("ar-EG",{dateStyle:"medium",timeStyle:"short"});
    let out='<article class="exam-card"><b>'+escapeHtml(exam.title)+'</b><p>'+escapeHtml(exam.description)+'</p><small>الموعد النهائي: '+deadline+' · المكافأة: '+exam.xp_reward+' XP</small>';
    if(attempt?.status==="completed") out+='<p class="exam-done">تم اجتياز الامتحان · +'+attempt.xp_awarded+' XP</p>';
    else if(closed) out+='<p class="muted">انتهى وقت الامتحان. لن تُمنح مكافأة بعد الإغلاق.</p>';
    else if(!attempt) out+='<button class="primary-btn full" data-start-exam="'+exam.id+'">ابدأ الامتحان</button>';
    else {
      out+='<p class="muted">التقدم: '+attempt.tasks_done+'/'+tasks.length+'</p>';
      out+=tasks.map((task,index)=>{
        if(index<attempt.tasks_done) return '<div class="exam-step-done">✓ '+escapeHtml(task.title)+'</div>';
        if(index>attempt.tasks_done) return '<div class="exam-step-locked">🔒 '+escapeHtml(task.title)+'</div>';
        if(task.type==="camera") return '<div class="exam-camera-task"><b>'+escapeHtml(task.title)+'</b><small>العدّ تقريبي ومحدود بـ '+(task.target||6)+' تكرارات.</small><button class="primary-btn full" type="button" data-camera-exam="'+exam.id+'">افتح الكاميرا لتنفيذ المهمة</button></div>';
        return '<label class="exam-task"><input type="checkbox" data-exam="'+exam.id+'" data-index="'+index+'"><span>'+escapeHtml(task.title)+'</span></label>';
      }).join("");
      out+='<button class="outline-btn full" data-submit-exam="'+exam.id+'" '+(attempt.tasks_done<tasks.length?'disabled':'')+'>تسليم الامتحان</button>';
    }
    return out+'</article>';
  }).join(""):'<p class="muted">لا يوجد امتحان منشور حاليًا.</p>';
  document.querySelectorAll("[data-start-exam]").forEach(btn=>btn.addEventListener("click",async()=>{
    const exam=exams.find(x=>x.id===btn.dataset.startExam);
    try{await api("/rest/v1/exam_attempts",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({exam_id:exam.id,user_id:session.user.id,total_tasks:(exam.tasks||[]).length})});await loadExpansion();}
    catch(err){alert(err.message);}
  }));
  document.querySelectorAll("[data-exam]").forEach(box=>box.addEventListener("change",async()=>{
    const exam=exams.find(x=>x.id===box.dataset.exam),attempt=attempts.find(a=>a.exam_id===exam.id);
    if(!box.checked)return;
    try{await api("/rest/v1/exam_attempts?id=eq."+attempt.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({tasks_done:attempt.tasks_done+1})});await loadExpansion();}
    catch(err){alert(err.message);await loadExpansion();}
  }));
  document.querySelectorAll("[data-camera-exam]").forEach(btn=>btn.addEventListener("click",async()=>{
    const exam=exams.find(x=>x.id===btn.dataset.cameraExam),attempt=attempts.find(a=>a.exam_id===exam.id);
    const task=(exam.tasks||[])[attempt.tasks_done];
    if(!window.SoloExamCamera){alert("وحدة الكاميرا لم تكتمل في تحميل الصفحة. حدّث الصفحة وجرب مرة أخرى.");return;}
    try{
      await window.SoloExamCamera.start({target:Math.min(8,Math.max(1,task.target||6)),onComplete:async()=>{
        await api("/rest/v1/exam_attempts?id=eq."+attempt.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({tasks_done:attempt.tasks_done+1})});
        await loadExpansion();showSystemToast("تم تسجيل مهمة الحركة في الامتحان");
      }});
    }catch(err){alert(err.message||"تعذر تشغيل الكاميرا.");}
  }));
  document.querySelectorAll("[data-submit-exam]").forEach(btn=>btn.addEventListener("click",async()=>{
    const attempt=attempts.find(a=>a.exam_id===btn.dataset.submitExam);
    try{await api("/rest/v1/exam_attempts?id=eq."+attempt.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({status:"completed"})});await loadDashboard();showSystemToast("تم اجتياز الامتحان وإضافة الخبرة");}
    catch(err){alert(err.message);}
  }));
}
$("savePantryBtn").addEventListener("click",async()=>{const items=$("pantryInput").value.split(/[،,]/).map(x=>x.trim()).filter(Boolean).slice(0,40);try{await api("/rest/v1/player_system_settings?user_id=eq."+session.user.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({pantry_items:items,updated_at:new Date().toISOString()})});showSystemToast("تم حفظ الأطعمة المتاحة");}catch(err){alert(err.message);}});
$("nutritionForm").addEventListener("submit",async e=>{e.preventDefault();const foods=$("mealFoods").value.split(/[،,]/).map(x=>x.trim()).filter(Boolean);try{await api("/rest/v1/player_nutrition_logs",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:session.user.id,meal_type:$("mealType").value,foods,note:$("mealNote").value.trim(),water_cups:$("mealType").value==="water"?1:null})});$("nutritionForm").reset();await loadExpansion();showSystemToast("تم تسجيل الوجبة");}catch(err){alert(err.message);}});
function renderNutrition(logs){const labels={breakfast:"فطار",lunch:"غداء",dinner:"عشاء",snack:"وجبة خفيفة",water:"مياه"};$("nutritionList").innerHTML=logs.length?'<h3>آخر التسجيلات</h3>'+logs.map(x=>'<div class="nutrition-entry"><b>'+labels[x.meal_type]+'</b><span>'+escapeHtml((x.foods||[]).join("، ")||x.note||"تم التسجيل")+'</span><small>'+x.meal_date+'</small></div>').join(""):'<p class="muted small">سجل أول وجبة لبدء المتابعة.</p>';}
const originalLoadDashboard=loadDashboard;
loadDashboard=async function(){await originalLoadDashboard();await loadExpansion();hydrateSoloTools();};



$("startMovementCamera").addEventListener("click",async()=>{
 const exercise=$("movementExercise").value;
 if(!window.SoloExamCamera){$("movementFeedback").textContent="وحدة الكاميرا لم تكتمل في التحميل. حدّث الصفحة وحاول مرة أخرى.";return;}
 try{
  await window.SoloExamCamera.start({exercise,onStop:async reps=>{
   const saved=await api("/rest/v1/movement_sessions",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=representation"},body:JSON.stringify({user_id:session.user.id,exercise,reps})});
   const row=Array.isArray(saved)?saved[0]:saved;
   const since=new Date();since.setHours(0,0,0,0);
   const today=await api("/rest/v1/movement_sessions?select=xp_awarded&created_at=gte."+encodeURIComponent(since.toISOString()));
   const daily=(today||[]).reduce((sum,item)=>sum+(item.xp_awarded||0),0);
   $("movementFeedback").textContent="انتهت الجلسة: "+(row?.reps??reps)+" تكرار · +" +(row?.xp_awarded??0)+" XP. مجموع نقاط الحركة اليوم: "+daily+"/20.";
   await loadDashboard();showSystemToast("تم حفظ جلسة الحركة");
  }});
 }catch(err){$("movementFeedback").textContent=err.message||"تعذر تشغيل الكاميرا.";}
});
$("leaderboardOptIn").addEventListener("change",async()=>{try{await api("/rest/v1/player_system_settings?user_id=eq."+session.user.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({leaderboard_opt_in:$("leaderboardOptIn").checked,updated_at:new Date().toISOString()})});await loadExpansion();}catch(err){alert(err.message);$("leaderboardOptIn").checked=!$("leaderboardOptIn").checked;}});
let currentBoard="total";
const leaderboardCache={total:[],weekly:[],monthly:[]};
function renderLeaderboard(data){
  leaderboardCache.total=data.total||[];
  leaderboardCache.weekly=data.weekly||[];
  leaderboardCache.monthly=data.monthly||[];
  const rows=leaderboardCache[currentBoard]||[];
  const field=currentBoard==="weekly"?"weekly_xp":currentBoard==="monthly"?"monthly_xp":"total_xp";
  document.querySelectorAll("[data-board]").forEach(button=>button.classList.toggle("active",button.dataset.board===currentBoard));
  const list=$("leaderboardList");
  if(!rows.length){list.innerHTML='<p class="muted small">لا يوجد لاعبون مشاركون بعد. فعّل المشاركة الاختيارية للظهور هنا.</p>';return;}
  list.innerHTML=rows.map((p,i)=>'<div class="leaderboard-row"><b>#'+(i+1)+'</b><span>'+escapeHtml(p.display_name)+'</span><strong>'+(p[field]||0)+' XP</strong><small>'+p.current_rank+'</small></div>').join("");
}
document.querySelectorAll("[data-board]").forEach(button=>button.addEventListener("click",()=>{currentBoard=button.dataset.board;renderLeaderboard(leaderboardCache);}));


$("suggestMealBtn").addEventListener("click",()=>{
 const items=$("pantryInput").value.split(/[،,]/).map(x=>x.trim()).filter(Boolean);
 const protein=items.find(x=>/(بيض|فول|عدس|فاصوليا|حمص|جبن|زبادي|لبن|دجاج|فراخ|سمك|تونة)/i.test(x));
 const staple=items.find(x=>/(عيش|خبز|أرز|مكرونة|بطاطس|شوفان|بلح)/i.test(x));
 const produce=items.find(x=>/(خيار|طماطم|خضار|جزر|فاكهة|تفاح|موز|برتقال|سلطة)/i.test(x));
 const parts=[protein,staple,produce].filter(Boolean);
 $("mealSuggestions").textContent=parts.length>=2?"اقتراح مبدئي: "+parts.join(" + ")+". اختار الكمية المناسبة لشهيتك، وممكن تبدّل أي مكوّن ببديل متاح.": "أضف مكونات متنوعة مثل مصدر بروتين، وخبز أو أرز، وخضار أو فاكهة عشان أقدر أقترح وجبة أبسط.";
});
$("generalMealBtn").addEventListener("click",()=>{
 const ideas={
  breakfast:["فول أو بيض مع عيش بلدي وخيار أو طماطم","زبادي مع شوفان وفاكهة متاحة"],
  lunch:["عدس أو فراخ أو سمك مع أرز أو بطاطس وسلطة","فول أو فاصوليا مع عيش وخضار"],
  dinner:["جبنة أو بيض أو زبادي مع عيش وخضار","شوربة عدس مع عيش وخضار"],
  snack:["فاكهة موسمية مع زبادي","ساندويتش بالجبنة والخيار"],
  water:["اشرب مياه على فترات خلال اليوم، وزوّد حسب العطش والجو والنشاط."]
 };
 $("mealSuggestions").textContent=(ideas[$("mealType").value]||ideas.snack).join(" · ")+" . دي أفكار عامة؛ اختار المتاح والمناسب لك، ومفيش أكل ممنوع أو كميات إجبارية.";
});

/* SOLO SYSTEM — local focus arena and daily player codex */
let focusInterval=null;
let focusRemaining=20*60;
let focusDeadline=0;
let focusRunning=false;
let focusMode="focus";
let soloToolsScope="";

function soloStorageKey(section){
  const playerId=session?.user?.id||"guest";
  return "solo-expanded-tools-v1:"+playerId+":"+section;
}
function readSoloStorage(key,fallback){
  try{
    const value=localStorage.getItem(key);
    return value?JSON.parse(value):fallback;
  }catch{return fallback;}
}
function currentFocusDuration(){
  return Math.max(15,Math.min(25,Number($("focusDuration")?.value||20)));
}
function currentBreakDuration(){
  return Math.max(5,Math.min(10,Number($("focusBreakDuration")?.value||5)));
}
function currentFocusModeSeconds(){
  return (focusMode==="focus"?currentFocusDuration():currentBreakDuration())*60;
}
function stopFocusClock(){
  if(focusInterval!==null)window.clearInterval(focusInterval);
  focusInterval=null;
  focusRunning=false;
  focusDeadline=0;
}
function formatFocusTime(totalSeconds){
  const safe=Math.max(0,Math.ceil(totalSeconds));
  return String(Math.floor(safe/60)).padStart(2,"0")+":"+String(safe%60).padStart(2,"0");
}
function renderFocusClock(){
  const clock=$("focusClock");
  if(!clock)return;
  clock.textContent=formatFocusTime(focusRemaining);
  $("focusModeLabel").textContent=focusMode==="focus"?"وقت التركيز":"وقت الاستراحة";
  $("focusStartBtn").textContent=focusRunning?"الجلسة جارية":focusRemaining<currentFocusModeSeconds()?"استكمال":focusMode==="focus"?"ابدأ التركيز":"ابدأ الاستراحة";
  $("focusPauseBtn").disabled=!focusRunning;
  $("focusStartBtn").disabled=focusRunning;
  $("focusDuration").disabled=focusRunning;
  $("focusBreakDuration").disabled=focusRunning;
}
function focusLogs(){
  return readSoloStorage(soloStorageKey("focus-log"),{});
}
function renderFocusStats(){
  const host=$("focusTodayStats");
  if(!host)return;
  const today=focusLogs()[localDate()]||{sessions:0,minutes:0};
  host.textContent="جلسات مكتملة: "+Number(today.sessions||0)+" · وقت التركيز: "+Number(today.minutes||0)+" دقيقة · بدون نقاط تلقائية";
}
function saveFocusSession(){
  const logs=focusLogs();
  const day=localDate();
  const entry=logs[day]||{sessions:0,minutes:0};
  entry.sessions=Number(entry.sessions||0)+1;
  entry.minutes=Number(entry.minutes||0)+currentFocusDuration();
  logs[day]=entry;
  Object.keys(logs).sort().slice(0,-35).forEach(key=>delete logs[key]);
  try{localStorage.setItem(soloStorageKey("focus-log"),JSON.stringify(logs));}catch{}
  renderFocusStats();
}
function finishFocusCycle(){
  const completedMode=focusMode;
  stopFocusClock();
  if(completedMode==="focus"){
    saveFocusSession();
    focusMode="break";
    focusRemaining=currentBreakDuration()*60;
    $("focusMessage").textContent="انتهت جلسة التركيز. خذ استراحة قصيرة، ومش لازم تبدأ جلسة تانية لو مش مناسب.";
    showSystemToast("اكتملت جلسة التركيز. وقت استراحة هادئة.");
  }else{
    focusMode="focus";
    focusRemaining=currentFocusDuration()*60;
    $("focusMessage").textContent="انتهت الاستراحة. اختار هدفًا جديدًا أو اقفل المؤقت لحد ما تحتاجه.";
    showSystemToast("انتهت الاستراحة. خليك على إيقاعك.");
  }
  renderFocusClock();
}
function tickFocusClock(){
  if(!focusRunning)return;
  focusRemaining=Math.max(0,Math.ceil((focusDeadline-Date.now())/1000));
  if(focusRemaining===0){finishFocusCycle();return;}
  renderFocusClock();
}
function startFocusClock(){
  if(focusRunning)return;
  if(focusMode==="focus"&&!$("focusSubject").value.trim()){
    $("focusMessage").textContent="اكتب هدف الجلسة الأول، حتى لو بكلمتين.";
    $("focusSubject").focus();
    return;
  }
  if(focusRemaining<=0)focusRemaining=currentFocusModeSeconds();
  focusRunning=true;
  focusDeadline=Date.now()+focusRemaining*1000;
  focusInterval=window.setInterval(tickFocusClock,250);
  $("focusMessage").textContent=focusMode==="focus"?"ركز في الهدف الحالي، وخلي الباقي لوقت لاحق.":"استراحة قصيرة بعيدًا عن الشاشة لو تقدر.";
  renderFocusClock();
}
function pauseFocusClock(){
  if(!focusRunning)return;
  focusRemaining=Math.max(0,Math.ceil((focusDeadline-Date.now())/1000));
  stopFocusClock();
  if(focusRemaining===0){finishFocusCycle();return;}
  $("focusMessage").textContent="المؤقت متوقف مؤقتًا. تقدر تكمل أو تعيد ضبطه.";
  renderFocusClock();
}
function resetFocusClock(){
  stopFocusClock();
  focusRemaining=currentFocusModeSeconds();
  $("focusMessage").textContent=focusMode==="focus"?"المؤقت جاهز. اختار هدفًا واحدًا وابدأ وقت ما يناسبك.":"الاستراحة جاهزة؛ ابدأها وقت ما تحتاج.";
  renderFocusClock();
}
function hydrateSoloTools(){
  if(!$("focusClock")||!session?.user?.id)return;
  const scope=String(session.user.id)+":"+localDate();
  if(scope!==soloToolsScope){
    soloToolsScope=scope;
    stopFocusClock();
    focusMode="focus";
    $("focusDuration").value="20";
    $("focusBreakDuration").value="5";
    focusRemaining=currentFocusDuration()*60;
    const saved=readSoloStorage(soloStorageKey("codex:"+localDate()),{});
    $("codexLearned").value=saved.learned||"";
    $("codexWin").value=saved.win||"";
    $("codexNext").value=saved.next||"";
    $("codexDate").textContent=new Date().toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
    $("codexStatus").textContent=saved.updatedAt?"آخر حفظ اليوم: "+new Date(saved.updatedAt).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}):"ملاحظاتك خاصة بهذا الجهاز والحساب الحالي.";
    $("focusMessage").textContent="ابدأ بهدف واحد، ومش مطلوب تكمّل لو محتاج راحة.";
  }
  renderFocusStats();
  renderFocusClock();
}
$("focusStartBtn").addEventListener("click",startFocusClock);
$("focusPauseBtn").addEventListener("click",pauseFocusClock);
$("focusResetBtn").addEventListener("click",resetFocusClock);
$("focusDuration").addEventListener("change",()=>{if(!focusRunning&&focusMode==="focus")resetFocusClock();});
$("focusBreakDuration").addEventListener("change",()=>{if(!focusRunning&&focusMode==="break")resetFocusClock();});
$("codexForm").addEventListener("submit",event=>{
  event.preventDefault();
  const entry={
    learned:$("codexLearned").value.trim(),
    win:$("codexWin").value.trim(),
    next:$("codexNext").value.trim(),
    updatedAt:new Date().toISOString()
  };
  try{
    localStorage.setItem(soloStorageKey("codex:"+localDate()),JSON.stringify(entry));
    $("codexStatus").textContent="تم حفظ صفحة اليوم على هذا الجهاز.";
    showSystemToast("تم حفظ صفحة دفتر التطور");
  }catch{
    $("codexStatus").textContent="تعذر الحفظ على هذا الجهاز. تأكد من مساحة المتصفح.";
  }
});

boot();
