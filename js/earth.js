// =======================================================
// STABILIZER 3D EARTH (Offline Three.js Version)
// Author: Nathaniel Chukwuma John (STABILIZER Founder)
// Description: Offline interactive 3D globe with golden country highlights
// =======================================================

let scene, camera, renderer, controls;
let earthMesh, starMesh;
let rotating = true; // toggle rotation
let countryMeshes = [];

init();
animate();

// =======================================================
// INIT SCENE, CAMERA, RENDERER
// =======================================================
function init() {
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    2000
  );
  camera.position.set(0, 0, 6);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000);
  document.getElementById('container').appendChild(renderer.domElement);

  // lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const sunlight = new THREE.DirectionalLight(0xffffff, 1);
  sunlight.position.set(5, 3, 5);
  scene.add(sunlight);

  // textures
  const loader = new THREE.TextureLoader();
  const dayTexture = loader.load("textures/earth_daymap.jpg");
  const bumpTexture = loader.load("textures/earth_bump.jpg");
  const specularTexture = loader.load("textures/earth_specular.jpg");

  // Earth
  const earthMaterial = new THREE.MeshPhongMaterial({
    map: dayTexture,
    bumpMap: bumpTexture,
    bumpScale: 0.05,
    specularMap: specularTexture,
    specular: new THREE.Color("grey")
  });

  const earthGeometry = new THREE.SphereGeometry(2, 64, 64);
  earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
  scene.add(earthMesh);

  // stars background
  const starTexture = loader.load("textures/stars_bg.jpg");
  const starGeometry = new THREE.SphereGeometry(90, 64, 64);
  const starMaterial = new THREE.MeshBasicMaterial({
    map: starTexture,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.8
  });
  starMesh = new THREE.Mesh(starGeometry, starMaterial);
  scene.add(starMesh);

  // controls
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 2.8;
  controls.maxDistance = 10;

  // resize handler
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // double-click toggle rotation
  window.addEventListener("dblclick", () => { rotating = !rotating; });
}

// =======================================================
// ANIMATION LOOP
// =======================================================
function animate() {
  requestAnimationFrame(animate);

  if (rotating) {
    earthMesh.rotation.y += 0.001; // slightly faster for demo
  }

  // twinkling stars
  starMesh.material.opacity = 0.75 + 0.05 * Math.sin(Date.now() * 0.0015);

  controls.update();
  renderer.render(scene, camera);
}

// =======================================================
// HIGHLIGHT COUNTRY
// =======================================================
function highlightCountry(countryCode) {
  // remove previous highlights
  countryMeshes.forEach(mesh => scene.remove(mesh));
  countryMeshes = [];

  fetch("countries_polygons.json")
    .then(res => res.json())
    .then(data => {
      const feature = data.features.find(f => f.properties.ISO_A2 === countryCode);
      if (!feature) {
        console.warn("Country not found:", countryCode);
        return;
      }

      feature.geometry.coordinates.forEach(polygon => {
        const shape3D = create3DShape(polygon);
        if (!shape3D) return;

        const material = new THREE.MeshBasicMaterial({
          color: 0xffd700,
          side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(shape3D, material);
        scene.add(mesh);
        countryMeshes.push(mesh);
      });

      // update UI label
      document.getElementById('countryName').innerText = countryCode.toUpperCase();
    })
    .catch(err => console.error(err));
}

// =======================================================
// CREATE 3D GEOMETRY ON SPHERE FROM POLYGON
// =======================================================
function create3DShape(polygon) {
  if (!polygon.length) return null;

  const geometry = new THREE.BufferGeometry();
  const vertices = [];

  polygon[0].forEach(([lon, lat]) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const x = Math.sin(phi) * Math.cos(theta) * 2.02; // slightly above sphere
    const y = Math.cos(phi) * 2.02;
    const z = Math.sin(phi) * Math.sin(theta) * 2.02;

    vertices.push(x, y, z);
  });

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

  // simple triangulation (for convex polygons)
  geometry.setIndex(triangulate(vertices.length / 3));
  geometry.computeVertexNormals();

  return geometry;
}

// =======================================================
// SIMPLE TRIANGULATION FOR CONVEX POLYGONS
// =======================================================
function triangulate(n) {
  const indices = [];
  for (let i = 1; i < n - 1; i++) {
    indices.push(0, i, i + 1);
  }
  return indices;
}

// =======================================================
// RESET HIGHLIGHT
// =======================================================
function clearCountryHighlight() {
  countryMeshes.forEach(mesh => scene.remove(mesh));
  countryMeshes = [];
  document.getElementById('countryName').innerText = "—";
}

// =======================================================
// AUTO-HIGHLIGHT USER COUNTRY (if set)
// =======================================================
window.addEventListener('load', () => {
  if (window.currentUserCountry) highlightCountry(window.currentUserCountry);
});
