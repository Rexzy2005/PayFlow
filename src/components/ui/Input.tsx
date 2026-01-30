'use client';

import { forwardRef, InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-dark-300 text-sm font-medium mb-2">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-500">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            className={`
              w-full px-4 py-3 bg-dark-800/50 border rounded-xl
              text-dark-100 placeholder-dark-500
              focus:outline-none focus:ring-2 focus:ring-primary-500/20
              transition-all duration-300
              ${leftIcon ? 'pl-12' : ''}
              ${rightIcon ? 'pr-12' : ''}
              ${error ? 'border-accent-rose/50 focus:border-accent-rose' : 'border-dark-600/50 focus:border-primary-500/50'}
              ${className}
            `}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-500">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-accent-rose">{error}</p>}
        {hint && !error && <p className="mt-2 text-sm text-dark-500">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
