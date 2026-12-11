# Đảo Phim — Bản nâng cấp giao diện & tính năng

## ⚠️ Bước bắt buộc sau khi deploy

Tính năng **Kết bạn + Nhắn tin riêng** dùng bảng mới trên Supabase:

1. Supabase Dashboard → **SQL Editor** → New query
2. Dán **toàn bộ** file `supabase_social.sql` → **Run** (chạy lại nhiều lần vẫn an toàn)
3. Database → **Replication**: kiểm tra 3 bảng `friendships`, `dm_conversations`, `dm_messages` đã nằm trong `supabase_realtime` (file SQL đã tự thêm).

Khi chưa chạy file này, web vẫn hoạt động bình thường. Trang Đoạn chat và Bạn bè sẽ hiện dòng nhắc cần cài đặt.

---

## 1. Tuỳ chỉnh TOÀN BỘ giao diện (Theme Engine)

- Mở bằng **biểu tượng bảng màu** trên thanh menu, trang **`/giao-dien`**, hoặc bảng lệnh **Ctrl + K → "giao diện"**.
- **11 mẫu có sẵn**: Đảo Phim, Rạp Đỏ, Hoàng Kim, Đại Dương, Tím Neon, Hoàng Hôn, Anh Đào, Bạc Hà, OLED Đen, Ban Ngày, Giấy Kem.
- **Chế độ**: Tối / Sáng / OLED (đen tuyền) / Tự động theo hệ thống.
- **Màu nhấn**: 19 màu gợi ý, hoặc chọn bất kỳ màu nào bằng bảng chọn hay mã HEX. Toàn site đổi theo: nút, viền, chữ nổi bật, thanh tiến trình…
- **Tông nền**: Xanh đêm, Than chì, Nửa đêm, Mận chín, Rừng thẳm, Cà phê.
- **Phông chữ**: Nunito, Inter, Be Vietnam Pro, Montserrat, Lexend, phông hệ thống. **Cỡ chữ** chỉnh từ 90% đến 115%.
- **Bo góc**: Vuông / Vừa / Tròn. **Kích thước poster**: Nhỏ / Vừa / Lớn.
- **Hiệu ứng nền**: Hào quang / Đèn rọi / Cực quang (chuyển động) / Trơn.
- **Tắt kính mờ** và **tắt chuyển động**: giúp máy yếu và TV chạy mượt hơn hẳn.
- **Xuất / nhập mã giao diện** để chia sẻ bộ giao diện cho người khác.
- **Đồng bộ theo tài khoản**: đăng nhập ở máy khác sẽ tự dùng giao diện đã chọn.
- **Admin** → Cài đặt Website → *Giao diện mặc định của website*: chọn mẫu cho khách chưa tự chỉnh.

Cách hoạt động: `src/lib/themeEngine.ts` sinh dải màu 50→950 từ màu nhấn rồi ghi đè biến CSS của Tailwind (`--color-green-*`, `--color-emerald-*`, `--color-slate-*`, `--radius-*`…). Nhờ vậy mọi component cũ tự đổi màu mà không cần sửa từng file.

## 2. Kết bạn + Nhắn tin kiểu Messenger

| Trang | Đường dẫn |
|---|---|
| Đoạn chat | `/tin-nhan`, `/tin-nhan/:uid` |
| Bạn bè (bạn bè · lời mời · tìm bạn · đã chặn) | `/ban-be` |
| Trang cá nhân công khai | `/u/:uid` |

- Gửi, nhận, chấp nhận, từ chối, huỷ lời mời; huỷ kết bạn; **chặn / bỏ chặn**.
- Chat realtime 1-1: nhóm bong bóng như Messenger, phân cách theo ngày/giờ, **"Đang soạn tin…"**, **"Đã xem"** (kèm avatar), **thả cảm xúc** (❤️😆😮😢😡👍), **trả lời trích dẫn**, **thu hồi tin**, gửi **ảnh** (tự nén, dán ảnh bằng Ctrl+V), **chia sẻ phim** dạng thẻ có nút *Xem ngay*, nút 👍 nhanh, emoji lớn, tải tin cũ khi cuộn lên, gửi lỗi thì có nút *Thử lại*.
- Trạng thái **đang hoạt động** (chấm xanh), dùng lại cơ chế presence sẵn có nên không tốn thêm lượt ghi.
- **Thông báo nổi** khi có tin nhắn hoặc lời mời mới. Số chưa đọc hiện trên nút Messenger ở header và trên **tiêu đề tab** `(3) Đảo Phim`.
- Nút **"Gửi bạn bè"** ở trang chi tiết phim: chọn nhiều bạn, gửi kèm lời nhắn.
- Bấm vào tên ai đó trong **Kênh Chat Tổng** → thẻ hồ sơ có nút **Kết bạn / Nhắn tin / Trang cá nhân**.
- **Bảo mật**: bảng có Row Level Security, chỉ 2 người trong cuộc đọc được tin. Chỉ bạn bè mới nhắn được cho nhau. Sửa/xoá tin chỉ đi qua hàm SQL đã kiểm soát quyền.

