import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

console.log("Three.js is ready!", THREE);

// --- SCENE & CAMERA SETUP ---
const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.Fog(0x9181BA, 20, 60);
const aspect = window.innerWidth / window.innerHeight;
const d = 20;
const camera = new THREE.OrthographicCamera(-d*aspect, d*aspect, d, -d, 1, 1000);
camera.position.set(20, 20, 20); // Isometric angle
camera.lookAt(new THREE.Vector3(0, 0, 0));

const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const light = new THREE.DirectionalLight(0xffffff, 0.5);
light.position.set(0, 499, 0);
const softLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(light);
scene.add(softLight);

// --- GAME VARIABLES ---
let speed = 0.08;
let gameRunning = true;
let stack = [];
let overhangs = [];
const boxHeight = 1;

const scoreElement = document.getElementById("score");
const gameOverElement = document.getElementById("game-over");

// --- BOX GENERATOR ---
function generateBox(x, y, z, width, depth, falls) {
    const geometry = new THREE.BoxGeometry(width, boxHeight, depth);
    const colorPalette = [
        0xFF9AA2, // Soft Coral
        0xFFB7B2, // Peach Pink
        0xFFDAC1, // Pale Apricot
        0xE2F0CB, // Pastel Lime
        0xB5EAD7, // Mint Green
        0xC7CEEA, // Periwinkle Blue
        0xAFCBFF, // Soft Sky Blue
        0xFFC8DD  // Bubblegum Pink
    ];
    const colorHex = colorPalette[stack.length % colorPalette.length];
    const material = new THREE.MeshToonMaterial({color: colorHex});

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    stack.push(mesh);
}

// Generate the base and the first moving block
generateBox(0, 0, 0, 10, 10, false); // Base
generateBox(-10, 1, 0, 10, 10, false); // First moving block (starts off-screen on X)

// --- CLICK / STACKING LOGIC ---
window.addEventListener("click", () => {
    if (!gameRunning) return;

    const topLayer = stack[stack.length - 1];
    const previousLayer = stack[stack.length - 2];

    // Determine the active axis (Even blocks move on X, Odd blocks move on Z)
    const currentAxis = stack.length % 2 === 0 ? 'x' : 'z';
    const nextAxis = currentAxis === 'x' ? 'z' : 'x';

    // Calculate distance and overlap on the ACTIVE axis
    const distance = topLayer.position[currentAxis] - previousLayer.position[currentAxis];
    const currentSize = currentAxis === 'x' ? topLayer.scale.x * 10 : topLayer.scale.z * 10;
    const overlap = currentSize - Math.abs(distance);

    if (overlap > 0) {
        // 1. Update the Score
        scoreElement.innerText = stack.length - 1;

        // 2. Cut the block that just landed
        const newScale = overlap / 10;
        topLayer.scale[currentAxis] = newScale;
        topLayer.position[currentAxis] -= distance / 2;

        // 3. Calculate and drop the overhang (the piece that falls off)
        const overhangSize = currentSize - overlap;
        const offset = (overlap / 2 + overhangSize / 2) * Math.sign(distance);
        const overhangPos = topLayer.position[currentAxis] + offset;

        // Make sure we slice the block on the correct side!
        if (currentAxis === 'x') {
            addOverhang(overhangPos, topLayer.position.z, overhangSize, topLayer.scale.z * 10);
        } else {
            addOverhang(topLayer.position.x, overhangPos, topLayer.scale.x * 10, overhangSize);
        }

        // 4. Spawn the NEXT block far away on the new axis so it can slide in
        const spawnX = nextAxis === 'x' ? -10 : topLayer.position.x;
        const spawnZ = nextAxis === 'z' ? -10 : topLayer.position.z;
        generateBox(spawnX, stack.length * boxHeight, spawnZ, 10, 10, true);

        // Make sure the new block inherits the exact size of the tower!
        const newBlock = stack[stack.length - 1];
        newBlock.scale.x = topLayer.scale.x;
        newBlock.scale.z = topLayer.scale.z;

        // 5. Move camera up
        camera.position.y += boxHeight;
        light.position.y += boxHeight;

        // Make it slightly faster each time to increase difficulty!
        speed = speed > 0 ? speed + 0.002 : speed - 0.002;

    } else {
        // --- GAME OVER LOGIC ---
        console.log("GAME OVER");
        gameRunning = false;
        
        const currentScore = stack.length - 2; 
        let savedHighScore = localStorage.getItem("towerHighScore") || 0;

        if (currentScore > savedHighScore) {
            savedHighScore = currentScore;
            localStorage.setItem("towerHighScore", savedHighScore); 
        }

        document.getElementById("final-score").innerText = `Score: ${currentScore}`;
        document.getElementById("high-score").innerText = `Best: ${savedHighScore}`;
        gameOverElement.style.display = "block";
    }
});

// --- OVERHANG GENERATOR ---
function addOverhang(x, z, width, depth) {
    const y = (stack.length - 1) * boxHeight;
    const geometry = new THREE.BoxGeometry(width, boxHeight, depth);
    const material = new THREE.MeshToonMaterial({
        color: stack[stack.length - 1].material.color
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    overhangs.push(mesh);
}

// --- ANIMATION LOOP ---
function animate() {
    requestAnimationFrame(animate);

    if (gameRunning) {
        const topLayer = stack[stack.length - 1];
        const currentAxis = stack.length % 2 === 0 ? 'x' : 'z'; // Check which way to slide

        topLayer.position[currentAxis] += speed;

        // Bounce back if it goes too far
        if (topLayer.position[currentAxis] > 10 || topLayer.position[currentAxis] < -10) {
            speed = -speed;
        }
    }

    // Make the sliced pieces fall down
    overhangs.forEach((element) => {
        element.position.y -= 0.3; // Fall down
        // Adding a tiny bit of rotation makes the falling blocks look awesome!
        element.rotation.x += 0.02; 
        element.rotation.z += 0.02;

        if (element.position.y < -10) {
            scene.remove(element);
        }
    });

    renderer.render(scene, camera);
}

// Button listeners
document.getElementById("play-again-btn").addEventListener("click", () => {
    location.reload();
});

animate();