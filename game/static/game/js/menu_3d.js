import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

// 1. Find the container we added to index.html
const container = document.getElementById('menu-3d-background');

if (container) {
    // 2. Scene Setup
    const scene = new THREE.Scene();

    // 3. Camera Setup (Identical to your actual game)
    const aspect = window.innerWidth / window.innerHeight;
    const d = 20;
    const camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 1000);
    camera.position.set(20, 20, 20);
    camera.lookAt(new THREE.Vector3(0, 8, 0)); // Look slightly further up the tower

    // 4. Renderer Setup (alpha: true is the magic that lets your CSS gradient show through!)
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    // 5. Lighting
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(10, 20, 0);
    const softLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(light);
    scene.add(softLight);

    // 6. Create a Group to hold all the blocks
    const towerGroup = new THREE.Group();
    scene.add(towerGroup);

    // 7. Your Pastel Palette
    const colors = [
        0xA0C4FF, // Soft Blue
        0xBDB2FF, // Soft Purple
        0xFFC6FF, // Soft Pink
        0xCAFFBF, // Soft Green
        0xFFD6A5, // Peach
        0xFDFFB6  // Soft Yellow
    ];

    const boxHeight = 1;
    const boxSize = 10;

    // 8. Build a tall, slightly imperfect tower
    for (let i = 0; i < 25; i++) {
        const geometry = new THREE.BoxGeometry(boxSize, boxHeight, boxSize);
        const material = new THREE.MeshToonMaterial({ color: colors[i % colors.length] });
        const mesh = new THREE.Mesh(geometry, material);
        
        mesh.position.y = i * boxHeight;
        
        // Add a tiny bit of random rotation/offset to make it look like a human built it
        mesh.rotation.y = (Math.random() - 0.5) * 0.1;
        mesh.position.x = (Math.random() - 0.5) * 0.2;
        mesh.position.z = (Math.random() - 0.5) * 0.2;

        towerGroup.add(mesh);
    }

    // Move the whole tower down so the middle is centered on screen
    towerGroup.position.y = -8;

    // 9. The Animation Loop
    function animate() {
        requestAnimationFrame(animate);
        
        // Spin the whole tower slowly
        towerGroup.rotation.y += 0.002;
        
        renderer.render(scene, camera);
    }

    animate();

    // 10. Keep it responsive if the user resizes their window
    window.addEventListener('resize', () => {
        const aspect = window.innerWidth / window.innerHeight;
        camera.left = -d * aspect;
        camera.right = d * aspect;
        camera.top = d;
        camera.bottom = -d;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}