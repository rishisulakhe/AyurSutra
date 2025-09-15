'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { cva, type VariantProps } from 'class-variance-authority';
import { UserIcon, CameraIcon } from '@heroicons/react/24/outline';

const avatarVariants = cva(
  'relative inline-flex items-center justify-center font-medium text-white overflow-hidden',
  {
    variants: {
      size: {
        xs: 'h-6 w-6 text-xs',
        sm: 'h-8 w-8 text-sm',
        md: 'h-10 w-10 text-base',
        lg: 'h-12 w-12 text-lg',
        xl: 'h-16 w-16 text-xl',
        '2xl': 'h-20 w-20 text-2xl',
        '3xl': 'h-24 w-24 text-3xl',
      },
      shape: {
        circle: 'rounded-full',
        square: 'rounded-lg',
        rounded: 'rounded-xl',
      },
      variant: {
        gradient: 'bg-gradient-to-br from-indigo-500 to-purple-600',
        solid: 'bg-gray-500',
        ring: 'ring-2 ring-white ring-offset-2',
      },
    },
    defaultVariants: {
      size: 'md',
      shape: 'circle',
      variant: 'gradient',
    },
  }
);

export interface AvatarProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof avatarVariants> {
  src?: string;
  alt?: string;
  name?: string;
  fallbackSrc?: string;
  icon?: React.ReactNode;
  editable?: boolean;
  onImageChange?: (file: File) => void;
  loading?: boolean;
  online?: boolean;
  status?: 'online' | 'offline' | 'away' | 'busy';
}

export default function Avatar({
  className,
  size,
  shape,
  variant,
  src,
  alt,
  name,
  fallbackSrc,
  icon,
  editable = false,
  onImageChange,
  loading = false,
  online,
  status,
  ...props
}: AvatarProps) {
  const [imageSrc, setImageSrc] = useState(src);
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleImageError = () => {
    if (fallbackSrc && !imageError) {
      setImageSrc(fallbackSrc);
      setImageError(true);
    } else {
      setImageError(true);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onImageChange) {
      onImageChange(file);
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setImageSrc(previewUrl);
      setImageError(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-400';
      case 'away':
        return 'bg-yellow-400';
      case 'busy':
        return 'bg-red-400';
      case 'offline':
      default:
        return 'bg-gray-400';
    }
  };

  const statusIndicatorSize = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-3.5 h-3.5',
    '2xl': 'w-4 h-4',
    '3xl': 'w-5 h-5',
  };

  return (
    <motion.div
      className={avatarVariants({ size, shape, variant, className })}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ scale: editable ? 1.05 : 1.02 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      {...props}
    >
      {loading ? (
        <div className="animate-pulse bg-gray-300 w-full h-full" />
      ) : imageSrc && !imageError ? (
        <img
          src={imageSrc}
          alt={alt || name || 'Avatar'}
          className="w-full h-full object-cover"
          onError={handleImageError}
        />
      ) : name ? (
        <span className="select-none">{getInitials(name)}</span>
      ) : icon ? (
        icon
      ) : (
        <UserIcon className="w-1/2 h-1/2" />
      )}

      {/* Edit Overlay */}
      {editable && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: isHovered ? 1 : 0 }}
            className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center"
          >
            <CameraIcon className="w-1/3 h-1/3 text-white" />
          </motion.div>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </>
      )}

      {/* Status Indicator */}
      {(online !== undefined || status) && (
        <div
          className={`absolute bottom-0 right-0 ${statusIndicatorSize[size || 'md']} ${getStatusColor(
            status || (online ? 'online' : 'offline')
          )} border-2 border-white rounded-full`}
        />
      )}
    </motion.div>
  );
}

// Avatar Group Component
export const AvatarGroup = ({
  avatars,
  max = 3,
  size = 'md',
  shape = 'circle',
  className = '',
  onMoreClick,
}: {
  avatars: Array<{
    src?: string;
    name?: string;
    alt?: string;
  }>;
  max?: number;
  size?: AvatarProps['size'];
  shape?: AvatarProps['shape'];
  className?: string;
  onMoreClick?: () => void;
}) => {
  const visibleAvatars = avatars.slice(0, max);
  const remainingCount = avatars.length - max;

  const stackOffset = {
    xs: '-ml-1',
    sm: '-ml-1.5',
    md: '-ml-2',
    lg: '-ml-2.5',
    xl: '-ml-3',
    '2xl': '-ml-3.5',
    '3xl': '-ml-4',
  };

  return (
    <div className={`flex items-center ${className}`}>
      {visibleAvatars.map((avatar, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 }}
          className={`${index > 0 ? stackOffset[size || 'md'] : ''} ring-2 ring-white`}
          style={{ zIndex: visibleAvatars.length - index }}
        >
          <Avatar
            src={avatar.src}
            name={avatar.name}
            alt={avatar.alt}
            size={size}
            shape={shape}
          />
        </motion.div>
      ))}

      {remainingCount > 0 && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: visibleAvatars.length * 0.1 }}
          className={`${stackOffset[size || 'md']} ring-2 ring-white`}
          style={{ zIndex: 0 }}
        >
          <Avatar
            size={size}
            shape={shape}
            variant="solid"
            className="bg-gray-500 cursor-pointer hover:bg-gray-600 transition-colors"
            onClick={onMoreClick}
          >
            <span className="text-white font-medium">+{remainingCount}</span>
          </Avatar>
        </motion.div>
      )}
    </div>
  );
};

// Profile Avatar with Badge
export const ProfileAvatar = ({
  src,
  name,
  role,
  badge,
  badgeColor = 'bg-green-400',
  ...props
}: {
  src?: string;
  name?: string;
  role?: string;
  badge?: React.ReactNode;
  badgeColor?: string;
} & Omit<AvatarProps, 'children'>) => (
  <div className="relative">
    <Avatar src={src} name={name} {...props} />
    {badge && (
      <div
        className={`absolute -top-1 -right-1 ${badgeColor} rounded-full p-1 border-2 border-white`}
      >
        {badge}
      </div>
    )}
    {(name || role) && (
      <div className="mt-2 text-center">
        {name && <p className="text-sm font-medium text-gray-900">{name}</p>}
        {role && <p className="text-xs text-gray-500">{role}</p>}
      </div>
    )}
  </div>
);