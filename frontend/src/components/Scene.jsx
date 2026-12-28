// The landing page's 3D stage: a debate block with a side on each face, glossy
// ribbons behind it and speech bubbles around it. Scrolling moves between poses.
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const BLUE = "#1f45e8";
const EMBER = "#e2561b";
const INK = "#1c1a22";
const FONT = '"Inter Tight Variable", sans-serif';

// One pose per landing section: turn of the block, place on screen, and colours
const POSES = [
  { ry: -0.55, rz: 0.06, x: 2.0, scale: 1, body: BLUE, a: "#9db4ff", b: "#d9e2ff" },
  { ry: 0.22, rz: -0.07, x: 1.3, scale: 1.08, body: BLUE, a: "#6f8dff", b: "#c4d2ff" },
  { ry: Math.PI - 0.24, rz: 0.08, x: -1.9, scale: 1.08, body: EMBER, a: "#7a3b1e", b: "#ffbf73" },
  { ry: Math.PI * 2 - 0.2, rz: 0, x: 2.0, scale: 1.02, body: INK, a: "#8b6cf0", b: "#ffb08a" },
];

function face(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1104;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = (data) => {
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, 768, 1104);
    g.fillStyle = "#fff6ee";
    g.textAlign = "left";
    draw(g, data);
    texture.needsUpdate = true;
  };
  return { texture, paint };
}

const text = (g, value, x, y, size, weight = 900) => {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillText(value, x, y);
};

const toggle = (g, y, right) => {
  g.fillStyle = "#14121a";
  g.beginPath();
  g.roundRect(60, y, 250, 118, 59);
  g.fill();
  g.fillStyle = "#fff6ee";
  g.beginPath();
  g.arc(right ? 251 : 119, y + 59, 46, 0, Math.PI * 2);
  g.fill();
};

const sideFace = (word, right, lines) => (g) => {
  text(g, "AI DEBATE JUDGE", 62, 92, 36, 700);
  text(g, "judge.", 52, 320, 220);
  toggle(g, 390, right);
  text(g, word, 54, 720, word.length > 4 ? 152 : 236);
  lines.forEach((line, i) => text(g, line, 62, 820 + i * 66, 54, 800));
  g.fillRect(62, 958, 644, 4);
  text(g, "SCORED OUT OF TEN", 62, 1030, 38, 700);
};

const scoreFace = (g, { a, b }) => {
  text(g, "THE VERDICT", 62, 100, 52, 800);
  [["FOR", a, BLUE, 160], ["AGAINST", b, EMBER, 610]].forEach(([name, score, colour, y]) => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(50, y, 668, 410, 48);
    g.fill();
    g.fillStyle = "#fff6ee";
    text(g, name, 96, y + 92, 60, 800);
    text(g, score.toFixed(1), 88, y + 340, 250);
  });
};

function bubble() {
  const s = new THREE.Shape();
  s.moveTo(-0.5, -0.25);
  s.lineTo(-0.3, -0.25);
  s.lineTo(-0.38, -0.52);
  s.lineTo(-0.02, -0.25);
  s.lineTo(0.5, -0.25);
  s.quadraticCurveTo(0.68, -0.25, 0.68, -0.07);
  s.lineTo(0.68, 0.25);
  s.quadraticCurveTo(0.68, 0.43, 0.5, 0.43);
  s.lineTo(-0.5, 0.43);
  s.quadraticCurveTo(-0.68, 0.43, -0.68, 0.25);
  s.lineTo(-0.68, -0.07);
  s.quadraticCurveTo(-0.68, -0.25, -0.5, -0.25);
  return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 });
}

