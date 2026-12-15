import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/OrbitControls.js";

const byId = (id) => document.getElementById(id);

const DAYS = {
  day1: {
    title: "اليوم الأول · دفع وتحكم الكتف",
    focus: "الصدر والكتف والترايسبس والثبات",
    exercises: [
      {id:"pushup",name:"Push-ups · الضغط",dose:"1–2 مجموعة × 8–10 تكرارات",mode:"push",steps:["ضع اليدين أسفل الكتفين بقليل والجسم في خط واحد.","انزل بتحكم حتى مدى مريح، من غير هبوط أو تقويس أسفل الظهر.","ادفع الأرض وارجع بهدوء. اترك تكرارين تقريبًا قبل التعب الشديد."],cues:"شد البطن برفق، والكوعان بزاوية مريحة. استخدم ضغطًا مائلًا على سطح ثابت عند الحاجة."},
      {id:"pike",name:"Pike Push-ups · ضغط بايك",dose:"1 مجموعة × 5–8 تكرارات",mode:"pike",steps:["ابدأ من وضع الوركين لأعلى على شكل حرف V مقلوب.","اثنِ الكوعين ببطء مع توجيه الرأس بين اليدين.","ادفع للعودة من غير تحميل زائد على الرقبة."],cues:"قلّل عمق النزول؛ لو ظهر ضغط على الرقبة أو الكتف، استبدله بضغط الحائط."},
      {id:"scapular",name:"Scapular Push-ups · حركة لوح الكتف",dose:"1–2 مجموعة × 8 تكرارات",mode:"scapular",steps:["اتخذ وضع ضغط مائل أو على الركبتين والذراعان مستقيمان.","قرّب لوحي الكتف قليلًا ثم ادفع الأرض لإبعادهما.","حافظ على المرفقين مستقيمين والحركة صغيرة."],cues:"الحركة من لوحي الكتف فقط، وليست ثنيًا للمرفق."},
      {id:"plank",name:"Plank · الثبات",dose:"2 جولات × 15–20 ثانية",mode:"plank",steps:["اسند على الساعدين وأطراف القدمين، أو الركبتين عند الحاجة.","اجعل الرأس والظهر والحوض في خط مريح.","تنفس بصورة طبيعية ثم أنهِ الجولة قبل فقدان الوضع."],cues:"لا تحبس النفس ولا تطارد زمنًا أطول على حساب الوضع الصحيح."}
    ]
  },
  day2: {
    title: "اليوم الثاني · الساعد والقبضة وأحزمة المقاومة",
    focus: "العضلات المحيطة بالذراع والرسغ والقبضة بتوتر خفيف",
    exercises: [
      {id:"bandcurl",name:"Band Biceps Curl · ثني الذراع بالأستيك",dose:"1–2 مجموعة × 10–12 تكرارًا",mode:"curl",steps:["قف على منتصف الأستيك أو ثبّته أسفل القدمين بأمان.","اثنِ المرفقين وارفع اليدين دون تحريك الكتفين للأمام.","ارجع ببطء مع إبقاء الشد خفيفًا ومريحًا."],cues:"ابدأ بأستيك خفيف وافحصه من التشققات قبل الاستخدام."},
      {id:"bandtriceps",name:"Band Triceps Extension · مدّ الترايسبس",dose:"1–2 مجموعة × 8–10 تكرارات",mode:"triceps",steps:["ثبّت الأستيك في نقطة ثابتة وآمنة أعلى مستوى الكتف، أو استخدم نسخة بلا أستيك بمقاومة اليد الأخرى.","مدّ المرفقين بهدوء دون قفل قوي للمفصل.","ارجع ببطء إلى وضع البداية."],cues:"لا تثبّت الأستيك في باب غير مضمون ولا توجهه نحو الوجه."},
      {id:"wristiso",name:"Wrist Isometric · تثبيت الرسغ",dose:"1 مجموعة × 5–8 ثوانٍ لكل اتجاه",mode:"wrist",steps:["اسند الساعد على الفخذ أو طاولة والرسغ في وضع مستقيم.","قاوم اليد الأخرى برفق للأعلى ثم للأسفل ثم للجانبين.","خفف الضغط فورًا بعد كل تثبيت."],cues:"مقاومة خفيفة فقط؛ لا تضغط لأقصى قوة ولا تكمل مع ألم."},
      {id:"fingerext",name:"Finger Extensions · فتح الأصابع",dose:"1–2 مجموعة × 8–10 تكرارات",mode:"fingers",steps:["ضع رباطًا مطاطيًا خفيفًا حول الأصابع إذا كان مريحًا.","افتح الأصابع ببطء لمسافة صغيرة ثم أعدها.","حافظ على الرسغ مستقيمًا."],cues:"استخدم رباطًا مخصصًا وخفيفًا، ولا تلف أربطة ضيقة حول الجلد."},
      {id:"palm",name:"Palm Press · ضغط الكفين",dose:"2 جولات × 5–8 ثوانٍ",mode:"palm",steps:["ضع الكفين أمام الصدر دون رفع الكتفين.","اضغطهما على بعضهما بدرجة خفيفة إلى متوسطة.","تنفس ثم أرخِ اليدين."],cues:"لا تضغط بعنف؛ الهدف تنشيط متحكم فيه."},
      {id:"bandrow",name:"Resistance Band Row · سحب الأستيك",dose:"1–2 مجموعة × 10–12 تكرارًا",mode:"row",steps:["مرر الأستيك حول نقطة ثابتة آمنة عند مستوى الصدر.","اسحب المرفقين للخلف بجوار الجسم.","ارجع ببطء ولا تدع الأستيك يفلت."],cues:"حافظ على الصدر مرتاحًا والكتفين بعيدين عن الأذنين."},
      {id:"bandpull",name:"Band Pull-apart · فتح الأستيك",dose:"1 مجموعة × 8–10 تكرارات",mode:"pullapart",steps:["امسك الأستيك أمام الصدر والذراعان شبه مستقيمتين.","افتح اليدين للخارج حتى تشعر بشد خفيف خلف الكتفين.","ارجع ببطء دون تقويس الظهر."],cues:"لا ترفع الذراعين فوق مستوى مريح ولا تستخدم مقاومة قوية."}
    ]
  },
  day3: {
    title: "اليوم الثالث · التناسق والتحكم",
    focus: "تنسيق الحركة وثبات الكتف والتحكم في السرعة",
    exercises: [
      {id:"wallpush",name:"Wall Push-ups · ضغط الحائط المتحكم",dose:"1–2 مجموعة × 8–10 تكرارات",mode:"wall",steps:["قف أمام حائط ثابت وضع الكفين عليه بارتفاع الصدر.","اثنِ المرفقين ببطء واقترب بجسمك كوحدة واحدة.","ادفع الحائط للرجوع دون اندفاع."],cues:"استخدم النسخة المتحكم فيها بدل الضغط الانفجاري السريع."},
      {id:"inclinepush",name:"Incline Push-ups · ضغط مائل بنزول هادئ",dose:"1 مجموعة × 6–8 تكرارات",mode:"incline",steps:["ضع اليدين على سطح ثابت لا يتحرك.","انزل خلال نحو ثانيتين بمدى مريح.","ادفع للعودة بسلاسة؛ لا تطل الجزء السلبي حتى الإنهاك."],cues:"لا تستخدم كرسيًا خفيفًا أو سطحًا قابلًا للانزلاق."},
      {id:"shouldertap",name:"Shoulder Taps · لمس الكتف",dose:"1–2 مجموعة × 6–8 لمسات إجمالًا",mode:"taps",steps:["ابدأ من وضع ضغط مائل أو على الركبتين.","انقل يدًا واحدة للمس الكتف المقابل مع تقليل اهتزاز الحوض.","بدّل الجانبين ببطء."],cues:"وسّع المسافة بين القدمين أو ارفع اليدين على سطح ثابت لتسهيلها."},
      {id:"reaction",name:"Reaction Tap · استجابة وتناسق",dose:"2 جولات × 10–15 ثانية",mode:"reaction",steps:["اطلب من شخص أن يشير بالتبادل إلى اليمين أو اليسار، أو استخدم هدفين بصريين ثابتين.","المس الهدف الموافق بيدك بهدوء.","توقف بعد الجولة وخذ راحة."],cues:"تمرين تنسيق خفيف، وليس سباق سرعة أو رمي أشياء."},
      {id:"bandrotation",name:"Band External Rotation · دوران الكتف بالأستيك",dose:"1 مجموعة × 8–10 لكل جانب",mode:"external",steps:["ثبت المرفق بجانب الجسم مع ثنيه قرابة زاوية قائمة.","افتح الساعد للخارج ضد مقاومة خفيفة.","ارجع ببطء وبدّل الجهة."],cues:"مدى صغير ومريح؛ لا تلف الجذع لتعويض الحركة."}
    ]
  }
};

