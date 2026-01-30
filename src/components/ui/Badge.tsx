'use client';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'default';
  size?: 'sm' | 'md';
  className?: string;
}

export default function Badge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
}: BadgeProps) {
  const variants = {
    success: 'bg-accent-emerald/20 text-accent-emerald border-accent-emerald/30',
    warning: 'bg-accent-amber/20 text-accent-amber border-accent-amber/30',
    error: 'bg-accent-rose/20 text-accent-rose border-accent-rose/30',
    info: 'bg-accent-cyan/20 text-accent-cyan border-accent-cyan/30',
    default: 'bg-dark-700/50 text-dark-300 border-dark-600/50',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
}
