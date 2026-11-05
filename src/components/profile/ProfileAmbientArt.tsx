import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

/**
 * Quiet, non-interactive context art for the wide profile layout.
 * The middle of the asset is intentionally transparent so the form remains primary.
 */
export const ProfileAmbientArt: React.FC = () => {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add('(min-width: 1180px) and (prefers-reduced-motion: no-preference)', () => {
      const image = root.current?.querySelector<SVGSVGElement>('.profile-ambient-art__image');
      if (!image) return;
      const finalOpacity = Number.parseFloat(getComputedStyle(image).opacity) || 0.72;

      gsap.fromTo(
        image,
        { autoAlpha: 0, y: 18, scale: 0.985 },
        {
          autoAlpha: finalOpacity,
          y: 0,
          scale: 1,
          duration: 0.75,
          ease: 'power2.out',
          clearProps: 'opacity,visibility,transform',
        },
      );
    });

    return () => media.revert();
  }, { scope: root });

  return (
    <div ref={root} className="profile-ambient-art" aria-hidden="true">
      <svg
        className="profile-ambient-art__image"
        viewBox="0 0 1200 900"
        fill="none"
        focusable="false"
      >
        {/* Original geometric route artwork, with no third-party image asset. */}
        <g stroke="var(--product-brand)" strokeWidth="1.5" opacity=".24">
          <path d="M-80 780C160 720 90 480 260 400S410 130 280-60" />
          <path d="M1280 120C1050 190 1140 430 960 510S800 790 970 960" />
          <circle cx="112" cy="280" r="116" strokeDasharray="5 12" />
          <circle cx="1100" cy="720" r="150" />
          <path d="M0 540h150m-75-75v150m1020-310h150m-75-75v150" />
        </g>
        <g stroke="var(--product-brand-strong)" strokeWidth="2" opacity=".6">
          <path d="m80 190 52-24 52 24-52 24-52-24Z" />
          <path d="M100 201v29c22 16 42 16 64 0v-29m20-11v43" />
          <path d="m1060 570 58-20 38 37-58 20-38-37Z" />
          <path d="m1060 570 8 38 38 37 50-58m-58 20 8 38" />
          <circle cx="235" cy="475" r="7" fill="var(--product-surface)" />
          <circle cx="975" cy="465" r="7" fill="var(--product-surface)" />
        </g>
        <g fill="var(--product-lime)" stroke="var(--product-brand-strong)" strokeWidth="1.5">
          <path d="m184 670 5 15 16 1-13 10 4 16-13-9-14 9 5-16-13-10 16-1 7-15Z" />
          <circle cx="1030" cy="205" r="9" />
        </g>
      </svg>
    </div>
  );
};
