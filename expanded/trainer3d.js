import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/controls/OrbitControls.js";

const host = document.getElementById("threeTrainer");
if (host) {
  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0a1226");
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(2.7, 2.1, 4.6);
    camera.lookAt(0, 1.05, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.replaceChildren(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.05, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.62;

    scene.add(new THREE.HemisphereLight(0xbceaff, 0x11182d, 2.1));
    const keyLight = new THREE.DirectionalLight(0x8be5ff, 2.2);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x8c7dff, 1.3, 8);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.65, 64),
      new THREE.MeshStandardMaterial({ color: 0x162748, roughness: 0.8, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    scene.add(floor);

    const grid = new THREE.GridHelper(3.2, 16, 0x3c75a8, 0x1d3558);
    grid.position.y = 0.02;
    scene.add(grid);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 2.2, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x1e3154, roughness: 0.9 })
    );
    wall.material.transparent = true;\n    wall.material.opacity = 0.22;\n    wall.material.depthWrite = false;\n    wall.position.set(0, 1.1, 0.82);
    scene.add(wall);

    const avatar = new THREE.Group();
    scene.add(avatar);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x65cfee, roughness: 0.42, metalness: 0.18 });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0xb6f2ff, roughness: 0.32, metalness: 0.14 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x9a8cff, roughness: 0.5 });

    function sphere(parent, x, y, z, radius, material = jointMat) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 16), material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }
    function bone(parent, start, end, radius = 0.075, material = bodyMat) {
      const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
      const direction = b.clone().sub(a);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 14), material);
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      parent.add(mesh);
      sphere(parent, ...start, radius * 1.12, jointMat);
      sphere(parent, ...end, radius * 1.12, jointMat);
      return mesh;
    }

    sphere(avatar, 0, 1.83, 0, 0.16, jointMat);
    bone(avatar, [0,1.65,0],[0,1.28,0],0.12,accentMat);
    bone(avatar, [0,1.3,0],[0,0.82,0],0.18,bodyMat);
    bone(avatar, [0,0.82,0],[0,0.62,0],0.13,accentMat);

    const shoulderPivots = [];
    for (const side of [-1,1]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side*0.23,1.3,0);
      avatar.add(shoulder);
      bone(shoulder,[0,0,0],[0,-0.31,0.04],0.075,bodyMat);
      bone(shoulder,[0,-0.31,0.04],[0,-0.55,0.56],0.065,accentMat);
      sphere(shoulder,0,-0.55,0.28,0.055,jointMat);
      shoulderPivots.push(shoulder);

      bone(avatar,[side*0.11,0.62,0],[side*0.14,0.31,0.03],0.09,bodyMat);
      bone(avatar,[side*0.14,0.31,0.03],[side*0.16,0.08,0.15],0.08,accentMat);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.17,0.07,0.28),jointMat);
      foot.position.set(side*0.16,0.06,0.19);
      avatar.add(foot);
    }

    const floorRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.78,0.012,8,72),
      new THREE.MeshBasicMaterial({ color: 0x58dfff, transparent: true, opacity: 0.7 })
    );
    floorRing.rotation.x = Math.PI/2;
    floorRing.position.y = 0.03;
    scene.add(floorRing);

    let demoStart = 0;
    let playing = false;
    const label = document.createElement("div");
    label.className = "trainer-caption";
    label.textContent = "3D MOTION MODEL · اسحب لتدوير الشخصية";
    host.appendChild(label);

    function resize() {
      const width = Math.max(260, host.clientWidth);
      const height = Math.max(180, host.clientHeight);
      camera.aspect = width/height;
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    document.getElementById("playMotionDemo")?.addEventListener("click",()=>{
      demoStart = performance.now();
      playing = true;
      label.textContent = "عرض حركة المرفقين ببطء";
    });
    document.getElementById("resetMotionDemo")?.addEventListener("click",()=>{
      playing = false;
      shoulderPivots.forEach(p=>p.rotation.set(0,0,0));
      avatar.rotation.y = 0;
      label.textContent = "3D MOTION MODEL · اسحب لتدوير الشخصية";
    });

    renderer.setAnimationLoop((time)=>{
      controls.update();
      if (playing) {
        const t = (time-demoStart)/1000;
        const progress = Math.min(1,t/4.2);
        const bend = Math.sin(progress*Math.PI*2)*0.32;
        shoulderPivots.forEach((p,i)=>{p.rotation.x=bend*(i===0?1:-1);});
        if (progress>=1) {
          playing=false;
          shoulderPivots.forEach(p=>p.rotation.x=0);
          label.textContent="انتهى الشرح · يمكنك تدوير النموذج";
        }
      } else {
        avatar.rotation.y = Math.sin(time/2600)*0.08;
      }
      renderer.render(scene,camera);
    });
  } catch (error) {
    host.innerHTML = '<div class="trainer-loading">تعذر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز. جرّب متصفحًا يدعم WebGL.</div>';
    console.error("3D trainer failed", error);
  }
}