const DAY_KEYS = Object.keys(DAYS);
let selectedDay = "day1";
let selectedExercise = DAYS.day1.exercises[0];
let playing = false;
let startAt = 0;
let scene, camera, renderer, controls, avatar, shoulders = [], elbows = [], hands = [], torso, hips;
let resizeObserver;

const host = byId("powerTrainer3D");
const listHost = byId("powerExerciseList");
const detailTitle = byId("powerExerciseTitle");
const detailDose = byId("powerExerciseDose");
const detailCues = byId("powerExerciseCues");
const detailSteps = byId("powerExerciseSteps");
const daySelect = byId("powerDaySelect");

function renderExerciseList() {
  if (!listHost) return;
  listHost.replaceChildren();
  DAYS[selectedDay].exercises.forEach((exercise) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "power-exercise-card" + (exercise.id === selectedExercise.id ? " active" : "");
    button.dataset.exercise = exercise.id;
    const title = document.createElement("strong");
    title.textContent = exercise.name;
    const dose = document.createElement("small");
    dose.textContent = exercise.dose;
    button.append(title, dose);
    button.addEventListener("click", () => selectExercise(exercise));
    listHost.append(button);
  });
}

function renderExerciseDetail() {
  if (!detailTitle || !selectedExercise) return;
  detailTitle.textContent = selectedExercise.name;
  detailDose.textContent = selectedExercise.dose;
  detailCues.textContent = selectedExercise.cues;
  detailSteps.replaceChildren();
  selectedExercise.steps.forEach((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    detailSteps.append(item);
  });
  const caption = byId("power3dCaption");
  if (caption) caption.textContent = "نموذج 3D توضيحي · " + selectedExercise.name;
  playing = false;
  startAt = 0;
  renderExerciseList();
  resetPose();
}

