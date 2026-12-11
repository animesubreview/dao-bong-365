// Đồng bộ giao diện theo tài khoản + giao diện mặc định do admin chọn.
import { doc, getDoc, setDoc } from './firestore-compat';
import { db } from './firebase';
import { onAuthChange, getCurrentUser } from './auth';
import { getPrefs, setPrefs, sanitize, setSiteDefaultPreset, ThemePrefs } from './themeEngine';
import { subscribeSiteSettings } from './siteSettings';

let started = false;

export function startThemeSync() {
  if (started) return () => {};
  started = true;

  // Admin → Cài đặt website → themePreset: giao diện mặc định cho khách chưa tự chỉnh
  const unsubSite = subscribeSiteSettings((s: any) => setSiteDefaultPreset(s?.themePreset || undefined));

  // Lưu lên tài khoản (gộp nhiều thay đổi liên tiếp thành 1 lần ghi)
  let timer: ReturnType<typeof setTimeout> | null = null;
  const onSave = (e: Event) => {
    const prefs = (e as CustomEvent<ThemePrefs>).detail;
    const u = getCurrentUser();
    if (!u || !prefs) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      setDoc(doc(db, 'users', u.uid), { themePrefs: prefs }, { merge: true }).catch(() => {});
    }, 1500);
  };
  window.addEventListener('dp-theme-save', onSave);

  // Đăng nhập → nếu giao diện trên tài khoản mới hơn trên máy thì dùng giao diện tài khoản
  const unsubAuth = onAuthChange(async (u) => {
    if (!u) return;
    try {
      const snap = await getDoc(doc(db, 'users', u.uid));
      const remote = snap.exists() ? (snap.data() as any).themePrefs : null;
      if (!remote) return;
      const local = getPrefs();
      if ((remote.updatedAt || 0) > (local.updatedAt || 0)) {
        setPrefs({ ...sanitize(remote), updatedAt: remote.updatedAt }, { keepPreset: true, silentSync: true });
      }
    } catch {}
  });

  return () => { unsubSite(); unsubAuth(); window.removeEventListener('dp-theme-save', onSave); };
}
