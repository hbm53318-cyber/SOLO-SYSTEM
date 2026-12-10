import { FilesetResolver, PoseLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/vision_bundle.mjs";

const $ = (id) => document.getElementById(id);
const dialog = $("examCameraDialog");
const video = $("examCameraVideo");
const canvas = $("examCameraOverlay");
const context = canvas.getContext("2d");

let stream = null;
let landmarker = null;
let animationId = 0;
let lastVideoTime = -1;
let count = 0;
let targetCount = 6;
let stage = "waiting";
let onComplete = null;
let completed = false;
let loading = false;

function setStatus(message) {
  const status = $("cameraStatus");
  if (status) status.textContent = message;
}

function angleAtJoint(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag1 = Math.hypot(v1.x, v1.y);
  const mag2 = Math.hypot(v2.x, v2.y);
  if (!mag1 || !mag2) return null;
  const cosine = Math.min(1, Math.max(-1, dot / (mag1 * mag2)));
  return Math.acos(cosine) * 180 / Math.PI;
}

function visible(point) {
  return point && (point.visibility === undefined || point.visibility > 0.55);
}

function chooseArm(landmarks) {
  const sides = [
    { shoulder: 11, elbow: 13, wrist: 15 },
    { shoulder: 12, elbow: 14, wrist: 16 }
  ];
  return sides
    .map(side => ({ ...side, score: [landmarks[side.shoulder], landmarks[side.elbow], landmarks[side.wrist]]
      .reduce((sum, p) => sum + (p?.visibility ?? 0), 0) }))
    .sort((a, b) => b.score - a.score)[0];
}

function drawPose(landmarks) {
  const width = canvas.width = video.videoWidth || 640;
  const height = canvas.height = video.videoHeight || 480;
  context.clearRect(0, 0, width, height);
  const links = [[11,13],[13,15],[12,14],[14,16],[11,12],[11,23],[12,24],[23,24]];
  context.lineWidth = Math.max(3, width * 0.004);
  context.strokeStyle = "rgba(105,230,255,.92)";
  for (const [a,b] of links) {
    if (!visible(landmarks[a]) || !visible(landmarks[b])) continue;
    context.beginPath();
    context.moveTo(landmarks[a].x * width, landmarks[a].y * height);
    context.lineTo(landmarks[b].x * width, landmarks[b].y * height);
    context.stroke();
  }
  context.fillStyle = "#a8f4ff";
  for (const point of landmarks) {
    if (!visible(point)) continue;
    context.beginPath();
    context.arc(point.x * width, point.y * height, Math.max(3,width*0.006), 0, Math.PI*2);
    context.fill();
  }
}

function stopTracks() {
  if (animationId) cancelAnimationFrame(animationId);
  animationId = 0;
  if (stream) stream.getTracks().forEach(track => track.stop());
  stream = null;
  if (video) video.srcObject = null;
  if (landmarker) {
    try { landmarker.close(); } catch {}
  }
  landmarker = null;
  if (context && canvas) context.clearRect(0, 0, canvas.width, canvas.height);
  lastVideoTime = -1;
  stage = "waiting";
  loading = false;
}

function updateCount() {
  $("cameraRepCount").textContent = count + " / " + targetCount;
}

function processFrame() {
  if (!stream || !landmarker || video.readyState < 2) {
    animationId = requestAnimationFrame(processFrame);
    return;
  }
  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    try {
      const result = landmarker.detectForVideo(video, performance.now());
      const landmarks = result.landmarks?.[0];
      if (!landmarks) {
        setStatus("ابتعد قليلًا حتى يظهر الذراع كاملًا");
      } else {
        drawPose(landmarks);
        const arm = chooseArm(landmarks);
        const shoulder = landmarks[arm.shoulder], elbow = landmarks[arm.elbow], wrist = landmarks[arm.wrist];
        if ([shoulder,elbow,wrist].every(visible)) {
          const angle = angleAtJoint(shoulder,elbow,wrist);
          if (angle !== null) {
            if (stage === "waiting" && angle > 145) {
              stage = "ready";
              setStatus("تم رصد وضع البداية");
            } else if (stage === "ready" && angle < 105) {
              stage = "down";
              setStatus("حركة جيدة، ارجع بهدوء لوضع البداية");
            } else if (stage === "down" && angle > 150) {
              count = Math.min(targetCount, count + 1);
              updateCount();
              stage = "ready";
              setStatus(count >= targetCount ? "اكتملت المهمة" : "تم احتساب تكرار");
              if (count >= targetCount && !completed) {
                completed = true;
                const finish = onComplete;
                stopTracks();
                setTimeout(async () => {
                  try {
                    if (typeof finish === "function") await finish(count);
                    if (dialog.open) dialog.close();
                  } catch (error) {
                    setStatus("تعذر تسجيل المهمة. أغلق النافذة وحاول مرة أخرى.");
                    completed = false;
                    if (!dialog.open) dialog.showModal();
                    throw error;
                  }
                }, 250);
                return;
              }
            }
          }
        } else {
          setStatus("أظهر الكتف والمرفق والرسغ في إطار الكاميرا");
        }
      }
    } catch (error) {
      setStatus("حدث خطأ أثناء تحليل الحركة. أوقف الكاميرا وحاول مرة أخرى.");
      console.error("Pose processing error", error);
    }
  }
  animationId = requestAnimationFrame(processFrame);
}

async function createLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm"
  );
  const modelAssetPath = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
  try {
    return await PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: "GPU" },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.6,
      minPosePresenceConfidence: 0.6,
      minTrackingConfidence: 0.6
    });
  } catch {
    return await PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: "CPU" },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.6,
      minPosePresenceConfidence: 0.6,
      minTrackingConfidence: 0.6
    });
  }
}

async function start(options = {}) {
  if (loading || stream) throw new Error("الكاميرا تعمل بالفعل.");
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("المتصفح لا يدعم الكاميرا. افتح التطبيق من متصفح حديث وباتصال آمن.");
  }
  targetCount = Math.min(8, Math.max(1, Number(options.target) || 6));
  count = 0;
  stage = "waiting";
  completed = false;
  onComplete = options.onComplete;
  updateCount();
  setStatus("اطلب إذن الكاميرا عند ظهور النافذة");
  dialog.showModal();
  loading = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }
    });
    video.srcObject = stream;
    await video.play();
    setStatus("جاري تحميل نموذج تقدير الحركة على الجهاز…");
    landmarker = await createLandmarker();
    loading = false;
    setStatus("قف بجانب الحائط وأظهر الذراع كاملًا");
    animationId = requestAnimationFrame(processFrame);
  } catch (error) {
    stopTracks();
    if (dialog.open) dialog.close();
    throw new Error(error?.name === "NotAllowedError"
      ? "لم يتم منح إذن الكاميرا. اسمح بالكاميرا من إعدادات المتصفح للمشاركة في المهمة."
      : "تعذر تشغيل الكاميرا أو تحميل نموذج الحركة. تأكد من الاتصال ثم حاول مرة أخرى.");
  }
}

function stop() {
  stopTracks();
  if (dialog.open) dialog.close();
}

$("stopExamCamera")?.addEventListener("click", stop);
$("closeExamCamera")?.addEventListener("click", stop);
dialog?.addEventListener("cancel", stopTracks);
dialog?.addEventListener("close", stopTracks);

window.SoloExamCamera = { start, stop };
