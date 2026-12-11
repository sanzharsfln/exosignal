import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { position } from './orbit-math.mjs?v=3';

const vertex = `
varying vec3 spherePosition;
varying vec3 viewNormal;
void main(){
  spherePosition = position;
  viewNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;

const fragment = `
uniform float time;
varying vec3 spherePosition;
varying vec3 viewNormal;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
                 mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
                 mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
  vec3 p=normalize(spherePosition);
  vec3 drift=vec3(0.,time*.025,time*.007);
  vec3 warp=vec3(noise(p*7.+drift),noise(p*8.+17.),noise(p*9.+30.));
  float cloud=noise(13.*p+3.*warp+drift);
  float cells=noise(50.*p+5.*warp-drift);
  float grain=noise(129.*p+warp);
  float heat=.53*cloud+.35*cells+.12*grain;
  vec3 color=mix(vec3(.42,.055,.015),vec3(1.,.77,.40),smoothstep(.15,.8,heat));
  vec3 bright=vec3(1.,.92,.73);
  color=mix(color,bright,smoothstep(.50,.84,heat)*.52);
  float limb=pow(max(0.,viewNormal.z),.44);
  color=mix(vec3(.56,.15,.03),color, .19+.81*limb);
  gl_FragColor=vec4(color,1.);
}`;

export function createScene(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const telescope = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 50);
  const free = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  telescope.position.z = 14;
  free.position.set(6.5, 5.2, 10);
  const controls = new OrbitControls(free, renderer.domElement);
  controls.enablePan = false;
  controls.minDistance = 7;
  controls.maxDistance = 24;
  controls.enabled = false;
  renderer.domElement.style.touchAction = 'pan-y';
  controls.update();

  const uniforms = { time: { value: 0 } };
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment }));
  scene.add(star);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 uvGlow; void main(){uvGlow=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 uvGlow; void main(){
        vec2 p=uvGlow-.5; float d=length(p)*4.5;
        float a=.45*exp(-max(0.,d-1.)*9.)+.11*exp(-max(0.,d-1.)*2.5);
        float rays=.88+.12*sin(29.*atan(p.y,p.x)+2.*d);
        gl_FragColor=vec4(1.,.37,.10,a*rays*(1.-smoothstep(1.8,2.2,d)));
      }`,
    }));
  scene.add(glow);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28),
    new THREE.MeshStandardMaterial({ color: 0x524641, roughness: .85 }));
  scene.add(planet, new THREE.AmbientLight(0xaab8e0, .13), new THREE.PointLight(0xffba72, 38));
  const rimLight = new THREE.DirectionalLight(0xa69182, .65);
  rimLight.position.set(-4, 3, -1);
  scene.add(rimLight);

  const orbitPoints = new Float32Array(192 * 3);
  const orbitGeometry = new THREE.BufferGeometry();
  orbitGeometry.setAttribute('position', new THREE.BufferAttribute(orbitPoints, 3));
  const orbitLine = new THREE.LineLoop(orbitGeometry, new THREE.LineBasicMaterial({
    color: 0xc7ae8a, transparent: true, opacity: .28,
  }));
  orbitLine.frustumCulled = false;
  scene.add(orbitLine);

  let isFree = false, lastTilt = NaN;
  let data = { phase: .425, inclination: 90, radius: .16, time: 0 };
  // Compress only the space beyond the stellar disk in the telescope view.
  // The orbital view and measured overlap use the original coordinates.
  function telescopeX(x) {
    const distance = Math.abs(x);
    if (distance <= 1.25) return x;
    return Math.sign(x) * (1.25 + .27 * (1 - Math.exp(-(distance - 1.25) / .47)));
  }

  function render(next = data) {
    data = next;
    const { phase, inclination, radius, time } = data;
    const xyz = position(phase, inclination);
    planet.position.set(isFree ? xyz.x : telescopeX(xyz.x), xyz.y, xyz.z);
    planet.scale.setScalar(radius);
    uniforms.time.value = time;
    star.rotation.y = .3 + time * .013;
    orbitLine.visible = isFree;
    if (inclination !== lastTilt) {
      for (let i = 0; i < 192; i++) {
        const point = position(i / 192, inclination);
        orbitPoints.set([point.x, point.y, point.z], i * 3);
      }
      orbitGeometry.attributes.position.needsUpdate = true;
      lastTilt = inclination;
    }
    const camera = isFree ? free : telescope;
    glow.quaternion.copy(camera.quaternion);
    glow.position.copy(camera.position).normalize().multiplyScalar(-1.03);
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max(2.05, 2.35 / aspect);
    telescope.left = -halfHeight * aspect;
    telescope.right = halfHeight * aspect;
    telescope.top = halfHeight;
    telescope.bottom = -halfHeight;
    telescope.updateProjectionMatrix();
    free.aspect = aspect;
    free.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(resize).observe(host);
  controls.addEventListener('change', () => render());
  resize();
  return {
    render,
    view(mode) {
      isFree = mode === 'orbit';
      controls.enabled = isFree;
      renderer.domElement.style.touchAction = isFree ? 'none' : 'pan-y';
      render();
    },
  };
}

