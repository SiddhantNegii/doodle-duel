import { useCallback, useEffect, useRef, useState } from 'react';

export const COLORS = ['#0B0614', '#FFFFFF', '#E5243B', '#FF2E88', '#FF8A3D', '#FFC531', '#B6FF3B', '#22C55E', '#00E0C6', '#3B82F6', '#8B5CF6', '#8B5A2B'];
export const SIZES = [4, 10, 22];
const DEFAULT_TOOL = { color: COLORS[0], size: SIZES[1], erase: false };
const BASE_WIDTH = 800;
const START_GRACE_MS = 400;

function paint(ctx, stroke, from, { width, height }) {
  const { points } = stroke;
  if (!points.length) return;
  const start = points[Math.max(0, from - 1)];
  ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = (stroke.size * width) / BASE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(start[0] * width, start[1] * height);
  for (let i = from; i < points.length; i++) ctx.lineTo(points[i][0] * width, points[i][1] * height);
  if (points.length === 1) ctx.lineTo(start[0] * width + 0.01, start[1] * height);
  ctx.stroke();
}

export default function useCanvas(socket, canDraw) {
  const canvasRef = useRef(null);
  const strokes = useRef([]);
  const size = useRef({ width: 0, height: 0 });
  const [tool, setTool] = useState(DEFAULT_TOOL);
  const live = useRef({});
  const enabledAt = useRef(0);
  live.current = { socket, canDraw, tool };

  const extend = useCallback((stroke, from) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) paint(ctx, stroke, from, size.current);
  }, []);

  const redraw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size.current.width, size.current.height);
    strokes.current.forEach(stroke => paint(ctx, stroke, 0, size.current));
  }, []);

  useEffect(() => {
    if (!canDraw) return;
    setTool(DEFAULT_TOOL);
    enabledAt.current = performance.now();
  }, [canDraw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      size.current = { width, height };
      redraw();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [redraw]);

  useEffect(() => {
    if (!socket) return;
    const handlers = {
      'stroke:start': (stroke) => {
        strokes.current.push(stroke);
        extend(stroke, 0);
      },
      'stroke:points': ({ points }) => {
        const stroke = strokes.current.at(-1);
        if (!stroke) return;
        const from = stroke.points.length;
        stroke.points.push(...points);
        extend(stroke, from);
      },
      'stroke:undo': () => {
        strokes.current.pop();
        redraw();
      },
      'canvas:clear': () => {
        strokes.current = [];
        redraw();
      },
      'canvas:sync': (list) => {
        strokes.current = list;
        redraw();
      }
    };
    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    return () => Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
  }, [socket, extend, redraw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    let active = null;
    let pending = [];
    let frame = 0;

    const pointOf = (e) => {
      const rect = canvas.getBoundingClientRect();
      return [+((e.clientX - rect.left) / rect.width).toFixed(4), +((e.clientY - rect.top) / rect.height).toFixed(4)];
    };

    const flush = () => {
      frame = 0;
      if (pending.length) live.current.socket?.emit('stroke:points', { points: pending });
      pending = [];
    };

    const down = (e) => {
      if (!live.current.canDraw || performance.now() - enabledAt.current < START_GRACE_MS) return;
      canvas.setPointerCapture(e.pointerId);
      active = { ...live.current.tool, points: [pointOf(e)] };
      strokes.current.push(active);
      extend(active, 0);
      live.current.socket?.emit('stroke:start', { ...active, points: [...active.points] });
    };

    const move = (e) => {
      if (!live.current.canDraw) active = null;
      if (!active) return;
      const coalesced = e.getCoalescedEvents?.();
      const from = active.points.length;
      for (const event of coalesced?.length ? coalesced : [e]) {
        const point = pointOf(event);
        active.points.push(point);
        pending.push(point);
      }
      extend(active, from);
      if (!frame) frame = requestAnimationFrame(flush);
    };

    const up = () => {
      if (!active) return;
      active = null;
      cancelAnimationFrame(frame);
      flush();
    };

    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
    Object.entries(events).forEach(([name, fn]) => canvas.addEventListener(name, fn));
    return () => Object.entries(events).forEach(([name, fn]) => canvas.removeEventListener(name, fn));
  }, [extend]);

  const undo = () => {
    if (!strokes.current.pop()) return;
    redraw();
    socket?.emit('stroke:undo');
  };

  const clear = () => {
    strokes.current = [];
    redraw();
    socket?.emit('canvas:clear');
  };

  return { canvasRef, tool, setTool, undo, clear };
}
