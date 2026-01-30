'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  glow?: boolean;
}

export default function Card({
  children,
  className = '',
  hover = false,
  padding = 'md',
  glow = false,
}: CardProps) {
  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  const baseStyles = `
    bg-dark-900/50 backdrop-blur-sm border border-dark-700/50 rounded-2xl
    ${paddingStyles[padding]}
    ${hover ? 'hover:bg-dark-800/50 hover:border-dark-600/50 cursor-pointer' : ''}
    ${glow ? 'shadow-glow' : ''}
  `;

  return (
    <motion.div
      className={`${baseStyles} ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={hover ? { scale: 1.01, transition: { duration: 0.2 } } : undefined}
    >
      {children}
    </motion.div>
  );
}

interface StatCardProps {
  title: string;
  value: string | ReactNode;
  subtitle?: string;
  icon?: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  className = '',
}: StatCardProps) {
  return (
    <Card className={`relative overflow-hidden ${className}`}>
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary-500/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/2" />
      
      <div className="relative flex items-start justify-between">
        <div className="flex-1">
          <p className="text-dark-400 text-sm font-medium mb-1">{title}</p>
          <div className="text-2xl font-bold text-dark-50 mb-1">{value}</div>
          {subtitle && <p className="text-dark-500 text-sm">{subtitle}</p>}
          {trend && (
            <div
              className={`flex items-center mt-2 text-sm ${
                trend.isPositive ? 'text-accent-emerald' : 'text-accent-rose'
              }`}
            >
              <svg
                className={`w-4 h-4 mr-1 ${!trend.isPositive && 'rotate-180'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 10l7-7m0 0l7 7m-7-7v18"
                />
              </svg>
              {Math.abs(trend.value)}%
            </div>
          )}
        </div>
        {icon && (
          <div className="p-3 bg-primary-500/10 rounded-xl text-primary-400">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
