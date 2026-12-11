// Chế độ ngày / đêm — lớp tương thích cũ, nay chạy trên Theme Engine (src/lib/themeEngine.ts).
// ThemeToggle / thanh điều hướng mobile vẫn gọi getTheme()/setTheme() như trước.
import { getPrefs, setPrefs, applyPrefs, resolvedMode } from './themeEngine';

export type Theme = 'dark' | 'light';

export function getTheme(): Theme {
  return resolvedMode(getPrefs()) === 'light' ? 'light' : 'dark';
}

export function applyTheme(_t?: Theme) {
  applyPrefs(getPrefs());
}

export function setTheme(t: Theme) {
  const cur = getPrefs();
  // Giữ OLED nếu người dùng đang dùng OLED và bấm về "tối"
  const mode = t === 'light' ? 'light' : (cur.mode === 'amoled' ? 'amoled' : 'dark');
  setPrefs({ mode }, { keepPreset: false });
}
