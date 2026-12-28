import {
  playCritHit,
  playDash,
  playPhase2Roar,
  playPlayerHit,
  playSkillCast,
  playSwordSlash,
  playTelegraphWarning,
  playVictoryFanfare,
} from '../../services/soundService';
import {
  computeEffectiveCooldown,
  computeMitigatedIncomingDamage,
  computePlayerNormalDamage,
  computePlayerSkillDamage,
} from '../../utils/progressionEngine';
import type { AcademicSkill, BossDefinition, CombatStats } from '../../types';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface TelegraphZone {
  id: number;
  kind: 'circle' | 'ring' | 'line_x' | 'line_z' | 'polar' | 'saddle';
  x: number;
  z: number;
  radius: number;
  innerRadius?: number;
  width?: number;
  angle?: number;
  elapsed: number;
  windup: number;
  activeTime: number;
  damage: number;
  color: string;
  hitPlayer: boolean;
  warned: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  z: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface AfterImage {
  x: number;
  z: number;
  yaw: number;
  life: number;
  color: string;
}

interface SubTarget {
  id: string;
  kind: 'clone' | 'core';
  isReal?: boolean;
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  radius: number;
  color: string;
}

export interface ArenaHudSnapshot {
  heroHp: number;
  heroMaxHp: number;
  heroMp: number;
  heroMaxMp: number;
  bossHp: number;
  bossTrailHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  bossStunnedSec: number;
  comboStep: 0 | 1 | 2 | 3;
  dashCd: number;
  skillCds: [number, number, number, number];
  arenaRadius: number;
  activeMechanicBanner: string | null;
  status: 'playing' | 'victory' | 'defeat';
  damageTaken: number;
  elapsedSeconds: number;
}

export interface ArenaConfig {
  subjectId: string;
  boss: BossDefinition;
  bossMaxHp: number;
  isRaid: boolean;
  combatStats: CombatStats;
  skills: AcademicSkill[];
  skillUnlocked: [boolean, boolean, boolean, boolean];
  skillRanks: [number, number, number, number];
  weaponGlowColor: string;
  secondaryWeaponGlowColor?: string | null;
  goldenAuraActive: boolean;
  soundEnabled: boolean;
  onHudUpdate: (snap: ArenaHudSnapshot) => void;
  onFinish: (result: { status: 'victory' | 'defeat'; clearTimeSeconds: number; damageTaken: number }) => void;
}

interface Camera3D {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
  shakeX: number;
  shakeY: number;
}

function project3D(
  p: Vec3,
  cam: Camera3D,
  w: number,
  h: number
): { sx: number; sy: number; depth: number; scale: number } | null {
  const fx = cam.lookX - cam.x;
  const fy = cam.lookY - cam.y;
  const fz = cam.lookZ - cam.z;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  const fwd = { x: fx / fLen, y: fy / fLen, z: fz / fLen };

  // Right = normalize(fwd x up(0,1,0))
  const rx = -fwd.z;
  const rz = fwd.x;
  const rLen = Math.hypot(rx, rz) || 1;
  const right = { x: rx / rLen, y: 0, z: rz / rLen };

  // Up = right x fwd
  const up = {
    x: right.y * fwd.z - right.z * fwd.y,
    y: right.z * fwd.x - right.x * fwd.z,
    z: right.x * fwd.y - right.y * fwd.x,
  };

  const dx = p.x - cam.x;
  const dy = p.y - cam.y;
  const dz = p.z - cam.z;

  const depth = dx * fwd.x + dy * fwd.y + dz * fwd.z;
  if (depth < 0.4) return null;

  const px = dx * right.x + dy * right.y + dz * right.z;
  const py = dx * up.x + dy * up.y + dz * up.z;

  const scale = cam.fov / depth;
  return {
    sx: w / 2 + px * scale + cam.shakeX,
    sy: h / 2 - py * scale + cam.shakeY,
    depth,
    scale,
  };
}

function drawPolygon3D(
  ctx: CanvasRenderingContext2D,
  pts: Vec3[],
  cam: Camera3D,
  w: number,
  h: number,
  fill?: string,
  stroke?: string,
  lineWidth = 1.4
) {
  const proj = pts.map((p) => project3D(p, cam, w, h));
  if (proj.some((p) => !p)) return;
  const valid = proj as Array<{ sx: number; sy: number }>;
  ctx.beginPath();
  ctx.moveTo(valid[0].sx, valid[0].sy);
  for (let i = 1; i < valid.length; i += 1) {
    ctx.lineTo(valid[i].sx, valid[i].sy);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawRing3D(
  ctx: CanvasRenderingContext2D,
  center: Vec3,
  radius: number,
  axis: 'y' | 'x' | 'z',
  cam: Camera3D,
  w: number,
  h: number,
  stroke: string,
  lineWidth = 2,
  segments = 36,
  fill?: string,
  rotOffset = 0
) {
  const pts: Vec3[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2 + rotOffset;
    const c = Math.cos(a) * radius;
    const s = Math.sin(a) * radius;
    if (axis === 'y') pts.push({ x: center.x + c, y: center.y, z: center.z + s });
    else if (axis === 'x') pts.push({ x: center.x, y: center.y + c, z: center.z + s });
    else pts.push({ x: center.x + c, y: center.y + s, z: center.z });
  }
  drawPolygon3D(ctx, pts, cam, w, h, fill, stroke, lineWidth);
}

function drawWireCube3D(
  ctx: CanvasRenderingContext2D,
  center: Vec3,
  size: number,
  rotY: number,
  rotX: number,
  cam: Camera3D,
  w: number,
  h: number,
  fill: string,
  stroke: string,
  lineWidth = 1.5
) {
  const hs = size / 2;
  const raw: Vec3[] = [
    { x: -hs, y: -hs, z: -hs }, { x: hs, y: -hs, z: -hs },
    { x: hs, y: hs, z: -hs }, { x: -hs, y: hs, z: -hs },
    { x: -hs, y: -hs, z: hs }, { x: hs, y: -hs, z: hs },
    { x: hs, y: hs, z: hs }, { x: -hs, y: hs, z: hs },
  ];
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  const cx = Math.cos(rotX);
  const sx = Math.sin(rotX);
  const verts = raw.map((v) => {
    const y1 = v.y * cx - v.z * sx;
    const z1 = v.y * sx + v.z * cx;
    return {
      x: center.x + v.x * cy + z1 * sy,
      y: center.y + y1,
      z: center.z - v.x * sy + z1 * cy,
    };
  });
  const faces = [
    [0, 1, 2, 3], [4, 5, 6, 7],
    [0, 1, 5, 4], [2, 3, 7, 6],
    [1, 2, 6, 5], [0, 3, 7, 4],
  ];
  for (const f of faces) {
    drawPolygon3D(ctx, [verts[f[0]], verts[f[1]], verts[f[2]], verts[f[3]]], cam, w, h, fill, stroke, lineWidth);
  }
}

/**
 * Hàm dựng hình Nhân Vật Anh Hùng 3D dùng CHUNG cho cả Đấu Trường Boss 3D
 * lẫn khung xoay 3D nhỏ trên trang `[ BẢNG TRẠNG THÁI ]`.
 */
export function drawHeroModel3D(
  ctx: CanvasRenderingContext2D,
  pos: Vec3,
  yaw: number,
  time: number,
  weaponGlowColor: string,
  goldenAuraActive: boolean,
  cam: Camera3D,
  w: number,
  h: number,
  options?: {
    dashFlash?: boolean;
    attackArc?: { progress: number; comboStep: number };
    moving?: boolean;
    scale?: number;
    secondaryWeaponGlowColor?: string | null;
  }
) {
  const s = options?.scale || 1;
  const bob = Math.sin(time * (options?.moving ? 10 : 3.2)) * (options?.moving ? 0.08 : 0.04) * s;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const localToWorld = (lx: number, ly: number, lz: number): Vec3 => ({
    x: pos.x + (rightX * lx + fwdX * lz) * s,
    y: pos.y + ly * s + bob,
    z: pos.z + (rightZ * lx + fwdZ * lz) * s,
  });

  // Shadow disc on floor
  drawRing3D(ctx, { x: pos.x, y: 0.02, z: pos.z }, 0.72 * s, 'y', cam, w, h, 'rgba(0,0,0,0)', 0, 18, 'rgba(0,0,0,0.45)');

  // Subtle secondary honor ring when not overridden by Golden Aura (ưu tiên dưới Hào quang Vàng Kim)
  if (!goldenAuraActive && options?.secondaryWeaponGlowColor) {
    drawRing3D(
      ctx,
      { x: pos.x, y: 0.06, z: pos.z },
      1.05 * s,
      'y',
      cam,
      w,
      h,
      options.secondaryWeaponGlowColor,
      1.3,
      24,
      undefined,
      time * 1.1
    );
  }

  // Golden Aura spinning rings when Limit Break active (ưu tiên cao nhất)
  if (goldenAuraActive) {
    drawRing3D(ctx, { x: pos.x, y: 0.08, z: pos.z }, 1.25 * s, 'y', cam, w, h, 'rgba(251,191,36,0.9)', 2.4, 28, 'rgba(245,158,11,0.10)', time * 2);
    drawRing3D(ctx, { x: pos.x, y: 1.05 * s + bob, z: pos.z }, 0.95 * s, 'y', cam, w, h, 'rgba(253,224,71,0.72)', 1.8, 24, undefined, -time * 2.5);
  }

  // Flowing animated cape
  const sway = Math.sin(time * 5.2) * (options?.moving ? 0.28 : 0.12);
  drawPolygon3D(
    ctx,
    [
      localToWorld(-0.34, 1.48, -0.18),
      localToWorld(0.34, 1.48, -0.18),
      localToWorld(0.52 + sway, 0.26, -0.78),
      localToWorld(-0.52 + sway, 0.26, -0.78),
    ],
    cam,
    w,
    h,
    goldenAuraActive ? 'rgba(245, 158, 11, 0.85)' : 'rgba(14, 116, 144, 0.88)',
    goldenAuraActive ? '#FDE68A' : '#38BDF8',
    1.2
  );

  // Armor Legs
  const armorColor = options?.dashFlash ? '#A5F3FC' : '#1E293B';
  const trimColor = goldenAuraActive ? '#FBBF24' : '#00F0FF';
  drawPolygon3D(ctx, [localToWorld(-0.26, 0.72, -0.12), localToWorld(-0.04, 0.72, -0.12), localToWorld(-0.04, 0.05, -0.1), localToWorld(-0.26, 0.05, -0.1)], cam, w, h, armorColor, trimColor, 1);
  drawPolygon3D(ctx, [localToWorld(0.04, 0.72, 0.1), localToWorld(0.26, 0.72, 0.1), localToWorld(0.26, 0.05, 0.08), localToWorld(0.04, 0.05, 0.08)], cam, w, h, armorColor, trimColor, 1);

  // Torso Armor
  drawWireCube3D(ctx, localToWorld(0, 1.12, 0), 0.72 * s, yaw, 0, cam, w, h, '#0F172A', trimColor, 1.5);

  // Shoulder pauldrons
  drawWireCube3D(ctx, localToWorld(-0.48, 1.42, 0), 0.3 * s, yaw, 0.2, cam, w, h, '#1E293B', trimColor, 1.2);
  drawWireCube3D(ctx, localToWorld(0.48, 1.42, 0), 0.3 * s, yaw, -0.2, cam, w, h, '#1E293B', trimColor, 1.2);

  // Head + Anime visor
  const headCenter = localToWorld(0, 1.78, 0);
  const headP = project3D(headCenter, cam, w, h);
  if (headP) {
    ctx.beginPath();
    ctx.arc(headP.sx, headP.sy, Math.max(4, 0.29 * s * headP.scale), 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Glowing visor bar
    const visorL = project3D(localToWorld(-0.16, 1.8, 0.25), cam, w, h);
    const visorR = project3D(localToWorld(0.16, 1.8, 0.25), cam, w, h);
    if (visorL && visorR) {
      ctx.beginPath();
      ctx.moveTo(visorL.sx, visorL.sy);
      ctx.lineTo(visorR.sx, visorR.sy);
      ctx.strokeStyle = goldenAuraActive ? '#FEF08A' : '#00F0FF';
      ctx.lineWidth = Math.max(2, 0.08 * s * headP.scale);
      ctx.stroke();
    }
  }

  // Glowing Energy Weapon matching equipped item color (+ subtle honor secondary glow underneath Golden Aura)
  const swing = options?.attackArc ? (options.attackArc.progress - 0.5) * 2.2 : 0;
  const hilt = localToWorld(0.56, 1.08, 0.22);
  const tip = localToWorld(0.75 + Math.sin(swing) * 0.9, 2.25 - Math.abs(swing) * 0.35, 1.05 + Math.cos(swing) * 0.35);
  const hiltP = project3D(hilt, cam, w, h);
  const tipP = project3D(tip, cam, w, h);
  if (hiltP && tipP) {
    ctx.save();
    if (options?.secondaryWeaponGlowColor) {
      ctx.save();
      ctx.globalAlpha = goldenAuraActive ? 0.35 : 0.72;
      ctx.shadowColor = options.secondaryWeaponGlowColor;
      ctx.shadowBlur = goldenAuraActive ? 14 : 24;
      ctx.beginPath();
      ctx.moveTo(hiltP.sx, hiltP.sy);
      ctx.lineTo(tipP.sx, tipP.sy);
      ctx.strokeStyle = options.secondaryWeaponGlowColor;
      ctx.lineWidth = Math.max(5.5, 0.16 * s * hiltP.scale);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    ctx.shadowColor = weaponGlowColor;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(hiltP.sx, hiltP.sy);
    ctx.lineTo(tipP.sx, tipP.sy);
    ctx.strokeStyle = weaponGlowColor;
    ctx.lineWidth = Math.max(3, 0.1 * s * hiltP.scale);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(hiltP.sx, hiltP.sy);
    ctx.lineTo(tipP.sx, tipP.sy);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.2, 0.038 * s * hiltP.scale);
    ctx.stroke();
    ctx.restore();
  }

  // Combo Slash Arc VFX
  if (options?.attackArc) {
    const arcPts: Vec3[] = [];
    const span = options.attackArc.comboStep === 3 ? 2.4 : 1.7;
    const rad = options.attackArc.comboStep === 3 ? 3.2 : 2.5;
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      const a = -span / 2 + t * span;
      arcPts.push({
        x: pos.x + Math.sin(yaw + a) * rad,
        y: 1.15 + Math.sin(t * Math.PI) * 0.3,
        z: pos.z + Math.cos(yaw + a) * rad,
      });
    }
    const projArc = arcPts.map((p) => project3D(p, cam, w, h)).filter((p): p is NonNullable<typeof p> => Boolean(p));
    if (projArc.length > 2) {
      ctx.save();
      ctx.shadowColor = options.attackArc.comboStep === 3 ? '#F59E0B' : weaponGlowColor;
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(projArc[0].sx, projArc[0].sy);
      for (let i = 1; i < projArc.length; i += 1) ctx.lineTo(projArc[i].sx, projArc[i].sy);
      ctx.strokeStyle = options.attackArc.comboStep === 3 ? '#FDE047' : weaponGlowColor;
      ctx.lineWidth = Math.max(2, (1 - options.attackArc.progress) * 14);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function renderHeroPreviewFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  yaw: number,
  time: number,
  weaponGlowColor: string,
  goldenAuraActive: boolean,
  secondaryWeaponGlowColor?: string | null
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#070B14';
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w / 2, h * 0.48, 10, w / 2, h * 0.48, w * 0.55);
  grad.addColorStop(0, goldenAuraActive ? 'rgba(245,158,11,0.22)' : 'rgba(0,240,255,0.16)');
  grad.addColorStop(1, 'rgba(7,11,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cam: Camera3D = {
    x: 0,
    y: 2.3,
    z: 5.2,
    lookX: 0,
    lookY: 1.05,
    lookZ: 0,
    fov: Math.min(w, h) * 1.45,
    shakeX: 0,
    shakeY: 0,
  };

  drawRing3D(ctx, { x: 0, y: 0, z: 0 }, 1.55, 'y', cam, w, h, goldenAuraActive ? '#F59E0B' : '#00F0FF', 1.8, 32, 'rgba(15,23,42,0.55)', time * 0.6);
  drawRing3D(ctx, { x: 0, y: 0.01, z: 0 }, 1.15, 'y', cam, w, h, 'rgba(148,163,184,0.35)', 1, 24);
  drawHeroModel3D(ctx, { x: 0, y: 0, z: 0 }, yaw, time, weaponGlowColor, goldenAuraActive, cam, w, h, {
    scale: 1.08,
    secondaryWeaponGlowColor,
  });
}

export class BossArenaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: ArenaConfig;
  private rafId = 0;
  private lastTs = 0;
  private hudTimer = 0;
  private elapsed = 0;
  private hitstop = 0;
  private shakeMag = 0;
  private disposed = false;

  private keys = new Set<string>();
  private camYaw = 0;
  private rightDragging = false;
  private lastMouseX = 0;

  // Player state
  private heroPos: Vec3 = { x: 0, y: 0, z: 9.2 };
  private heroYaw = Math.PI;
  private heroHp: number;
  private heroMp: number;
  private dashTimer = 0;
  private dashDir: Vec3 = { x: 0, y: 0, z: -1 };
  private dashCd = 0;
  private invulnTimer = 0;
  private shieldTimer = 0;
  private comboStep: 0 | 1 | 2 | 3 = 0;
  private comboResetTimer = 0;
  private attackCooldown = 0;
  private attackArcTimer = 0;
  private skillCds: [number, number, number, number] = [0, 0, 0, 0];
  private damageTaken = 0;

  // Boss state
  private bossPos: Vec3 = { x: 0, y: 2.2, z: -3.2 };
  private bossHp: number;
  private bossTrailHp: number;
  private bossPhase: 1 | 2 = 1;
  private bossStunTimer = 0;
  private bossAttackCd = 2.0;
  private bossHurtFlash = 0;
  private arenaRadius = 14.5;
  private status: 'playing' | 'victory' | 'defeat' = 'playing';
  private activeBanner: string | null = null;
  private bannerTimer = 0;

  // Phase 2 special entities
  private subTargets: SubTarget[] = [];
  private vortexActive = false;

  // VFX pools
  private telegraphs: TelegraphZone[] = [];
  private telegraphId = 1;
  private particles: Particle[] = [];
  private floats: FloatingText[] = [];
  private afterImages: AfterImage[] = [];

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseUp: () => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement, config: ArenaConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không thể khởi tạo 2D context cho Đấu Trường 3D.');
    this.ctx = ctx;
    this.config = config;

    this.heroHp = config.combatStats.maxHp;
    this.heroMp = config.combatStats.maxMp;
    this.bossHp = config.bossMaxHp;
    this.bossTrailHp = config.bossMaxHp;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseUp = () => {
      this.rightDragging = false;
    };
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundResize = this.syncSize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mouseup', this.boundMouseUp);
    canvas.addEventListener('contextmenu', this.boundContextMenu);
    window.addEventListener('resize', this.boundResize);

    this.syncSize();
    this.emitHud();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public setSoundEnabled(enabled: boolean) {
    this.config.soundEnabled = enabled;
  }

  private syncSize() {
    const parent = this.canvas.parentElement;
    const w = parent?.clientWidth || window.innerWidth;
    const h = parent?.clientHeight || window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private handleKeyDown(e: KeyboardEvent) {
    const k = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
      e.preventDefault();
    }
    this.keys.add(k);

    if (this.status !== 'playing') return;
    if (k === 'Space') this.triggerDash();
    if (k === 'KeyJ') this.triggerNormalAttack();
    if (k === 'Digit1') this.castSkill(0);
    if (k === 'Digit2') this.castSkill(1);
    if (k === 'Digit3') this.castSkill(2);
    if (k === 'Digit4') this.castSkill(3);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent) {
    if (e.button === 2) {
      this.rightDragging = true;
      this.lastMouseX = e.clientX;
    } else if (e.button === 0 && this.status === 'playing') {
      this.triggerNormalAttack();
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.rightDragging) return;
    const dx = e.clientX - this.lastMouseX;
    this.lastMouseX = e.clientX;
    this.camYaw -= dx * 0.008;
  }

  public triggerDash() {
    if (this.status !== 'playing' || this.dashCd > 0) return;
    let moveX = 0;
    let moveZ = 0;
    if (this.keys.has('KeyW')) moveZ -= 1;
    if (this.keys.has('KeyS')) moveZ += 1;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;

    if (moveX === 0 && moveZ === 0) {
      this.dashDir = { x: Math.sin(this.heroYaw), y: 0, z: Math.cos(this.heroYaw) };
    } else {
      const cy = Math.cos(this.camYaw);
      const sy = Math.sin(this.camYaw);
      const rx = moveX * cy + moveZ * sy;
      const rz = -moveX * sy + moveZ * cy;
      const len = Math.hypot(rx, rz) || 1;
      this.dashDir = { x: rx / len, y: 0, z: rz / len };
    }

    this.dashTimer = 0.22;
    this.invulnTimer = 0.4;
    this.dashCd = computeEffectiveCooldown(2.0, this.config.combatStats.cdr);
    playDash(this.config.soundEnabled);
    this.spawnParticles(this.heroPos.x, 1, this.heroPos.z, '#00F0FF', 10, 4);
  }

  private findSoftLockTarget(): Vec3 {
    // Prioritize Gram-Schmidt cores or real Maxwell clone if present
    const core = this.subTargets.find((t) => t.kind === 'core' && t.hp > 0);
    if (core) return { x: core.x, y: core.y, z: core.z };
    const realClone = this.subTargets.find((t) => t.kind === 'clone' && t.isReal);
    if (realClone) return { x: realClone.x, y: realClone.y, z: realClone.z };
    return this.bossPos;
  }

  public triggerNormalAttack() {
    if (this.status !== 'playing' || this.attackCooldown > 0) return;
    this.comboStep = ((this.comboStep % 3) + 1) as 1 | 2 | 3;
    this.comboResetTimer = 1.25;
    this.attackCooldown = 0.26;
    this.attackArcTimer = 0.22;

    const target = this.findSoftLockTarget();
    this.heroYaw = Math.atan2(target.x - this.heroPos.x, target.z - this.heroPos.z);
    playSwordSlash(this.config.soundEnabled, this.comboStep);

    const { damage, isCrit } = computePlayerNormalDamage(
      this.config.combatStats.atk,
      this.comboStep,
      this.config.combatStats.critRate
    );
    if (isCrit) playCritHit(this.config.soundEnabled);

    // Check sub-targets first (within generous range for satisfying laptop feel)
    const hitSub = this.hitClosestSubTarget(damage, isCrit, 7.5);
    if (!hitSub) {
      this.applyBossDamage(damage, isCrit, isCrit ? '#FDE047' : '#FFFFFF');
    }
  }

  public castSkill(slot: 0 | 1 | 2 | 3) {
    if (this.status !== 'playing') return;
    if (!this.config.skillUnlocked[slot]) {
      this.spawnFloat(this.heroPos.x, 2.5, this.heroPos.z, 'CHƯA MỞ NODE', '#94A3B8', 13);
      return;
    }
    const skill = this.config.skills[slot];
    if (!skill) return;
    if (this.skillCds[slot] > 0) return;
    if (this.heroMp < skill.mpCost) {
      this.spawnFloat(this.heroPos.x, 2.5, this.heroPos.z, 'THIẾU MP', '#38BDF8', 13);
      return;
    }

    this.heroMp -= skill.mpCost;
    this.skillCds[slot] = computeEffectiveCooldown(skill.cooldownSec, this.config.combatStats.cdr);
    playSkillCast(this.config.soundEnabled, skill.hotkey);

    const target = this.findSoftLockTarget();
    this.heroYaw = Math.atan2(target.x - this.heroPos.x, target.z - this.heroPos.z);
    this.attackArcTimer = 0.28;

    const { damage, isCrit } = computePlayerSkillDamage(
      this.config.combatStats.matk,
      skill.damageMultiplier,
      this.config.skillRanks[slot] || 1,
      this.config.combatStats.critRate
    );
    if (isCrit) playCritHit(this.config.soundEnabled);

    if (skill.effectType === 'shield') {
      this.shieldTimer = 4.0;
      this.spawnFloat(this.heroPos.x, 2.6, this.heroPos.z, 'KHIÊN BẢO VỆ', '#10B981', 15);
    }

    this.spawnParticles(target.x, 1.8, target.z, skill.colorHex, 24, 9);
    const hitSub = this.hitClosestSubTarget(damage, isCrit, 14);
    if (!hitSub || skill.effectType === 'field' || skill.effectType === 'meteor') {
      this.applyBossDamage(damage, isCrit, skill.colorHex, true);
    }
    this.shakeMag = Math.max(this.shakeMag, isCrit ? 12 : 6);
  }

  private hitClosestSubTarget(damage: number, isCrit: boolean, range: number): boolean {
    if (this.subTargets.length === 0) return false;
    let best: SubTarget | null = null;
    let bestDist = range;

    for (const st of this.subTargets) {
      if (st.hp <= 0) continue;
      const d = Math.hypot(st.x - this.heroPos.x, st.z - this.heroPos.z);
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    if (!best) return false;

    if (best.kind === 'clone') {
      if (best.isReal) {
        this.bossStunTimer = 2.5;
        this.subTargets = [];
        this.showBanner('PHÁ SỤP ĐỔ HÀM SÓNG! MAXWELL CHOÁNG 2.5s');
        this.applyBossDamage(Math.round(damage * 1.4), true, '#38BDF8', true);
      } else {
        this.spawnFloat(best.x, 2.4, best.z, 'BÓNG MỜ', '#94A3B8', 14);
        best.hp = 0;
        this.subTargets = this.subTargets.filter((t) => t.hp > 0);
      }
      return true;
    }

    best.hp = Math.max(0, best.hp - damage);
    this.spawnFloat(best.x, 2.5, best.z, isCrit ? `CRIT ${damage}!` : `${damage}`, isCrit ? '#FDE047' : '#60A5FA', isCrit ? 22 : 16);
    this.spawnParticles(best.x, 1.5, best.z, '#60A5FA', 12, 6);

    if (this.subTargets.filter((t) => t.kind === 'core' && t.hp > 0).length === 0) {
      this.arenaRadius = 14.5;
      this.bossStunTimer = 2.8;
      this.subTargets = [];
      this.showBanner('ĐÃ PHÁ 2 LÕI GRAM-SCHMIDT! HỦY SUY BIẾN!');
      this.spawnFloat(this.bossPos.x, 4.2, this.bossPos.z, 'CHOÁNG!', '#FDE047', 24);
    }
    return true;
  }

  private applyBossDamage(damage: number, isCrit: boolean, color: string, isSkill = false) {
    if (this.status !== 'playing') return;
    this.bossHp = Math.max(0, this.bossHp - damage);
    this.bossHurtFlash = 0.14;

    if (isCrit) {
      this.shakeMag = Math.max(this.shakeMag, 11);
    } else if (isSkill) {
      this.shakeMag = Math.max(this.shakeMag, 5);
    }

    this.spawnFloat(
      this.bossPos.x + (Math.random() - 0.5) * 1.8,
      3.5 + Math.random() * 0.8,
      this.bossPos.z,
      isCrit ? `CRIT ${damage}!` : `${damage}`,
      isCrit ? '#FDE047' : color,
      isCrit ? 26 : isSkill ? 20 : 16
    );
    this.spawnParticles(this.bossPos.x, 2.2, this.bossPos.z, isCrit ? '#FBBF24' : color, isCrit ? 18 : 10, 7);

    // Phase 2 transition at 40% HP
    if (this.bossPhase === 1 && this.bossHp > 0 && this.bossHp <= this.config.bossMaxHp * 0.4) {
      this.triggerPhase2();
    }

    if (this.bossHp <= 0) {
      this.status = 'victory';
      this.hitstop = 0.14;
      this.shakeMag = 16;
      playVictoryFanfare(this.config.soundEnabled);
      this.spawnParticles(this.bossPos.x, 2.5, this.bossPos.z, '#FBBF24', 50, 12);
      this.emitHud();
      window.setTimeout(() => {
        if (!this.disposed) {
          this.config.onFinish({
            status: 'victory',
            clearTimeSeconds: Math.round(this.elapsed),
            damageTaken: Math.round(this.damageTaken),
          });
        }
      }, 900);
    }
  }

  private triggerPhase2() {
    this.bossPhase = 2;
    this.hitstop = 0.1;
    this.shakeMag = 14;
    playPhase2Roar(this.config.soundEnabled);
    this.telegraphs = [];
    this.bossAttackCd = 1.6;

    const arch = this.config.boss.archetype;
    if (arch === 'maxwell_overlord') {
      this.showBanner('PHASE 2: SỤP ĐỔ HÀM SÓNG — TÌM BẢN THỂ THẬT!');
      const realIdx = Math.floor(Math.random() * 3);
      this.subTargets = [0, 1, 2].map((i) => {
        const ang = (i * Math.PI * 2) / 3 + this.elapsed;
        return {
          id: `clone-${i}`,
          kind: 'clone',
          isReal: i === realIdx,
          x: Math.cos(ang) * 7.5,
          y: 2.0,
          z: Math.sin(ang) * 7.5 - 1,
          hp: 100,
          maxHp: 100,
          radius: 1.8,
          color: i === realIdx ? '#E879F9' : '#38BDF8',
        };
      });
    } else if (arch === 'jacobian_titan') {
      this.showBanner('PHASE 2: XOÁY STOKES & MƯA CHUỖI PHÂN KỲ!');
      this.vortexActive = true;
    } else if (arch === 'eigen_phantom') {
      this.showBanner('PHASE 2: MA TRẬN SUY BIẾN det=0 — PHÁ 2 LÕI GRAM-SCHMIDT!');
      this.arenaRadius = 9.8;
      this.subTargets = [
        { id: 'gs-core-1', kind: 'core', x: -6.2, y: 1.4, z: 0, hp: 380, maxHp: 380, radius: 1.4, color: '#60A5FA' },
        { id: 'gs-core-2', kind: 'core', x: 6.2, y: 1.4, z: 0, hp: 380, maxHp: 380, radius: 1.4, color: '#60A5FA' },
      ];
    } else {
      this.showBanner('PHASE 2: CẮT TẦNG BẢN VẼ — NÉ 2 MẶT PHẲNG LASER!');
    }
  }

  private showBanner(msg: string) {
    this.activeBanner = msg;
    this.bannerTimer = 4.2;
  }

  private spawnBossAttack() {
    if (this.bossStunTimer > 0) return;
    const arch = this.config.boss.archetype;
    const rawDmg = this.config.boss.atk * (this.config.isRaid ? 1.4 : 1.0);
    playTelegraphWarning(this.config.soundEnabled);

    if (arch === 'maxwell_overlord') {
      if (this.bossPhase === 1) {
        this.telegraphs.push({
          id: this.telegraphId++,
          kind: 'ring',
          x: 0,
          z: -2,
          radius: 9.5,
          innerRadius: 4.5,
          elapsed: 0,
          windup: 1.25,
          activeTime: 0.45,
          damage: rawDmg * 0.9,
          color: '#EF4444',
          hitPlayer: false,
          warned: true,
        });
        this.telegraphs.push({
          id: this.telegraphId++,
          kind: 'line_z',
          x: 0,
          z: this.heroPos.z,
          radius: 15,
          width: 2.6,
          elapsed: 0,
          windup: 1.2,
          activeTime: 0.4,
          damage: rawDmg,
          color: '#EF4444',
          hitPlayer: false,
          warned: true,
        });
      } else {
        for (let i = 0; i < 3; i += 1) {
          this.telegraphs.push({
            id: this.telegraphId++,
            kind: 'circle',
            x: (Math.random() - 0.5) * 14,
            z: (Math.random() - 0.5) * 14,
            radius: 3.1,
            elapsed: 0,
            windup: 1.15,
            activeTime: 0.4,
            damage: rawDmg * 1.15,
            color: '#EF4444',
            hitPlayer: false,
            warned: true,
          });
        }
      }
      return;
    }

    if (arch === 'jacobian_titan') {
      if (this.bossPhase === 1) {
        this.telegraphs.push({
          id: this.telegraphId++,
          kind: 'saddle',
          x: this.heroPos.x,
          z: this.heroPos.z,
          radius: 4.5,
          elapsed: 0,
          windup: 1.3,
          activeTime: 1.8,
          damage: rawDmg * 0.75,
          color: '#10B981',
          hitPlayer: false,
          warned: true,
        });
        this.telegraphs.push({
          id: this.telegraphId++,
          kind: 'polar',
          x: 0,
          z: -2,
          radius: 14,
          angle: Math.atan2(this.heroPos.z + 2, this.heroPos.x),
          width: 2.2,
          elapsed: 0,
          windup: 1.15,
          activeTime: 0.45,
          damage: rawDmg,
          color: '#EF4444',
          hitPlayer: false,
          warned: true,
        });
      } else {
        for (let i = 0; i < 4; i += 1) {
          this.telegraphs.push({
            id: this.telegraphId++,
            kind: 'circle',
            x: this.heroPos.x + (Math.random() - 0.5) * 11,
            z: this.heroPos.z + (Math.random() - 0.5) * 11,
            radius: 2.7,
            elapsed: 0,
            windup: 1.05,
            activeTime: 0.35,
            damage: rawDmg * 1.1,
            color: '#EF4444',
            hitPlayer: false,
            warned: true,
          });
        }
      }
      return;
    }

    if (arch === 'eigen_phantom') {
      const count = this.bossPhase === 2 ? 3 : 2;
      for (let i = 0; i < count; i += 1) {
        this.telegraphs.push({
          id: this.telegraphId++,
          kind: 'circle',
          x: (Math.random() - 0.5) * (this.arenaRadius * 1.3),
          z: (Math.random() - 0.5) * (this.arenaRadius * 1.3),
          radius: 2.9,
          elapsed: 0,
          windup: 1.15,
          activeTime: 0.4,
          damage: rawDmg,
          color: '#EF4444',
          hitPlayer: false,
          warned: true,
        });
      }
      return;
    }

    // ISOMETRIC GOLEM
    if (this.bossPhase === 2) {
      this.telegraphs.push({
        id: this.telegraphId++,
        kind: 'line_x',
        x: 0,
        z: 0,
        radius: 15,
        width: 2.6,
        elapsed: 0,
        windup: 1.3,
        activeTime: 0.5,
        damage: rawDmg * 1.2,
        color: '#EF4444',
        hitPlayer: false,
        warned: true,
      });
      this.telegraphs.push({
        id: this.telegraphId++,
        kind: 'line_z',
        x: 0,
        z: 0,
        radius: 15,
        width: 2.6,
        elapsed: 0,
        windup: 1.3,
        activeTime: 0.5,
        damage: rawDmg * 1.2,
        color: '#EF4444',
        hitPlayer: false,
        warned: true,
      });
    } else {
      this.telegraphs.push({
        id: this.telegraphId++,
        kind: 'circle',
        x: this.heroPos.x,
        z: this.heroPos.z,
        radius: 3.3,
        elapsed: 0,
        windup: 1.15,
        activeTime: 0.4,
        damage: rawDmg,
        color: '#EF4444',
        hitPlayer: false,
        warned: true,
      });
    }
  }

  private damagePlayer(rawBossDamage: number) {
    if (this.status !== 'playing' || this.invulnTimer > 0) return;
    const shieldMult = this.shieldTimer > 0 ? 0.35 : 1.0;
    const mitigated = Math.max(
      5,
      Math.round(computeMitigatedIncomingDamage(rawBossDamage, this.config.combatStats.def) * shieldMult)
    );
    this.heroHp = Math.max(0, this.heroHp - mitigated);
    this.damageTaken += mitigated;
    this.invulnTimer = 0.55;
    this.shakeMag = Math.max(this.shakeMag, 12);
    playPlayerHit(this.config.soundEnabled);
    this.spawnFloat(this.heroPos.x, 2.5, this.heroPos.z, `-${mitigated}`, '#F87171', 20);

    if (this.heroHp <= 0) {
      this.status = 'defeat';
      this.emitHud();
      window.setTimeout(() => {
        if (!this.disposed) {
          this.config.onFinish({
            status: 'defeat',
            clearTimeSeconds: Math.round(this.elapsed),
            damageTaken: Math.round(this.damageTaken),
          });
        }
      }, 900);
    }
  }

  private spawnParticles(x: number, y: number, z: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * 4,
        vz: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 3 + Math.random() * 4,
        color,
      });
    }
  }

  private spawnFloat(x: number, y: number, z: number, text: string, color: string, size: number) {
    this.floats.push({ x, y, z, vy: 2.3, text, color, size, life: 0.95, maxLife: 0.95 });
  }

  private emitHud() {
    this.config.onHudUpdate({
      heroHp: Math.round(this.heroHp),
      heroMaxHp: this.config.combatStats.maxHp,
      heroMp: Math.round(this.heroMp),
      heroMaxMp: this.config.combatStats.maxMp,
      bossHp: Math.round(this.bossHp),
      bossTrailHp: Math.round(this.bossTrailHp),
      bossMaxHp: this.config.bossMaxHp,
      bossPhase: this.bossPhase,
      bossStunnedSec: Math.max(0, Number(this.bossStunTimer.toFixed(1))),
      comboStep: this.comboStep,
      dashCd: Math.max(0, Number(this.dashCd.toFixed(1))),
      skillCds: [
        Math.max(0, Number(this.skillCds[0].toFixed(1))),
        Math.max(0, Number(this.skillCds[1].toFixed(1))),
        Math.max(0, Number(this.skillCds[2].toFixed(1))),
        Math.max(0, Number(this.skillCds[3].toFixed(1))),
      ],
      arenaRadius: this.arenaRadius,
      activeMechanicBanner: this.activeBanner,
      status: this.status,
      damageTaken: Math.round(this.damageTaken),
      elapsedSeconds: Math.round(this.elapsed),
    });
  }

  private update(dt: number) {
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    this.elapsed += dt;
    this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    this.bossTrailHp += (this.bossHp - this.bossTrailHp) * Math.min(1, dt * 4.2);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.activeBanner = null;
    }

    if (this.status === 'playing') {
      // Passive MP regen
      this.heroMp = Math.min(this.config.combatStats.maxMp, this.heroMp + dt * 6.5);

      // Timers
      this.dashCd = Math.max(0, this.dashCd - dt);
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      this.attackCooldown = Math.max(0, this.attackCooldown - dt);
      this.attackArcTimer = Math.max(0, this.attackArcTimer - dt);
      this.bossHurtFlash = Math.max(0, this.bossHurtFlash - dt);
      this.bossStunTimer = Math.max(0, this.bossStunTimer - dt);
      if (this.comboResetTimer > 0) {
        this.comboResetTimer -= dt;
        if (this.comboResetTimer <= 0) this.comboStep = 0;
      }
      for (let i = 0; i < 4; i += 1) {
        this.skillCds[i] = Math.max(0, this.skillCds[i] - dt);
      }

      // Camera rotation Q/E
      if (this.keys.has('KeyQ')) this.camYaw += dt * 1.9;
      if (this.keys.has('KeyE')) this.camYaw -= dt * 1.9;

      // Movement
      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        this.heroPos.x += this.dashDir.x * 22 * dt;
        this.heroPos.z += this.dashDir.z * 22 * dt;
        this.afterImages.push({
          x: this.heroPos.x,
          z: this.heroPos.z,
          yaw: this.heroYaw,
          life: 0.28,
          color: this.config.goldenAuraActive ? '#FBBF24' : '#00F0FF',
        });
      } else {
        let moveX = 0;
        let moveZ = 0;
        if (this.keys.has('KeyW')) moveZ -= 1;
        if (this.keys.has('KeyS')) moveZ += 1;
        if (this.keys.has('KeyA')) moveX -= 1;
        if (this.keys.has('KeyD')) moveX += 1;
        if (moveX !== 0 || moveZ !== 0) {
          const cy = Math.cos(this.camYaw);
          const sy = Math.sin(this.camYaw);
          const wx = moveX * cy + moveZ * sy;
          const wz = -moveX * sy + moveZ * cy;
          const len = Math.hypot(wx, wz) || 1;
          const speed = 7.8;
          this.heroPos.x += (wx / len) * speed * dt;
          this.heroPos.z += (wz / len) * speed * dt;
          this.heroYaw = Math.atan2(wx, wz);
        }
      }

      // Jacobian Titan Phase 2 Stokes vortex tangential pull
      if (this.vortexActive) {
        const dist = Math.hypot(this.heroPos.x, this.heroPos.z) || 1;
        const tx = -this.heroPos.z / dist;
        const tz = this.heroPos.x / dist;
        this.heroPos.x += tx * 1.65 * dt;
        this.heroPos.z += tz * 1.65 * dt;
      }

      // Clamp to arena radius
      const maxR = this.arenaRadius - 0.9;
      const d = Math.hypot(this.heroPos.x, this.heroPos.z);
      if (d > maxR) {
        this.heroPos.x = (this.heroPos.x / d) * maxR;
        this.heroPos.z = (this.heroPos.z / d) * maxR;
      }

      // Gentle Boss hovering motion
      this.bossPos.x = Math.sin(this.elapsed * (this.bossPhase === 2 ? 1.15 : 0.6)) * 2.2;
      this.bossPos.y = 2.2 + Math.sin(this.elapsed * 2.4) * 0.28;

      // Boss attack AI
      this.bossAttackCd -= dt;
      if (this.bossAttackCd <= 0) {
        this.spawnBossAttack();
        this.bossAttackCd = this.bossPhase === 2 ? 3.2 : 4.2;
      }

      // Update Telegraphs & check hit
      for (const tz of this.telegraphs) {
        tz.elapsed += dt;
        const isActive = tz.elapsed >= tz.windup && tz.elapsed <= tz.windup + tz.activeTime;
        if (isActive && !tz.hitPlayer) {
          let hit = false;
          if (tz.kind === 'circle') {
            hit = Math.hypot(this.heroPos.x - tz.x, this.heroPos.z - tz.z) <= tz.radius;
          } else if (tz.kind === 'ring') {
            const dist = Math.hypot(this.heroPos.x - tz.x, this.heroPos.z - tz.z);
            hit = dist <= tz.radius && dist >= (tz.innerRadius || 0);
          } else if (tz.kind === 'line_z') {
            hit = Math.abs(this.heroPos.z - tz.z) <= (tz.width || 2.5) / 2;
          } else if (tz.kind === 'line_x') {
            hit = Math.abs(this.heroPos.x - tz.x) <= (tz.width || 2.5) / 2;
          } else if (tz.kind === 'polar' && tz.angle !== undefined) {
            const dx = this.heroPos.x - tz.x;
            const dz = this.heroPos.z - tz.z;
            const perp = Math.abs(-Math.sin(tz.angle) * dx + Math.cos(tz.angle) * dz);
            hit = perp <= (tz.width || 2.2) / 2;
          } else if (tz.kind === 'saddle') {
            const dist = Math.hypot(this.heroPos.x - tz.x, this.heroPos.z - tz.z);
            if (dist <= tz.radius) {
              const pull = (tz.radius - dist) * 0.45 * dt;
              this.heroPos.x += (tz.x - this.heroPos.x) * pull;
              this.heroPos.z += (tz.z - this.heroPos.z) * pull;
            }
          }
          if (hit) {
            tz.hitPlayer = true;
            this.damagePlayer(tz.damage);
          }
        }
      }
      this.telegraphs = this.telegraphs.filter((tz) => tz.elapsed < tz.windup + tz.activeTime);
    }

    // Update particles / floats / afterimages
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 8 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const f of this.floats) {
      f.y += f.vy * dt;
      f.life -= dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);

    for (const a of this.afterImages) a.life -= dt;
    this.afterImages = this.afterImages.filter((a) => a.life > 0);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private drawBoss(ctx: CanvasRenderingContext2D, cam: Camera3D, w: number, h: number) {
    const bp = this.bossPos;
    const t = this.elapsed;
    const hurt = this.bossHurtFlash > 0;
    const arch = this.config.boss.archetype;
    const accent = hurt ? '#FFFFFF' : this.bossPhase === 2 ? '#EF4444' : this.config.boss.accentColor;

    // Ground shadow
    drawRing3D(ctx, { x: bp.x, y: 0.04, z: bp.z }, 2.6, 'y', cam, w, h, 'rgba(0,0,0,0)', 0, 22, 'rgba(0,0,0,0.45)');

    if (arch === 'maxwell_overlord') {
      drawRing3D(ctx, bp, 2.9, 'x', cam, w, h, hurt ? '#FFF' : '#38BDF8', 3.2, 32, undefined, t * 1.4);
      drawRing3D(ctx, bp, 2.9, 'z', cam, w, h, hurt ? '#FFF' : '#E879F9', 3.2, 32, undefined, -t * 1.4);
      drawRing3D(ctx, bp, 2.0, 'y', cam, w, h, accent, 2.0, 24, 'rgba(56,189,248,0.14)', t * 2.2);
      const cp = project3D(bp, cam, w, h);
      if (cp) {
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(cp.sx, cp.sy, Math.max(12, 1.05 * cp.scale), 0, Math.PI * 2);
        ctx.fillStyle = hurt ? '#FFFFFF' : '#0F172A';
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    } else if (arch === 'jacobian_titan') {
      drawRing3D(ctx, bp, 2.75, 'y', cam, w, h, '#10B981', 3.2, 30, 'rgba(16,185,129,0.15)', t * 1.1);
      drawRing3D(ctx, { x: bp.x, y: bp.y + 1.2, z: bp.z }, 1.65, 'y', cam, w, h, '#F59E0B', 2.4, 24, undefined, -t * 1.7);
      drawWireCube3D(ctx, bp, 2.2, t * 0.8, t * 0.45, cam, w, h, hurt ? 'rgba(255,255,255,0.8)' : 'rgba(16,185,129,0.28)', '#FDE047', 2);
    } else if (arch === 'eigen_phantom') {
      drawWireCube3D(ctx, bp, 2.1, t * 0.7, t * 0.7, cam, w, h, hurt ? 'rgba(255,255,255,0.85)' : 'rgba(30,58,138,0.75)', '#60A5FA', 2.4);
      for (let i = 0; i < 4; i += 1) {
        const a = t * 1.6 + (i * Math.PI) / 2;
        const orb = { x: bp.x + Math.cos(a) * 2.9, y: bp.y + Math.sin(t * 3 + i) * 0.5, z: bp.z + Math.sin(a) * 2.9 };
        drawWireCube3D(ctx, orb, 0.85, -a, t, cam, w, h, 'rgba(59,130,246,0.35)', '#93C5FD', 1.6);
      }
    } else {
      // ISOMETRIC GOLEM — Blueprint cyan-white wireframe style
      drawWireCube3D(ctx, bp, 2.5, t * 0.4, 0, cam, w, h, hurt ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.78)', '#E0F2FE', 2.2);
      drawWireCube3D(ctx, { x: bp.x - 2.15, y: bp.y + 0.5, z: bp.z }, 1.25, t * 0.8, 0.3, cam, w, h, 'rgba(245,158,11,0.2)', '#7DD3FC', 1.9);
      drawWireCube3D(ctx, { x: bp.x + 2.15, y: bp.y + 0.5, z: bp.z }, 1.25, -t * 0.8, -0.3, cam, w, h, 'rgba(245,158,11,0.2)', '#7DD3FC', 1.9);
      drawRing3D(ctx, { x: bp.x, y: bp.y - 1.2, z: bp.z }, 2.4, 'y', cam, w, h, '#38BDF8', 2.5, 16, undefined, t * 1.5);
    }

    // Draw Sub-targets (Maxwell Clones or Gram-Schmidt Cores)
    for (const st of this.subTargets) {
      if (st.hp <= 0) continue;
      if (st.kind === 'clone') {
        const pulse = st.isReal ? 1.0 + Math.sin(t * 14) * 0.14 : 0.72;
        drawRing3D(ctx, { x: st.x, y: 0.06, z: st.z }, 1.6 * pulse, 'y', cam, w, h, st.color, 2.4, 20, undefined, t * 2);
        const p = project3D({ x: st.x, y: st.y, z: st.z }, cam, w, h);
        if (p) {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(8, 0.72 * pulse * p.scale), 0, Math.PI * 2);
          ctx.fillStyle = st.isReal ? 'rgba(232,121,249,0.72)' : 'rgba(56,189,248,0.26)';
          ctx.fill();
          ctx.strokeStyle = st.isReal ? '#FFFFFF' : '#38BDF8';
          ctx.lineWidth = st.isReal ? 2.5 : 1.5;
          ctx.stroke();
        }
      } else {
        drawWireCube3D(ctx, { x: st.x, y: st.y, z: st.z }, 1.45, t * 1.9, t, cam, w, h, 'rgba(59,130,246,0.55)', '#FFFFFF', 2);
        const p = project3D({ x: st.x, y: st.y + 1.5, z: st.z }, cam, w, h);
        if (p) {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(p.sx - 28, p.sy - 6, 56, 8);
          ctx.fillStyle = '#60A5FA';
          ctx.fillRect(p.sx - 28, p.sy - 6, 56 * (st.hp / st.maxHp), 8);
        }
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width / Math.min(2, window.devicePixelRatio || 1);
    const h = this.canvas.height / Math.min(2, window.devicePixelRatio || 1);
    const accent = this.config.boss.accentColor;

    // Sky / backdrop
    ctx.fillStyle = '#060912';
    ctx.fillRect(0, 0, w, h);
    const sky = ctx.createRadialGradient(w / 2, h * 0.35, 30, w / 2, h * 0.5, Math.max(w, h) * 0.7);
    sky.addColorStop(0, `${accent}24`);
    sky.addColorStop(1, 'rgba(6,9,18,0)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Dynamic 3rd-person camera following hero
    const shakeX = (Math.random() - 0.5) * this.shakeMag;
    const shakeY = (Math.random() - 0.5) * this.shakeMag;
    const cam: Camera3D = {
      x: this.heroPos.x * 0.55 + Math.sin(this.camYaw) * 18.5,
      y: 12.2,
      z: this.heroPos.z * 0.55 + Math.cos(this.camYaw) * 18.5,
      lookX: this.heroPos.x * 0.35,
      lookY: 1.3,
      lookZ: this.heroPos.z * 0.25 - 1.5,
      fov: Math.min(w, h) * 0.92,
      shakeX,
      shakeY,
    };

    // Arena Rune Platform
    drawRing3D(ctx, { x: 0, y: 0, z: 0 }, this.arenaRadius, 'y', cam, w, h, this.bossPhase === 2 ? '#EF4444' : accent, 2.8, 48, 'rgba(15,23,42,0.82)');
    drawRing3D(ctx, { x: 0, y: 0.01, z: 0 }, this.arenaRadius * 0.65, 'y', cam, w, h, `${accent}55`, 1.4, 36, undefined, this.elapsed * 0.15);
    drawRing3D(ctx, { x: 0, y: 0.01, z: 0 }, this.arenaRadius * 0.3, 'y', cam, w, h, `${accent}70`, 1.2, 24);

    // Arena floor coordinate lines
    for (let i = -12; i <= 12; i += 4) {
      const len = Math.sqrt(Math.max(0, this.arenaRadius * this.arenaRadius - i * i));
      drawPolygon3D(ctx, [{ x: i, y: 0.01, z: -len }, { x: i, y: 0.01, z: len }], cam, w, h, undefined, 'rgba(51,65,85,0.45)', 1);
      drawPolygon3D(ctx, [{ x: -len, y: 0.01, z: i }, { x: len, y: 0.01, z: i }], cam, w, h, undefined, 'rgba(51,65,85,0.45)', 1);
    }

    // 8 Perimeter Pillars
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * (this.arenaRadius + 1.1);
      const pz = Math.sin(a) * (this.arenaRadius + 1.1);
      drawWireCube3D(ctx, { x: px, y: 1.9, z: pz }, 1.15, a, 0, cam, w, h, 'rgba(15,23,42,0.9)', `${accent}66`, 1.2);
    }

    // Red Ground AoE Telegraphs
    for (const tz of this.telegraphs) {
      const fillRatio = Math.min(1, tz.elapsed / tz.windup);
      const detonating = tz.elapsed >= tz.windup;
      const fillCol = detonating ? 'rgba(239,68,68,0.68)' : `rgba(239,68,68,${0.12 + fillRatio * 0.28})`;
      const strokeCol = detonating ? '#FEF08A' : tz.color;

      if (tz.kind === 'circle' || tz.kind === 'saddle') {
        drawRing3D(ctx, { x: tz.x, y: 0.05, z: tz.z }, tz.radius, 'y', cam, w, h, strokeCol, 2, 28, fillCol);
        drawRing3D(ctx, { x: tz.x, y: 0.06, z: tz.z }, tz.radius * fillRatio, 'y', cam, w, h, '#FCA5A5', 1.4, 24);
      } else if (tz.kind === 'ring') {
        drawRing3D(ctx, { x: tz.x, y: 0.05, z: tz.z }, tz.radius, 'y', cam, w, h, strokeCol, 2.2, 32, fillCol);
        drawRing3D(ctx, { x: tz.x, y: 0.06, z: tz.z }, tz.innerRadius || 4, 'y', cam, w, h, '#0B0F19', 2, 28, 'rgba(15,23,42,0.7)');
      } else if (tz.kind === 'line_z') {
        const hw = (tz.width || 2.5) / 2;
        drawPolygon3D(
          ctx,
          [{ x: -tz.radius, y: 0.06, z: tz.z - hw }, { x: tz.radius, y: 0.06, z: tz.z - hw }, { x: tz.radius, y: 0.06, z: tz.z + hw }, { x: -tz.radius, y: 0.06, z: tz.z + hw }],
          cam, w, h, fillCol, strokeCol, 2
        );
      } else if (tz.kind === 'line_x') {
        const hw = (tz.width || 2.5) / 2;
        drawPolygon3D(
          ctx,
          [{ x: tz.x - hw, y: 0.06, z: -tz.radius }, { x: tz.x + hw, y: 0.06, z: -tz.radius }, { x: tz.x + hw, y: 0.06, z: tz.radius }, { x: tz.x - hw, y: 0.06, z: tz.radius }],
          cam, w, h, fillCol, strokeCol, 2
        );
      } else if (tz.kind === 'polar' && tz.angle !== undefined) {
        const ca = Math.cos(tz.angle);
        const sa = Math.sin(tz.angle);
        const hw = (tz.width || 2.2) / 2;
        const nx = -sa * hw;
        const nz = ca * hw;
        drawPolygon3D(
          ctx,
          [
            { x: tz.x + nx, y: 0.06, z: tz.z + nz },
            { x: tz.x + ca * tz.radius + nx, y: 0.06, z: tz.z + sa * tz.radius + nz },
            { x: tz.x + ca * tz.radius - nx, y: 0.06, z: tz.z + sa * tz.radius - nz },
            { x: tz.x - nx, y: 0.06, z: tz.z - nz },
          ],
          cam, w, h, fillCol, strokeCol, 2
        );
      }
    }

    // Dash Afterimages
    for (const a of this.afterImages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, a.life * 1.8);
      drawHeroModel3D(ctx, { x: a.x, y: 0, z: a.z }, a.yaw, this.elapsed, a.color, false, cam, w, h, { dashFlash: true });
      ctx.restore();
    }

    // Depth-order Boss vs Hero
    const bossDepth = project3D(this.bossPos, cam, w, h)?.depth || 0;
    const heroDepth = project3D(this.heroPos, cam, w, h)?.depth || 0;
    const moving = this.keys.has('KeyW') || this.keys.has('KeyA') || this.keys.has('KeyS') || this.keys.has('KeyD');
    const drawHero = () =>
      drawHeroModel3D(ctx, this.heroPos, this.heroYaw, this.elapsed, this.config.weaponGlowColor, this.config.goldenAuraActive, cam, w, h, {
        dashFlash: this.invulnTimer > 0,
        moving,
        attackArc: this.attackArcTimer > 0 ? { progress: 1 - this.attackArcTimer / 0.24, comboStep: this.comboStep } : undefined,
        secondaryWeaponGlowColor: this.config.secondaryWeaponGlowColor,
      });

    if (bossDepth > heroDepth) {
      this.drawBoss(ctx, cam, w, h);
      drawHero();
    } else {
      drawHero();
      this.drawBoss(ctx, cam, w, h);
    }

    // Shield bubble around hero
    if (this.shieldTimer > 0) {
      drawRing3D(ctx, { x: this.heroPos.x, y: 1.1, z: this.heroPos.z }, 1.35, 'y', cam, w, h, '#10B981', 2.4, 24, 'rgba(16,185,129,0.14)', this.elapsed * 3);
    }

    // Particles
    for (const p of this.particles) {
      const pp = project3D(p, cam, w, h);
      if (!pp) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pp.sx, pp.sy, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Damage Numbers
    for (const f of this.floats) {
      const fp = project3D(f, cam, w, h);
      if (!fp) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `800 ${f.size}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, fp.sx, fp.sy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fp.sx, fp.sy);
      ctx.restore();
    }
  }

  private loop = (ts: number) => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    this.update(dt);
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.canvas.removeEventListener('contextmenu', this.boundContextMenu);
    window.removeEventListener('resize', this.boundResize);
    this.particles = [];
    this.floats = [];
    this.telegraphs = [];
    this.afterImages = [];
    this.subTargets = [];
    this.canvas.width = 0;
    this.canvas.height = 0;
  }
}
