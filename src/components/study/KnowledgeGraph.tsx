import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  Maximize2,
  Minus,
  PlayCircle,
  Plus,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { nodeProgressKey } from '../../db/database';
import type {
  NodeProgressRecord,
  NodeStatus,
  SubjectDefinition,
} from '../../types';

const NODE_W = 240;
const NODE_H = 108;

const VISUAL_STATUS: Record<
  NodeStatus,
  { label: string; border: string; bg: string; badge: string; icon: React.ReactNode; miniColor: string }
> = {
  locked: {
    label: 'Chưa mở khóa',
    border: 'border-slate-700/90',
    bg: 'bg-slate-950/92',
    badge: 'bg-slate-800 text-slate-400',
    icon: <Lock className="h-3 w-3" />,
    miniColor: '#475569',
  },
  available: {
    label: 'Đang học',
    border: 'border-sky-400/60',
    bg: 'bg-slate-900/95',
    badge: 'bg-sky-500/20 text-sky-300',
    icon: <PlayCircle className="h-3 w-3" />,
    miniColor: '#38BDF8',
  },
  learning: {
    label: 'Đang học',
    border: 'border-cyan-400/80',
    bg: 'bg-cyan-950/55',
    badge: 'bg-cyan-500/20 text-cyan-200',
    icon: <PlayCircle className="h-3 w-3" />,
    miniColor: '#00F0FF',
  },
  review_due: {
    label: 'Cần ôn tập',
    border: 'border-amber-400/80',
    bg: 'bg-amber-950/45',
    badge: 'bg-amber-500/20 text-amber-200',
    icon: <RefreshCw className="h-3 w-3" />,
    miniColor: '#F59E0B',
  },
  mastered: {
    label: 'Đã tinh thông',
    border: 'border-emerald-400/80',
    bg: 'bg-emerald-950/45',
    badge: 'bg-emerald-500/20 text-emerald-200',
    icon: <CheckCircle2 className="h-3 w-3" />,
    miniColor: '#10B981',
  },
};

interface KnowledgeGraphProps {
  subject: SubjectDefinition;
  nodeProgressMap: Record<string, NodeProgressRecord>;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
}

