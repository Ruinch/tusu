import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import '../../styles/action-button.css';

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'brand' | 'lime' | 'surface';
  icon?: ReactNode;
};

export function ActionButton({ children, tone = 'brand', icon, className = '', type = 'button', ...props }: ActionButtonProps) {
  return (
    <button {...props} type={type} data-tone={tone} className={`tysu-action ${className}`}>
      <span className="tysu-action__label">{children}</span>
      <span className="tysu-action__icon" aria-hidden="true">{icon ?? <ArrowUpRight />}</span>
    </button>
  );
}
