// Domain dùng khi tạo link chia sẻ (phòng xem chung...).
// Trong app Android (Capacitor) window.location.origin là "https://localhost" nên phải dùng domain thật.
const isNativeApp = typeof window !== 'undefined' && !!(window as any).Capacitor?.isNativePlatform?.();

export const SITE_ORIGIN: string = isNativeApp
  ? 'https://daophim.online'
  : (typeof window !== 'undefined' ? window.location.origin : 'https://daophim.online');
