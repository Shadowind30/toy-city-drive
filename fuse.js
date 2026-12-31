// Fewer, larger pieces to draw. Everything here is built from simple shapes, and each one drawn on its own costs a phone about as much
// as a whole house in one piece. So shapes that stand still next to each other become one mesh, their colours kept in its corners.
// What moves, changes its colour or comes and goes by itself is left alone: groups stay groups, and single meshes say so with
// `userData.moves`, or are named in the `userData` of what they belong to, as wheels and propellers are. A material that changes later
// has `userData.live`.
const FUSE = (() => {
  const shared = new Map(), KINDS = ['MeshLambertMaterial', 'MeshPhongMaterial', 'MeshBasicMaterial'];
  // can its colour go into the corners?
  const plain = m => KINDS.includes(m.type) && !m.userData.live && !m.vertexColors && !m.transparent && !m.wireframe && !m.map && !m.emissiveMap && !m.alphaMap && !m.envMap && !(m.emissive && m.emissive.getHex()) && m.depthTest && m.depthWrite && !m.polygonOffset && m.fog && !m.flatShading && m.toneMapped;
  // the one material for everything of this kind
  function coloured(m) {
    const key = m.type + m.side; if (!shared.has(key)) shared.set(key, new THREE[m.type]({ vertexColors: true, side: m.side, ...(m.type === 'MeshPhongMaterial' && { shininess: 60 }) }));
    return shared.get(key);
  }

  // parts: [geometry, matrix, material]; one geometry of them all
  function weld(parts, colours, uvs) {
    let n = 0, many = 0; for (const [g] of parts) { n += g.attributes.position.count; many += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = colours && new Float32Array(n * 3), uv = uvs && new Float32Array(n * 2), index = n > 65535 ? new Uint32Array(many) : new Uint16Array(many);
    const v = new THREE.Vector3(), turn = new THREE.Matrix3(); let at = 0, i = 0;
    for (const [g, matrix, material] of parts) {
      const p = g.attributes.position, q = g.attributes.normal, t = g.attributes.uv, count = p.count, c = material.color; turn.getNormalMatrix(matrix);
      for (let k = 0; k < count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(matrix).toArray(pos, (at + k) * 3);
        if (q) v.fromBufferAttribute(q, k).applyMatrix3(turn).normalize().toArray(nor, (at + k) * 3);
        if (col) c.toArray(col, (at + k) * 3);
        if (uv && t) { uv[(at + k) * 2] = t.getX(k); uv[(at + k) * 2 + 1] = t.getY(k); }
      }
      const m = g.index ? g.index.count : count, mirrored = matrix.determinant() < 0;   // a mirrored part turns its triangles inside out
      for (let k = 0; k < m; k++) { const from = mirrored ? k - k % 3 + 2 - k % 3 : k; index[i++] = at + (g.index ? g.index.getX(from) : from); }
      at += count;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(index, 1)); return geo;
  }

  // joins the single meshes in each group of `root`, and returns it
  function group(root) {
    const keep = new Set(), named = x => { if (!x || typeof x !== 'object') return; if (x.isObject3D) keep.add(x); else if (Array.isArray(x)) x.forEach(named); };
    const nodes = []; root.traverse(o => { nodes.push(o); Object.values(o.userData).forEach(named); });
    for (const o of nodes) {
      const lots = new Map();
      for (const m of o.children) {
        if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || !m.visible || keep.has(m) || Object.keys(m.userData).some(k => k !== 'src') || m.renderOrder || !m.frustumCulled || Array.isArray(m.material) || m.material.userData.live || m.geometry.morphAttributes.position) continue;
        const bare = plain(m.material), key = (bare ? m.material.type + m.material.side : m.material.uuid) + m.castShadow + m.receiveShadow;
        (lots.get(key) || lots.set(key, []).get(key)).push(m);
      }
      for (const lot of lots.values()) {
        if (lot.length < 2) continue; const first = lot[0], bare = plain(first.material);
        const geo = weld(lot.map(m => { if (m.matrixAutoUpdate) m.updateMatrix(); return [m.geometry, m.matrix, m.material]; }), bare, !bare), one = new THREE.Mesh(geo, bare ? coloured(first.material) : first.material);
        one.castShadow = first.castShadow; one.receiveShadow = first.receiveShadow;
        if (window.FUSED) for (const m of lot) window.FUSED.push(m);   // for the tests: did anybody want to move one of these after all?
        o.remove(...lot); o.add(one);
      }
    }
    return root;
  }
  return { group, weld, plain, coloured };
})();
