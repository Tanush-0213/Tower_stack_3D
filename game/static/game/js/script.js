import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

// --- SCENE & CAMERA SETUP ---
const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.Fog(0x9181BA, 20, 60);

const aspect = window.innerWidth / window.innerHeight;
const d = 20;
const camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 1000);
camera.position.set(20, 20, 20);
camera.lookAt(new THREE.Vector3(0, 0, 0));

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const light = new THREE.DirectionalLight(0xffffff, 0.5);
light.position.set(0, 499, 0);
const softLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(light);
scene.add(softLight);

// --- GAME VARIABLES ---
let speed = 0.10;
let gameRunning = true;
let stack = [];
let overhangs = [];
const boxHeight = 1;

// 4-direction cycle
const directions = ['x+', 'z+', 'x-', 'z-'];

const scoreElement = document.getElementById("score");
const gameOverElement = document.getElementById("game-over");

// --- BOX GENERATOR ---
function generateBox(x, y, z, width, depth) {
    const geometry = new THREE.BoxGeometry(width, boxHeight, depth);

    const colors = [
        0xA0C4FF, // Soft Blue
        0xBDB2FF, // Soft Purple
        0xFFC6FF, // Soft Pink
        0xCAFFBF, // Soft Green
        0xFFD6A5, // Peach
        0xFDFFB6  // Soft Yellow
    ];

    const material = new THREE.MeshToonMaterial({
        color: colors[stack.length % colors.length]
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);

    scene.add(mesh);
    stack.push(mesh);
}

// --- INITIAL BLOCKS ---
generateBox(0, 0, 0, 10, 10);   // base
generateBox(0, 1, -10, 10, 10); // Spawns on Z to match the 'z+' direction!

// --- CLICK LOGIC ---
window.addEventListener("click", () => {
    if (!gameRunning) return;

    const topLayer = stack[stack.length - 1];
    const previousLayer = stack[stack.length - 2];

    const direction = directions[(stack.length - 1) % directions.length];
    const axis = direction[0];

    const nextDirection = directions[(stack.length) % directions.length];
    const nextAxis = nextDirection[0];
    const nextSign = nextDirection[1] === '+' ? 1 : -1;

    const distance = topLayer.position[axis] - previousLayer.position[axis];
    const size = axis === 'x' ? topLayer.scale.x * 10 : topLayer.scale.z * 10;

    const overlap = size - Math.abs(distance);

    if (overlap > 0) {
        // score
        scoreElement.innerText = stack.length - 1;

        // cut block
        const newScale = overlap / 10;
        topLayer.scale[axis] = newScale;
        topLayer.position[axis] -= distance / 2;

        // overhang
        const overhangSize = size - overlap;
        const offset = (overlap / 2 + overhangSize / 2) * Math.sign(distance);
        const overhangPos = topLayer.position[axis] + offset;

        if (axis === 'x') {
            addOverhang(
                overhangPos,
                topLayer.position.z,
                overhangSize,
                topLayer.scale.z * 10
            );
        } else {
            addOverhang(
                topLayer.position.x,
                overhangPos,
                topLayer.scale.x * 10,
                overhangSize
            );
        }

        // Spawn next block (opposite of the direction it will travel!)
        const limit = 15; // Gives the block room to swing!
        const spawnX = nextAxis === 'x' ? -limit * nextSign : topLayer.position.x;
        const spawnZ = nextAxis === 'z' ? -limit * nextSign : topLayer.position.z;

        generateBox(spawnX, stack.length * boxHeight, spawnZ, 10, 10);

        const newBlock = stack[stack.length - 1];
        newBlock.scale.x = topLayer.scale.x;
        newBlock.scale.z = topLayer.scale.z;

        // camera move
        camera.position.y += boxHeight;
        light.position.y += boxHeight;

        // increase difficulty
        speed += 0.002;

    } else {
        // --- GAME OVER LOGIC ---
        console.log("GAME OVER");
        gameRunning = false;
        
        const currentScore = stack.length - 2; 
        
        // 1. Get the hidden player data div we set up in Django
        const playerDataDiv = document.getElementById("player-data");
        const isLoggedIn = playerDataDiv ? playerDataDiv.getAttribute("data-logged-in") === "true" : false;
        
        let savedHighScore = 0;

        // 2. Get the correct baseline High Score
        if (isLoggedIn) {
            // 👤 LOGGED IN: Get the true high score from the Django database
            savedHighScore = parseInt(playerDataDiv.getAttribute("data-highscore")) || 0;
        } else {
            // 👻 GUEST: Fall back to local browser memory
            savedHighScore = parseInt(localStorage.getItem("towerHighScore")) || 0;
        }

        // 3. Check if we beat the high score
        if (currentScore > savedHighScore) {
            savedHighScore = currentScore;
            
            // Update the HTML element so it remembers if they hit "Play Again" without refreshing
            if (isLoggedIn && playerDataDiv) {
                playerDataDiv.setAttribute("data-highscore", savedHighScore);
            } else {
                localStorage.setItem("towerHighScore", savedHighScore); 
            }
        }

        // 4. Update the UI
        document.getElementById("final-score").innerText = `Score: ${currentScore}`;
        document.getElementById("high-score").innerText = `Best: ${savedHighScore}`;
        gameOverElement.style.display = "block";

        // --- OUR FLUTTER BRIDGE (This sends the score to the database!) ---
        if (window.ScoreChannel) {
            window.ScoreChannel.postMessage(currentScore.toString());
        }
    }
});

// --- OVERHANG ---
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

// --- ANIMATION ---
function animate() {
    requestAnimationFrame(animate);

    if (gameRunning) {
        const topLayer = stack[stack.length - 1];

        const direction = directions[(stack.length - 1) % directions.length];
        const axis = direction[0];

        // 1. Initialize the movement direction if it hasn't been set yet
        if (topLayer.userData.movingSign === undefined) {
            topLayer.userData.movingSign = direction[1] === '+' ? 1 : -1;
        }

        // 2. Move the block
        topLayer.position[axis] += speed * topLayer.userData.movingSign;

        // 3. BOUNCE LOGIC (The invisible walls!)
        const wallLimit = 15; // Matches the spawn limit above
        if (topLayer.position[axis] >= wallLimit) {
            topLayer.userData.movingSign = -1; // Hit positive wall, bounce back
        } else if (topLayer.position[axis] <= -wallLimit) {
            topLayer.userData.movingSign = 1;  // Hit negative wall, bounce forward
        }
    }

    // falling pieces
    overhangs.forEach((el) => {
        el.position.y -= 0.3;
        el.rotation.x += 0.02;
        el.rotation.z += 0.02;

        if (el.position.y < -10) {
            scene.remove(el);
        }
    });

    renderer.render(scene, camera);
}

// restart
document.getElementById("play-again-btn").addEventListener("click", () => {
    location.reload();
});

animate();