export function KnowledgeGraph({
  subject,
  nodeProgressMap,
  selectedNodeId,
  onSelectNode,
}: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [viewport, setViewport] = useState({ x: 40, y: 80, zoom: 0.92 });
  const [containerSize, setContainerSize] = useState({ w: 1100, h: 600 });

  const dragStateRef = useRef<
    | { kind: 'pan'; startX: number; startY: number; origX: number; origY: number }
    | { kind: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number; moved: boolean }
    | null
  >(null);

  // Khởi tạo vị trí node khi đổi môn học
  useEffect(() => {
    const map: Record<string, { x: number; y: number }> = {};
    subject.nodes.forEach((n, idx) => {
      map[n.id] = {
        x: n.position?.x ?? 80 + idx * 270,
        y: n.position?.y ?? 180,
      };
    });
    setPositions(map);
  }, [subject]);

  // Theo dõi kích thước container cho Fit View và MiniMap
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => setContainerSize({ w: el.clientWidth || 1100, h: el.clientHeight || 600 });
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitView = useCallback(() => {
    const coords = subject.nodes.map((n, i) => positions[n.id] || n.position || { x: 80 + i * 270, y: 180 });
    if (coords.length === 0) return;

    const minX = Math.min(...coords.map((c) => c.x));
    const minY = Math.min(...coords.map((c) => c.y));
    const maxX = Math.max(...coords.map((c) => c.x + NODE_W));
    const maxY = Math.max(...coords.map((c) => c.y + NODE_H));

    const pad = 70;
    const graphW = Math.max(100, maxX - minX + pad * 2);
    const graphH = Math.max(100, maxY - minY + pad * 2);
    const scale = Math.min(1.15, Math.max(0.45, Math.min(containerSize.w / graphW, containerSize.h / graphH)));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setViewport({
      zoom: scale,
      x: containerSize.w / 2 - centerX * scale,
      y: containerSize.h / 2 - centerY * scale,
    });
  }, [subject.nodes, positions, containerSize]);

  // Auto fit sau khi mount môn mới
  useEffect(() => {
    const id = window.setTimeout(() => fitView(), 20);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject.id, containerSize.w]);

  const edges = useMemo(() => {
    const list: Array<{
      id: string;
      fromId: string;
      toId: string;
      unlocked: boolean;
      path: string;
    }> = [];

    for (const n of subject.nodes) {
      const toPos = positions[n.id] || n.position;
      if (!toPos) continue;
      for (const prereqId of n.prerequisites) {
        const fromPos = positions[prereqId] || subject.nodes.find((x) => x.id === prereqId)?.position;
        if (!fromPos) continue;
        const x1 = fromPos.x + NODE_W;
        const y1 = fromPos.y + NODE_H / 2;
        const x2 = toPos.x;
        const y2 = toPos.y + NODE_H / 2;
        const dx = Math.max(60, Math.abs(x2 - x1) * 0.5);
        const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
        const unlocked = nodeProgressMap[nodeProgressKey(subject.id, prereqId)]?.status === 'mastered';
        list.push({ id: `${prereqId}->${n.id}`, fromId: prereqId, toId: n.id, unlocked, path });
      }
    }
    return list;
  }, [subject, positions, nodeProgressMap]);

  const bounds = useMemo(() => {
    const coords = subject.nodes.map((n, i) => positions[n.id] || n.position || { x: 80 + i * 270, y: 180 });
    const minX = Math.min(0, ...coords.map((c) => c.x - 60));
    const minY = Math.min(0, ...coords.map((c) => c.y - 60));
    const maxX = Math.max(1200, ...coords.map((c) => c.x + NODE_W + 60));
    const maxY = Math.max(460, ...coords.map((c) => c.y + NODE_H + 60));
    return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
  }, [subject.nodes, positions]);

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      setViewport((v) => ({ ...v, x: drag.origX + dx, y: drag.origY + dy }));
    } else {
      const dx = (e.clientX - drag.startX) / viewport.zoom;
      const dy = (e.clientY - drag.startY) / viewport.zoom;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) {
        drag.moved = true;
      }
      setPositions((prev) => ({
        ...prev,
        [drag.nodeId]: { x: drag.origX + dx, y: drag.origY + dy },
      }));
    }
  };

  const handlePointerUp = () => {
    const drag = dragStateRef.current;
    if (drag && drag.kind === 'node' && !drag.moved) {
      onSelectNode(drag.nodeId);
    }
    dragStateRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    setViewport((v) => {
      const nextZoom = Math.min(1.6, Math.max(0.45, v.zoom * factor));
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { ...v, zoom: nextZoom };
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const wx = (mx - v.x) / v.zoom;
      const wy = (my - v.y) / v.zoom;
      return {
        zoom: nextZoom,
        x: mx - wx * nextZoom,
        y: my - wy * nextZoom,
      };
    });
  };

  const zoomStep = (delta: number) => {
    setViewport((v) => {
      const nextZoom = Math.min(1.6, Math.max(0.45, v.zoom + delta));
      const wx = (containerSize.w / 2 - v.x) / v.zoom;
      const wy = (containerSize.h / 2 - v.y) / v.zoom;
      return {
        zoom: nextZoom,
        x: containerSize.w / 2 - wx * nextZoom,
        y: containerSize.h / 2 - wy * nextZoom,
      };
    });
  };

  const dotStep = Math.max(12, 22 * viewport.zoom);
  const miniW = 176;
  const miniH = 104;
  const miniScale = Math.min(miniW / bounds.w, miniH / bounds.h);

  return (
    <div className="space-y-3">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
            Chưa mở khóa
          </span>
          <span className="inline-flex items-center gap-1.5 text-cyan-200">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
            Đang học / Sẵn sàng
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-200">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Cần ôn tập
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-200">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Đã tinh thông
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          Kéo nền để di chuyển · Cuộn để phóng to · Kéo/nhấn node để mở Học liệu Bản chất
        </span>
      </div>

      {/* Explicit h-[600px] interactive canvas */}
      <div
        id="knowledge-graph-container"
        ref={containerRef}
        onWheel={handleWheel}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.graphSurface === 'true') {
            dragStateRef.current = {
              kind: 'pan',
              startX: e.clientX,
              startY: e.clientY,
              origX: viewport.x,
              origY: viewport.y,
            };
          }
        }}
        className="relative h-[600px] w-full cursor-grab select-none overflow-hidden rounded-2xl border border-slate-800 bg-[#070B14] shadow-2xl active:cursor-grabbing"
        style={{
          backgroundImage: 'radial-gradient(rgba(51, 65, 85, 0.55) 1.2px, transparent 1.2px)',
          backgroundSize: `${dotStep}px ${dotStep}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }}
      >
        <div
          data-graph-surface="true"
          className="absolute left-0 top-0 origin-top-left"
          style={{
            transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          }}
        >
          {/* Prerequisite SVG edges */}
          <svg
            width={bounds.maxX + 400}
            height={bounds.maxY + 400}
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
          >
            <defs>
              <marker id="arrow-locked" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#64748B" />
              </marker>
              <marker id="arrow-unlocked" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#10B981" />
              </marker>
            </defs>
            {edges.map((edge) => (
              <path
                key={edge.id}
                d={edge.path}
                fill="none"
                stroke={edge.unlocked ? '#10B981' : '#475569'}
                strokeWidth={edge.unlocked ? 2.6 : 1.9}
                strokeDasharray={edge.unlocked ? '7 5' : undefined}
                markerEnd={edge.unlocked ? 'url(#arrow-unlocked)' : 'url(#arrow-locked)'}
              >
                {edge.unlocked && (
                  <animate
                    attributeName="stroke-dashoffset"
                    from="24"
                    to="0"
                    dur="1.4s"
                    repeatCount="indefinite"
                  />
                )}
              </path>
            ))}
          </svg>

          {/* Draggable Skill Tree Nodes */}
          {subject.nodes.map((node, idx) => {
            const pos = positions[node.id] || node.position || { x: 80 + idx * 270, y: 180 };
            const rec = nodeProgressMap[nodeProgressKey(subject.id, node.id)];
            const status: NodeStatus =
              rec?.status || (node.prerequisites.length === 0 ? 'available' : 'locked');
            const meta = VISUAL_STATUS[status];
            const selected = node.id === selectedNodeId;

            return (
              <button
                key={node.id}
                type="button"
                id={`kg-node-${node.id}`}
                data-node-id={node.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  dragStateRef.current = {
                    kind: 'node',
                    nodeId: node.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: pos.x,
                    origY: pos.y,
                    moved: false,
                  };
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
                    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
                  }
                  handlePointerUp();
                }}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: NODE_W,
                  minHeight: NODE_H,
                }}
                className={`absolute rounded-xl border-2 p-3.5 text-left shadow-xl backdrop-blur-md transition-shadow ${meta.border} ${meta.bg} ${
                  selected ? 'ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#070B14]' : 'hover:border-cyan-400/60'
                } ${status === 'locked' ? 'opacity-85' : ''}`}
              >
                {/* Left & Right Ports */}
                <span className="absolute -left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-slate-950 bg-cyan-400" />
                <span className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-slate-950 bg-cyan-400" />

                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase text-slate-400">
                    Tầng {node.tier}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${meta.badge}`}>
                    {meta.icon}
                    {status === 'available' ? 'Sẵn sàng' : meta.label}
                  </span>
                </div>
                <div className="mt-2 font-display text-[13px] font-bold leading-snug text-white">
                  {node.title}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> ~{node.estimatedMinutes}p
                  </span>
                  {node.unlockedSkillId && (
                    <span className="inline-flex items-center gap-1 font-medium text-cyan-300">
                      <Zap className="h-3 w-3" /> Kỹ năng 3D
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom-left Controls */}
        <div className="absolute bottom-4 left-4 flex flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-slate-900/95 shadow-lg">
          <button
            type="button"
            onClick={() => zoomStep(0.15)}
            className="flex h-8 w-8 items-center justify-center border-b border-slate-800 text-slate-200 hover:bg-slate-800"
            title="Phóng to"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomStep(-0.15)}
            className="flex h-8 w-8 items-center justify-center border-b border-slate-800 text-slate-200 hover:bg-slate-800"
            title="Thu nhỏ"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={fitView}
            className="flex h-8 w-8 items-center justify-center text-cyan-300 hover:bg-slate-800"
            title="Căn vừa khung hình"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Bottom-right MiniMap */}
        <div className="pointer-events-none absolute bottom-4 right-4 hidden overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/90 p-2 shadow-lg sm:block">
          <svg width={miniW} height={miniH}>
            {subject.nodes.map((node, i) => {
              const p = positions[node.id] || node.position || { x: 80 + i * 270, y: 180 };
              const rec = nodeProgressMap[nodeProgressKey(subject.id, node.id)];
              const status: NodeStatus = rec?.status || (node.prerequisites.length === 0 ? 'available' : 'locked');
              return (
                <rect
                  key={node.id}
                  x={(p.x - bounds.minX) * miniScale}
                  y={(p.y - bounds.minY) * miniScale}
                  width={NODE_W * miniScale}
                  height={NODE_H * miniScale}
                  rx={3}
                  fill={VISUAL_STATUS[status].miniColor}
                  opacity={node.id === selectedNodeId ? 1 : 0.72}
                />
              );
            })}
            <rect
              x={((-viewport.x / viewport.zoom) - bounds.minX) * miniScale}
              y={((-viewport.y / viewport.zoom) - bounds.minY) * miniScale}
              width={(containerSize.w / viewport.zoom) * miniScale}
              height={(containerSize.h / viewport.zoom) * miniScale}
              fill="rgba(0, 240, 255, 0.08)"
              stroke="rgba(0, 240, 255, 0.6)"
              strokeWidth={1}
            />
          </svg>
        </div>

        {/* Zoom badge */}
        <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-slate-800 bg-slate-950/85 px-2.5 py-1 font-mono text-[10px] text-slate-300">
          {Math.round(viewport.zoom * 100)}% · {subject.nodes.length} node
        </div>
      </div>
    </div>
  );
}
