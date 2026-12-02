import { useLayoutEffect } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Turns the many small plain-coloured meshes under a group into one mesh with vertex colours: one draw instead of
// dozens. Anything with a picture, see-through, or marked userData.keep (and what is inside it) stays as it is.
export const useBake = (ref) => {
  useLayoutEffect(() => {
    const root = ref.current;
    root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const m = new THREE.Matrix4();
    const list = [];
    const hidden = [];
    const walk = (o) => {
      if (o !== root && o.userData.keep) return;
      if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.map && !o.material.transparent) {
        const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
        const n = g.attributes.position.count;
        const c = o.material.color;
        const a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
        g.setAttribute("color", new THREE.BufferAttribute(a, 3));
        g.deleteAttribute("uv");
        list.push(g);
        hidden.push(o);
      }
      o.children.forEach(walk);
    };
    walk(root);
    if (!list.length) return undefined;
    const geo = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    hidden.forEach((o) => {
      o.visible = false;
      o.raycast = () => null;
    });
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.raycast = () => null;
    root.add(mesh);
    return () => {
      root.remove(mesh);
      geo.dispose();
      mesh.material.dispose();
      hidden.forEach((o) => {
        o.visible = true;
        delete o.raycast;
      });
    };
  }, [ref]);
};

// an unseen box to point at and click, so the pointer never has to test thousands of triangles
export const Hit = ({ s, p }) => (
  <mesh position={p}>
    <boxGeometry args={s} />
    <meshBasicMaterial colorWrite={false} depthWrite={false} visible={false} />
  </mesh>
);
