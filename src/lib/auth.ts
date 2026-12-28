// ─── Firebase Auth Utility ────────────────────────────────────────────────────
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from './auth-compat';
import { doc, getDoc, collection, getDocs } from './firestore-compat';
import { auth, db } from './firebase';
import { supabase } from './supabase';
import { setDoc, updateDoc, deleteDoc } from './firestoreGuard';

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  avatar: string;
  role: 'user' | 'admin';
  isBanned: boolean;
  createdAt: number;
  lastLogin: number;
  balance: number; // số dư tài khoản (VNĐ)
  vipTier?: 'UVIP' | 'SVIP' | 'SSVIP' | null;
  vipExpiry?: number | null; // timestamp ms
  banner?: string;       // ảnh/GIF bìa hồ sơ do người dùng tải lên
  bannerTheme?: string;  // chủ đề banner động có sẵn (cosmic|aurora|sunset|sakura|matrix)
  frame?: string;        // khung avatar: '' | 'auto' | 's:id' | 'a:id' | 'o:id' (xem lib/profileStyle)
  nameFx?: string;       // hiệu ứng màu tên
}

// ─── Đăng ký ──────────────────────────────────────────────────────────────────
export async function register(
  username: string,
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  if (!username || username.length < 3) return { ok: false, error: 'Tên tài khoản tối thiểu 3 ký tự' };
  if (!email || !email.includes('@')) return { ok: false, error: 'Email không hợp lệ' };
  if (!password || password.length < 6) return { ok: false, error: 'Mật khẩu tối thiểu 6 ký tự' };

  try {
    const usernameDoc = await getDoc(doc(db, 'usernames', username.toLowerCase()));
    if (usernameDoc.exists()) return { ok: false, error: 'Tên tài khoản đã tồn tại' };

    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const avatar = `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(username)}`;

    await updateProfile(cred.user, { displayName: username, photoURL: avatar });

    const profile: UserProfile = {
      uid: cred.user.uid,
      username,
      email,
      avatar,
      role: 'user',
      isBanned: false,
      createdAt: Date.now(),
      lastLogin: Date.now(),
      balance: 0,
    };
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    await setDoc(doc(db, 'usernames', username.toLowerCase()), { uid: cred.user.uid });

    window.dispatchEvent(new Event('auth_changed'));
    return { ok: true };
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') return { ok: false, error: 'Email đã được đăng ký' };
    if (err.code === 'auth/invalid-email') return { ok: false, error: 'Email không hợp lệ' };
    if (err.code === 'auth/signup-disabled') return { ok: false, error: 'Hệ thống đang tạm tắt đăng ký tài khoản mới. Vui lòng thử lại sau.' };
    if (err.code === 'auth/email-not-confirmed') return { ok: false, error: 'Vui lòng kiểm tra email để xác nhận tài khoản, sau đó đăng nhập.' };
    if (err.code === 'auth/too-many-requests') return { ok: false, error: 'Thao tác quá nhiều lần, vui lòng thử lại sau ít phút.' };
    if (err.code === 'auth/weak-password') return { ok: false, error: 'Mật khẩu quá yếu' };
    return { ok: false, error: 'Đăng ký thất bại: ' + (err.message || '') };
  }
}

