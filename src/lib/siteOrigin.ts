// Domain dùng khi tạo link chia sẻ (phòng xem chung...).
const isNativeApp = typeof window !== 'undefined' && !!(window as any).Capacitor?.isNativePlatform?.();

export const SITE_ORIGIN: string = isNativeApp
  ? 'https://daophim.online'
  : (typeof window !== 'undefined' ? window.location.origin : 'https://daophim.online');
