const SUPABASE_URL = "https://harhulwvgdvavpjvyqma.supabase.co";
const SUPABASE_KEY = "sb_publishable_ipijpYAr5uiKiO0jVbZhow_UekFxbRi";
const $ = (id) => document.getElementById(id);
let session = null, profile = null, stats = null, quests = [], completions = [], trainingWeekCompletions = [];
let loginMode = false;

const quotes = [
  "مش لازم تكون الأسرع؛ المهم تفضل بتتقدم.",
  "كل إنجاز صغير هو دليل إنك قادر تكمل.",
  "الراحة جزء من الخطة، مش عكس النجاح.",
  "ابدأ بالموجود عندك، وطوّر خطوتك مع الوقت.",
  "مفيش مستوى بيتفتح من غير ما تتعلم من الرحلة."
];

function localDate() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
}
function headers(extra={}) {
  return { apikey: SUPABASE_KEY, Authorization: "Bearer " + (session?.access_token || SUPABASE_KEY), ...extra };
}
async function api(path, options={}) {
  const res = await fetch(SUPABASE_URL + path, { ...options, headers: headers(options.headers || {}) });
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
  document.body.classList.toggle("solo-dashboard-live", view === "dashboardView");
}
function showSystemToast(message) {
  if (window.SoloAnime && window.SoloAnime.notify(message)) return;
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
let bindGoalFormReady = false;
function checkedValues(name) {
  return [...document.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>x.value);
}

const PLAYER_GOAL_ATTRIBUTES = [
  ["speed","سرعة الحركة"],
  ["functional_strength","القوة الوظيفية"],
  ["endurance","التحمل"],
  ["mobility","المرونة والحركة"],
  ["balance","التوازن والتناسق"],
  ["focus","التركيز"],
  ["recovery","التعافي والراحة"]
];

const PLAYER_GOAL_OFFICIAL_LINKS = {
  goku:"https://en.dragon-ball-official.com/news/01_3181.html",
  zoro:"https://the-one-piece.net/en/index.html",
  asta:"https://www.bclover.jp/en/character/asta.php",
  naruto:"https://naruto-official.com/en/anime/naruto1?nolangsuggestion=1",
  kakashi:"https://naruto-official.com/en/anime/naruto1?nolangsuggestion=1"
};

const PLAYER_GOAL_BALANCED = {speed:3,functional_strength:3,endurance:3,mobility:3,balance:3,focus:3,recovery:2};
const PLAYER_GOAL_PRESETS = {
  balanced:{name:"مسار التوازن الشامل",summary:"توزيع متوازن بين الحركة والقوة الوظيفية والتركيز والتعافي",attributes:{...PLAYER_GOAL_BALANCED}},
  goku:{name:"مسار جوكو — القوة الشاملة",summary:"توازن بين الحركة والقوة الوظيفية والتحمل",attributes:{speed:3,functional_strength:4,endurance:4,mobility:3,balance:2,focus:2,recovery:2}},
  zoro:{name:"مسار زورو — التوازن والثبات",summary:"تركيز على التوازن والتناسق والتحمل",attributes:{speed:2,functional_strength:4,endurance:4,mobility:2,balance:3,focus:3,recovery:2}},
  asta:{name:"مسار أستا — الاستمرارية",summary:"تركيز على التحمل والتركيز والتدرج",attributes:{speed:3,functional_strength:3,endurance:5,mobility:2,balance:2,focus:3,recovery:2}},
  naruto:{name:"مسار ناروتو — الرشاقة والتنوع",summary:"تركيز على سرعة الحركة والتحمل والتوازن",attributes:{speed:4,functional_strength:2,endurance:4,mobility:3,balance:2,focus:3,recovery:2}},
  kakashi:{name:"مسار كاكاشي — التركيز والتناسق",summary:"تركيز على الانتباه والتوازن والحركة",attributes:{speed:3,functional_strength:2,endurance:3,mobility:3,balance:3,focus:4,recovery:2}},
  luffy:{name:"مسار لوفي — الحركة والتحمل",summary:"حركة متنوعة وتحمل وتناسق مع تعافٍ منتظم",attributes:{speed:4,functional_strength:3,endurance:4,mobility:4,balance:3,focus:2,recovery:2}},
  nami:{name:"مسار نامي — الرشاقة والتوازن",summary:"رشاقة وتوازن ومرونة وتحكم في الحركة",attributes:{speed:4,functional_strength:2,endurance:3,mobility:4,balance:4,focus:3,recovery:2}},
  noelle:{name:"مسار نويل — الثبات والتحكم",summary:"توازن وتناسق وتحكم وتركيز",attributes:{speed:3,functional_strength:3,endurance:3,mobility:3,balance:4,focus:4,recovery:2}},
  jinwoo:{name:"مسار سونغ جين وو — القوة المتدرجة",summary:"قوة وظيفية وتحمل وتدرج محسوب",attributes:{speed:3,functional_strength:4,endurance:4,mobility:2,balance:3,focus:3,recovery:2}},
  tanjiro:{name:"مسار تانجيرو — التنفس والتحمل",summary:"تحمل معتدل وتنفس هادئ وتناسق",attributes:{speed:3,functional_strength:3,endurance:4,mobility:3,balance:4,focus:3,recovery:3}},
  ichigo:{name:"مسار إيتشيجو — الحركة الشاملة",summary:"توازن بين القوة والحركة والتحمل",attributes:{speed:3,functional_strength:4,endurance:3,mobility:3,balance:3,focus:3,recovery:2}},
  vegeta:{name:"مسار فيجيتا — الانضباط والتدرج",summary:"قوة وظيفية وتركيز مع احترام أيام الراحة",attributes:{speed:3,functional_strength:4,endurance:3,mobility:2,balance:3,focus:4,recovery:3}},
  mikasa:{name:"مسار ميكاسا — التوازن والرشاقة",summary:"توازن ورشاقة وتناسق وتحكم",attributes:{speed:4,functional_strength:3,endurance:3,mobility:3,balance:4,focus:3,recovery:2}},
  yami:{name:"مسار يامي — القوة الوظيفية والثبات",summary:"قوة وظيفية تدريجية وثبات الجذع والتحكم في الحركة مع تعافٍ منتظم",attributes:{speed:2,functional_strength:4,endurance:3,mobility:3,balance:4,focus:3,recovery:3}}
};
function defaultPlayerGoal(){
  return {mode:"general",template:"balanced",name:"توازن شامل",goal_text:"",attributes:{...PLAYER_GOAL_BALANCED},custom_note:""};
}
function setGoalForm(goal){
  const saved=goal&&typeof goal==="object"?goal:defaultPlayerGoal();
  $("playerGoalText").value=String(saved.goal_text||"");
  $("playerGoalMode").value=["general","template","custom"].includes(saved.mode)?saved.mode:"general";
  $("playerGoalTemplate").value=saved.template||"balanced";
  $("customGoalName").value=saved.mode==="custom"?(saved.name||"شخصيتي الخاصة"):"";
  const attrs={...PLAYER_GOAL_BALANCED,...(saved.attributes||{})};
  document.querySelectorAll("[data-goal-attr]").forEach(input=>{
    input.value=String(Math.max(0,Math.min(5,Number(attrs[input.dataset.goalAttr]??3))));
  });
  refreshGoalBuilder();
}
function refreshGoalBuilder(){
  const mode=$("playerGoalMode").value, template=$("playerGoalTemplate").value;
  document.querySelectorAll("[data-goal-template]").forEach(button=>{
    const selected=mode==="custom"?button.dataset.goalTemplate==="custom":mode==="general"?button.dataset.goalTemplate==="general":mode==="template"&&button.dataset.goalTemplate===template;
    button.classList.toggle("selected",selected);
    button.setAttribute("aria-pressed",String(selected));
  });
  $("customGoalFields").hidden=mode!=="custom";
  const total=[...document.querySelectorAll("[data-goal-attr]")].reduce((sum,input)=>{
    const value=Number(input.value)||0;
    const output=document.querySelector('[data-goal-value="'+input.dataset.goalAttr+'"]');
    if(output) output.textContent=String(value);
    return sum+value;
  },0);
  $("goalPointsCount").textContent=total+" / 20";
  $("goalPointsCount").classList.toggle("over-budget",total>20);
  if(mode==="template" && PLAYER_GOAL_PRESETS[template]){
    const preset=PLAYER_GOAL_PRESETS[template];
    $("goalTemplatePreview").textContent=preset.name+" · "+preset.summary;
  }else if(mode==="custom"){
    $("goalTemplatePreview").textContent="شخصية مخصصة: أنت تحدد أولويات المهارات بنفسك.";
  }else{
    $("goalTemplatePreview").textContent="اختار مسارًا لعرض أولويات التطوير.";
  }
  const officialLink=$("goalCharacterOfficialLink");
  const officialUrl=mode==="template"?PLAYER_GOAL_OFFICIAL_LINKS[template]:null;
  if(officialLink){
    officialLink.href=officialUrl||"#";
    officialLink.hidden=!officialUrl;
  }
}
function readPlayerGoalForm(){
  const mode=$("playerGoalMode").value;
  const template=$("playerGoalTemplate").value;
  const goalText=$("playerGoalText").value.trim();
  if(mode==="custom"){
    const attrs={};
    document.querySelectorAll("[data-goal-attr]").forEach(input=>attrs[input.dataset.goalAttr]=Number(input.value)||0);
    const total=Object.values(attrs).reduce((sum,value)=>sum+value,0);
    if(total>20) throw new Error("وزّع 20 نقطة أو أقل على صفات التطوير.");
    return {mode:"custom",template:"custom",name:$("customGoalName").value.trim()||"شخصيتي الخاصة",goal_text:goalText,attributes:attrs,custom_note:"أولويات مهارية يحددها اللاعب بنفسه"};
  }
  if(mode==="template" && PLAYER_GOAL_PRESETS[template]){
    const preset=PLAYER_GOAL_PRESETS[template];
    return {mode:"template",template,name:preset.name,goal_text:goalText,attributes:{...preset.attributes},custom_note:preset.summary};
  }
  return {mode:"general",template:"balanced",name:goalText||"هدف شخصي",goal_text:goalText,attributes:{...PLAYER_GOAL_BALANCED},custom_note:"هدف عام يحدده اللاعب"};
}
function bindPlayerGoalControls(){
  document.querySelectorAll("[data-goal-template]").forEach(button=>button.addEventListener("click",()=>{
    const template=button.dataset.goalTemplate;
    if(template==="custom"){
      $("playerGoalMode").value="custom";
      $("playerGoalTemplate").value="custom";
    }else if(template==="general"){
      $("playerGoalMode").value="general";
      $("playerGoalTemplate").value="balanced";
    }else{
      $("playerGoalMode").value="template";
      $("playerGoalTemplate").value=template;
      const preset=PLAYER_GOAL_PRESETS[template];
      if(preset) document.querySelectorAll("[data-goal-attr]").forEach(input=>input.value=String(preset.attributes[input.dataset.goalAttr]??0));
    }
    refreshGoalBuilder();
  }));
  document.querySelectorAll("[data-goal-attr]").forEach(input=>input.addEventListener("input",()=>{
    const otherTotal=[...document.querySelectorAll("[data-goal-attr]")].filter(x=>x!==input).reduce((sum,x)=>sum+Number(x.value||0),0);
    if(otherTotal+Number(input.value)>20) input.value=String(Math.max(0,20-otherTotal));
    $("playerGoalMode").value="custom";
    $("playerGoalTemplate").value="custom";
    refreshGoalBuilder();
  }));
  bindGoalFormReady=true;
  refreshGoalBuilder();
}
function normalizedGoalAttributes(goal){
  const a=goal?.attributes||{};
  return {
    speed:Number(a.speed??a.agility??3),
    strength:Number(a.functional_strength??3),
    endurance:Number(a.endurance??3),
    mobility:Number(a.mobility??3),
    balance:Number(a.balance??3),
    focus:Number(a.focus??3),
    recovery:Number(a.recovery??2)
  };
}
function buildTrainingPlan(playerProfile){
  const place=playerProfile?.training_place||"home";
  const gym=place==="gym";
  const sessions=Number(playerProfile?.weekly_activity_target||2)>=3?3:2;
  const level=playerProfile?.experience_level||"beginner";
  const goal=normalizedGoalAttributes(playerProfile?.player_goal);
  const pathName=String(playerProfile?.player_goal?.name||"مسار التوازن الشامل").replace(/^مسار /,"");
  const reps=level==="beginner"?"1 set":"1–2 sets";
  const strengthMove=gym
    ?"ضغط صدر أو سحب جهاز بمقاومة خفيفة جدًا وتحت إشراف مدرب"
    :"ضغط حائط أو ضغط مائل على سطح ثابت";
  const legMove=gym
    ?"جلوس ووقوف من مقعد أو جهاز أرجل بمقاومة خفيفة وتحت إشراف مدرب"
    :"قرفصاء لكرسي بمدى مريح";
  const upper=goal.strength>=goal.speed
    ? strengthMove+" · "+reps+" × 6–10 تكرارات"
    : "مشي في المكان بإيقاع مريح · مرتان × 30 ثانية";
  const lower=goal.balance>=goal.endurance
    ? legMove+" · "+reps+" × 8 تكرارات"
    : "رفع الكعب مع الاستناد إلى كرسي · "+reps+" × 8–10";
  const core=goal.focus>=goal.recovery
    ? "تمرين الطائر والكلب أو Dead Bug · "+reps+" × 5–6 لكل جانب"
    : "ثبات جذع قصير ومريح 10–15 ثانية، أو تنفس هادئ";
  const pathFocus={
    yami:"تركيز يامي: ثبات الجذع، تحكم هادئ، وقوة وظيفية تدريجية.",
    naruto:"تركيز ناروتو: خطوات حركة خفيفة وتناسق واتزان.",
    luffy:"تركيز لوفي: تنويع حركات الجسم والمرونة والتناسق.",
    nami:"تركيز نامي: توازن وحركة جانبية لطيفة ومرونة.",
    jinwoo:"تركيز سونغ جين وو: تقدم تدريجي بين القوة والتحمل.",
    tanjiro:"تركيز تانجيرو: تنفس هادئ وإيقاع ثابت وتناسق.",
    zoro:"تركيز زورو: ثبات واتزان وتحكم في وضعية الجسم.",
    kakashi:"تركيز كاكاشي: تركيز وتناسق وتوازن.",
    asta:"تركيز أستا: الاستمرارية بإيقاع مريح وتدرج.",
    ichigo:"تركيز إيتشيجو: تنويع متوازن للحركة والقوة الوظيفية.",
    vegeta:"تركيز فيجيتا: انضباط في الأداء واحترام التعافي.",
    mikasa:"تركيز ميكاسا: رشاقة واتزان وتحكم في الحركة.",
    goku:"تركيز جوكو: تطوير متوازن للقوة والحركة والتحمل.",
    noelle:"تركيز نويل: ثبات وتناسق وتحكم."
  };
  const focusNote=pathFocus[playerProfile?.player_goal?.template]||"تركيز المسار: حركة متوازنة وتحكم مريح.";
  const plan=[
    {title:"SOLO TRAINING • "+pathName+" — جلسة A",description:focusNote+" إحماء سهل 5 دقائق. "+upper+". "+core+". جسر الحوض · "+reps+" × 8. اختم بحركة كتف هادئة. خليك بعيد عن الإجهاد أو الوصول للفشل.",category:"movement",difficulty:"easy",xp_reward:20},
    {title:"SOLO TRAINING • "+pathName+" — جلسة B",description:focusNote+" إحماء سهل 5 دقائق. "+lower+". توازن مع الاستناد لكرسي · مرتان × 10 ثوانٍ لكل جانب. حركة مرونة خفيفة. توقف لو ظهر ألم أو دوخة.",category:"movement",difficulty:"easy",xp_reward:20}
  ];
  if(sessions===3) plan.push({
    title:"SOLO TRAINING • "+pathName+" — جلسة C",
    description:"إحماء سهل 5 دقائق. مشي في المكان 2 × 30 ثانية. "+strengthMove+" · "+reps+" × 6–8. "+core+". مرونة هادئة للكتف والورك. دي جلسة خفيفة وليست اختبار قوة.",
    category:"movement",difficulty:"easy",xp_reward:20
  });
  return plan.map(q=>({...q,user_id:session.user.id}));
}
async function replaceTrainingPlan(playerProfile){
  await api("/rest/v1/player_quests?user_id=eq."+session.user.id+"&title=like.SOLO%20TRAINING%25",{
    method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({is_active:false})
  });
  await api("/rest/v1/player_quests",{
    method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(buildTrainingPlan(playerProfile))
  });
}
function trainingLockReason(){
  const entries=trainingWeekCompletions.filter(x=>String(x.player_quests?.title||"").startsWith("SOLO TRAINING"));
  const dates=[...new Set(entries.map(x=>x.completed_on))].sort();
  if(dates.includes(localDate())) return "أنجزت جلسة القوة اليوم. اعتبر اليوم انتهى بالتعافي.";
  const last=dates[dates.length-1];
  if(last){
    const gap=Math.floor((Date.parse(localDate()+"T00:00:00Z")-Date.parse(last+"T00:00:00Z"))/86400000);
    if(gap<2) return "اترك يوم راحة على الأقل بين جلسات القوة.";
  }
  if(dates.length>=Math.min(3,Math.max(1,Number(profile?.weekly_activity_target||2)))) return "وصلت لعدد جلساتك المحدد هذا الأسبوع. الراحة جزء من التقدم.";
  return "";
}
async function refreshTrainingPlan(){
  const button=$("refreshTrainingPlanBtn");
  if(button){button.disabled=true;button.textContent="جاري ضبط الخطة...";}
  try{
    await replaceTrainingPlan(profile);
    await loadDashboard();
    showSystemToast("تم تحديث خطة القوة حسب هدفك ومكان التدريب");
  }catch(err){alert(err.message);}
  finally{if(button){button.disabled=false;button.textContent="↻ تجديد خطة القوة";}}
}
$("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; btn.disabled = true; btn.textContent = "جاري حفظ ملف اللاعب...";
  try {
    const goals = ["movement"];
    const payload = {
      user_id: session.user.id,
      display_name: $("displayName").value.trim(),
      training_place: $("trainingPlace").value,
      experience_level: $("experience").value,
      goals: goals.length ? goals : ["consistency"],
      available_equipment: checkedValues("equipment"),
      weekly_activity_target: Number($("weeklyTarget").value),
      player_goal: readPlayerGoalForm(),
      updated_at: new Date().toISOString()
    };
    await api("/rest/v1/player_profiles?on_conflict=user_id",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(payload)});
    await replaceTrainingPlan(payload);
    profile = payload; await loadDashboard();
  } catch(err) { alert(err.message); }
  finally { btn.disabled = false; btn.textContent = "إنشاء ملف اللاعب وبدء الرحلة ←"; }
});
async function loadDashboard() {
  const weekStart=new Date(Date.now()-6*86400000);
  const weekDate=[weekStart.getFullYear(),String(weekStart.getMonth()+1).padStart(2,"0"),String(weekStart.getDate()).padStart(2,"0")].join("-");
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
    api("/rest/v1/quest_completions?select=completed_on,player_quests(title,category)&completed_on=gte."+weekDate+"&order=completed_on.desc")
  ]);
  profile = p[0]; stats = s[0] || {total_xp:0,level:1,current_rank:"E",completed_quests:0,active_days:0};
  quests = q || []; completions = c || []; trainingWeekCompletions = week || [];
  renderDashboard(h || [], ch || [], steps || [], skills || [], titles || [], inventory || []);
  show("dashboardView"); setConnected(true);
  if (profile?.anime_mode && window.SoloAnime) window.SoloAnime.applyMode(true,{silent:false});
}
function renderDashboard(history, challenges=[], steps=[], skills=[], titles=[], inventory=[]) {
  $("playerName").textContent = profile.display_name || "Player";
  $("rankValue").textContent = stats.current_rank || "E";
  $("levelValue").textContent = "LV. " + (stats.level || 1);
  $("xpValue").innerHTML = (stats.total_xp || 0) + ' <small>XP</small>';
  $("completedValue").textContent = stats.completed_quests || 0;
  $("activeDaysValue").textContent = stats.active_days || 0;
  const xp = stats.total_xp || 0, into = xp % 100;
  $("xpBar").style.width = into + "%";
  $("xpNext").textContent = (100-into) + " XP للمستوى التالي";
  const lines = ["كل خطوة صغيرة بتقربك من هدفك.","اختار مهمة واحدة وابدأ بيها.","التوازن والاستمرارية أهم من الضغط على نفسك."];
  $("dailyLine").textContent = lines[new Date().getDate()%lines.length];
  $("quoteText").textContent = quotes[new Date().getDate()%quotes.length];
  const icons = {movement:"⚡",personal:"✦"};
  const trainingLock=trainingLockReason();
  $("questList").innerHTML = quests.length ? quests.map(q=>{
    const done = completions.some(c=>c.quest_id===q.id);
    const isTraining=String(q.title||"").startsWith("SOLO TRAINING");
    const locked=isTraining&&!done&&!!trainingLock;
    const displayTitle=String(q.title||"").replace(/^SOLO TRAINING\s*•\s*/,"");
    return '<article class="quest-item"><div class="quest-icon">'+(icons[q.category]||"✦")+'</div><div class="quest-info"><b>'+escapeHtml(displayTitle)+'</b><small>'+escapeHtml(q.description||"مهمة من اختيارك")+'</small></div><span class="quest-xp">+'+q.xp_reward+' XP</span><button class="complete-btn" data-quest="'+q.id+'" '+(done||locked?'disabled':'')+' title="'+(locked?escapeHtml(trainingLock):"")+'>'+(done?'تمت ✓':locked?'راحة':'إنجاز')+'</button></article>';
  }).join("") : '<div class="empty-state">مفيش جلسات لسه. اضغط تجديد خطة القوة عشان ننشئها.</div>';
  $("trainingStatus").textContent=trainingLock||"خطة القوة جاهزة. اترك يوم راحة على الأقل بين الجلسات، وبحد أقصى 2–3 جلسات أسبوعيًا.";
  document.querySelectorAll("[data-quest]").forEach(btn=>btn.addEventListener("click",()=>completeQuest(btn.dataset.quest,btn)));
  const place = {home:"البيت",gym:"الجيم",both:"البيت والجيم",not_sure:"لم يحدد"}[profile.training_place] || "غير محدد";
  const level = {beginner:"مبتدئ",intermediate:"متوسط",advanced:"متقدم"}[profile.experience_level] || "غير محدد";
  const playerGoal = profile.player_goal || defaultPlayerGoal();
  const goalAttributes = PLAYER_GOAL_ATTRIBUTES
    .filter(([key]) => Number(playerGoal.attributes?.[key]||0)>0)
    .map(([key,label]) => '<span class="goal-summary-chip">'+label+' '+Number(playerGoal.attributes[key])+'/5</span>').join("");
  $("profileSummary").innerHTML = "مكان التدريب: "+place+"<br>الخبرة: "+level+"<br>الهدف الأسبوعي: "+profile.weekly_activity_target+" أيام"+
    '<div class="saved-goal-summary"><b>هدف اللاعب:</b> '+escapeHtml(playerGoal.goal_text||playerGoal.name||"لم يتم تحديده")+
    (playerGoal.mode!=="general" ? '<small>'+escapeHtml(playerGoal.name||"مسار الأنمي")+'</small>' : '')+
    '<div class="goal-summary-chips">'+goalAttributes+'</div></div>';
  $("historyList").innerHTML = history.length ? history.map(x=>'<div class="history-item"><span>'+escapeHtml(x.player_quests?.title || "مهمة مكتملة")+'</span><small>+'+x.xp_awarded+' XP · '+x.completed_on+'</small></div>').join("") : '<p class="muted">لسه مفيش إنجازات. أول مهمة هتبدأ السجل.</p>';
  const attributeLabels={speed:"سرعة الحركة",strength:"القوة الوظيفية",endurance:"التحمل",mobility:"المرونة",balance:"التوازن",focus:"التركيز",recovery:"التعافي"};
  const goalValues=normalizedGoalAttributes(profile.player_goal);
  $("skillTrackList").innerHTML=Object.entries(attributeLabels).map(([key,label])=>{
    const raw=key==="strength"?goalValues.strength:goalValues[key];
    const value=Math.max(0,Math.min(5,Number(raw)||0));
    return '<div class="skill-row"><span>'+label+'</span><div class="skill-track"><i style="width:'+(value*20)+'%"></i></div><b>'+value+'/5</b></div>';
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
  if (window.SoloAnime) window.SoloAnime.applyMode(!!profile.anime_mode,{silent:true}); else document.body.classList.toggle("anime-mode",!!profile.anime_mode);
  if (window.SoloAnime) window.SoloAnime.mountGameHUD();
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
async function completeQuest(id,btn) {
  const quest=quests.find(x=>x.id===id);
  if(String(quest?.title||"").startsWith("SOLO TRAINING")){
    const lock=trainingLockReason();
    if(lock){alert(lock);return;}
  }
  btn.disabled = true;
  try {
    await api("/rest/v1/quest_completions",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:session.user.id,quest_id:id,completed_on:localDate()})});
    await loadDashboard();
  } catch(err) { btn.disabled = false; alert(err.message); }
}
$("addQuestBtn").addEventListener("click",()=>$("questDialog").showModal());
$("refreshTrainingPlanBtn").addEventListener("click",refreshTrainingPlan);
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
  const stepNames=$("challengeSteps").value.split("\\n").map(x=>x.trim()).filter(Boolean);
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
  const reward={easy:10,normal:20,challenge:35}[difficulty];
  try {
    await api("/rest/v1/player_quests",{method:"POST",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({user_id:session.user.id,title,description:"مهمة شخصية من اختيارك.",category:$("questCategory").value,difficulty,xp_reward:reward})});
    $("questDialog").close(); $("questForm").reset(); await loadDashboard();
  } catch(err) { setMessage("questMessage",err.message,true); }
});
$("animeToggle").addEventListener("click",async()=>{
  const next = !document.body.classList.contains("anime-mode");
  if (!session) {
    if (window.SoloAnime) window.SoloAnime.applyMode(next);
    else document.body.classList.toggle("anime-mode",next);
    return;
  }
  const editingProfile = !$("onboardingView").classList.contains("hidden");
  try {
    await api("/rest/v1/player_profiles?user_id=eq."+session.user.id,{method:"PATCH",headers:{"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({anime_mode:next,updated_at:new Date().toISOString()})});
    profile.anime_mode=next;
    if (editingProfile) {
      if (window.SoloAnime) window.SoloAnime.applyMode(next);
      else document.body.classList.toggle("anime-mode",next);
      $("animeToggle").textContent=next?"✦ إيقاف وضع الأنمي":"✦ تفعيل وضع الأنمي";
    } else {
      await loadDashboard();
      if (!next && window.SoloAnime) window.SoloAnime.closeMode();
    }
    showSystemToast(next ? "تم تفعيل وضع النظام الغامر" : "تم إيقاف وضع النظام الغامر");
  } catch(err) { alert(err.message); }
});
$("editProfileBtn").addEventListener("click",()=>{
  $("displayName").value=profile.display_name||"";
  $("trainingPlace").value=profile.training_place||"home";
  $("experience").value=profile.experience_level||"beginner";
  $("weeklyTarget").value=Number(profile.weekly_activity_target)>=3?"3":"2";
  document.querySelectorAll('input[name="goal"]').forEach(x=>x.checked=(profile.goals||[]).includes(x.value));
  document.querySelectorAll('input[name="equipment"]').forEach(x=>x.checked=(profile.available_equipment||[]).includes(x.value));
  setGoalForm(profile.player_goal || defaultPlayerGoal());
  show("onboardingView");
});
$("logoutBtn").addEventListener("click",async()=>{
  try { if(session?.access_token) await fetch(SUPABASE_URL+"/auth/v1/logout",{method:"POST",headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+session.access_token}}); } catch {}
  storeSession(null); profile=null; stats=null; window.SoloAnime?.closeMode(); $("logoutBtn").classList.add("hidden"); setConnected(false); show("authView");
});
async function boot() {
  updateAuthCopy();
  bindPlayerGoalControls();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
  session = getSession();
  if (session?.access_token) {
    try {
      const res = await fetch(SUPABASE_URL+"/auth/v1/user",{headers:headers()});
      if (res.ok) { session.user = await res.json(); storeSession(session); await enterPlayer(); return; }
    } catch {}
    storeSession(null);
  }
  show("authView"); setConnected(false);
}
boot();


/* SOLO-SYSTEM Anime Mode v2 — visual mode and device-local presentation preferences. */
(() => {
  const $ = (id) => document.getElementById(id);
  const PREF_PREFIX = "solo_anime_v2_";
  const rankWeight = {E:0,D:1,C:2,B:3,A:4,S:5,SS:6,SSS:7};
  const characters = [
    {id:"jinwoo",name:"سونغ جين وو",world:"Solo Leveling",mark:"影",style:"التطور التدريجي وقيادة هادئة",unlock:"متاح من البداية",open:()=>true},
    {id:"naruto",name:"ناروتو أوزوماكي",world:"Naruto",mark:"忍",style:"الاستمرارية وروح الفريق",unlock:"المستوى 2 و 100 XP",open:s=>s.level>=2&&s.xp>=100},
    {id:"zoro",name:"رورونوا زورو",world:"One Piece",mark:"三",style:"الثبات والتوازن والانضباط",unlock:"المستوى 4 و 250 XP",open:s=>s.level>=4&&s.xp>=250},
    {id:"asta",name:"أستا",world:"Black Clover",mark:"黒",style:"المثابرة والاستمرارية",unlock:"المستوى 5 و 350 XP",open:s=>s.level>=5&&s.xp>=350},
    {id:"nami",name:"نامي",world:"One Piece",mark:"航",style:"الرشاقة والتوازن",unlock:"المستوى 4 و 300 XP",open:s=>s.level>=4&&s.xp>=300},
    {id:"kakashi",name:"كاكاشي هاتاكي",world:"Naruto",mark:"雷",style:"التخطيط والتركيز والتناسق",unlock:"المستوى 6 و 550 XP",open:s=>s.level>=6&&s.xp>=550},
    {id:"goku",name:"سون غوكو",world:"Dragon Ball",mark:"悟",style:"القوة الشاملة والتحمل",unlock:"المستوى 7 و 800 XP",open:s=>s.level>=7&&s.xp>=800},
    {id:"vegeta",name:"فيجيتا",world:"Dragon Ball",mark:"王",style:"الانضباط والتدرج",unlock:"رتبة B و 1,500 XP",open:s=>(rankWeight[s.rank]||0)>=3&&s.xp>=1500},
    {id:"luffy",name:"مونكي دي لوفي",world:"One Piece",mark:"☠",style:"الحركة والتناسق والتحمل",unlock:"المستوى 7 و 900 XP",open:s=>s.level>=7&&s.xp>=900},
    {id:"yami",name:"يامي سوكيهيرو",world:"Black Clover",mark:"闇",style:"القوة الوظيفية والثبات والتحكم",unlock:"رتبة B و 1,200 XP",open:s=>(rankWeight[s.rank]||0)>=3&&s.xp>=1200},
    {id:"noelle",name:"نويل سيلفا",world:"Black Clover",mark:"水",style:"الثبات والتحكم والتوازن",unlock:"رتبة C و 900 XP",open:s=>(rankWeight[s.rank]||0)>=2&&s.xp>=900},
    {id:"tanjiro",name:"كامادو تانجيرو",world:"Demon Slayer",mark:"水",style:"التنفس والإيقاع والتحمل",unlock:"المستوى 8 و 1,200 XP",open:s=>s.level>=8&&s.xp>=1200},
    {id:"ichigo",name:"إيتشيغو كوروساكي",world:"Bleach",mark:"斬",style:"الحركة الشاملة والقوة الوظيفية",unlock:"رتبة A و 2,500 XP",open:s=>(rankWeight[s.rank]||0)>=4&&s.xp>=2500},
    {id:"mikasa",name:"ميكاسا أكرمان",world:"Attack on Titan",mark:"⚔",style:"الرشاقة والتوازن والتحكم",unlock:"رتبة B و 1,400 XP",open:s=>(rankWeight[s.rank]||0)>=3&&s.xp>=1400},
    {id:"cha",name:"تشا هاي إن",world:"Solo Leveling",mark:"刃",style:"الدقة والتركيز والتوازن",unlock:"المستوى 5 أو 400 XP",open:s=>s.level>=5||s.xp>=400},
    {id:"igris",name:"إيغريس",world:"Solo Leveling",mark:"♜",style:"الانضباط والثبات",unlock:"رتبة A و 2,500 XP",open:s=>(rankWeight[s.rank]||0)>=4&&s.xp>=2500},
    {id:"beru",name:"بيرو",world:"Solo Leveling",mark:"蟻",style:"الحماس والاستمرارية",unlock:"رتبة S و 6,000 XP و 20 إنجازًا",open:s=>(rankWeight[s.rank]||0)>=5&&s.xp>=6000&&s.done>=20},
    {id:"thomas",name:"توماس أندريه",world:"Solo Leveling",mark:"拳",style:"الثقة والعمل المنظم",unlock:"رتبة S و 4,500 XP",open:s=>(rankWeight[s.rank]||0)>=5&&s.xp>=4500},
    {id:"jiraiya",name:"جيرايا",world:"Naruto",mark:"巻",style:"التعلم والتوجيه",unlock:"المستوى 12 و 15 إنجازًا",open:s=>s.level>=12&&s.done>=15},
    {id:"unknown",name:"???",world:"ملف سري",mark:"?",style:"أسلوب مجهول — لم يتم الكشف عنه",unlock:"رتبة SS و 20,000 XP و 100 إنجاز",open:s=>(rankWeight[s.rank]||0)>=6&&s.xp>=20000&&s.done>=100}
  ];;
  // Verified portrait uploads; unconfirmed and UI-reference images are intentionally excluded.
  const characterPortraits={
    jinwoo:"./character-images/IMG_07d840bb-466e-431f-8c66-8c92f4f65e81.jpg",
    kakashi:"./character-images/IMG_8ab22d29-4f57-4b1c-9185-b727623590e5.jpg",
    naruto:"./character-images/IMG_9330184c-6d35-405a-b9f6-d8afe8c958d6.jpg",
    yami:"./character-images/IMG_de40598d-a171-45f5-a697-09152865d3aa.jpg"
  };
  let settings = null;
  let introPlayed = false;
  let previousLevel = null;
  let lastUnlocks = new Set();

  function accountKey(){ return PREF_PREFIX + (session?.user?.id || "guest"); }
  function defaults(){ return {avatar:"hero",background:"animated",notification:"cinematic",voice:"off",character:"jinwoo"}; }
  function readSettings(){
    try { return {...defaults(),...(JSON.parse(localStorage.getItem(accountKey())||"{}"))}; }
    catch { return defaults(); }
  }
  function saveSettings(){
    try { localStorage.setItem(accountKey(),JSON.stringify(settings)); }
    catch { /* Device storage may be unavailable; current session still works. */ }
    renderHero();
    renderSettings();
  }
  function currentStats(){
    return {
      xp:Number(stats?.total_xp||0),
      level:Number(stats?.level||1),
      rank:String(stats?.current_rank||"E"),
      done:Number(stats?.completed_quests||0)
    };
  }
  function unlockedCharacters(){
    const s=currentStats();
    return characters.filter(c=>c.open(s));
  }
  function selectedCharacter(){
    const choice=characters.find(c=>c.id===settings.character);
    return choice && choice.open(currentStats()) ? choice : characters[0];
  }
  function mountHero(){
    const dashboard=$("dashboardView");
    if(!dashboard) return;
    if(!$("animeHero")){
      const welcome=dashboard.querySelector(".welcome-row");
      if(!welcome) return;
      welcome.insertAdjacentHTML("afterend",
        '<section id="animeHero" class="anime-hero" data-background="animated" data-avatar="hero" aria-label="واجهة نظام الأنمي">'+
          '<div class="anime-world-grid"></div><div class="anime-world-orb"></div><div class="anime-world-horizon"></div>'+
          '<div class="anime-hero-copy">'+
            '<div class="anime-system-label"><i></i> SYSTEM ONLINE / PLAYER AWAKENED</div>'+
            '<div class="anime-hero-kicker">PLAYER PROFILE</div>'+
            '<h2 id="animeHeroName">PLAYER</h2>'+
            '<p id="animeMentorLine">مرشد النظام: سونغ جين وو</p>'+
            '<div class="anime-hero-metrics"><span><small>LEVEL</small><b id="animeHeroLevel">01</b></span><span><small>RANK</small><b id="animeHeroRank">E</b></span><span><small>EXP</small><b id="animeHeroXP">0 XP</b></span></div>'+
            '<div class="anime-hero-actions"><button type="button" class="anime-action primary" data-anime-open="characters">اختيار المرشد</button><button type="button" class="anime-action" data-anime-open="settings">إعدادات النظام</button></div>'+
          '</div>'+
          '<div class="anime-avatar-stage"><div class="anime-avatar-aura"></div><div class="anime-avatar-rings"></div>'+
            '<svg class="anime-avatar-figure" viewBox="0 0 260 360" role="img" aria-label="الصورة الرمزية للاعب">'+
              '<defs><linearGradient id="soloCape" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#a6f1ff"/><stop offset=".48" stop-color="#347bdc"/><stop offset="1" stop-color="#171a47"/></linearGradient><linearGradient id="soloShadow" x1="0" x2="1"><stop offset="0" stop-color="#111728"/><stop offset=".55" stop-color="#050711"/><stop offset="1" stop-color="#283b78"/></linearGradient></defs>'+
              '<ellipse cx="130" cy="335" rx="75" ry="12" fill="#50cfff" opacity=".18"/>'+
              '<path class="avatar-cloak" d="M92 112 Q130 82 168 112 L206 318 Q130 350 54 318Z" fill="url(#soloCape)" stroke="#a8f4ff" stroke-opacity=".5" stroke-width="2"/>'+
              '<path d="M105 114 L130 158 L155 114 L177 320 L130 340 L83 320Z" fill="#080e21" opacity=".88"/>'+
              '<path d="M91 110 Q68 142 72 194 L45 307 L91 320 L111 168Z" fill="#243b70"/><path d="M169 110 Q192 142 188 194 L215 307 L169 320 L149 168Z" fill="#1a2851"/>'+
              '<path class="avatar-head" d="M98 54 Q99 16 130 16 Q161 16 162 54 L155 103 Q130 122 105 103Z" fill="#172644" stroke="#88e6ff" stroke-opacity=".7" stroke-width="2"/>'+
              '<path d="M96 61 Q82 16 118 8 L110 48 L130 20 L139 4 Q180 20 164 66 L150 48 L136 57 L121 42 L105 66Z" fill="#080d1c"/>'+
              '<path class="avatar-eyes" d="M109 76 L124 80 M136 80 L151 76" stroke="#7eeaff" stroke-width="4" stroke-linecap="round"/>'+
            '</svg>'+
            '<div class="anime-avatar-caption" id="animeAvatarCaption">AWAKENED PLAYER</div></div>'+
        '</section>'+
        '<nav class="anime-system-nav" aria-label="اختصارات النظام">'+
          '<button type="button" data-jump="questList"><b>01</b><span>المهام</span></button>'+
          '<button type="button" data-jump="challengeList"><b>02</b><span>التحديات</span></button>'+
          '<button type="button" data-jump="skillTrackList"><b>03</b><span>المهارات</span></button>'+
          '<button type="button" data-anime-open="characters"><b>04</b><span>الشخصيات</span></button>'+
          '<button type="button" data-anime-open="settings"><b>05</b><span>الإعدادات</span></button>'+
        '</nav>'+
        '<section class="anime-secret-panel"><div><small>SEALED ARCHIVES</small><h3>أختام الرتب السرية</h3><p>الأسماء لا تظهر إلا بعد اكتشاف شروطها.</p></div><div id="animeSecretRanks" class="anime-seals"></div></section>'
      );
    }
    if(!$("animeSettings")){
      document.body.insertAdjacentHTML("beforeend",
        '<div id="animeSettings" class="anime-settings" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="animeSettingsTitle">'+
          '<div class="anime-settings-card"><div class="anime-settings-head"><div><small>SYSTEM CONFIGURATION</small><h2 id="animeSettingsTitle">إعدادات وضع الأنمي</h2></div><button type="button" class="anime-close" data-anime-close aria-label="إغلاق">×</button></div>'+
            '<div class="anime-settings-grid">'+
              '<section class="anime-setting"><h3>مظهر اللاعب</h3><div class="anime-choice-row"><button type="button" data-pref="avatar" data-value="hero">شخصية كاملة</button><button type="button" data-pref="avatar" data-value="shadow">ظل غامض</button></div></section>'+
              '<section class="anime-setting"><h3>الخلفية السينمائية</h3><div class="anime-choice-row"><button type="button" data-pref="background" data-value="animated">متحركة</button><button type="button" data-pref="background" data-value="static">ثابتة</button></div></section>'+
              '<section class="anime-setting"><h3>إشعارات النظام</h3><div class="anime-choice-row"><button type="button" data-pref="notification" data-value="center">نافذة وسط الشاشة</button><button type="button" data-pref="notification" data-value="cinematic">سينمائية مع تعتيم</button></div></section>'+
              '<section class="anime-setting"><h3>صوت النظام</h3><div class="anime-choice-row"><button type="button" data-pref="voice" data-value="off">صامت</button><button type="button" data-pref="voice" data-value="deep">صوت عميق</button></div><button type="button" class="anime-preview-voice">تجربة الصوت</button><p class="anime-setting-note">الصوت يستخدم محرك النطق المتاح على جهازك؛ الجودة ونوع الصوت يختلفان حسب الجهاز. الوضع الصامت هو الافتراضي.</p></section>'+
            '</div>'+
            '<section class="anime-character-section"><div class="anime-settings-head compact"><div><small>MENTOR DATABASE</small><h3>اختر مرشدك</h3></div><span class="anime-counter" id="animeCharacterCount">1 / 11 مفتوح</span></div><div id="animeCharacterRoster" class="anime-character-roster"></div></section>'+
            '<div class="anime-settings-foot"><span>الإعدادات محفوظة على هذا الجهاز لكل حساب.</span><button type="button" class="anime-action primary" data-anime-close>تم</button></div>'+
          '</div></div>'+
        '<div id="animeIntro" class="anime-intro" aria-hidden="true"><div class="intro-grid"></div><div class="intro-core"><span class="intro-kicker">SOLO SYSTEM</span><strong>SYSTEM INITIALIZING</strong><div class="intro-line"><i></i></div><small id="introStatus">جارٍ تحميل بيانات اللاعب...</small></div></div>'+
        '<div id="animeNotice" class="anime-notice" aria-hidden="true"><div class="notice-frame"><small id="animeNoticeCode">SYSTEM MESSAGE</small><strong id="animeNoticeText"></strong><span class="notice-dismiss">TAP TO CONTINUE</span></div></div>'+
        '<div id="animeLevelUp" class="anime-level-up" aria-hidden="true"><div class="level-up-core"><small>PLAYER GROWTH DETECTED</small><strong>LEVEL UP</strong><b id="animeNewLevel">LV. 02</b><p>تقدم جديد تم تسجيله في ملف اللاعب.</p><button type="button" class="anime-action primary" data-level-close>متابعة</button></div></div>'
      );
      bindSettings();
      document.querySelectorAll(".dialog").forEach(dialog=>{
        const form=dialog.querySelector("form");
        if(form && !dialog.querySelector("[data-expand-dialog]")){
          form.insertAdjacentHTML("afterbegin",'<button type="button" class="anime-expand" data-expand-dialog aria-label="توسيع النافذة">⤢</button>');
        }
      });
    }
    renderHero();
  }
  function loadHeroArtwork(){
    const stages=[...document.querySelectorAll("#soloGameHUD .solo-stage-art")];
    if(!stages.length) return;
    if(window.__soloHeroData){
      stages.forEach(stage=>{stage.style.backgroundImage='url("'+window.__soloHeroData+'")';});
      return;
    }
    if(window.__soloHeroLoad) return;
    window.__soloHeroLoad=Promise.all([1,2,3,4].map(n=>
      fetch("./solo-hero-image-"+n+".txt").then(response=>{
        if(!response.ok) throw new Error("Hero artwork segment unavailable: "+n);
        return response.text();
      })
    )).then(parts=>{
      const encoded=parts.join("").replace(/\s+/g,"");
      if(encoded.length<50000 || encoded.slice(0,4)!=="UklG") throw new Error("Invalid hero artwork data");
      window.__soloHeroData="data:image/webp;base64,"+encoded;
      document.querySelectorAll("#soloGameHUD .solo-stage-art").forEach(stage=>{
        stage.style.backgroundImage='url("'+window.__soloHeroData+'")';
      });
    }).catch(error=>{
      console.warn("SOLO-SYSTEM hero artwork load failed",error);
      window.__soloHeroLoad=null;
    });
  }
  function mountGameHUD(){
    const dashboard=$("dashboardView");
    if(!dashboard) return;
    if(!$("soloGameHUD")){
      dashboard.insertAdjacentHTML("afterbegin",
        '<section id="soloGameHUD" class="solo-game-hud" aria-label="لوحة SOLO-SYSTEM الرئيسية">'+
          '<header class="solo-game-header">'+
            '<div class="solo-user-chip"><span class="solo-user-emblem">SS</span><span><b id="soloHudPlayer">PLAYER</b><small><i></i> SYSTEM ONLINE</small></span><strong id="soloHudLevel">LV. 01</strong><b id="soloHudRank" class="solo-rank-tag">E</b></div>'+
            '<div class="solo-game-brand"><b>SOLO-SYSTEM</b><small>UNLOCK YOUR TRUE POTENTIAL</small></div>'+
            '<div class="solo-resource-bar"><span><i>✧</i><b id="soloHudXP">0</b><small>XP</small></span><span><i>◈</i><b id="soloHudDone">0</b><small>إنجاز</small></span><button type="button" data-hud-open="settings" aria-label="الإعدادات">⚙</button><button type="button" data-hud-logout aria-label="تسجيل الخروج">↗</button></div>'+
          '</header>'+
          '<div class="solo-game-layout">'+
            '<aside class="solo-roster-panel"><div class="solo-panel-heading"><b>♟ قائمة الشخصيات</b><small id="soloSideCount">1 مفتوح</small></div><div id="soloSideRoster" class="solo-side-roster"></div></aside>'+
            '<section class="solo-feature-stage"><div class="solo-stage-art"></div><div class="solo-stage-vignette"></div><div class="solo-stage-topline"><span>✦ SYSTEM MENTOR</span><span id="soloStageRank">RANK E</span></div><div class="solo-stage-copy"><small id="soloStageWorld">SOLO LEVELING</small><h1 id="soloMentorName">سونغ جين وو</h1><p id="soloMentorStyle">التطور التدريجي وقيادة هادئة</p><div class="solo-stage-quote" id="soloMentorQuote">كل خطوة ثابتة تفتح لك مستوى جديدًا.</div><button type="button" class="solo-start-button" data-hud-jump="questList"><span>⚔</span> ابدأ التدريب <i>←</i></button></div><div class="solo-stage-burst">AWAKEN<br><b>YOUR POWER</b></div></section>'+
            '<aside class="solo-info-panel"><section class="solo-info-card solo-power-card"><div class="solo-info-title"><span>قوة اللاعب</span><b>✦</b></div><strong id="soloHudPower">0 XP</strong><div class="solo-mini-stats"><span>المستوى <b id="soloHudLevelSide">1</b></span><span>الرتبة <b id="soloHudRankSide">E</b></span><span>الإنجازات <b id="soloHudDoneSide">0</b></span></div></section><section class="solo-info-card"><div class="solo-info-title"><span>مميزات المسار</span><b>✓</b></div><div id="soloPathBars" class="solo-path-bars"></div></section><section class="solo-info-card solo-mission-card"><div class="solo-info-title"><span>المهمة الحالية</span><b>★</b></div><p id="soloMissionLabel">ابدأ أول جلسة تدريبية لك.</p><button type="button" data-hud-jump="questList">عرض خطة التدريب</button></section></aside>'+
          '</div>'+
          '<div class="solo-character-strip-wrap"><div class="solo-strip-heading"><b>اختر مرشدك</b><small>الشخصيات المتاحة والمقفولة</small></div><div id="soloBottomRoster" class="solo-character-strip"></div></div>'+
          '<nav class="solo-game-nav" aria-label="تنقل النظام"><button type="button" data-hud-jump="profileSummary"><span>♙</span><b>الملف الشخصي</b></button><button type="button" data-hud-jump="questList"><span>⚒</span><b>التدريب</b></button><button type="button" data-hud-jump="challengeList"><span>♜</span><b>المهام</b></button><button type="button" data-hud-jump="titleList"><span>🏆</span><b>الإنجازات</b></button><button type="button" data-hud-jump="inventoryList"><span>▣</span><b>المتجر</b></button><button type="button" data-hud-open="settings"><span>⚙</span><b>الإعدادات</b></button></nav>'+
        '</section>');
      if(!window.__soloHudBound){
        document.addEventListener("click",event=>{
          const pick=event.target.closest("[data-hud-character]");
          if(pick && !pick.disabled){
            settings.character=pick.dataset.hudCharacter;
            saveSettings();
            notify("تم اختيار "+selectedCharacter().name+" كمرشد للنظام");
            return;
          }
          const jump=event.target.closest("[data-hud-jump]");
          if(jump){
            const target=$(jump.dataset.hudJump);
            if(target){target.scrollIntoView({behavior:"smooth",block:"center"});const section=target.closest("section,aside");section?.classList.add("solo-target-glow");setTimeout(()=>section?.classList.remove("solo-target-glow"),1100);}
            return;
          }
          const open=event.target.closest("[data-hud-open]");
          if(open){openSettings(open.dataset.hudOpen);return;}
          if(event.target.closest("[data-hud-logout]")) $("logoutBtn")?.click();
        });
        window.__soloHudBound=true;
      }
    }
    renderGameHUD();
    loadHeroArtwork();
  }
  function renderGameHUD(){
    if(!$("soloGameHUD")) return;
    const s=currentStats(), mentor=selectedCharacter(), open=unlockedCharacters();
    const goal=normalizedGoalAttributes(profile?.player_goal);
    $("soloHudPlayer").textContent=profile?.display_name||"PLAYER";
    $("soloHudLevel").textContent="LV. "+String(s.level).padStart(2,"0");
    $("soloHudRank").textContent=s.rank;
    $("soloHudXP").textContent=s.xp.toLocaleString("en-US");
    $("soloHudDone").textContent=s.done.toLocaleString("en-US");
    $("soloHudPower").textContent=s.xp.toLocaleString("en-US")+" XP";
    $("soloHudLevelSide").textContent=s.level;
    $("soloHudRankSide").textContent=s.rank;
    $("soloHudDoneSide").textContent=s.done;
    $("soloSideCount").textContent=open.length+" / "+characters.length+" مفتوح";
    $("soloStageRank").textContent="RANK "+s.rank;
    $("soloStageWorld").textContent=mentor.world.toUpperCase();
    $("soloMentorName").textContent=mentor.name;
    $("soloMentorStyle").textContent=mentor.style;
    $("soloMentorQuote").textContent=mentor.id==="yami"?"القوة الحقيقية تبدأ بالثبات والتحكم، خطوة وراء خطوة.":"كل خطوة ثابتة تفتح لك مستوى جديدًا. خليك مستمر بإيقاع يناسبك.";
    const sorted=[mentor,...characters.filter(c=>c.id!==mentor.id)].slice(0,6);
    const portraitSlots={
      jinwoo:[0,0],naruto:[1,0],zoro:[2,0],asta:[3,0],
      nami:[0,1],kakashi:[1,1],goku:[2,1],vegeta:[3,1],
      luffy:[0,2],mikasa:[1,2],yami:[2,2],noelle:[3,2],
      tanjiro:[3,0],ichigo:[2,1],cha:[1,2],igris:[2,2],
      beru:[3,2],thomas:[2,0],jiraiya:[0,1],unknown:[3,2]
    };
    const renderCard=(c,compact=false)=>{
      const isOpen=open.some(x=>x.id===c.id),isSelected=mentor.id===c.id;
      const slot=portraitSlots[c.id]||[0,0];
      const position=(slot[0]*100/3).toFixed(2)+"% "+(slot[1]*50).toFixed(0)+"%";
      const portrait=isOpen?characterPortraits[c.id]:null;
      const portraitStyle=portrait?'background-image:url("'+portrait+'");background-size:cover;background-position:center;background-repeat:no-repeat;':'background-position:'+position+';';
      return '<button type="button" class="'+(compact?"solo-portrait-card":"solo-side-character")+(isSelected?" active":"")+(isOpen?"":" locked")+'" data-hud-character="'+c.id+'" '+(isOpen?"":"disabled")+'>'+
        '<span class="solo-character-mark" style="'+portraitStyle+'"></span><span class="solo-character-label"><b>'+escapeHtml(c.name)+'</b><small>'+(isOpen?(isSelected?"المرشد الحالي":c.world):"مغلق · "+c.unlock)+'</small></span>'+
        (isOpen?'<em>'+(isSelected?"✓":s.rank)+'</em>':'<i>▣</i>')+'</button>';
    };
    $("soloSideRoster").innerHTML=sorted.map(c=>renderCard(c,false)).join("");
    $("soloBottomRoster").innerHTML=characters.slice(0,11).map(c=>renderCard(c,true)).join("");
    const values=[["القوة",goal.strength],["السرعة",goal.speed],["التحمل",goal.endurance],["التوازن",goal.balance],["المرونة",goal.mobility],["التركيز",goal.focus]];
    $("soloPathBars").innerHTML=values.map(([label,value])=>'<div class="solo-path-row"><span>'+label+'</span><div><i style="width:'+(Math.max(0,Math.min(5,value))*20)+'%"></i></div><b>'+Math.max(0,Math.min(5,value))+'/5</b></div>').join("");
    const activeQuest=quests.find(q=>String(q.title||"").startsWith("SOLO TRAINING"));
    $("soloMissionLabel").textContent=activeQuest?String(activeQuest.title).replace(/^SOLO TRAINING\s*•\s*/,"")+" — متاحة في خطة التدريب":"لا توجد جلسة نشطة حاليًا. جدّد خطة التدريب من لوحة التدريب.";
  }
  function bindSettings(){
    $("animeSettings").addEventListener("click",event=>{
      const close=event.target.closest("[data-anime-close]");
      if(close){closeSettings();return;}
      const pref=event.target.closest("[data-pref]");
      if(pref){settings[pref.dataset.pref]=pref.dataset.value;saveSettings();return;}
      const character=event.target.closest("[data-character]");
      if(character && !character.disabled){
        settings.character=character.dataset.character;
        saveSettings();
        notify("تم تعيين "+selectedCharacter().name+" مرشدًا للنظام");
        return;
      }
    });
    $("animeSettings").addEventListener("click",event=>{
      if(event.target===$("animeSettings")) closeSettings();
    });
    document.addEventListener("click",event=>{
      const opener=event.target.closest("[data-anime-open]");
      if(opener){opener.dataset.animeOpen==="characters"?openSettings("characters"):openSettings("settings");}
      const jump=event.target.closest("[data-jump]");
      if(jump){$(jump.dataset.jump)?.scrollIntoView({behavior:settings.background==="animated"?"smooth":"auto",block:"center"});}
      const dismiss=event.target.closest("#animeNotice");
      if(dismiss) closeNotice();
      if(event.target.closest("[data-level-close]")) closeLevelUp();
      const expand=event.target.closest("[data-expand-dialog]");
      if(expand){const dialog=expand.closest("dialog");dialog?.classList.toggle("anime-expanded");expand.textContent=dialog?.classList.contains("anime-expanded")?"⤡":"⤢";}
    });
    $("animeSettings").querySelector(".anime-preview-voice").addEventListener("click",()=>{
      const ok=speak("مرحبًا أيها اللاعب. تم تفعيل معاينة صوت النظام.");
      if(!ok) notify("لا يوجد محرك صوت عربي متاح على هذا الجهاز؛ يمكنك إبقاء النظام صامتًا.");
    });
    document.addEventListener("keydown",event=>{
      if(event.key==="Escape"){closeSettings();closeNotice();closeLevelUp();}
    });
  }
  function applyMode(enabled,options={}){
    settings=readSettings();
    document.body.classList.toggle("anime-mode",!!enabled);
    const button=$("animeToggle");
    if(button) button.textContent=enabled?"✦ إيقاف وضع الأنمي":"✦ تفعيل وضع الأنمي";
    if(enabled){
      mountHero();
      if(!introPlayed && !options.silent) runIntro();
      else if(!introPlayed && options.silent && $("dashboardView")?.classList.contains("hidden")===false) runIntro();
    }else{
      closeSettings();closeNotice();closeLevelUp();
    }
  }
  function closeMode(){
    document.body.classList.remove("anime-mode");
    const button=$("animeToggle");
    if(button) button.textContent="✦ تفعيل وضع الأنمي";
    introPlayed=false;
    closeSettings();closeNotice();closeLevelUp();
  }
  function renderHero(){
    const hero=$("animeHero");
    if(!hero || !settings) return;
    const s=currentStats(), mentor=selectedCharacter(), open=unlockedCharacters();
    hero.dataset.avatar=settings.avatar;
    hero.dataset.background=settings.background;
    hero.dataset.tier=s.rank;
    $("animeHeroName").textContent=profile?.display_name||"PLAYER";
    $("animeHeroLevel").textContent=String(s.level).padStart(2,"0");
    $("animeHeroRank").textContent=s.rank;
    $("animeHeroXP").textContent=s.xp.toLocaleString("en-US")+" XP";
    $("animeMentorLine").textContent="مرشد النظام: "+mentor.name+" · "+mentor.style;
    $("animeAvatarCaption").textContent=settings.avatar==="shadow"?"SHADOW AVATAR":"AWAKENED PLAYER";
    $("animeCharacterCount").textContent=open.length+" / "+characters.length+" مفتوح";
    renderSettings();
    renderGameHUD();
    renderSecretRanks(s);
    if(previousLevel!==null && s.level>previousLevel && document.body.classList.contains("anime-mode")) showLevelUp(s.level);
    previousLevel=s.level;
    const unlockedIds=new Set(open.map(c=>c.id));
    if(lastUnlocks.size){
      const newlyOpen=characters.find(c=>unlockedIds.has(c.id)&&!lastUnlocks.has(c.id));
      if(newlyOpen && document.body.classList.contains("anime-mode")) setTimeout(()=>notify("تم فتح مرشد جديد: "+newlyOpen.name),450);
    }
    lastUnlocks=unlockedIds;
  }
  function renderSettings(){
    const roster=$("animeCharacterRoster");
    if(!roster || !settings) return;
    const openIds=new Set(unlockedCharacters().map(c=>c.id));
    document.querySelectorAll("[data-pref]").forEach(button=>{
      const active=settings[button.dataset.pref]===button.dataset.value;
      button.classList.toggle("selected",active);
      button.setAttribute("aria-pressed",String(active));
    });
    roster.innerHTML=characters.map(c=>{
      const isOpen=openIds.has(c.id),isSelected=settings.character===c.id;
      const shownName=c.id==="unknown"&&!isOpen?"ملف مجهول":c.name;
      const portrait=isOpen?characterPortraits[c.id]:null;
      return '<button type="button" class="anime-character-card '+(isOpen?"":"locked")+' '+(isSelected?"selected":"")+'" data-character="'+c.id+'" '+(isOpen?"":"disabled")+'>'+
        '<span class="character-portrait '+(isOpen?"":"sealed")+'" '+(portrait?'style="background-image:url(\''+portrait+'\');background-size:cover;background-position:center;background-repeat:no-repeat"':'')+'><b '+(portrait?'style="display:none"':'')+'>'+((c.id==="unknown"&&!isOpen)?"?":c.mark)+'</b><i></i></span>'+
        '<span class="character-info"><b>'+shownName+'</b><small>'+c.world+'</small><em>'+c.style+'</em>'+
        '<strong>'+(isOpen?(isSelected?"المرشد الحالي":"متاح للاختيار"):"مغلق · "+c.unlock)+'</strong></span></button>';
    }).join("");
  }
  function renderSecretRanks(s){
    const el=$("animeSecretRanks");
    if(!el) return;
    const seals=[
      {name:"VEIL",xp:10000,done:60,rank:5},
      {name:"ECLIPSE",xp:25000,done:160,rank:6},
      {name:"ORIGIN",xp:50000,done:350,rank:6}
    ];
    el.innerHTML=seals.map((seal,index)=>{
      const open=s.xp>=seal.xp&&s.done>=seal.done&&(rankWeight[s.rank]||0)>=seal.rank;
      return '<div class="anime-seal '+(open?"revealed":"sealed")+'"><b>'+(open?seal.name:"???")+'</b><small>'+(open?"SEALED RANK DISCOVERED":"ختم سري · "+(index+1))+'</small></div>';
    }).join("");
  }
  function openSettings(section){
    mountHero();
    $("animeSettings").classList.add("open");
    $("animeSettings").setAttribute("aria-hidden","false");
    document.body.classList.add("anime-settings-open");
    $("animeSettings").querySelector(".anime-character-section").scrollIntoView({block:"nearest"});
    if(section==="settings") $("animeSettings").scrollTop=0;
  }
  function closeSettings(){
    const panel=$("animeSettings");
    if(!panel) return;
    panel.classList.remove("open");
    panel.setAttribute("aria-hidden","true");
    document.body.classList.remove("anime-settings-open");
  }
  function runIntro(){
    const intro=$("animeIntro");
    if(!intro) return;
    introPlayed=true;
    intro.classList.add("show");
    intro.setAttribute("aria-hidden","false");
    const status=$("introStatus");
    const steps=["جارٍ تحميل بيانات اللاعب...","جارٍ مزامنة المستوى والرتبة...","تم الاتصال. أهلًا بعودتك أيها اللاعب."];
    let index=0;
    status.textContent=steps[0];
    const timer=setInterval(()=>{
      index++;
      if(index<steps.length) status.textContent=steps[index];
      else{
        clearInterval(timer);
        intro.classList.add("leaving");
        setTimeout(()=>{intro.classList.remove("show","leaving");intro.setAttribute("aria-hidden","true");},750);
      }
    },650);
  }
  function notify(message){
    if(!document.body.classList.contains("anime-mode")) return false;
    const notice=$("animeNotice");
    const text=$("animeNoticeText"),code=$("animeNoticeCode");
    if(!notice||!text) return false;
    const value=String(message||"تم تحديث حالة النظام");
    const tone=/مكافأة|رتبة|فتح|XP|إنجاز/i.test(value)?"gold":/تحذير|انتهى|مفقود|خطأ/i.test(value)?"red":/سرّي|مجهول|نادر/i.test(value)?"violet":"blue";
    notice.dataset.tone=tone;
    text.textContent=value;
    code.textContent="SYSTEM MESSAGE // "+tone.toUpperCase();
    notice.classList.add("show");
    notice.setAttribute("aria-hidden","false");
    if(settings.notification==="cinematic") document.body.classList.add("anime-dimmed");
    if(settings.voice==="deep") speak(value);
    if(settings.notification==="cinematic" && navigator.vibrate) navigator.vibrate(35);
    clearTimeout(notify.timer);
    notify.timer=setTimeout(closeNotice,4500);
    return true;
  }
  function closeNotice(){
    const notice=$("animeNotice");
    if(!notice) return;
    notice.classList.remove("show");
    notice.setAttribute("aria-hidden","true");
    document.body.classList.remove("anime-dimmed");
  }
  function showLevelUp(level){
    const panel=$("animeLevelUp");
    if(!panel) return;
    $("animeNewLevel").textContent="LV. "+String(level).padStart(2,"0");
    panel.classList.add("show");
    panel.setAttribute("aria-hidden","false");
    if(settings?.voice==="deep") speak("مبروك. ارتفع مستواك إلى "+level);
  }
  function closeLevelUp(){
    const panel=$("animeLevelUp");
    if(!panel) return;
    panel.classList.remove("show");
    panel.setAttribute("aria-hidden","true");
  }
  function speak(message){
    if(!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return false;
    try{
      window.speechSynthesis.cancel();
      const utterance=new SpeechSynthesisUtterance(message);
      const voices=window.speechSynthesis.getVoices();
      const arabic=voices.find(v=>/^ar([-_]|$)/i.test(v.lang))||voices.find(v=>/arab/i.test(v.lang+" "+v.name));
      if(!arabic) return false;
      utterance.voice=arabic;
      utterance.lang=arabic.lang||"ar";
      utterance.pitch=0.72;
      utterance.rate=0.88;
      utterance.volume=0.8;
      window.speechSynthesis.speak(utterance);
      return true;
    }catch{return false;}
  }
  function closeAll(){
    closeSettings();closeNotice();closeLevelUp();
    document.body.classList.remove("anime-dimmed","anime-settings-open");
  }

  document.addEventListener("DOMContentLoaded",()=>{settings=readSettings();});
  const api={
    applyMode,
    mountGameHUD,
    closeMode,
    notify,
    runIntro,
    openSettings,
    closeSettings
  };
  window.SoloAnime=api;
  settings=readSettings();
  previousLevel=null;
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&settings?.voice==="deep")window.speechSynthesis?.cancel();});
})();
