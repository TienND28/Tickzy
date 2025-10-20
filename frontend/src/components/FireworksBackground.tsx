import React, { useEffect, useRef } from 'react';
import '../styles/FestivalBackground.scss'; 

const rand = (min: number, max: number) => Math.random() * (max - min) + min;

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  size: number;
  hue: number;
  alpha: number;
};

const FestivalBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    let raf = 0;
    const sparks: Spark[] = [];

    // spawn clusters (like many mini fireworks + sparkles)
    const spawnCluster = () => {
      const cx = rand(w * 0.1, w * 0.9);
      const cy = rand(h * 0.05, h * 0.6);
      const baseHue = Math.floor(rand(280, 360)); // pink/purple range
      const clusterCount = Math.floor(rand(12, 28));
      for (let i = 0; i < clusterCount; i++) {
        const angle = (Math.PI * 2 * i) / clusterCount;
        const speed = rand(0.8, 3.6);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed * rand(0.4, 1.6),
          vy: Math.sin(angle) * speed * rand(0.4, 1.6),
          life: Math.floor(rand(40, 110)),
          age: 0,
          size: rand(0.8, 3.2),
          hue: baseHue + rand(-20, 40),
          alpha: rand(0.6, 1),
        });
      }
    };

    // ambient particles that drift slowly (energy particle flow)
    const spawnAmbient = () => {
      sparks.push({
        x: rand(0, w),
        y: rand(0, h),
        vx: rand(-0.2, 0.2),
        vy: rand(-0.2, 0.2),
        life: Math.floor(rand(120, 320)),
        age: 0,
        size: rand(0.6, 1.8),
        hue: Math.floor(rand(260, 50)), // wrap-around hues
        alpha: rand(0.12, 0.28),
      });
    };

    let tick = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      tick++;

      // resize on the fly
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      }

      // gradient background (moving)
      const g = ctx.createLinearGradient(0, 0, w, h);
      // subtle animated color stops using tick
      const t = (Math.sin(tick * 0.002) + 1) / 2; // 0..1 slowly
      // mix pastel festival colors, but brighter
      g.addColorStop(0, `rgba(${Math.floor(240 - 40 * t)}, ${Math.floor(150 + 80 * t)}, ${Math.floor(255 - 80 * t)}, 1)`);
      g.addColorStop(0.5, `rgba(${Math.floor(255 - 80 * t)}, ${Math.floor(200 - 60 * t)}, ${Math.floor(220 + 20 * t)}, 1)`);
      g.addColorStop(1, `rgba(${Math.floor(200 + 30 * t)}, ${Math.floor(220 + 10 * t)}, ${Math.floor(255 - 20 * t)}, 1)`);

      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // radial soft light at center to highlight login card area
      const cx = w * 0.28;
      const cy = h * 0.42;
      const radial = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.8);
      radial.addColorStop(0, 'rgba(255,255,255,0.06)');
      radial.addColorStop(0.22, 'rgba(255,255,255,0.02)');
      radial.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, w, h);

      // occasional spawning
      if (tick % 110 === 0) spawnCluster();
      if (tick % 6 === 0) {
        // create many ambient for lively scene
        if (Math.random() > 0.65) spawnAmbient();
      }

      // draw sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.vy += 0.01 * (p.size / 2); // subtle gravity
        p.x += p.vx;
        p.y += p.vy;
        p.age++;
        const lifeRatio = p.age / p.life;
        const alpha = p.alpha * Math.max(0, 1 - lifeRatio);
        // pastel color based on hue (wrap)
        const hue = ((p.hue % 360) + 360) % 360;
        ctx.beginPath();
        ctx.fillStyle = `hsla(${hue}, 85%, ${60 - lifeRatio * 10}%, ${alpha})`;
        ctx.arc(p.x, p.y, Math.max(0.2, p.size * (1 - lifeRatio * 0.7)), 0, Math.PI * 2);
        ctx.fill();

        // glow (soft blur effect)
        ctx.beginPath();
        ctx.fillStyle = `hsla(${(hue + 40) % 360}, 90%, ${55 - lifeRatio * 15}%, ${alpha * 0.35})`;
        ctx.fillRect(p.x - p.vx * 1.6, p.y - p.vy * 1.6, p.size * 1.8, p.size * 1.8);

        if (p.age > p.life) sparks.splice(i, 1);
      }
    };

    loop();

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="festival-canvas" />;
};

export default FestivalBackground;
