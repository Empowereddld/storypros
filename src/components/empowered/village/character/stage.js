import { dressModel } from "./wardrobe.js";
import * as T from "three";
import { shopPose } from "./shopMoves.js";
import { makeFace } from "./face.js";
import { makeBody } from "./body.js";
export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: true,
  });
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.82, 1.82, 4.31, -0.13, 0.1, 70);
  camera.position.set(0, 0, 16);
  const hemi = new T.HemisphereLight(0xfff5ed, 0xffd4c3, 1.16);
  function sunlight(x, y, z, color, k) {
    let l = new T.DirectionalLight(color, k);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  scene.add(hemi);
  sunlight(-3, 4, 5, 0xfff7eb, 2.1);
  sunlight(-3, 3, -5, 0xffda96, 4.9);
  sunlight(4, 1, 3, 0xfff1f3, 0.58);
  sunlight(1, -2, 3, 0xffdcc0, 0.65);
  sunlight(5, 1, -5, 0xffbe8a, 3.35);
  const pivot = new T.Group();
  scene.add(pivot);
  let rig, face;
  function releaseModel() {
    if (rig) {
      pivot.remove(rig.root);
      const release = new Set();
      rig.root.traverse((o) => {
        for (const v of [o.geometry, o.material?.map, o.material])
          if (v && !v.userData.keep) release.add(v);
      });
      release.forEach((v) => v.dispose());
    }
    rig = face = undefined;
  }
  function replace(look) {
    releaseModel();
    rig = makeBody(look);
    face = makeFace(rig.head, look);
    dressModel(rig.head, rig.body, look);
    pivot.add(rig.root);
  }
  function render({
    time = 0,
    yaw = 0,
    walk = 0,
    phase = 0,
    wave = 0,
    view = "normal",
    think = 0,
    calm = 0,
    joy = 0,
    cheer = 0,
    nod = 0,
    expression,
    framing,
    shopMove,
    moveProgress,
  } = {}) {
    const move = shopPose(shopMove, moveProgress);
    if (move) {
      wave = move.wave ?? wave;
      cheer = move.cheer ?? cheer;
      walk = move.step;
      phase = move.phase ?? phase;
      yaw += move.yaw;
      joy = move.joy;
    }
    pivot.rotation.set(view === "map" ? 0.108 : 0, yaw, 0, "XYZ");
    const ratio = canvas.width / canvas.height;
    let top = 4.31,
      btm = -0.13;
    if (view === "face") {
      top = 4.3;
      btm = 2.47;
    }
    if (view === "portrait") {
      top = 4.05;
      btm = 2.64;
    }
    if (framing) [btm, top] = framing;
    if (move?.id === "Hop") top += 0.2 * move.mix;
    camera.top = top;
    camera.bottom = btm;
    camera.right = ratio * (top - btm) * 0.5;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    rig.pose({ time, walk, phase, wave, think, calm, cheer, nod, move });
    face.pose(time, expression || { think, calm, joy, cheer });
    renderer.render(scene, camera);
  }
  function size(w, h) {
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
  }
  function dispose() {
    releaseModel();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { replace, render, size, dispose };
}
