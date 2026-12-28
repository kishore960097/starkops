import { cn } from '../../utils/cn';

interface BrandEmblemProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
};

export function BrandEmblem({ size = 'md', className }: BrandEmblemProps) {
  return (
    <div className={cn('emblem-bezel shrink-0 relative flex items-center justify-center', SIZE_MAP[size], className)}>
      <img
        src="/starkops-logo.png"
        alt="STARKOPS"
        className="w-full h-full object-cover object-[52%_47%] scale-[1.35] select-none pointer-events-none"
        draggable={false}
      />
    </div>
  );
}
