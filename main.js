import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { ARButton } from 'https://unpkg.com/three@0.160.0/examples/jsm/webxr/ARButton.js';

let camera, scene, renderer, controller;
let parts = []; // เก็บชิ้นส่วน
let loadedModels = {};

init();
animate();

function init(){
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(70, window.innerWidth/window.innerHeight, 0.01, 20);

    renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.xr.enabled = true;
    document.body.appendChild(renderer.domElement);

    document.body.appendChild(ARButton.createButton(renderer, { requiredFeatures:['hit-test'] }));

    const light = new THREE.HemisphereLight(0xffffff, 0xbbbbff, 1);
    scene.add(light);

    const loader = new GLTFLoader();
    const modelFiles = ['pc','cpu','ram','hdd','ups'];

    modelFiles.forEach((name,i)=>{
        loader.load(`models/${name}.glb`, gltf=>{
            const obj = gltf.scene;
            obj.position.set((i-2)*0.2, -0.5, -1);
            obj.userData = {
                name: name.toUpperCase(),
                info: `${name.toUpperCase()} info: ตรวจสอบตำแหน่งและ Safety`,
                placed: false
            };
            scene.add(obj);
            parts.push(obj);
            loadedModels[name] = obj;
        });
    });

    controller = renderer.xr.getController(0);
    controller.addEventListener('select', onSelect);
    scene.add(controller);

    window.addEventListener('resize', ()=>{
        camera.aspect = window.innerWidth/window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// Event Handling แตะชิ้นส่วน + Quiz
function onSelect(event){
    const tempMatrix = new THREE.Matrix4();
    tempMatrix.identity().extractRotation(controller.matrixWorld);
    const raycaster = new THREE.Raycaster();
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    raycaster.ray.direction.set(0,0,-1).applyMatrix4(tempMatrix);

    const intersects = raycaster.intersectObjects(parts, true);
    if(intersects.length>0){
        const obj = intersects[0].object.parent;

        // Feedback สีเขียว
        obj.traverse(child=>{ if(child.material) child.material.color.set(0x00ff00); });

        // แสดงข้อความและอ่านเสียง
        const infoDiv = document.getElementById('info');
        infoDiv.innerText = obj.userData.info;

        const msg = new SpeechSynthesisUtterance(obj.userData.info);
        msg.lang = 'th-TH';
        window.speechSynthesis.speak(msg);

        // Quiz เล็ก ๆ
        setTimeout(()=>{
            const answer = confirm(`คุณวาง ${obj.userData.name} ถูกต้องหรือไม่? (OK=ถูก / Cancel=ผิด)`);
            if(answer){
                alert("ถูกต้อง! ทำดีแล้ว");
                obj.userData.placed = true;
            } else {
                alert("ลองปรับปรุงตามคำแนะนำ");
                obj.traverse(child=>{ if(child.material) child.material.color.set(0xff0000); });
            }
        }, 500);
    }
}

function animate(){
    renderer.setAnimationLoop(()=>renderer.render(scene, camera));
}