function selectExercise(exercise) {
  selectedExercise = exercise;
  renderExerciseDetail();
}

function renderDay() {
  const day = DAYS[selectedDay];
  const title = byId("powerDayTitle");
  const focus = byId("powerDayFocus");
  if (title) title.textContent = day.title;
  if (focus) focus.textContent = day.focus;
  renderExerciseList();
  selectExercise(day.exercises[0]);
  document.querySelectorAll("[data-power-day]").forEach((button) => {
    const active = button.dataset.powerDay === selectedDay;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function selectDay(key) {
  if (!DAYS[key]) return;
  selectedDay = key;
  if (daySelect) daySelect.value = key;
  renderDay();
}

function makeMaterial(color, roughness = 0.58, metalness = 0.06) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addCapsule(parent, radius, length, material, y) {
  const geometry = new THREE.CapsuleGeometry(radius, length, 4, 10);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addJoint(parent, radius, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 12), material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildAvatar() {
  avatar = new THREE.Group();
  scene.add(avatar);
  const suit = makeMaterial("#28496c");
  const suitLight = makeMaterial("#4aa6c7");
  const skin = makeMaterial("#c99c82");
  const trim = makeMaterial("#9cecff", 0.35, 0.25);

  torso = new THREE.Group();
  torso.position.y = 1.28;
  avatar.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.47, 5, 14), suit);
  chest.position.y = 0.2;
  chest.castShadow = true;
  torso.add(chest);
  const chestLine = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.035, 0.035), trim);
  chestLine.position.set(0, 0.34, 0.2);
  torso.add(chestLine);
  addJoint(avatar, 0.145, skin).position.y = 1.98;

  hips = new THREE.Group();
  hips.position.y = 0.94;
  avatar.add(hips);
  addCapsule(hips, 0.17, 0.14, suit, -0.03);

  shoulders = [];
  elbows = [];
  hands = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 1.56, 0);
    avatar.add(shoulder);
    addJoint(shoulder, 0.09, suitLight);
    addCapsule(shoulder, 0.07, 0.24, suitLight, -0.17);

    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    shoulder.add(elbow);
    addJoint(elbow, 0.065, skin);
    addCapsule(elbow, 0.055, 0.23, skin, -0.16);
    const hand = new THREE.Group();
    hand.position.y = -0.32;
    elbow.add(hand);
    addJoint(hand, 0.075, skin);
    hands.push(hand);
    elbows.push(elbow);
    shoulders.push(shoulder);

    const leg = new THREE.Group();
    leg.position.set(side * 0.13, 0.9, 0);
    avatar.add(leg);
    addCapsule(leg, 0.085, 0.33, suit, -0.2);
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    leg.add(knee);
    addJoint(knee, 0.064, skin);
    addCapsule(knee, 0.065, 0.34, suitLight, -0.2);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.27), suit);
    foot.position.set(0, -0.42, 0.09);
    knee.add(foot);
  }
}

