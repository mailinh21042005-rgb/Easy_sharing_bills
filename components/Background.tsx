"use client";

import { useEffect, useRef, useState } from "react";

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
  alpha: number;
  color: string;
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
        [0, 2], [0, 3], [0, 4], [0, 5],
        [1, 2], [1, 3], [1, 4], [1, 5],
        [2, 4], [4, 3], [3, 5], [5, 2],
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
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ],
    };
  }

  // tetrahedron
  return {
    vertices: [
      { x: 0, y: 1.1, z: 0 },
      { x: -1, y: -0.7, z: 0.8 },
      { x: 1, y: -0.7, z: 0.8 },
      { x: 0, y: -0.7, z: -1 },
    ],
    edges: [
      [0, 1], [0, 2], [0, 3],
      [1, 2], [2, 3], [3, 1],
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
  const [isDark, setIsDark] = useState(false);

  // Theo dõi chế độ Sáng/Tối
  useEffect(() => {
    const checkDark = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    checkDark();

    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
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

    const mouse = { x: -9999, y: -9999, targetX: 0, targetY: 0, smoothX: 0, smoothY: 0 };
    const ripples: Ripple[] = [];
    const pastelPalette = ["#f472b6", "#60a5fa", "#8b5cf6"];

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

    const handleClick = (e: MouseEvent) => {
      if (!isDark) {
        ripples.push({
          x: e.clientX,
          y: e.clientY,
          radius: 8,
          maxRadius: 240,
          alpha: 0.65,
          color: pastelPalette[Math.floor(Math.random() * pastelPalette.length)],
        });
      }
    };

    window.addEventListener("resize", setupCanvas);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("click", handleClick);

    // ===== KHỞI TẠO HÌNH KHỐI 3D CHO DARK MODE =====
    const shapeTypes: ("octahedron" | "cube" | "tetrahedron")[] = [
      "octahedron",
      "cube",
      "tetrahedron",
    ];
    const shapeCount = width < 768 ? 5 : 9;
    const shapes: WireframeShape[] = Array.from({ length: shapeCount }, (_, i) => {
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
    });

    const renderDark = () => {
      ctx.clearRect(0, 0, width, height);

      // Làm mượt chuyển động parallax theo chuột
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

        // Chiếu các đỉnh 3D sang 2D
        const projected = s.vertices.map((v) => {
          const r = rotatePoint(v, s.rx, s.ry, s.rz);
          const fov = 3.6;
          const scale = fov / (fov + r.z * 0.45);
          return {
            x: cx + r.x * s.size * scale,
            y: cy + r.y * s.size * scale,
          };
        });

        // Vẽ cạnh khung dây (wireframe)
        ctx.beginPath();
        for (const [a, b] of s.edges) {
          ctx.moveTo(projected[a].x, projected[a].y);
          ctx.lineTo(projected[b].x, projected[b].y);
        }
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Vẽ điểm sáng nhỏ ở các đỉnh khối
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

      // 1. Vệt sáng pastel mờ đi theo con trỏ chuột
      if (mouse.x > -1000) {
        const cursorGrad = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          190
        );
        cursorGrad.addColorStop(0, "rgba(167, 139, 250, 0.22)");
        cursorGrad.addColorStop(0.5, "rgba(244, 114, 182, 0.12)");
        cursorGrad.addColorStop(1, "rgba(96, 165, 250, 0)");
        ctx.fillStyle = cursorGrad;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 190, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Lưới dấu cộng (+) tương tác
      const gap = width < 768 ? 44 : 52;
      const influenceRadius = 165;

      for (let x = gap / 2; x < width; x += gap) {
        for (let y = gap / 2; y < height; y += gap) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          let intensity = 0;
          if (dist < influenceRadius) {
            intensity = 1 - dist / influenceRadius;
          }

          // Cộng hưởng thêm nếu có vòng sóng click đi ngang qua
          let rippleBoost = 0;
          for (const rp of ripples) {
            const rDist = Math.abs(
              Math.sqrt((x - rp.x) ** 2 + (y - rp.y) ** 2) - rp.radius
            );
            if (rDist < 28) {
              rippleBoost = Math.max(rippleBoost, (1 - rDist / 28) * rp.alpha);
            }
          }

          const total = Math.min(intensity + rippleBoost, 1);
          const arm = 3.2 + total * 3.8;
          const angle = total * (Math.PI / 4); // Xoay nhẹ từ '+' sang '×' khi chuột gần

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);

          if (total > 0.05) {
            // Đổi màu pastel theo vị trí tọa độ
            const colorIdx = Math.floor((x + y) / gap) % pastelPalette.length;
            ctx.strokeStyle = pastelPalette[colorIdx];
            ctx.globalAlpha = 0.22 + total * 0.65;
            ctx.lineWidth = 1.1 + total * 0.7;
          } else {
            ctx.strokeStyle = "#7b61ff";
            ctx.globalAlpha = 0.15;
            ctx.lineWidth = 1;
          }

          ctx.beginPath();
          ctx.moveTo(-arm, 0);
          ctx.lineTo(arm, 0);
          ctx.moveTo(0, -arm);
          ctx.lineTo(0, arm);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. Vẽ vòng sóng radar pastel khi click chuột
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 4.2;
        rp.alpha *= 0.96;

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (rp.alpha < 0.02 || rp.radius > rp.maxRadius) {
          ripples.splice(i, 1);
        }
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
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Lớp hào quang nền */}
      {isDark ? (
        <>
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
        </>
      ) : (
        <>
          <div className="absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 blur-[100px]" />
          <div className="absolute -left-24 -top-24 h-[520px] w-[520px] rounded-full bg-[#f9a8d4]/35 blur-[110px]" />
          <div className="absolute -right-24 top-[5%] h-[500px] w-[500px] rounded-full bg-[#93c5fd]/35 blur-[110px]" />
          <div className="absolute -bottom-32 left-[20%] h-[540px] w-[540px] rounded-full bg-[#c4b5fd]/35 blur-[120px]" />
        </>
      )}

      {/* Bốn góc ngắm HUD cố định ở 4 góc màn hình */}
      <div className="fixed left-5 top-5 h-5 w-5 border-l-2 border-t-2 border-[var(--hud-corner)] opacity-35" />
      <div className="fixed right-5 top-5 h-5 w-5 border-r-2 border-t-2 border-[var(--hud-corner)] opacity-35" />
      <div className="fixed bottom-5 left-5 h-5 w-5 border-b-2 border-l-2 border-[var(--hud-corner)] opacity-35" />
      <div className="fixed bottom-5 right-5 h-5 w-5 border-b-2 border-r-2 border-[var(--hud-corner)] opacity-35" />

      {/* Canvas hiệu ứng động */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}