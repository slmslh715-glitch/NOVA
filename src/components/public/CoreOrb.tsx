"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Particle = {
  radius: number;
  angle: number;
  speed: number;
  size: number;
  alpha: number;
  rgb: string;
  flare: boolean;
};

export function CoreOrb({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const COUNT = 560;
    const palette = [
      { rgb: "176, 198, 240", chance: 0.5 },
      { rgb: "120, 160, 235", chance: 0.26 },
      { rgb: "76, 141, 255", chance: 0.17 },
      { rgb: "98, 224, 255", chance: 0.07 },
    ];
    const pickColor = () => {
      let r = Math.random();
      for (const c of palette) {
        if (r < c.chance) return c.rgb;
        r -= c.chance;
      }
      return palette[0].rgb;
    };

    const particles: Particle[] = Array.from({ length: COUNT }, () => {
      const t = Math.pow(Math.random(), 0.64);
      const radius = 0.19 + t * 0.79;
      const arm = Math.floor(Math.random() * 3);
      const angle = arm * ((Math.PI * 2) / 3) + radius * 5.4 + (Math.random() - 0.5) * 1.05;
      const speed = (0.28 / Math.pow(radius, 1.32)) * (0.65 + Math.random() * 0.7);
      return {
        radius,
        angle,
        speed,
        size: 0.5 + Math.random() * Math.random() * 2.1,
        alpha: 0.1 + Math.random() * 0.55,
        rgb: pickColor(),
        flare: Math.random() < 0.09,
      };
    });

    let width = 0;
    let height = 0;
    let raf = 0;
    let running = true;
    let inView = true;
    let time = 0;
    let last = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const R = Math.min(width, height) / 2;
      const px = pointer.x;
      const py = pointer.y;
      const pulse = 1 + Math.sin(time * 1.7) * 0.045;

      // Ambient halo
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      halo.addColorStop(0, "rgba(70, 120, 255, 0.22)");
      halo.addColorStop(0.42, "rgba(48, 84, 210, 0.09)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Orbiting particle vortex, tilted like a disc seen from above
      ctx.save();
      ctx.translate(cx + px * 12, cy + py * 12);
      ctx.rotate(-0.34);
      ctx.scale(1, 0.6);

      for (const p of particles) {
        const a = p.angle + time * p.speed;
        const r = p.radius * R * 0.96;
        const x1 = Math.cos(a) * r;
        const y1 = Math.sin(a) * r;
        const trail = Math.min(0.28, 0.16 + p.speed * 0.14);
        const a0 = a - trail;
        const x0 = Math.cos(a0) * r;
        const y0 = Math.sin(a0) * r;
        const edgeFade = p.radius > 0.82 ? Math.max(0, 1 - (p.radius - 0.82) / 0.2) : 1;
        const alpha = p.alpha * edgeFade * (p.flare ? 1 : 0.85 + Math.sin(time * 1.3 + p.angle * 5) * 0.15);
        if (alpha <= 0.01) continue;

        ctx.strokeStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = p.flare ? p.size * 1.5 : p.size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        if (p.flare) {
          ctx.fillStyle = `rgba(${p.rgb}, ${(alpha * 0.9).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x1, y1, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Faint orbit ring
      ctx.strokeStyle = "rgba(140, 175, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.52, R * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Orbiting satellite dot on the ring
      const satAngle = time * 0.42;
      const sx = cx + Math.cos(satAngle) * R * 0.52;
      const sy = cy + Math.sin(satAngle) * R * 0.52 * 0.6;
      ctx.fillStyle = "rgba(160, 205, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(sx + px * 12, sy + py * 6, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Luminous core
      const coreX = cx + px * 5;
      const coreY = cy + py * 5;
      const coreR = R * 0.36 * pulse;
      const glow = ctx.createRadialGradient(coreX, coreY, 0, coreX, coreY, coreR);
      glow.addColorStop(0, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.13, "rgba(214, 233, 255, 0.96)");
      glow.addColorStop(0.32, "rgba(110, 168, 255, 0.72)");
      glow.addColorStop(0.6, "rgba(66, 116, 245, 0.22)");
      glow.addColorStop(1, "rgba(20, 40, 120, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(coreX, coreY, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Lens streak
      const streak = ctx.createLinearGradient(coreX - R * 0.62, coreY, coreX + R * 0.62, coreY);
      streak.addColorStop(0, "rgba(100, 160, 255, 0)");
      streak.addColorStop(0.5, "rgba(160, 205, 255, 0.5)");
      streak.addColorStop(1, "rgba(100, 160, 255, 0)");
      ctx.fillStyle = streak;
      ctx.fillRect(coreX - R * 0.62, coreY - 0.6, R * 1.24, 1.2);

      // White-hot center
      ctx.fillStyle = "rgba(255, 255, 255, 1)";
      ctx.beginPath();
      ctx.arc(coreX, coreY, R * 0.042 * pulse, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      if (inView) {
        time += reduced ? 0 : dt;
        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;
        draw();
      }
      if (reduced) return;
      raf = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);

    window.addEventListener("pointermove", onPointer, { passive: true });
    draw();
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
    />
  );
}