function buildScene() {
  if (!host || renderer) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a1226");
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.set(2.6, 2.0, 4.4);
  camera.lookAt(0, 1.0, 0);
  renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const caption = byId("power3dCaption");
  host.replaceChildren(renderer.domElement);
  if (caption) host.appendChild(caption);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.0, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 3.4;
  controls.maxDistance = 6.2;
  scene.add(new THREE.HemisphereLight(0xc8edff, 0x172039, 2));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x8c7dff, 1.1, 8);
  rimLight.position.set(-3, 2.1, -2);
  scene.add(rimLight);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 48),
    makeMaterial("#142745", 0.85, 0.03)
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.005;
  scene.add(floor);
  const grid = new THREE.GridHelper(3.2, 16, 0x4f8abc, 0x203a5d);
  grid.position.y = 0.012;
  scene.add(grid);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.018, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0x9c8bff, roughness: 0.45, metalness: 0.12 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 1.35, 0);
  band.name = "resistanceBand";
  scene.add(band);
  buildAvatar();
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();
  renderer.setAnimationLoop(animate);
}


function resetPose() {
  if (!avatar) return;
  avatar.position.set(0, 0, 0);
  avatar.rotation.set(0, 0, 0);
  if (torso) torso.rotation.set(0, 0, 0);
  shoulders.forEach((joint) => joint.rotation.set(0, 0, 0));
  elbows.forEach((joint) => joint.rotation.set(0, 0, 0));
  hands.forEach((joint) => joint.rotation.set(0, 0, 0));
}