// ─── Đăng nhập ────────────────────────────────────────────────────────────────
export async function login(
  emailOrUsername: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    let emailToUse = emailOrUsername.trim();

    if (!emailToUse.includes('@')) {
      const usernameDoc = await getDoc(doc(db, 'usernames', emailToUse.toLowerCase()));
      if (!usernameDoc.exists()) return { ok: false, error: 'Tài khoản không tồn tại' };
      const uid = usernameDoc.data().uid;
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (!userDoc.exists()) return { ok: false, error: 'Tài khoản không tồn tại' };
      emailToUse = userDoc.data().email;
    }

    const cred = await signInWithEmailAndPassword(auth, emailToUse, password);

    // Hồ sơ người dùng: lỗi ở bước này KHÔNG được làm hỏng việc đăng nhập (mật khẩu đã đúng)
    try {
      const userRef = doc(db, 'users', cred.user.uid);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        if (userDoc.data().isBanned) {
          await signOut(auth);
          return { ok: false, error: 'Tài khoản đã bị khóa' };
        }
        await updateDoc(userRef, { lastLogin: Date.now() }).catch(() => {});
      } else {
        // Tài khoản có trên hệ thống đăng nhập nhưng thiếu hồ sơ (vd đăng ký lúc bảng dữ liệu chưa tạo) → tự tạo lại
        const username = cred.user.displayName || (cred.user.email || 'user').split('@')[0];
        const avatar = cred.user.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(username)}`;
        await setDoc(userRef, {
          uid: cred.user.uid, username, email: cred.user.email || emailToUse, avatar,
          role: 'user', isBanned: false, createdAt: Date.now(), lastLogin: Date.now(), balance: 0,
        } as UserProfile);
        await setDoc(doc(db, 'usernames', username.toLowerCase()), { uid: cred.user.uid }).catch(() => {});
      }
    } catch (profileErr) {
      console.warn('Không đọc/ghi được hồ sơ người dùng:', profileErr);
    }

    window.dispatchEvent(new Event('auth_changed'));
    return { ok: true };
  } catch (err: any) {
    if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
      return { ok: false, error: 'Email hoặc mật khẩu không đúng' };
    }
    if (err.code === 'auth/wrong-password') return { ok: false, error: 'Mật khẩu không đúng' };
    if (err.code === 'auth/too-many-requests') return { ok: false, error: 'Quá nhiều lần thử, hãy thử lại sau' };
    if (err.code === 'auth/email-not-confirmed') return { ok: false, error: 'Email chưa được xác nhận. Hãy bấm link xác nhận trong hộp thư (hoặc tắt "Confirm email" trong Supabase → Authentication → Providers → Email).' };
    if (err.code === 'auth/network-request-failed') return { ok: false, error: 'Không kết nối được máy chủ — kiểm tra mạng hoặc địa chỉ/khóa Supabase.' };
    return { ok: false, error: 'Đăng nhập thất bại: ' + (err?.message || 'lỗi không rõ') };
  }
}

// ─── Đăng xuất ────────────────────────────────────────────────────────────────
export async function logout() {
  await signOut(auth);
  window.dispatchEvent(new Event('auth_changed'));
}

export function getCurrentUser(): User | null {
  return auth.currentUser;
}

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) return snap.data() as UserProfile;

    // Đang đăng nhập nhưng thiếu hồ sơ (vd đăng ký lúc bảng dữ liệu chưa tạo) → tự tạo lại,
    // nếu không web sẽ coi như "chưa đăng nhập" còn trang /auth lại đá về trang chủ → kẹt vòng lặp.
    const u = getCurrentUser();
    if (!u || u.uid !== uid) return null;
    const username = u.displayName || (u.email || 'user').split('@')[0];
    const avatar = u.photoURL || `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(username)}`;
    const profile: UserProfile = {
      uid, username, email: u.email || '', avatar,
      role: 'user', isBanned: false, createdAt: Date.now(), lastLogin: Date.now(), balance: 0,
    };
    await setDoc(doc(db, 'users', uid), profile);
    await setDoc(doc(db, 'usernames', username.toLowerCase()), { uid }).catch(() => {});
    return profile;
  } catch { return null; }
}

// ─── Admin: lấy tất cả users ──────────────────────────────────────────────────
export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    // Thành viên mới đăng ký lên đầu
    return snap.docs.map(d => d.data() as UserProfile).filter(u => u && u.uid)
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  } catch { return []; }
}

export async function banUser(uid: string) {
  await updateDoc(doc(db, 'users', uid), { isBanned: true });
}
export async function unbanUser(uid: string) {
  await updateDoc(doc(db, 'users', uid), { isBanned: false });
}
export async function deleteUserProfile(uid: string) {
  await deleteDoc(doc(db, 'users', uid));
}

export async function updateUserProfile(
  uid: string,
  updates: { username?: string; avatar?: string; banner?: string; bannerTheme?: string; frame?: string; nameFx?: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const updateData: Partial<UserProfile> = {};
    if (updates.frame !== undefined) updateData.frame = updates.frame;
    if (updates.nameFx !== undefined) updateData.nameFx = updates.nameFx;
    if (updates.avatar) updateData.avatar = updates.avatar;
    if (updates.banner !== undefined) updateData.banner = updates.banner;
    if (updates.bannerTheme !== undefined) updateData.bannerTheme = updates.bannerTheme;

    if (updates.username) {
      const newUsername = updates.username.trim();
      if (newUsername.length < 3) return { ok: false, error: 'Tên tài khoản tối thiểu 3 ký tự' };

      const usernameDoc = await getDoc(doc(db, 'usernames', newUsername.toLowerCase()));
      if (usernameDoc.exists() && usernameDoc.data().uid !== uid) {
        return { ok: false, error: 'Tên tài khoản đã tồn tại' };
      }

      const currentDoc = await getDoc(doc(db, 'users', uid));
      if (currentDoc.exists()) {
        const currentUsername = currentDoc.data().username;
        if (currentUsername && currentUsername.toLowerCase() !== newUsername.toLowerCase()) {
          await deleteDoc(doc(db, 'usernames', currentUsername.toLowerCase()));
          await setDoc(doc(db, 'usernames', newUsername.toLowerCase()), { uid });
        }
      }

      updateData.username = newUsername;
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: newUsername });
      }
    }

    if (updates.avatar) {
      updateData.avatar = updates.avatar;
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: updates.avatar });
      }
    }

    await updateDoc(doc(db, 'users', uid), updateData);
    window.dispatchEvent(new Event('auth_changed'));
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: 'Cập nhật thất bại: ' + (err.message || '') };
  }
}

export type { User };

// ─── Admin: cấp/thu quyền admin ───────────────────────────────────────────────
export async function setUserRole(uid: string, role: 'user' | 'admin') {
  await updateDoc(doc(db, 'users', uid), { role });
}

// ─── Admin: cộng/trừ số dư tài khoản ─────────────────────────────────────────
// Chạy trên máy chủ Supabase (hàm admin_adjust_balance trong supabase_admin_balance.sql):
// kiểm tra người gọi là admin, khoá dòng, cộng/trừ + ghi lịch sử giao dịch trong 1 lần.
export async function addUserBalance(uid: string, amount: number, note: string = '') {
  if (!getCurrentUser()) throw new Error('Bạn cần đăng nhập web bằng tài khoản admin rồi mới cộng/trừ tiền được.');
  const { data, error } = await supabase.rpc('admin_adjust_balance', { p_uid: uid, p_amount: Math.trunc(amount), p_note: note || '' });
  if (error) {
    const m = `${error.message || ''} ${(error as any).code || ''}`;
    if (/NOT_ADMIN|42501/.test(m)) throw new Error('Tài khoản đang đăng nhập không có quyền admin. Hãy đăng nhập web bằng tài khoản admin.');
    if (/NEGATIVE_BALANCE/.test(m)) throw new Error('Số dư không đủ để trừ.');
    if (/USER_NOT_FOUND/.test(m)) throw new Error('Không tìm thấy thành viên này.');
    if (/PGRST202|Could not find the function|admin_adjust_balance/.test(m)) throw new Error('Chưa cài hàm cộng tiền trên Supabase: mở SQL Editor, chạy file supabase_admin_balance.sql rồi thử lại.');
    throw new Error(error.message || 'Không cập nhật được số dư');
  }
  return Number(data) || 0;
}

// ─── Lấy lịch sử giao dịch của user ─────────────────────────────────────────
export async function getUserTransactions(uid: string) {
  const { getDocs: _getDocs, query: _query, where } = await import('./firestore-compat');
  // where(uid) + orderBy(createdAt) cần composite index → sắp xếp phía client
  const snap = await _getDocs(_query(collection(db, 'transactions'), where('uid', '==', uid)));
  return snap.docs.map(d => d.data()).sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
}
