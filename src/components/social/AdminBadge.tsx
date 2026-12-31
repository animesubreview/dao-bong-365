import React from 'react';
import { cn } from '../../lib/utils';

/** Tích xanh xác minh (kiểu Facebook) — dùng cạnh tên tài khoản admin web */
export function VerifiedTick({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={cn('shrink-0 inline-block align-[-0.15em]', className)} aria-hidden="true">
      <path fill="#1d9bf0" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z" />
      <path fill="#fff" d="M10.54 16.6 6.8 12.86l1.42-1.41 2.32 2.32 5.24-5.24 1.42 1.41z" />
    </svg>
  );
}

/** Tích xanh + nhãn "Admin web" — cho thành viên biết đang nói chuyện với quản trị viên Đảo Phim */
export default function AdminBadge({ size = 16, label = true, className }: { size?: number; label?: boolean | string; className?: string }) {
  return (
    <span className={cn('dp-admin-badge inline-flex items-center gap-1 shrink-0 align-middle', className)} title="Tài khoản quản trị chính thức của Đảo Phim">
      <VerifiedTick size={size} />
      {label && <span className="dp-admin-badge-pill">{typeof label === 'string' ? label : 'Admin web'}</span>}
    </span>
  );
}
