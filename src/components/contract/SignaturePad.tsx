import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PenTool, RotateCcw, Trash2 } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

interface SignaturePadProps {
  id: string;
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  value: string;
  onChange: (dataUrl: string) => void;
}

const LOGICAL_WIDTH = 600;
const LOGICAL_HEIGHT = 180;

export const SignaturePad: React.FC<SignaturePadProps> = ({
  id,
  label,
  required = false,
  helperText,
  error,
  value,
  onChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Point[][]>([]);
  const activeStrokeRef = useRef<Point[] | null>(null);
  const [hasInk, setHasInk] = useState(Boolean(value));

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 2.6;

    const allStrokes = strokesRef.current;
    for (const stroke of allStrokes) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      if (stroke.length === 1) {
        ctx.arc(stroke[0].x, stroke[0].y, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = '#0a0a0a';
        ctx.fill();
        continue;
      }
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length - 1; i++) {
        const midX = (stroke[i].x + stroke[i + 1].x) / 2;
        const midY = (stroke[i].y + stroke[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke[i].x, stroke[i].y, midX, midY);
      }
      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }, []);

  // Configure crisp internal canvas resolution once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = LOGICAL_WIDTH;
    canvas.height = LOGICAL_HEIGHT;
    redraw();
  }, [redraw]);

  // Sync external clear
  useEffect(() => {
    if (!value && strokesRef.current.length > 0) {
      strokesRef.current = [];
      setHasInk(false);
      redraw();
    }
  }, [value, redraw]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  };

  const commitCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (strokesRef.current.length === 0) {
      setHasInk(false);
      onChange('');
      return;
    }
    setHasInk(true);
    // Export PNG data URL (typically 4–20 KB)
    onChange(canvas.toDataURL('image/png'));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const point = getCanvasPoint(e);
    const stroke: Point[] = [point];
    activeStrokeRef.current = stroke;
    strokesRef.current = [...strokesRef.current, stroke];
    setHasInk(true);
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    e.preventDefault();
    stroke.push(getCanvasPoint(e));
    redraw();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
    activeStrokeRef.current = null;
    commitCanvas();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    redraw();
    commitCanvas();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    redraw();
    commitCanvas();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-white">
          {label}
          {required && <span className="text-red-400 ml-1">*</span>}
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!hasInk}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Undo last stroke"
          >
            <RotateCcw className="w-3 h-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasInk}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider text-white/60 hover:text-red-300 bg-white/5 hover:bg-red-500/10 border border-white/10 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Clear signature"
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        </div>
      </div>

      <div
        className={`relative rounded-2xl overflow-hidden bg-zinc-50 border-2 transition-colors ${
          error
            ? 'border-red-500/80'
            : hasInk
              ? 'border-ice-blue/70'
              : 'border-white/20 hover:border-ice-blue/50'
        }`}
      >
        {/* Subtle signature baseline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-6 right-6 bottom-7 border-b border-dashed border-zinc-400/70"
        />

        {/* Placeholder hint when empty */}
        {!hasInk && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-zinc-400 select-none"
          >
            <PenTool className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em]">
              Sign Here
            </span>
          </div>
        )}

        <canvas
          id={id}
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          role="img"
          aria-label={`${label} signature canvas`}
          className="relative z-10 w-full h-[150px] sm:h-[170px] touch-none cursor-crosshair block"
        />
      </div>

      <div className="flex items-center justify-between gap-2 min-h-[16px]">
        {error ? (
          <p className="text-xs text-red-400">{error}</p>
        ) : (
          <p className="text-[11px] text-white/40">
            {helperText || 'Draw your signature using your finger, stylus, or mouse.'}
          </p>
        )}
      </div>
    </div>
  );
};
