"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { getTheme, getServerTheme, subscribeTheme } from "@/lib/theme";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface WireframeShape {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  vertices: Vec3[];
  edges: [number, number][];
  color: string;
  alpha: number;
  parallax: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface SoapBubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  phaseSpeed: number;
  sway: number;
  pushX: number;
  pushY: number;
  hueAngle: number;
  hueSpeed: number;
  tintA: string;
  tintB: string;
  alpha: number;
}

// Tạo các mẫu hình khối 3D cơ bản (Bát diện kim cương, Lập phương, Tứ diện)
function createGeometry(type: "octahedron" | "cube" | "tetrahedron"): {
  vertices: Vec3[];
  edges: [number, number][];
} {
  if (type === "octahedron") {
    return {
      vertices: [
        { x: 0, y: 1.35, z: 0 },
        { x: 0, y: -1.35, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: -1, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: 0, y: 0, z: -1 },
      ],
      edges: [
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
        [1, 2],
        [1, 3],
        [1, 4],
        [1, 5],
        [2, 4],
        [4, 3],
        [3, 5],
        [5, 2],
      ],
    };
  }

  if (type === "cube") {
    return {
      vertices: [
        { x: -0.8, y: -0.8, z: -0.8 },
        { x: 0.8, y: -0.8, z: -0.8 },
        { x: 0.8, y: 0.8, z: -0.8 },
        { x: -0.8, y: 0.8, z: -0.8 },
        { x: -0.8, y: -0.8, z: 0.8 },
        { x: 0.8, y: -0.8, z: 0.8 },
        { x: 0.8, y: 0.8, z: 0.8 },
        { x: -0.8, y: 0.8, z: 0.8 },
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7],
      ],
    };
  }

  return {
    vertices: [
      { x: 0, y: 1.1, z: 0 },
      { x: -1, y: -0.7, z: 0.8 },
      { x: 1, y: -0.7, z: 0.8 },
      { x: 0, y: -0.7, z: -1 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [2, 3],
      [3, 1],
    ],
  };
}

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // Xoay quanh trục X
  const y1 = p.y * Math.cos(rx) - p.z * Math.sin(rx);
  const z1 = p.y * Math.sin(rx) + p.z * Math.cos(rx);
  const x1 = p.x;

  // Xoay quanh trục Y
  const x2 = x1 * Math.cos(ry) + z1 * Math.sin(ry);
  const z2 = -x1 * Math.sin(ry) + z1 * Math.cos(ry);
  const y2 = y1;

  // Xoay quanh trục Z
  const x3 = x2 * Math.cos(rz) - y2 * Math.sin(rz);
  const y3 = x2 * Math.sin(rz) + y2 * Math.cos(rz);

  return { x: x3, y: y3, z: z2 };
}

