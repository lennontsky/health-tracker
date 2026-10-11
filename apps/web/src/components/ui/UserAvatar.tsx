import { useState, useEffect } from 'react';
import { User } from 'lucide-react';

export type UserAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export type UserAvatarProps = {
  name?: string | null;
  avatarUrl?: string | null;
  size?: UserAvatarSize;
  className?: string;
  alt?: string;
};

const SIZE_CLASSES: Record<UserAvatarSize, { container: string; text: string; icon: string }> = {
  sm: { container: 'h-8 w-8', text: 'text-xs', icon: 'h-4 w-4' },
  md: { container: 'h-10 w-10', text: 'text-sm', icon: 'h-5 w-5' },
  lg: { container: 'h-14 w-14', text: 'text-base font-semibold', icon: 'h-7 w-7' },
  xl: { container: 'h-20 w-20', text: 'text-xl font-bold', icon: 'h-10 w-10' },
};

export function getInitials(name?: string | null): string {
  if (!name) return '';
  const trimmed = name.trim();
  if (!trimmed) return '';

  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserAvatar({
  name = '',
  avatarUrl,
  size = 'md',
  className = '',
  alt,
}: UserAvatarProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [avatarUrl]);

  const sizeConfig = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;
  const initials = getInitials(name);
  const showImage = Boolean(avatarUrl) && !hasError;

  return (
    <div
      data-testid="user-avatar"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200/80 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 select-none ${sizeConfig.container} ${className}`}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt={alt || name || 'Avatar do usuário'}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      ) : initials ? (
        <span
          data-testid="user-avatar-initials"
          className={`flex h-full w-full items-center justify-center bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 ${sizeConfig.text}`}
        >
          {initials}
        </span>
      ) : (
        <User
          data-testid="user-avatar-fallback-icon"
          className={`text-slate-400 dark:text-slate-500 ${sizeConfig.icon}`}
        />
      )}
    </div>
  );
}
