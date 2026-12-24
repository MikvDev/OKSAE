"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Gerador pseudoaleatório determinístico, para a copa ficar igual a cada carregamento. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Árvore low-poly animada, usada como fundo do hero.
 * Balança devagar, só anima enquanto está visível e respeita prefers-reduced-motion.
 */
export default function HeroTree({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 1.6, 13.5);
    camera.lookAt(0, 1.7, 0);

    scene.add(new THREE.HemisphereLight(0xf4efe6, 0x5f6a3c, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(3, 6, 5);
    scene.add(sun);

    // Materiais em tons da marca (verde-floresta, oliva, sálvia, tronco).
    const leafMats = [0xe2a23c, 0xc7842a, 0xf2c45e, 0xb36d2a].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.75 })
    );
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5e3f4f, flatShading: true, roughness: 0.9 });
    const groundMat = new THREE.MeshStandardMaterial({ color: 0xc99a4a, flatShading: true, roughness: 1 });

    const tree = new THREE.Group();
    tree.scale.setScalar(1.0);
    tree.position.set(0, -0.1, 0);
    scene.add(tree);

    // Chão
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.12, 9), groundMat);
    ground.position.y = -0.06;
    tree.add(ground);

    // Tronco curvo
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.1, 0.8, 0.05),
      new THREE.Vector3(-0.12, 1.6, -0.04),
      new THREE.Vector3(0.08, 2.2, 0),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.17, 6, false), woodMat);
    tree.add(trunk);

    // Galhos principais
    const branchDefs: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(0.08, 1.6, 0), new THREE.Vector3(-0.9, 2.5, 0.2), new THREE.Vector3(-1.5, 2.9, 0.1)],
      [new THREE.Vector3(0.08, 1.9, 0), new THREE.Vector3(0.9, 2.7, -0.1), new THREE.Vector3(1.5, 3.0, -0.2)],
      [new THREE.Vector3(0.04, 2.0, 0), new THREE.Vector3(0.2, 3.0, 0.2), new THREE.Vector3(0.1, 3.4, 0.1)],
      [new THREE.Vector3(0.0, 1.8, 0), new THREE.Vector3(-0.4, 2.6, -0.5), new THREE.Vector3(-0.6, 3.1, -0.9)],
    ];
    for (const [a, b, c] of branchDefs) {
      const curve = new THREE.CatmullRomCurve3([a, b, c]);
      tree.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.07, 5, false), woodMat));
    }

    // Copa: agrupamentos de folhas facetadas, posicionados em um domo.
    const canopy = new THREE.Group();
    canopy.position.set(0, 2.9, 0);
    tree.add(canopy);

    const rand = seeded(42);
    const clusters: { mesh: THREE.Mesh; base: number; phase: number }[] = [];
    const geo = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 64; i++) {
      const theta = rand() * Math.PI * 2;
      const r = Math.sqrt(rand());
      const x = Math.cos(theta) * r * 2.1;
      const z = Math.sin(theta) * r * 1.1;
      const y = (rand() - 0.3) * 0.9 + Math.sqrt(Math.max(0, 1 - r * r)) * 0.4;
      const size = 0.55 + rand() * 0.4;
      const mesh = new THREE.Mesh(geo, leafMats[Math.floor(rand() * leafMats.length)]);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(size);
      mesh.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      canopy.add(mesh);
      clusters.push({ mesh, base: y, phase: rand() * Math.PI * 2 });
    }

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const start = performance.now();
    const render = () => {
      const t = (performance.now() - start) / 1000;
      if (!reduce) {
        tree.rotation.y = Math.sin(t * 0.18) * 0.22;
        canopy.rotation.z = Math.sin(t * 0.6) * 0.02;
        for (const c of clusters) {
          c.mesh.position.y = c.base + Math.sin(t * 0.9 + c.phase) * 0.03;
          c.mesh.rotation.y += 0.0015;
        }
      }
      renderer.render(scene, camera);
    };
    render();

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      render();
    };

    const io = new IntersectionObserver(([entry]) => {
      if (reduce) return;
      if (entry.isIntersecting) {
        if (!raf) loop();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
      leafMats.forEach((m) => m.dispose());
      woodMat.dispose();
      groundMat.dispose();
      geo.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
