'use client';

import React, { useEffect, useId, useRef, useState } from 'react';

export interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  radius?: number;
  refraction?: number; // max pixel shift at the edge
  bezel?: number; // how wide the bent edge is (px)
  fringe?: number; // chromatic aberration amount
  specularIntensity?: number; // brightness multiplier for specular rim highlight
  blur?: number; // backdrop blur in px (default 1.2 for bar, 0 for clear lens)
  style?: React.CSSProperties;
  className?: string;
}

// Signed-distance helper for a rounded rectangle
export function sample(x: number, y: number, W: number, H: number, R: number) {
  const cx = x - W / 2;
  const cy = y - H / 2;
  const sx = cx < 0 ? -1 : 1;
  const sy = cy < 0 ? -1 : 1;
  const px = Math.abs(cx) - (W / 2 - R);
  const py = Math.abs(cy) - (H / 2 - R);
  const ox = Math.max(px, 0);
  const oy = Math.max(py, 0);
  const d = Math.hypot(ox, oy) + Math.min(Math.max(px, py), 0) - R;
  let nx: number;
  let ny: number;
  if (ox > 0 || oy > 0) {
    const l = Math.hypot(ox, oy) || 1;
    nx = (sx * ox) / l;
    ny = (sy * oy) / l;
  } else if (px > py) {
    nx = sx;
    ny = 0;
  } else {
    nx = 0;
    ny = sy;
  }
  return { dist: -d, nx, ny };
}

export function buildMaps(
  w: number,
  h: number,
  rad: number,
  bezel: number,
  specularIntensity = 0.45,
) {
  if (typeof document === 'undefined') return { map: '', spec: '' };

  const bz = Math.min(bezel, Math.min(w, h) / 2 - 1);

  // 1) Displacement map (R = x shift, G = y shift)
  const dc = document.createElement('canvas');
  dc.width = w;
  dc.height = h;
  const dctx = dc.getContext('2d');
  if (!dctx) return { map: '', spec: '' };

  const dimg = dctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = sample(x + 0.5, y + 0.5, w, h, rad);
      const i = (y * w + x) * 4;
      let dx = 0;
      let dy = 0;
      if (s.dist >= 0 && s.dist < bz) {
        const t = s.dist / bz;
        const m = 1 - Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))); // convex lens profile
        dx = -s.nx * m;
        dy = -s.ny * m;
      }
      dimg.data[i] = 128 + dx * 127;
      dimg.data[i + 1] = 128 + dy * 127;
      dimg.data[i + 2] = 128;
      dimg.data[i + 3] = 255;
    }
  }
  dctx.putImageData(dimg, 0, 0);

  // 2) Specular rim (2x resolution, lit from top-left)
  const W2 = w * 2;
  const H2 = h * 2;
  const R2 = rad * 2;
  const sc = document.createElement('canvas');
  sc.width = W2;
  sc.height = H2;
  const sctx = sc.getContext('2d');
  if (!sctx) return { map: dc.toDataURL(), spec: '' };

  const simg = sctx.createImageData(W2, H2);
  for (let y = 0; y < H2; y++) {
    for (let x = 0; x < W2; x++) {
      const q = sample(x + 0.5, y + 0.5, W2, H2, R2);
      const j = (y * W2 + x) * 4;
      let a = 0;
      if (q.dist >= 0 && q.dist < 3) {
        const dot = q.nx * -0.7071 + q.ny * -0.7071;
        if (dot > 0.45) {
          const I = Math.pow((dot - 0.45) / 0.55, 3.0);
          a = I * Math.pow(1 - q.dist / 3, 1.3) * specularIntensity;
        }
      }
      simg.data[j] = 255;
      simg.data[j + 1] = 255;
      simg.data[j + 2] = 255;
      simg.data[j + 3] = a * 255;
    }
  }
  sctx.putImageData(simg, 0, 0);

  return { map: dc.toDataURL(), spec: sc.toDataURL() };
}

export function LiquidGlass({
  children,
  radius = 32,
  refraction = 30, // max pixel shift at the edge
  bezel = 28, // how wide the bent edge is (px)
  fringe = 0.1, // chromatic aberration amount
  specularIntensity = 0.45,
  blur = 1.2,
  style,
  className,
  ...rest
}: LiquidGlassProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawId = useId();
  const uid = 'lg' + rawId.replace(/[^a-zA-Z0-9]/g, '');
  const [data, setData] = useState<{
    w: number;
    h: number;
    map: string;
    spec: string;
  } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const build = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (!w || !h) return;
      const rad = Math.min(radius, w / 2, h / 2);
      setData({ w, h, ...buildMaps(w, h, rad, bezel, specularIntensity) });
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(el);
    return () => ro.disconnect();
  }, [radius, bezel, specularIntensity]);

  const s0 = refraction * 2;

  return (
    <>
      {data && data.map && (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <filter
            id={uid}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={data.w}
            height={data.h}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={data.map}
              x="0"
              y="0"
              width={data.w}
              height={data.h}
              preserveAspectRatio="none"
              result="map"
            />

            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={s0 * (1 + fringe)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dr"
            />
            <feColorMatrix
              in="dr"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="r"
            />

            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={s0}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dg"
            />
            <feColorMatrix
              in="dg"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="g"
            />

            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={s0 * (1 - fringe)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="db"
            />
            <feColorMatrix
              in="db"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="b"
            />

            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      )}

      <div
        ref={ref}
        className={className}
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: radius,
          background: 'transparent',
          WebkitBackdropFilter: blur > 0 ? `blur(${blur * 3}px) saturate(1.5)` : 'saturate(1.3)',
          backdropFilter: data?.map
            ? `url(#${uid}) ${blur > 0 ? `blur(${blur}px) brightness(1.06)` : ''} saturate(1.5)`
            : blur > 0
              ? `blur(${blur * 3}px) saturate(1.5)`
              : 'saturate(1.3)',
          boxShadow: '0 14px 40px rgba(0,0,0,0.15)',
          ...style,
        }}
        {...rest}
      >
        {data && data.spec && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: radius,
              pointerEvents: 'none',
              backgroundImage: `url(${data.spec})`,
              backgroundSize: '100% 100%',
            }}
          />
        )}
        {children && <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>}
      </div>
    </>
  );
}

export default LiquidGlass;