export default function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDark = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);

  // Render the first frame of the new theme before the page snapshot is taken.
  useLayoutEffect(() => {
    // During hydration the server snapshot may still report light mode.
    // Wait for the external store to match the already initialized root.
    if (isDark !== getTheme()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const setupCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setupCanvas();

    const mouse = {
      x: -9999,
      y: -9999,
      targetX: 0,
      targetY: 0,
      smoothX: 0,
      smoothY: 0,
    };

    const ripples: Ripple[] = [];
    const pastelPalette = ["#f472b6", "#60a5fa", "#a78bfa", "#38bdf8"];

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.targetX = (e.clientX / width - 0.5) * 2;
      mouse.targetY = (e.clientY / height - 0.5) * 2;
    };

    const handleMouseLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
      mouse.targetX = 0;
      mouse.targetY = 0;
    };

    // Hiệu ứng click chuột loang nước (2 vòng sóng đồng tâm mượt)
    const handleClick = (e: MouseEvent) => {
      if (!isDark) {
        const color =
          pastelPalette[Math.floor(Math.random() * pastelPalette.length)];
        ripples.push(
          {
            x: e.clientX,
            y: e.clientY,
            radius: 6,
            maxRadius: 220,
            speed: 3.4,
            alpha: 0.42,
            color,
            lineWidth: 1.6,
          },
          {
            x: e.clientX,
            y: e.clientY,
            radius: 2,
            maxRadius: 155,
            speed: 2.3,
            alpha: 0.28,
            color: "#93c5fd",
            lineWidth: 1.1,
          }
        );
      }
    };

    window.addEventListener("resize", setupCanvas);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("click", handleClick);

    // ===== 1. KHỞI TẠO HÌNH KHỐI 3D CHO DARK MODE =====
    const shapeTypes: ("octahedron" | "cube" | "tetrahedron")[] = [
      "octahedron",
      "cube",
      "tetrahedron",
    ];
    const shapeCount = width < 768 ? 5 : 9;
    const shapes: WireframeShape[] = Array.from(
      { length: shapeCount },
      (_, i) => {
        const geo = createGeometry(shapeTypes[i % shapeTypes.length]);
        const isGold = i % 3 !== 2;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          size: Math.random() * 45 + 32,
          rx: Math.random() * Math.PI * 2,
          ry: Math.random() * Math.PI * 2,
          rz: Math.random() * Math.PI * 2,
          vrx: (Math.random() - 0.5) * 0.005,
          vry: (Math.random() - 0.5) * 0.006,
          vrz: (Math.random() - 0.5) * 0.004,
          vertices: geo.vertices,
          edges: geo.edges,
          color: isGold ? "#f5c84c" : "#ffffff",
          alpha: isGold ? 0.34 : 0.2,
          parallax: Math.random() * 24 + 10,
        };
      }
    );

    // ===== 2. KHỞI TẠO BONG BÓNG XÀ PHÒNG CHO LIGHT MODE =====
    const bubblePairs: [string, string][] = [
      ["rgba(244, 114, 182, 0.35)", "rgba(96, 165, 250, 0.35)"], // Hồng - Xanh dương
      ["rgba(167, 139, 250, 0.35)", "rgba(56, 189, 248, 0.35)"], // Tím - Xanh trời
      ["rgba(249, 168, 212, 0.35)", "rgba(196, 181, 253, 0.35)"], // Hồng phấn - Tím pastel
    ];

    const createBubble = (spawnAtBottom = false): SoapBubble => {
      const r = Math.random() * 26 + 11;
      const pair = bubblePairs[Math.floor(Math.random() * bubblePairs.length)];
      return {
        x: Math.random() * width,
        y: spawnAtBottom ? height + r + Math.random() * 60 : Math.random() * height,
        r,
        vy: Math.random() * 0.45 + 0.22,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: Math.random() * 0.015 + 0.008,
        sway: Math.random() * 0.45 + 0.18,
        pushX: 0,
        pushY: 0,
        hueAngle: Math.random() * Math.PI * 2,
        hueSpeed: (Math.random() - 0.5) * 0.012,
        tintA: pair[0],
        tintB: pair[1],
        alpha: Math.random() * 0.3 + 0.55,
      };
    };

    const bubbleCount = width < 768 ? 14 : 24;
    const bubbles: SoapBubble[] = Array.from({ length: bubbleCount }, () =>
      createBubble(false)
    );

    const drawSoapBubble = (b: SoapBubble) => {
      ctx.save();
      ctx.globalAlpha = b.alpha;

      // Thân bong bóng trong suốt, ánh sáng nhẹ về phía rìa
      const bodyGrad = ctx.createRadialGradient(
        b.x - b.r * 0.25,
        b.y - b.r * 0.25,
        b.r * 0.1,
        b.x,
        b.y,
        b.r
      );
      bodyGrad.addColorStop(0, "rgba(255, 255, 255, 0.28)");
      bodyGrad.addColorStop(0.62, "rgba(255, 255, 255, 0.06)");
      bodyGrad.addColorStop(0.86, b.tintA);
      bodyGrad.addColorStop(1, b.tintB);

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Viền cầu vồng ngũ sắc xoay nhẹ
      const rimX = Math.cos(b.hueAngle) * b.r;
      const rimY = Math.sin(b.hueAngle) * b.r;
      const rimGrad = ctx.createLinearGradient(
        b.x - rimX,
        b.y - rimY,
        b.x + rimX,
        b.y + rimY
      );
      rimGrad.addColorStop(0, "rgba(244, 114, 182, 0.55)");
      rimGrad.addColorStop(0.35, "rgba(255, 255, 255, 0.8)");
      rimGrad.addColorStop(0.7, "rgba(96, 165, 250, 0.55)");
      rimGrad.addColorStop(1, "rgba(167, 139, 250, 0.55)");

      ctx.lineWidth = 1.15;
      ctx.strokeStyle = rimGrad;
      ctx.stroke();

      // Điểm phản chiếu sáng chính (góc trên bên trái)
      ctx.save();
      ctx.translate(b.x - b.r * 0.34, b.y - b.r * 0.34);
      ctx.rotate(-Math.PI / 4);
      ctx.beginPath();
      ctx.ellipse(0, 0, b.r * 0.22, b.r * 0.11, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
      ctx.fill();
      ctx.restore();

      // Chấm sáng nhỏ phụ cạnh điểm phản chiếu chính
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.12, b.y - b.r * 0.52, Math.max(1.2, b.r * 0.065), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.fill();

      // Ánh phản quang mềm ở góc dưới bên phải
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.82, Math.PI * 0.1, Math.PI * 0.42);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = Math.max(1, b.r * 0.06);
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.restore();
    };

    const renderDark = () => {
      ctx.clearRect(0, 0, width, height);

      mouse.smoothX += (mouse.targetX - mouse.smoothX) * 0.05;
      mouse.smoothY += (mouse.targetY - mouse.smoothY) * 0.05;

      for (const s of shapes) {
        s.x += s.vx;
        s.y += s.vy;
        s.rx += s.vrx;
        s.ry += s.vry;
        s.rz += s.vrz;

        const pad = s.size * 2;
        if (s.x < -pad) s.x = width + pad;
        if (s.x > width + pad) s.x = -pad;
        if (s.y < -pad) s.y = height + pad;
        if (s.y > height + pad) s.y = -pad;

        const cx = s.x - mouse.smoothX * s.parallax;
        const cy = s.y - mouse.smoothY * s.parallax;

        const projected = s.vertices.map((v) => {
          const r = rotatePoint(v, s.rx, s.ry, s.rz);
          const fov = 3.6;
          const scale = fov / (fov + r.z * 0.45);
          return {
            x: cx + r.x * s.size * scale,
            y: cy + r.y * s.size * scale,
          };
        });

        ctx.beginPath();
        for (const [a, b] of s.edges) {
          ctx.moveTo(projected[a].x, projected[a].y);
          ctx.lineTo(projected[b].x, projected[b].y);
        }
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.min(s.alpha + 0.25, 0.85);
        for (const p of projected) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(renderDark);
    };

    const renderLight = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Vẽ vòng sóng loang nước khi click chuột
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += rp.speed;
        rp.alpha *= 0.965;

        // Vòng loang mềm bên trong
        const waterGrad = ctx.createRadialGradient(
          rp.x,
          rp.y,
          Math.max(0, rp.radius - 16),
          rp.x,
          rp.y,
          rp.radius
        );
        waterGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
        waterGrad.addColorStop(1, rp.color);

        ctx.save();
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = rp.lineWidth;
        ctx.stroke();

        ctx.globalAlpha = rp.alpha * 0.14;
        ctx.fillStyle = waterGrad;
        ctx.fill();
        ctx.restore();

        if (rp.alpha < 0.015 || rp.radius > rp.maxRadius) {
          ripples.splice(i, 1);
        }
      }

      // 2. Cập nhật & vẽ bong bóng xà phòng bay lên
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];

        b.phase += b.phaseSpeed;
        b.hueAngle += b.hueSpeed;

        // Chuột lướt gần sẽ đẩy nhẹ bong bóng dạt sang hai bên
        const mdx = b.x - mouse.x;
        const mdy = b.y - mouse.y;
        const mDist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mDist > 0 && mDist < 120) {
          const force = (1 - mDist / 120) * 0.22;
          b.pushX += (mdx / mDist) * force;
          b.pushY += (mdy / mDist) * force;
        }

        // Sóng loang nước đi ngang sẽ đẩy nhẹ bong bóng
        for (const rp of ripples) {
          const rdx = b.x - rp.x;
          const rdy = b.y - rp.y;
          const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
          if (rDist > 0 && Math.abs(rDist - rp.radius) < 22) {
            const waveForce = rp.alpha * 0.45;
            b.pushX += (rdx / rDist) * waveForce;
            b.pushY += (rdy / rDist) * waveForce;
          }
        }

        b.pushX *= 0.94;
        b.pushY *= 0.94;

        b.x += Math.sin(b.phase) * b.sway + b.pushX;
        b.y -= b.vy - b.pushY;

        // Khi bong bóng bay khỏi mép trên thì tạo lại ở dưới đáy
        if (b.y < -b.r * 2.5) {
          bubbles[i] = createBubble(true);
          continue;
        }
        if (b.x < -b.r * 2) b.x = width + b.r * 2;
        if (b.x > width + b.r * 2) b.x = -b.r * 2;

        drawSoapBubble(b);
      }

      ctx.globalAlpha = 1;
      animationFrameId = requestAnimationFrame(renderLight);
    };

    if (isDark) {
      renderDark();
    } else {
      renderLight();
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", setupCanvas);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("click", handleClick);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Lớp hào quang nền */}
      <div className="hidden dark:block">
        <div className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-[#f5c84c]/10 blur-[130px]" />
        <div className="absolute -bottom-40 -right-32 h-[480px] w-[480px] rounded-full bg-[#f5c84c]/12 blur-[150px]" />
        <div className="absolute left-1/2 top-1/3 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-white/5 blur-[120px]" />
        {/* Lưới kỹ thuật siêu mảnh làm nền cho khối 3D */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(245, 200, 76, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(245, 200, 76, 0.04) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
      </div>
      <div className="dark:hidden">
        <div className="absolute left-1/2 top-1/2 h-[580px] w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 blur-[120px]" />
        <div className="absolute -left-24 -top-24 h-[520px] w-[520px] rounded-full bg-[#f9a8d4]/15 blur-[130px]" />
        <div className="absolute -right-24 top-[5%] h-[500px] w-[500px] rounded-full bg-[#93c5fd]/15 blur-[130px]" />
        <div className="absolute -bottom-32 left-[20%] h-[540px] w-[540px] rounded-full bg-[#c4b5fd]/15 blur-[140px]" />
      </div>

      {/* Canvas hiệu ứng động */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}