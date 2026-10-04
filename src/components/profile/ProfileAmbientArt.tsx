import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import admissionsProfileOrbit from '../../assets/admissions-profile-orbit.png';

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
      const image = root.current?.querySelector<HTMLImageElement>('.profile-ambient-art__image');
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
      <img
        className="profile-ambient-art__image"
        src={admissionsProfileOrbit}
        alt=""
        decoding="async"
      />
    </div>
  );
};
