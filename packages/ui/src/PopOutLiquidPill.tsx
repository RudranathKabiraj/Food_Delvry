'use client';

import React, { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { buildMaps } from './LiquidGlass';

export interface PopOutLiquidPillProps {
  isGrown: boolean;
  restWidth: number;
  restHeight?: number;
  grownWidthRatio?: number;
  grownHeightRatio?: number;
  restRadius?: number;
  grownRadius?: number;
  fringe?: number;
  slotWidth: number;
  barHeight?: number;
  style?: React.CSSProperties;
  className?: string;
}

export function PopOutLiquidPill({
  isGrown,
  restWidth,
  restHeight = 54,
  grownWidthRatio = 1.25,
  grownHeightRatio = 1.5,
  restRadius = 26,
  grownRadius = 40,
  fringe = 0.06,
  slotWidth,
  barHeight = 60,
  style,
  className = '',
}: PopOutLiquidPillProps) {
  const rawId = useId();
  const uid = 'pop_lg_' + rawId.replace(/[^a-zA-Z0-9]/g, '');

  const grownWidth = Math.round(restWidth * grownWidthRatio);
  const grownHeight = Math.round(restHeight * grownHeightRatio);

  const [maps, setMaps] = useState<{
    rest: { map: string; spec: string };
    grown: { map: string; spec: string };
  } | null>(null);

  useEffect(() => {
    if (!restWidth || restWidth <= 0) return;
    const restMaps = buildMaps(restWidth, restHeight, restRadius, 5, 0.9);
    const grownMaps = buildMaps(grownWidth, grownHeight, grownRadius, 10, 1.4);
    setMaps({ rest: restMaps, grown: grownMaps });
  }, [restWidth, restHeight, grownWidth, grownHeight, restRadius, grownRadius]);

  const restS0 = 8 * 2; // refraction * 2
  const grownS0 = 16 * 2;

  const currentXOffset = isGrown ? (slotWidth - grownWidth) / 2 : (slotWidth - restWidth) / 2;
  const currentYOffset = isGrown ? (barHeight - grownHeight) / 2 : (barHeight - restHeight) / 2;

  return (
    <>
      {maps && maps.rest.map && maps.grown.map && (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          {/* RESTING LENS FILTER */}
          <filter
            id={`${uid}_rest`}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={restWidth}
            height={restHeight}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={maps.rest.map}
              x="0"
              y="0"
              width={restWidth}
              height={restHeight}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={restS0 * (1 + fringe)}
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
              scale={restS0}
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
              scale={restS0 * (1 - fringe)}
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

          {/* GROWN / POP-OUT LENS FILTER */}
          <filter
            id={`${uid}_grown`}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={grownWidth}
            height={grownHeight}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={maps.grown.map}
              x="0"
              y="0"
              width={grownWidth}
              height={grownHeight}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={grownS0 * (1 + fringe * 1.2)}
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
              scale={grownS0}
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
              scale={grownS0 * (1 - fringe * 1.2)}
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

      <motion.div
        animate={{
          x: currentXOffset,
          y: currentYOffset,
          width: isGrown ? grownWidth : restWidth,
          height: isGrown ? grownHeight : restHeight,
          borderRadius: isGrown ? grownRadius : restRadius,
          backgroundColor: isGrown ? 'var(--ios-pill-bg-grown)' : 'var(--ios-pill-bg)',
          borderColor: isGrown ? 'var(--ios-pill-border-grown)' : 'var(--ios-pill-border)',
          boxShadow: isGrown ? 'var(--ios-pill-shadow-pressed)' : 'var(--ios-pill-shadow)',
        }}
        transition={{
          type: 'spring',
          stiffness: 420,
          damping: 26,
          mass: 0.5,
        }}
        className={`pointer-events-none relative overflow-visible border ${className}`}
        style={{
          WebkitBackdropFilter: 'saturate(1.5)',
          backdropFilter: maps
            ? isGrown
              ? `url(#${uid}_grown) saturate(1.6) brightness(1.08)`
              : `url(#${uid}_rest) saturate(1.5) brightness(1.04)`
            : 'saturate(1.5)',
          ...(style as any),
        }}
      >
        {maps && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: isGrown ? grownRadius : restRadius,
              pointerEvents: 'none',
              backgroundImage: isGrown ? `url(${maps.grown.spec})` : `url(${maps.rest.spec})`,
              backgroundSize: '100% 100%',
              transition: 'background-image 150ms ease, border-radius 250ms ease',
            }}
          />
        )}
      </motion.div>
    </>
  );
}
