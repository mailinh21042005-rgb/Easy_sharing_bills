"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const W = 1200;
const H = 800;
const STEP = 1000 / 60;
const CONTROL_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
const SHIP_SPEED = 6;
type Body = { x: number; y: number; dx: number; dy: number; r: number };
type Portal = { x: number; y: number; frames: number };
type Burst = { x: number; y: number; frames: number; size: number };
type Game = { ship: Body & { angle: number }; rocks: Body[]; bullets: Body[]; cooldown: number; protection: number; score: number; hits: number; frames: number; portalClock: number; triggerAt: number; black: Portal | null; white: Portal | null; capture: number; hidden: number; spin: number; edgeFrames: number; bursts: Burst[] };

function makeGame(): Game {
  return { ship: { x: W / 2, y: H / 2, dx: 0, dy: 0, r: 20, angle: 0 }, rocks: [], bullets: [], cooldown: 0, protection: 0, score: 0, hits: 0, frames: 0, portalClock: 0, triggerAt: 1980 + Math.floor(Math.random() * 720), black: null, white: null, capture: 0, hidden: 0, spin: 0, edgeFrames: 0, bursts: [] };
}
function rock(x: number, y: number, r: number, angle: number, speed: number): Body {
  return { x, y, r, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed };
}
function spawn(): Body {
  const edge = Math.floor(Math.random() * 4);
  const x = edge === 0 ? -30 : edge === 1 ? W + 30 : Math.random() * W;
  const y = edge === 2 ? -30 : edge === 3 ? H + 30 : Math.random() * H;
  const r = Math.random() < 0.5 ? 25 : 15;
  const angle = Math.atan2(H / 2 - y, W / 2 - x) + (Math.random() - 0.5) * 1.2;
  return rock(x, y, r, angle, r === 25 ? 2.5 + Math.random() * 1.5 : 4 + Math.random() * 2);
}
function outside(b: Body, margin = 0) {
  return b.x < -margin || b.x > W + margin || b.y < -margin || b.y > H + margin;
}
function collide(a: Body, b: Body) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r) ** 2;
}
function burst(g: Game, x: number, y: number, size: number) {
  g.bursts.push({ x, y, size, frames: 30 });
}
function updatePortals(g: Game) {
  const p = g.ship;
  if (g.black && --g.black.frames <= 0) g.black = null;
  if (g.white && --g.white.frames <= 0) g.white = null;
  if (g.hidden > 0) {
    if (--g.hidden === 0 && g.white) {
      const angle = Math.random() * Math.PI * 2;
      Object.assign(p, { x: g.white.x, y: g.white.y, dx: Math.cos(angle) * 2.5, dy: Math.sin(angle) * 2.5 });
      g.spin = 80 * Math.PI / 180;
      g.protection = 150;
    }
    return;
  }
  if (g.capture > 0) {
    if (g.black) {
      p.dx = Math.max(-8, Math.min(8, p.dx + (g.black.x - p.x) * 0.02)) * 0.95;
      p.dy = Math.max(-8, Math.min(8, p.dy + (g.black.y - p.y) * 0.02)) * 0.95;
    }
    p.angle += 0.7;
    if (--g.capture === 0) {
      g.white = { x: 100 + Math.random() * (W - 200), y: 100 + Math.random() * (H - 200), frames: 120 };
      g.hidden = 18;
      g.black = null;
      p.dx = p.dy = 0;
      g.portalClock = 0;
      g.triggerAt = 1980 + Math.floor(Math.random() * 720);
    }
    return;
  }
  if (++g.portalClock >= g.triggerAt) {
    g.black = { x: p.x, y: p.y, frames: 120 };
    g.capture = 72;
    g.edgeFrames = 0;
  }
}
function updateEdge(g: Game) {
  const p = g.ship;
  const near = p.x < 100 || p.x > W - 100 || p.y < 100 || p.y > H - 100;
  if (!near || g.capture || g.hidden) { g.edgeFrames = 0; return; }
  g.edgeFrames++;
  if (g.edgeFrames >= 180 && (g.edgeFrames - 180) % 60 === 0) {
    for (const [x, y] of [[W/4,0],[W/2,0],[3*W/4,0],[0,H/2],[W,H/2]]) {
      g.rocks.push(rock(x, y, 40, Math.atan2(p.y-y,p.x-x), 10));
    }
  }
}
function update(g: Game, keys: Set<string>) {
  const p = g.ship;
  g.frames++;
  updatePortals(g);
  g.bursts = g.bursts.filter(b => --b.frames > 0);
  p.angle += g.spin;
  g.spin *= 0.90;
  if (Math.abs(g.spin) < 0.001) g.spin = 0;
  // Direct control: release thrust to stop immediately. Portal capture
  // retains its scripted attraction and rotation.
  if (!g.capture && !g.hidden) {
    if (keys.has("ArrowLeft")) p.angle -= Math.PI / 60;
    if (keys.has("ArrowRight")) p.angle += Math.PI / 60;
    const moving = keys.has("ArrowUp") && !keys.has("ArrowDown");
    p.dx = moving ? Math.cos(p.angle) * SHIP_SPEED : 0;
    p.dy = moving ? Math.sin(p.angle) * SHIP_SPEED : 0;
  }
  const speed = Math.hypot(p.dx, p.dy);
  if (speed > 9) { p.dx *= 9 / speed; p.dy *= 9 / speed; }
  p.x = (p.x + p.dx + W) % W;
  p.y = (p.y + p.dy + H) % H;
  g.cooldown = Math.max(0, g.cooldown - 1);
  g.protection = Math.max(0, g.protection - 1);
  if (!g.hidden && !g.capture && keys.has("Space") && g.cooldown === 0) {
    g.bullets.push({ x: p.x + Math.cos(p.angle) * 23, y: p.y + Math.sin(p.angle) * 23, dx: Math.cos(p.angle) * 6, dy: Math.sin(p.angle) * 6, r: 4 });
    g.cooldown = 12;
  }
  if (g.frames % 45 === 1) g.rocks.push(spawn());
  updateEdge(g);
  for (const b of [...g.rocks, ...g.bullets]) { b.x += b.dx; b.y += b.dy; }
  g.rocks = g.rocks.filter(b => !outside(b, 80));
  g.bullets = g.bullets.filter(b => !outside(b));
  for (let i = g.bullets.length - 1; i >= 0; i--) {
    const b = g.bullets[i];
    const j = g.rocks.findIndex(r => collide(b, r));
    if (j < 0) continue;
    const [r] = g.rocks.splice(j, 1);
    g.bullets.splice(i, 1);
    g.score += r.r > 15 ? 10 : 20;
    burst(g, r.x, r.y, r.r * 2);
    if (r.r > 15) for (let k = 0; k < 2; k++) g.rocks.push(rock(r.x, r.y, 15, Math.random() * Math.PI * 2, 2 + Math.random() * 2));
  }
  if (g.protection === 0 && !g.hidden && !g.capture) {
    const j = g.rocks.findIndex(r => collide(p, r));
    if (j >= 0) {
      g.rocks.splice(j, 1); g.hits++;
      burst(g, p.x, p.y, 60);
      g.spin = 0;
      Object.assign(p, { x: W / 2, y: H / 2, dx: 0, dy: 0, angle: 0 });
      g.protection = 150;
    }
  }
}
function draw(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.fillStyle = "#101529"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#8592b1";
  for (let i = 0; i < 110; i++) ctx.fillRect((i * 137 + 31) % W, (i * i * 71 + 19) % H, i % 3 + 1, i % 3 + 1);
  ctx.strokeStyle = "#c3c8db"; ctx.lineWidth = 3;
  for (const r of g.rocks) {
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9, size = r.r * (i % 2 ? 0.78 : 1);
      const x = r.x + Math.cos(a) * size, y = r.y + Math.sin(a) * size;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  }
  ctx.fillStyle = "#70e7ff";
  for (const b of g.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 2 * Math.PI); ctx.fill(); }
  for (const b of g.bursts) {
    const t = 1 - b.frames / 30;
    ctx.save(); ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = "#ffb45e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(b.x, b.y, 5 + t * b.size, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffe0a0";
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * t * b.size, b.y + Math.sin(a) * t * b.size, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const [portal, white] of [[g.black, false], [g.white, true]] as const) {
    if (!portal) continue;
    const glow = ctx.createRadialGradient(portal.x, portal.y, 15, portal.x, portal.y, 65);
    glow.addColorStop(0, white ? "#f0f9ff" : "#020617");
    glow.addColorStop(0.5, white ? "#9ae6ff" : "#8b5cf6");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(portal.x, portal.y, 65, 0, 2*Math.PI); ctx.fill();
    ctx.fillStyle = white ? "#ffffff" : "#000000";
    ctx.beginPath(); ctx.arc(portal.x, portal.y, 30, 0, 2*Math.PI); ctx.fill();
  }
  if (g.edgeFrames > 0) {
    ctx.strokeStyle = "#f87171"; ctx.lineWidth = 4; ctx.strokeRect(100,100,W-200,H-200);
  }
  const notice = g.capture ? "HỐ ĐEN ĐANG HÚT PHI THUYỀN" : g.hidden ? "ĐANG DỊCH CHUYỂN" : g.edgeFrames >= 180 ? "NGUY HIỂM: THIÊN THẠCH PHẠT" : g.edgeFrames ? `RỜI VÙNG BIÊN: ${Math.ceil((180-g.edgeFrames)/60)}s` : g.portalClock >= 1800 ? "CẢNH BÁO HỐ ĐEN" : "";
  if (notice) {
    ctx.save(); ctx.font = "bold 25px sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "#fde68a"; ctx.fillText(notice,W/2,45); ctx.restore();
  }
  const p = g.ship;
  if (!g.hidden && (!g.protection || Math.floor(g.protection / 6) % 2 === 0)) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.strokeStyle = "#a5b4fc"; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(24, 0); ctx.lineTo(-17, -16); ctx.lineTo(-10, 0); ctx.lineTo(-17, 16); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
}

function AsteroidsGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const game = useRef<Game>(makeGame());
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState({ score: 0, hits: 0 });
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const pressed = keys.current;
    const clear = () => pressed.clear();
    const down = (e: KeyboardEvent) => {
      if (!running || !CONTROL_KEYS.includes(e.code)) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]")) return;
      e.preventDefault();
      pressed.add(e.code);
    };
    const up = (e: KeyboardEvent) => {
      if (running && CONTROL_KEYS.includes(e.code) && pressed.has(e.code)) e.preventDefault();
      pressed.delete(e.code);
    };
    const visibility = () => { if (document.hidden) { clear(); setRunning(false); } };
    window.addEventListener("keydown", down, { capture: true, passive: false });
    window.addEventListener("keyup", up, { capture: true, passive: false });
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", visibility);
    let frame = 0, last = 0, accumulator = 0;
    function tick(now: number) {
      if (!last) last = now;
      accumulator += Math.min(now - last, 100); last = now;
      if (running) {
        while (accumulator >= STEP) { update(game.current, pressed); accumulator -= STEP; }
        const { score, hits } = game.current;
        setStats(prev => prev.score === score && prev.hits === hits ? prev : { score, hits });
      } else accumulator = 0;
      draw(ctx!, game.current);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); clear(); window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up, true); window.removeEventListener("blur", clear); document.removeEventListener("visibilitychange", visibility); };
  }, [running]);
  function togglePlay() {
    keys.current.clear();
    if (!running) canvasRef.current?.focus({ preventScroll: true });
    setRunning(!running);
  }
  function reset() { keys.current.clear(); game.current = makeGame(); setStats({ score: 0, hits: 0 }); canvasRef.current?.focus({ preventScroll: true }); setRunning(true); }
  return (
    <main className="mx-auto max-w-4xl px-4 pt-8 pb-28 sm:px-6 xl:pb-8">
      <h1 className="text-2xl font-bold text-[var(--text)]">Asteroid</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">Xoay phi thuyền, di chuyển và bắn thiên thạch. Tránh ở sát biên quá lâu và chú ý cảnh báo hố đen.</p>
      <div className="hud-card mt-5 rounded-3xl p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap justify-between gap-2 text-sm font-medium">Điểm: {stats.score}<span>Va chạm: {stats.hits}</span></div>
        <canvas ref={canvasRef} width={W} height={H} tabIndex={0} className="block h-auto w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]" aria-label="Màn hình trò chơi Asteroid" />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={togglePlay} className="min-h-11 flex-1 rounded-xl [background:var(--button-primary)] px-4 py-2 font-semibold text-[var(--button-primary-text)]">{running ? "Tạm dừng" : "Chơi / Tiếp tục"}</button>
          <button type="button" onClick={reset} className="min-h-11 rounded-xl border border-[var(--border)] px-4 py-2 text-sm">Chơi lại</button>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[["ArrowLeft", "Trái"], ["ArrowRight", "Phải"], ["ArrowUp", "Tiến"], ["Space", "Bắn"]].map(([code, label]) => (
            <button key={code} type="button" disabled={!running} onPointerDown={e => { e.preventDefault(); canvasRef.current?.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); keys.current.add(code); }} onPointerUp={() => { keys.current.delete(code); }} onPointerCancel={() => { keys.current.delete(code); }} onLostPointerCapture={() => { keys.current.delete(code); }} className="min-h-12 touch-none select-none rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-1 py-2 text-xs font-semibold text-[var(--text)] disabled:opacity-50">{label}</button>
          ))}
        </div>
        <p className="mt-3 text-xs text-[var(--text-muted)]">Máy tính: phím trái/phải để xoay, phím lên để tiến, thả phím để dừng, Space để bắn. Điện thoại: giữ các nút điều khiển.</p>
      </div>
      <Link href="/minigames" className="mt-6 inline-block text-[var(--primary)] underline">Quay về danh sách game</Link>
    </main>
  );
}

export default function AsteroidsPage() {
  return <AsteroidsGame />;
}
