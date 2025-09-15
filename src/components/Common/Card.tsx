'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';

const cardVariants = cva(
  'bg-white rounded-xl border transition-all duration-200',
  {
    variants: {
      variant: {
        default: 'border-gray-200 shadow-sm hover:shadow-md',
        elevated: 'border-gray-200 shadow-lg hover:shadow-xl',
        outlined: 'border-gray-300 shadow-none hover:border-gray-400',
        gradient: 'border-gray-200 shadow-lg bg-gradient-to-br from-white to-gray-50',
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      hover: {
        none: '',
        lift: 'hover:-translate-y-1',
        scale: 'hover:scale-[1.02]',
        glow: 'hover:ring-2 hover:ring-indigo-500 hover:ring-opacity-20',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      hover: 'lift',
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  animated?: boolean;
  loading?: boolean;
}

export default function Card({
  className,
  variant,
  padding,
  hover,
  animated = true,
  loading = false,
  children,
  ...props
}: CardProps) {
  const MotionCard = animated ? motion.div : 'div';
  const motionProps = animated
    ? {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.3 },
        whileHover: hover === 'scale' ? { scale: 1.02 } : hover === 'lift' ? { y: -4 } : {},
      }
    : {};

  return (
    <div
      className={cardVariants({ variant, padding, hover, className })}
      {...props}
    >
      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}

// Card Header Component
export const CardHeader = ({
  title,
  description,
  action,
  className = '',
  ...props
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>) => (
  <div className={`border-b border-gray-200 pb-4 mb-4 ${className}`} {...props}>
    <div className="flex items-start justify-between">
      <div className="flex-1">
        {title && (
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        )}
        {description && (
          <p className="text-sm text-gray-600 mt-1">{description}</p>
        )}
      </div>
      {action && <div className="ml-4">{action}</div>}
    </div>
  </div>
);

// Card Content Component
export const CardContent = ({
  children,
  className = '',
  ...props
}: {
  children: React.ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>) => (
  <div className={`${className}`} {...props}>
    {children}
  </div>
);

// Card Footer Component
export const CardFooter = ({
  children,
  className = '',
  ...props
}: {
  children: React.ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLDivElement>) => (
  <div className={`border-t border-gray-200 pt-4 mt-4 ${className}`} {...props}>
    {children}
  </div>
);

// Preset Card Components
export const StatCard = ({
  title,
  value,
  icon,
  trend,
  trendDirection,
  color = 'indigo',
  ...props
}: {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
  color?: 'indigo' | 'green' | 'red' | 'yellow' | 'blue' | 'purple';
} & Omit<CardProps, 'children'>) => {
  const colorClasses = {
    indigo: 'text-indigo-600 bg-indigo-50',
    green: 'text-green-600 bg-green-50',
    red: 'text-red-600 bg-red-50',
    yellow: 'text-yellow-600 bg-yellow-50',
    blue: 'text-blue-600 bg-blue-50',
    purple: 'text-purple-600 bg-purple-50',
  };

  const trendColors = {
    up: 'text-green-600',
    down: 'text-red-600',
    neutral: 'text-gray-600',
  };

  return (
    <Card variant="elevated" {...props}>
      <div className="flex items-center">
        {icon && (
          <div className={`p-3 rounded-lg ${colorClasses[color]} mr-4`}>
            {icon}
          </div>
        )}
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <div className="flex items-baseline space-x-2">
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {trend && (
              <span className={`text-sm font-medium ${trendDirection ? trendColors[trendDirection] : 'text-gray-600'}`}>
                {trend}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export const FeatureCard = ({
  icon,
  title,
  description,
  action,
  ...props
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
} & Omit<CardProps, 'children'>) => (
  <Card variant="outlined" hover="glow" {...props}>
    <div className="text-center">
      <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center mx-auto mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 mb-4">{description}</p>
      {action && <div>{action}</div>}
    </div>
  </Card>
);

export const ProfileCard = ({
  avatar,
  name,
  role,
  email,
  stats,
  actions,
  ...props
}: {
  avatar?: string;
  name: string;
  role?: string;
  email?: string;
  stats?: Array<{ label: string; value: string | number }>;
  actions?: React.ReactNode;
} & Omit<CardProps, 'children'>) => (
  <Card variant="elevated" {...props}>
    <div className="text-center">
      <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
        {avatar ? (
          <img src={avatar} alt={name} className="w-16 h-16 rounded-full object-cover" />
        ) : (
          <span className="text-white font-semibold text-lg">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
      {role && <p className="text-sm text-gray-600">{role}</p>}
      {email && <p className="text-xs text-gray-500 mt-1">{email}</p>}
      
      {stats && (
        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <p className="text-lg font-semibold text-gray-900">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          ))}
        </div>
      )}
      
      {actions && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          {actions}
        </div>
      )}
    </div>
  </Card>
);