export default function Scene({ section, scores }) {
  const mount = useRef(null);
  const live = useRef({ section, scores });
  const repaint = useRef(() => {});
  live.current = { section, scores };

  useEffect(() => repaint.current(), [scores.a, scores.b]);

  useEffect(() => {
    const host = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return undefined; // the page reads fine without the stage
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.NeutralToneMapping;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const lamp = new THREE.DirectionalLight(0xffffff, 1.4);
    lamp.position.set(-3, 5, 6);
    scene.add(lamp);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, 11);

    const block = new THREE.Group();
    scene.add(block);
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: BLUE, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.25 });
    block.add(new THREE.Mesh(new RoundedBoxGeometry(2.5, 3.6, 0.95, 6, 0.16), bodyMat));

    const front = face((g, data) => (data.verdict ? scoreFace(g, data) : sideFace("FOR", true, ["MAKE THE CASE.", "OWN THE FLOOR."])(g)));
    const back = face(sideFace("AGAINST", false, ["PULL IT APART.", "GIVE A REASON."]));
    [[front, 0.481, 0], [back, -0.481, Math.PI]].forEach(([f, z, ry]) => {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.31), new THREE.MeshBasicMaterial({ map: f.texture, transparent: true, toneMapped: false }));
      plane.position.z = z;
      plane.rotation.y = ry;
      block.add(plane);
    });

    // Ribbons
    const ribbons = [
      { points: [[-9, -4, -5], [-2, -1.5, -3.5], [1.5, 1, -4], [4, 3.5, -3], [9, 4.5, -5]], r: 0.55, key: "a" },
      { points: [[-8, 4.5, -6], [-3, 2, -5], [0.5, -2.5, -4.5], [5, -2, -3.5], [9, 0.5, -5]], r: 0.34, key: "b" },
      { points: [[-9, -2, -7], [-1, -3.5, -6], [3, -0.5, -6], [3.5, 3, -6.5], [8, 6, -7]], r: 0.9, key: "a" },
    ].map(({ points, r, key }) => {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      const mat = new THREE.MeshPhysicalMaterial({ color: POSES[0][key], roughness: 0.16, metalness: 0.15, clearcoat: 1 });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, r, 24), mat);
      scene.add(mesh);
      return { mesh, mat, key };
    });

    // Speech bubbles
    const bubbleGeo = bubble();
    const bubbles = [[-3.4, 2.1, -1.5, 0.55], [3.7, 1.7, -0.5, 0.42], [3.3, -2.0, 0.6, 0.36], [-0.6, -2.3, 1.2, 0.26], [0.2, 2.6, -2, 0.4]].map(([x, y, z, s], i) => {
      const mat = new THREE.MeshPhysicalMaterial({ color: POSES[0].b, roughness: 0.25, clearcoat: 1 });
      const mesh = new THREE.Mesh(bubbleGeo, mat);
      mesh.scale.setScalar(s);
      mesh.userData = { x, y, z, i };
      scene.add(mesh);
      return { mesh, mat, key: i % 2 ? "a" : "b" };
    });

    let painted = "";
    const paintFaces = () => {
      const verdict = live.current.section >= 3;
      front.paint({ verdict, ...live.current.scores });
      back.paint();
      painted = `${verdict}`;
    };
    repaint.current = paintFaces;
    paintFaces();
    document.fonts?.ready.then(paintFaces);

    let narrow = false;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      narrow = camera.aspect < 0.95;
      camera.updateProjectionMatrix();
    };
    const sizeWatch = new ResizeObserver(resize);
    sizeWatch.observe(host);
    resize();

    const pointer = { x: 0, y: 0 };
    const move = (e) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", move);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = new THREE.Color();
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const t = still ? 0 : clock.getElapsedTime();
      const k = still ? 1 : 0.065;
      const i = Math.min(live.current.section, POSES.length - 1);
      const pose = POSES[i];
      const gone = live.current.section >= POSES.length; // past the stage sections

      if (painted !== `${live.current.section >= 3}` && Math.cos(block.rotation.y) < 0.2) paintFaces();
      else if (painted !== `${live.current.section >= 3}` && still) paintFaces();

      const x = narrow ? 0 : pose.x;
      const y = gone ? 7 : (narrow ? 1.25 : 0) + Math.sin(t * 0.9) * 0.09;
      const scale = pose.scale * (narrow ? 0.6 : 1);
      block.position.x += (x - block.position.x) * k;
      block.position.y += (y - block.position.y) * k;
      block.scale.setScalar(block.scale.x + (scale - block.scale.x) * k);
      block.rotation.y += (pose.ry + pointer.x * 0.5 + Math.sin(t * 0.5) * 0.06 - block.rotation.y) * k;
      block.rotation.x += (pointer.y * 0.28 - block.rotation.x) * k;
      block.rotation.z += (pose.rz - block.rotation.z) * k;
      bodyMat.color.lerp(target.set(pose.body), k);

      ribbons.forEach(({ mesh, mat, key }, n) => {
        mat.color.lerp(target.set(pose[key]), k * 0.6);
        mesh.position.y = Math.sin(t * 0.35 + n * 2) * 0.3;
        mesh.position.x = Math.cos(t * 0.25 + n) * 0.25 - pointer.x * (n + 1) * 0.15;
        mesh.rotation.z += (i * 0.09 * (n % 2 ? -1 : 1) - mesh.rotation.z) * k * 0.5;
      });
      bubbles.forEach(({ mesh, mat, key }) => {
        const { x: bx, y: by, z: bz, i: n } = mesh.userData;
        mat.color.lerp(target.set(pose[key]), k * 0.6);
        const spread = narrow ? 0.45 : 1;
        mesh.position.set(bx * spread + pointer.x * bz * 0.3, by + Math.sin(t * 0.8 + n * 1.7) * 0.22 + (narrow ? 1 : 0) + (gone ? 8 : 0), bz);
        mesh.rotation.set(Math.sin(t * 0.5 + n) * 0.25, Math.sin(t * 0.4 + n * 2) * 0.6 + i * 0.7, Math.sin(n * 3) * 0.25);
      });
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      sizeWatch.disconnect();
      window.removeEventListener("pointermove", move);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      scene.environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mount} aria-hidden="true" className="h-full w-full" />;
}
