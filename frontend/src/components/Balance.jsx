import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const SHEET = 0.075;

// A canvas texture for the top sheet of a stack: side name and score
function label() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = (name, score, ink, paper) => {
    const g = canvas.getContext("2d");
    g.fillStyle = paper;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = ink;
    g.textAlign = "center";
    g.font = '700 58px "Schibsted Grotesk Variable", sans-serif';
    g.fillText(name, 256, 130);
    g.font = '800 200px "Schibsted Grotesk Variable", sans-serif';
    g.fillText(score.toFixed(1), 256, 360);
    texture.needsUpdate = true;
  };
  return { texture, draw };
}

const css = (name) => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(" ").join(",")})`;

// A debate balance: the stronger side has the taller, heavier stack. Drag to turn it.
export default function Balance({ a, b }) {
  const mount = useRef(null);
  const scores = useRef({ a, b });
  const redraw = useRef(() => {});
  const [failed, setFailed] = useState(false);
  scores.current = { a, b };

  useEffect(() => redraw.current(), [a, b]);

  useEffect(() => {
    const host = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    const world = new THREE.Group();
    scene.add(world);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 1.7));
    const lamp = new THREE.DirectionalLight(0xffffff, 1.6);
    lamp.position.set(3, 7, 5);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    scene.add(lamp);

    const material = () => new THREE.MeshStandardMaterial({ roughness: 0.75 });
    const mesh = (geometry, mat, parent) => {
      const m = new THREE.Mesh(geometry, mat);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const wood = material();
    const wedge = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 3), wood, world);
    wedge.rotation.x = -Math.PI / 2; // triangular prism, point up
    wedge.position.y = -0.58;

    const floor = mesh(new THREE.PlaneGeometry(14, 10), new THREE.ShadowMaterial({ opacity: 0.22 }), world);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.96;
    floor.castShadow = false;

    const beam = new THREE.Group();
    beam.position.y = 0.25;
    world.add(beam);
    mesh(new THREE.BoxGeometry(5.4, 0.14, 1.5), wood, beam);

    const stacks = ["a", "b"].map((key, i) => {
      const group = new THREE.Group();
      group.position.set(i ? 1.85 : -1.85, 0.07, 0);
      beam.add(group);
      const cover = material();
      const paper = material();
      mesh(new THREE.BoxGeometry(1.5, 0.09, 1.35), cover, group).position.y = 0.045;
      const sheets = Array.from({ length: 10 }, (_, n) => {
        const s = mesh(new THREE.BoxGeometry(1.4, SHEET * 0.8, 1.25), paper, group);
        s.position.y = 0.09 + SHEET * (n + 0.5);
        s.rotation.y = Math.sin(n * 7 + i * 3) * 0.05; // hand-stacked, not machine-aligned
        return s;
      });
      const text = label();
      const top = mesh(new THREE.PlaneGeometry(1.3, 1.2), new THREE.MeshBasicMaterial({ map: text.texture, toneMapped: false }), group);
      top.rotation.x = -Math.PI / 2;
      top.castShadow = false;
      return { key, cover, paper, sheets, top, text, height: 0 };
    });

    const paint = () => {
      wood.color.set(css("--soft"));
      // The pads are physical objects, so they keep their paper colours in both themes
      const pad = "#fdee8c";
      stacks.forEach((s, i) => {
        const ink = i ? "#c22a1f" : "#1d3fc4";
        s.cover.color.set(ink);
        s.paper.color.set(pad);
        s.text.draw(i ? "Opposition" : "Proposition", scores.current[s.key], ink, pad);
      });
    };
    redraw.current = paint;
    paint();
    document.fonts?.ready.then(paint);
    const themeWatch = new MutationObserver(paint);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // Pull back on narrow screens so both stacks stay in frame
      const d = Math.max(7.8, 12 / camera.aspect);
      camera.position.set(0, d * 0.52, d * 0.86);
      camera.lookAt(0, 0.1, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera); // resizing clears the canvas, even while paused
    };
    let turn = -0.25;
    let dragX = null;
    const down = (e) => { dragX = e.clientX; host.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (dragX === null) return;
      turn = THREE.MathUtils.clamp(turn + (e.clientX - dragX) * 0.008, -1.2, 1.2);
      dragX = e.clientX;
    };
    const up = () => { dragX = null; };
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = () => {
      const ease = still ? 1 : 0.08;
      const { a: sa, b: sb } = scores.current;
      // Positive tilt lowers the left (proposition) end
      const tilt = THREE.MathUtils.clamp((sa - sb) * 0.035, -0.19, 0.19);
      beam.rotation.z += (tilt - beam.rotation.z) * ease;
      stacks.forEach((s) => {
        s.height += (scores.current[s.key] - s.height) * ease;
        const count = Math.max(1, Math.round(s.height));
        s.sheets.forEach((sheet, n) => { sheet.visible = n < count; });
        s.top.position.y = 0.09 + SHEET * count + 0.002;
      });
      world.rotation.y += (turn - world.rotation.y) * ease;
      renderer.render(scene, camera);
    };

    const sizeWatch = new ResizeObserver(resize);
    sizeWatch.observe(host);
    resize();

    // Only animate while on screen. Entries arrive in order, so the last one is current.
    const visible = new IntersectionObserver((entries) =>
      renderer.setAnimationLoop(entries[entries.length - 1].isIntersecting ? frame : null)
    );
    visible.observe(host);

    return () => {
      renderer.setAnimationLoop(null);
      visible.disconnect();
      sizeWatch.disconnect();
      themeWatch.disconnect();
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (failed) return <p className="py-10 text-center text-soft">Your browser can't show the 3D balance. Scores are listed below.</p>;

  return (
    <div
      ref={mount}
      role="img"
      aria-label={`Balance: proposition ${a}, opposition ${b}`}
      className="h-[19rem] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[26rem]"
    />
  );
}