## 3. Lọc phim nâng cao — `/loc-phim`

- Lọc theo **loại phim, 24 thể loại, 24 quốc gia, năm (2000 → nay), ngôn ngữ** (Vietsub / Thuyết minh / Lồng tiếng). Sắp xếp theo **mới cập nhật / năm / mã phim**, tăng hoặc giảm dần.
- Hiển thị **dạng lưới** hoặc **dạng danh sách** (ghi nhớ lựa chọn). Có bộ lọc đang chọn dạng thẻ (bấm để bỏ), nút **🎲 Phim ngẫu nhiên** theo bộ lọc, và phân trang.
- Đường dẫn đẹp: `/the-loai/hanh-dong`, `/quoc-gia/han-quoc`. **Sửa lỗi cũ**: các link Thể loại / Quốc gia trên menu trước đây dẫn tới trang 404, và trong menu Tài khoản thì không bấm được.

## 4. Tiện ích

- **Bảng lệnh nhanh Ctrl + K** (hoặc phím `/`): tìm phim tức thì có poster, lịch sử tìm kiếm, lối tắt tới mọi trang, đổi sáng/tối, phim ngẫu nhiên. Điều khiển được hoàn toàn bằng bàn phím.
- Nút **về đầu trang**, thanh **tiến trình** khi chuyển trang, báo **mất mạng / có mạng lại**.
- Khi đổi trang thì cuộn lên đầu; khi bấm **Back** thì không ép cuộn lên đầu (trình duyệt tự đưa về vị trí cũ).
- Header gọn hơn, không còn tràn ở 1024px / 1280px / điện thoại. Mục ít dùng tự chui vào menu "⋯".

## 5. Tối ưu tốc độ

| | Trước | Sau |
|---|---|---|
| JS tải lúc mở web (gzip) | ~510 KB (1 file 1,7 MB) | ~260 KB, chia 4 file cache riêng |
| Màn hình chờ bắt buộc | 2,95 giây cố định | Không còn; splash tĩnh tự ẩn khi web sẵn sàng |
| Kiểm tra IP khi mở web | Lần nào cũng chờ Supabase | Nhớ kết quả, kiểm tra ngầm |
| hls.js (610 KB) | Tải ngay ở trang chủ | Chỉ tải khi mở trang xem phim |

- Trang chi tiết, xem phim, Kênh Chat Tổng và các trang mới đều **nạp lười** (lazy).
- Thư viện tách riêng (`vendor-react`, `vendor-supabase`, `vendor-hls`, `vendor-icons`, `vendor-motion`): mỗi lần deploy, trình duyệt không phải tải lại thư viện.
- Script chống "nháy trắng" đọc giao diện đã lưu ngay từ HTML, nên nền đúng màu từ khung hình đầu tiên.

## File mới / sửa chính

```
supabase_social.sql                  ← CHẠY TRÊN SUPABASE
src/lib/themeEngine.ts               theme engine
src/lib/themeSync.ts                 đồng bộ giao diện theo tài khoản + mặc định từ admin
src/lib/social.ts                    kết bạn, tin nhắn, realtime, online
src/lib/taxonomy.ts                  danh sách thể loại / quốc gia / năm chuẩn KKPhim
src/components/ThemeStudio.tsx       bảng tuỳ chỉnh giao diện
src/components/CommandPalette.tsx    Ctrl+K
src/components/AppUtilities.tsx      về đầu trang, báo mạng, thanh tiến trình
src/components/social/*              MessengerButton, FriendButton, SocialHub (thông báo)
src/pages/Messages.tsx               /tin-nhan
src/pages/Friends.tsx                /ban-be
src/pages/UserProfile.tsx            /u/:uid
src/pages/Discover.tsx               /loc-phim, /the-loai/:slug, /quoc-gia/:slug
src/pages/Appearance.tsx             /giao-dien
```