function resize() {
  if (!renderer || !host) return;
  const width = Math.max(280, host.clientWidth || 320);
  const height = Math.max(220, host.clientHeight || 250);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function animate(time) {
  if (!renderer || document.hidden) return;
  controls.update();
  const t = playing ? (time - startAt) / 1000 : 0;
  const phase = playing ? (Math.sin(t * 2.3) + 1) / 2 : 0;
  const mode = selectedExercise?.mode || "idle";
  resetPose();
  const floorModes = ["push", "pike", "plank", "incline", "scapular", "taps"];
  if (playing && floorModes.includes(mode)) {
    // Side-on push-up pose: rotate the neutral mannequin to a horizontal body line.
    avatar.position.set(0, 0.27, 1.0);
    avatar.rotation.x = -Math.PI / 2;
    shoulders.forEach((joint) => joint.rotation.x = Math.PI / 2);
    controls.target.set(0, 0.35, 0);
  } else {
    controls.target.set(0, 1.0, 0);
  }
  if (playing) {
    if (mode === "curl") {
      elbows.forEach((joint, i) => joint.rotation.z = (i ? -1 : 1) * phase * 1.0);
    } else if (mode === "triceps") {
      shoulders.forEach((joint, i) => { joint.rotation.z = (i ? -1 : 1) * 0.85; });
      elbows.forEach((joint, i) => joint.rotation.z = (i ? 1 : -1) * (0.35 + phase * 0.5));
    } else if (mode === "row") {
      shoulders.forEach((joint, i) => { joint.rotation.y = (i ? -1 : 1) * phase * 0.55; joint.rotation.z = -0.18; });
      elbows.forEach((joint, i) => joint.rotation.z = (i ? -1 : 1) * 0.75);
    } else if (mode === "pullapart" || mode === "external") {
      shoulders.forEach((joint, i) => joint.rotation.y = (i ? -1 : 1) * phase * 0.5);
      elbows.forEach((joint, i) => joint.rotation.z = mode === "external" ? (i ? -1 : 1) * 0.35 : 0.05);
    } else if (mode === "wrist" || mode === "fingers") {
      hands.forEach((joint, i) => joint.rotation.z = (i ? -1 : 1) * Math.sin(t * 1.7) * 0.12);
    } else if (mode === "palm") {
      shoulders.forEach((joint, i) => { joint.rotation.z = (i ? -1 : 1) * 0.28; joint.rotation.y = (i ? -1 : 1) * -0.22; });
      elbows.forEach((joint, i) => joint.rotation.z = (i ? -1 : 1) * -0.75);
    } else if (mode === "scapular") {
      shoulders.forEach((joint, i) => joint.rotation.z = (i ? -1 : 1) * Math.sin(t * 1.3) * 0.08);
    } else if (mode === "taps") {
      const side = Math.floor(t * 1.5) % 2;
      shoulders[side].rotation.x = Math.PI / 2 - 0.7;
      elbows[side].rotation.x = 0.25;
    } else if (mode === "reaction") {
      const side = Math.floor(t * 1.5) % 2;
      shoulders[side].rotation.z = side ? -0.8 : 0.8;
      elbows[side].rotation.z = side ? -0.35 : 0.35;
    } else if (mode === "push" || mode === "pike" || mode === "plank" || mode === "incline") {
      elbows.forEach((joint) => joint.rotation.x = mode === "plank" ? 0 : 0.12 + phase * 0.58);
      if (mode === "pike") torso.rotation.z = 0.18;
      if (mode === "plank") torso.rotation.z = Math.sin(t * 1.2) * 0.018;
    } else if (mode === "wall") {
      torso.rotation.z = -0.12;
      elbows.forEach((joint, i) => joint.rotation.z = (i ? -1 : 1) * phase * 0.6);
    }
  }
  avatar.rotation.y = Math.sin(time / 3200) * 0.08;
  renderer.render(scene, camera);
}

function showFallback(message) {
  if (!host) return;
  const note = document.createElement("p");
  note.className = "power-3d-fallback";
  note.textContent = message;
  host.replaceChildren(note);
}

function init() {
  if (!host || !listHost || !daySelect) return;
  document.querySelectorAll("[data-power-day]").forEach((button) => {
    button.addEventListener("click", () => selectDay(button.dataset.powerDay));
  });
  daySelect.addEventListener("change", () => selectDay(daySelect.value));
  byId("powerPlayMotion")?.addEventListener("click", () => {
    if (!renderer) return;
    playing = true;
    startAt = performance.now();
    const status = byId("powerMotionStatus");
    if (status) status.textContent = "عرض الحركة ببطء · أوقفه متى شئت";
  });
  byId("powerResetMotion")?.addEventListener("click", () => {
    playing = false;
    resetPose();
    controls?.target.set(0, 1.0, 0);
    if (avatar) avatar.rotation.y = 0;
    const status = byId("powerMotionStatus");
    if (status) status.textContent = "العرض متوقف. اسحب النموذج لتدويره.";
  });
  byId("powerTrainingJump")?.addEventListener("click", () => byId("powerTrainingLab")?.scrollIntoView({behavior:"smooth",block:"start"}));
  renderDay();
  try {
    buildScene();
  } catch (error) {
    console.error("Power trainer unavailable", error);
    showFallback("تعذر تشغيل النموذج ثلاثي الأبعاد على هذا المتصفح. يمكنك استخدام شرح الخطوات المكتوب.");
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, {once:true});
} else {
  init();
}
