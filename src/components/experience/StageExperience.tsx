import type { ReactNode } from 'react';

export type StageExperienceVariant =
  | 'dashboard' | 'profile' | 'diagnostic' | 'recommendations' | 'compare'
  | 'roadmap' | 'focus' | 'atlas' | 'compass';

type StageExperienceProps = {
  children: ReactNode;
  variant: StageExperienceVariant;
  animate?: boolean;
};

export function StageExperience({ children, variant }: StageExperienceProps) {
  return (
    <div className={'stage-experience stage-experience--' + variant} data-experience={variant}>
      <div className="stage-experience__content">{children}</div>
    </div>
  );
}
