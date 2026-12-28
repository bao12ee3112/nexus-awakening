export type Vec3 = [number, number, number];
export type SolidId = 'l_bracket' | 'stepped_slot' | 'hollow_flange' | 'u_mount';
export type ClipAxis = 'none' | 'x' | 'y' | 'z';

export interface CadFace {
  verts: Vec3[];
  baseColor: [number, number, number];
  isInnerHole?: boolean;
}

export interface CadEdge {
  a: Vec3;
  b: Vec3;
  isInnerHole?: boolean;
}

export interface CadMesh {
  faces: CadFace[];
  edges: CadEdge[];
}

function addVec(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function subVec(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function crossVec(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dotVec(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalizeVec(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function addFace(mesh: CadMesh, verts: Vec3[], baseColor: [number, number, number], isInnerHole = false) {
  mesh.faces.push({ verts, baseColor, isInnerHole });
}

function addEdge(mesh: CadMesh, a: Vec3, b: Vec3, isInnerHole = false) {
  mesh.edges.push({ a, b, isInnerHole });
}

function addBox(
  mesh: CadMesh,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  color: [number, number, number]
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;

  const p000: Vec3 = [x0, y0, z0];
  const p100: Vec3 = [x1, y0, z0];
  const p110: Vec3 = [x1, y1, z0];
  const p010: Vec3 = [x0, y1, z0];
  const p001: Vec3 = [x0, y0, z1];
  const p101: Vec3 = [x1, y0, z1];
  const p111: Vec3 = [x1, y1, z1];
  const p011: Vec3 = [x0, y1, z1];

  addFace(mesh, [p001, p101, p111, p011], color); // front +Z
  addFace(mesh, [p100, p000, p010, p110], color); // back -Z
  addFace(mesh, [p011, p111, p110, p010], color); // top +Y
  addFace(mesh, [p000, p100, p101, p001], color); // bottom -Y
  addFace(mesh, [p101, p100, p110, p111], color); // right +X
  addFace(mesh, [p000, p001, p011, p010], color); // left -X

  const pairs: Array<[Vec3, Vec3]> = [
    [p000, p100], [p100, p110], [p110, p010], [p010, p000],
    [p001, p101], [p101, p111], [p111, p011], [p011, p001],
    [p000, p001], [p100, p101], [p110, p111], [p010, p011],
  ];
  for (const [a, b] of pairs) addEdge(mesh, a, b);
}

function addTriangularRibX(
  mesh: CadMesh,
  x0: number,
  x1: number,
  yBase: number,
  yTop: number,
  zCenter: number,
  thickness: number,
  color: [number, number, number]
) {
  const z0 = zCenter - thickness / 2;
  const z1 = zCenter + thickness / 2;
  const a0: Vec3 = [x0, yBase, z0];
  const b0: Vec3 = [x1, yBase, z0];
  const c0: Vec3 = [x0, yTop, z0];
  const a1: Vec3 = [x0, yBase, z1];
  const b1: Vec3 = [x1, yBase, z1];
  const c1: Vec3 = [x0, yTop, z1];

  addFace(mesh, [a1, b1, c1], color);
  addFace(mesh, [b0, a0, c0], color);
  addFace(mesh, [a0, b0, b1, a1], color);
  addFace(mesh, [b0, c0, c1, b1], color);
  addFace(mesh, [c0, a0, a1, c1], color);

  const pairs: Array<[Vec3, Vec3]> = [
    [a0, b0], [b0, c0], [c0, a0],
    [a1, b1], [b1, c1], [c1, a1],
    [a0, a1], [b0, b1], [c0, c1],
  ];
  for (const [a, b] of pairs) addEdge(mesh, a, b);
}

function addHollowCylinder(
  mesh: CadMesh,
  center: Vec3,
  axis: 'x' | 'y' | 'z',
  outerR: number,
  innerR: number,
  length: number,
  segments: number,
  color: [number, number, number],
  holeOnly = false
) {
  const half = length / 2;
  const toWorld = (u: number, v: number, t: number): Vec3 => {
    if (axis === 'y') return [center[0] + u, center[1] + t, center[2] + v];
    if (axis === 'x') return [center[0] + t, center[1] + u, center[2] + v];
    return [center[0] + u, center[1] + v, center[2] + t];
  };

  const innerColor: [number, number, number] = [56, 189, 248];

  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);

    const iA0 = toWorld(c0 * innerR, s0 * innerR, -half);
    const iA1 = toWorld(c1 * innerR, s1 * innerR, -half);
    const iB0 = toWorld(c0 * innerR, s0 * innerR, half);
    const iB1 = toWorld(c1 * innerR, s1 * innerR, half);

    // Thành lỗ trong (đánh dấu isInnerHole để vẽ nét khuất rõ khi bật X-Ray)
    addFace(mesh, [iA0, iB0, iB1, iA1], holeOnly ? innerColor : [100, 116, 139], true);
    addEdge(mesh, iA0, iA1, true);
    addEdge(mesh, iB0, iB1, true);
    if (i % 4 === 0) addEdge(mesh, iA0, iB0, true);

    if (!holeOnly) {
      const oA0 = toWorld(c0 * outerR, s0 * outerR, -half);
      const oA1 = toWorld(c1 * outerR, s1 * outerR, -half);
      const oB0 = toWorld(c0 * outerR, s0 * outerR, half);
      const oB1 = toWorld(c1 * outerR, s1 * outerR, half);

      addFace(mesh, [oA0, oA1, oB1, oB0], color);
      addFace(mesh, [oA0, iA0, iA1, oA1], color);
      addFace(mesh, [oB0, oB1, iB1, iB0], color);

      addEdge(mesh, oA0, oA1);
      addEdge(mesh, oB0, oB1);
      if (i % 6 === 0) addEdge(mesh, oA0, oB0);
    }
  }
}

export function buildSolidMesh(solidId: SolidId): CadMesh {
  const mesh: CadMesh = { faces: [], edges: [] };
  const steelLight: [number, number, number] = [203, 213, 225];
  const steelMid: [number, number, number] = [148, 163, 184];
  const steelBright: [number, number, number] = [226, 232, 240];

  if (solidId === 'l_bracket') {
    // Base plate + 2 bolt holes + vertical wall with through hole + triangular stiffening rib
    addBox(mesh, 0, -0.75, 0, 3.6, 0.52, 2.4, steelMid);
    addHollowCylinder(mesh, [1.05, -0.75, -0.6], 'y', 0.28, 0.26, 0.54, 16, steelMid, true);
    addHollowCylinder(mesh, [1.05, -0.75, 0.6], 'y', 0.28, 0.26, 0.54, 16, steelMid, true);

    addBox(mesh, -1.5, 0.36, 0, 0.6, 1.72, 2.4, steelLight);
    addHollowCylinder(mesh, [-1.5, 0.55, 0], 'x', 0.52, 0.48, 0.62, 20, steelLight, true);

    addTriangularRibX(mesh, -1.2, 0.55, -0.49, 1.05, 0, 0.34, steelBright);
    return mesh;
  }

  if (solidId === 'stepped_slot') {
    // Stepped block with U-groove and 2 side through holes
    addBox(mesh, 0, -0.62, 0, 3.8, 0.92, 2.1, steelMid);
    addBox(mesh, 0, 0.08, 0, 1.9, 0.48, 2.1, steelLight);
    addBox(mesh, -0.68, 0.65, 0, 0.54, 0.66, 2.1, steelBright);
    addBox(mesh, 0.68, 0.65, 0, 0.54, 0.66, 2.1, steelBright);
    // 2 side cylindrical holes through the base
    addHollowCylinder(mesh, [-1.38, -0.62, 0], 'z', 0.28, 0.26, 2.12, 16, steelMid, true);
    addHollowCylinder(mesh, [1.38, -0.62, 0], 'z', 0.28, 0.26, 2.12, 16, steelMid, true);
    return mesh;
  }

  if (solidId === 'hollow_flange') {
    // Hollow flange base + cylindrical neck + 4 bolt holes + keyway hint
    addHollowCylinder(mesh, [0, -0.62, 0], 'y', 1.65, 0.58, 0.48, 28, steelMid);
    addHollowCylinder(mesh, [0, 0.25, 0], 'y', 0.98, 0.58, 1.26, 28, steelLight);
    // Keyway notch inside bore
    addBox(mesh, 0, 0.02, 0.62, 0.32, 1.72, 0.22, [56, 189, 248]);
    // 4 bolt circle holes
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      addHollowCylinder(
        mesh,
        [Math.cos(ang) * 1.22, -0.62, Math.sin(ang) * 1.22],
        'y',
        0.22,
        0.2,
        0.5,
        14,
        steelMid,
        true
      );
    }
    return mesh;
  }

  // u_mount: Slotted base + 2 symmetric ears + coaxial bearing holes
  addBox(mesh, 0, -0.78, 0, 3.6, 0.44, 2.2, steelMid);
  addBox(mesh, 0, -0.78, 0, 1.35, 0.46, 0.56, [56, 189, 248]); // recessed center slot hint
  addBox(mesh, -1.55, 0.16, 0, 0.5, 1.44, 2.0, steelLight);
  addBox(mesh, 1.55, 0.16, 0, 0.5, 1.44, 2.0, steelLight);
  addHollowCylinder(mesh, [-1.55, 0.35, 0], 'x', 0.52, 0.48, 0.52, 20, steelBright, true);
  addHollowCylinder(mesh, [1.55, 0.35, 0], 'x', 0.52, 0.48, 0.52, 20, steelBright, true);
  return mesh;
}

/**
 * Signed distance tới mặt phẳng cắt. Điểm có d >= 0 được giữ lại.
 */
function clipSignedDist(p: Vec3, axis: ClipAxis, offset: number, flip: boolean): number {
  if (axis === 'none') return 1;
  const coord = axis === 'x' ? p[0] : axis === 'y' ? p[1] : p[2];
  return flip ? coord - offset : offset - coord;
}

function intersectEdgePlane(a: Vec3, b: Vec3, da: number, db: number): Vec3 {
  const t = da / (da - db || 1e-6);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function clipPolygon(
  verts: Vec3[],
  axis: ClipAxis,
  offset: number,
  flip: boolean
): { clipped: Vec3[]; cutPoints: Vec3[] } {
  if (axis === 'none' || verts.length < 3) return { clipped: verts, cutPoints: [] };
  const clipped: Vec3[] = [];
  const cutPoints: Vec3[] = [];

  for (let i = 0; i < verts.length; i += 1) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const da = clipSignedDist(a, axis, offset, flip);
    const db = clipSignedDist(b, axis, offset, flip);

    if (da >= 0) clipped.push(a);
    if ((da >= 0 && db < 0) || (da < 0 && db >= 0)) {
      const hit = intersectEdgePlane(a, b, da, db);
      clipped.push(hit);
      cutPoints.push(hit);
    }
  }
  return { clipped, cutPoints };
}

export function clipEdge(
  a: Vec3,
  b: Vec3,
  axis: ClipAxis,
  offset: number,
  flip: boolean
): [Vec3, Vec3] | null {
  if (axis === 'none') return [a, b];
  const da = clipSignedDist(a, axis, offset, flip);
  const db = clipSignedDist(b, axis, offset, flip);
  if (da < 0 && db < 0) return null;
  if (da >= 0 && db >= 0) return [a, b];
  const hit = intersectEdgePlane(a, b, da, db);
  return da >= 0 ? [a, hit] : [hit, b];
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number; // Depth towards camera (larger = closer)
}

export function projectPoint(
  p: Vec3,
  yaw: number,
  pitch: number,
  zoom: number,
  cx: number,
  cy: number
): ProjectedPoint {
  const cyw = Math.cos(yaw);
  const syw = Math.sin(yaw);
  const cph = Math.cos(pitch);
  const sph = Math.sin(pitch);

  // Rotate around Y (yaw)
  const x1 = p[0] * cyw + p[2] * syw;
  const z1 = -p[0] * syw + p[2] * cyw;
  const y1 = p[1];

  // Rotate around X (pitch)
  const y2 = y1 * cph - z1 * sph;
  const z2 = y1 * sph + z1 * cph;

  return {
    x: cx + x1 * zoom,
    y: cy - y2 * zoom,
    z: z2,
  };
}

export function shadeFace(
  verts: Vec3[],
  baseColor: [number, number, number]
): string {
  if (verts.length < 3) return `rgb(${baseColor[0]},${baseColor[1]},${baseColor[2]})`;
  const e1 = subVec(verts[1], verts[0]);
  const e2 = subVec(verts[2], verts[0]);
  const n = normalizeVec(crossVec(e1, e2));

  const light1 = normalizeVec([0.55, 0.8, 0.65]);
  const light2 = normalizeVec([-0.6, -0.2, -0.4]);

  const d1 = Math.abs(dotVec(n, light1));
  const d2 = Math.abs(dotVec(n, light2));
  const intensity = Math.min(1.15, 0.32 + d1 * 0.62 + d2 * 0.22);

  const r = Math.min(255, Math.round(baseColor[0] * intensity));
  const g = Math.min(255, Math.round(baseColor[1] * intensity));
  const b = Math.min(255, Math.round(baseColor[2] * intensity));
  return `rgb(${r},${g},${b})`;
}

export function getClipPlaneQuad(axis: ClipAxis, offset: number): Vec3[] {
  const s = 2.4;
  if (axis === 'x') {
    return [
      [offset, -s * 0.75, -s],
      [offset, -s * 0.75, s],
      [offset, s * 0.85, s],
      [offset, s * 0.85, -s],
    ];
  }
  if (axis === 'y') {
    return [
      [-s, offset, -s],
      [s, offset, -s],
      [s, offset, s],
      [-s, offset, s],
    ];
  }
  return [
    [-s, -s * 0.75, offset],
    [s, -s * 0.75, offset],
    [s, s * 0.85, offset],
    [-s, s * 0.85, offset],
  ];
}

export { addVec };
