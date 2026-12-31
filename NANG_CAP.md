# Đảo Phim — Bản nâng cấp giao diện & tính năng

## ⚠️ Bước bắt buộc sau khi deploy

Tính năng **Kết bạn + Nhắn tin riêng** dùng bảng mới trên Supabase:

1. Supabase Dashboard → **SQL Editor** → New query
2. Dán **toàn bộ** file `supabase_social.sql` → **Run** (chạy lại nhiều lần vẫn an toàn)
3. Database → **Replication**: kiểm tra 3 bảng `friendships`, `dm_conversations`, `dm_messages` đã nằm trong `supabase_realtime` (file SQL đã tự thêm).

Khi chưa chạy file này, web vẫn hoạt động bình thường. Trang Đoạn chat và Bạn bè sẽ hiện dòng nhắc cần cài đặt.

---

## 1.29 Nhắn tin không cần kết bạn + tin nhắn nổi khi vào web + tích xanh Admin web
> ⚠ **Bắt buộc:** chạy lại file **`supabase_social.sql`** (Supabase → SQL Editor → dán toàn bộ → Run). Chưa chạy thì Supabase vẫn đòi kết bạn mới cho gửi tin.

- **Nhắn tin tự do** (`supabase_social.sql`):
  - Mọi thành viên đã đăng nhập nhắn được cho nhau, không cần kết bạn.
  - **Chặn** vẫn có tác dụng: một người chặn thì cả hai chiều không nhắn được, kể cả cuộc trò chuyện cũ.
  - **Chống spam:** tối đa 20 tin/phút và 300 tin/giờ mỗi người; admin không giới hạn.
  - Vẫn chỉ 2 người trong cuộc đọc được tin; không ai giả danh người khác gửi được.
- **Tìm người để nhắn:**
  - Ô tìm kiếm ở trang Đoạn chat tìm cả tên thành viên ("Nhắn tin ngay, không cần kết bạn").
  - Trang cá nhân / thẻ hồ sơ có nút "Nhắn tin" cho cả người chưa kết bạn.
  - Khung chat với người lạ ghi "Hai bạn chưa là bạn bè · vẫn nhắn tin được".
- **Tin nhắn nổi khi vào web** (`socialStore.floatUnreadOnEntry`, `SocialHub.tsx`):
  - Vừa vào web, tin chưa đọc hiện thành thẻ nổi: tên, ảnh, nội dung, "N tin nhắn chưa đọc", nút "Trả lời". Tối đa 3 cuộc trò chuyện.
  - Mỗi tin chỉ nổi 1 lần; tải lại trang không hiện lại.
  - Đợi popup Năm Mới / quà VIP đóng rồi mới hiện; không hiện ở trang chat / xem phim / admin.
  - **Tin của admin:** luôn xếp đầu, viền xanh, "Tin nhắn từ Admin Đảo Phim", giữ nguyên tới khi người xem bấm đóng hoặc mở. Tin thường tự ẩn sau 15 giây (tin mới đến lúc đang xem web: 7 giây).
- **Tích xanh "Admin web"** (`AdminBadge.tsx`), cho tài khoản có `role = admin`:
  - Hiện ở đầu khung chat, danh sách đoạn chat, ô Messenger trên header, thẻ tin nổi, danh sách tìm bạn.
  - Trong khung chat có ô "Tài khoản Admin chính thức của Đảo Phim… Admin không bao giờ hỏi mật khẩu của bạn".
  - Thành viên không tự lên admin để có tích xanh được (trigger trong `supabase_security.sql` giữ nguyên quyền).
- **Kiểm thử:**
  - PostgreSQL 16 thật: người lạ nhắn nhau được; giả danh bị chặn; người thứ 3 không đọc được; chặn → cả 2 chiều bị chặn; spam 25 tin → 20 được, 5 bị chặn; admin 25/25; tự sửa role không được; chạy file 2 lần không lỗi.
  - Trình duyệt (PC + iPhone): tin nổi, thứ tự admin trước, chỉ nổi 1 lần, chat với người lạ, tìm thành viên, đợi popup Năm Mới.

## 1.28 Sửa nút "Liên hệ nhận thưởng" nhảy sang Discord
- **Lỗi:** link nhận thưởng chỉ được nhận khi bắt đầu bằng `https://`. Nhập `t.me/@daophimads` bị coi là sai → web lấy link Facebook/Discord dự phòng.
- **Sửa** (`safeUrl` trong `src/lib/newYearEvent.ts`, dùng cho cả link nhận thưởng và link "Tham gia ngay"):
  - Thiếu `https://` thì tự thêm: `t.me/…`, `zalo.me/…`, `m.me/…`, `facebook.com/…` đều được.
  - Link Telegram có `@` (`t.me/@ten`) tự đổi thành `t.me/ten` (link có `@` không mở được kênh).
  - Vẫn chặn `javascript:`, `data:`, `tg://` và chữ không phải link.
- **Admin:** dưới ô "Link liên hệ nhận thưởng" có dòng xem trước: "✓ Nút sẽ mở: …", hoặc "⚠ Link chưa hợp lệ — Đang dùng link dự phòng: …".
- Cấu hình hiện tại (`t.me/@daophimads`) giờ mở `https://t.me/daophimads`, không cần sửa lại trong Admin.

## 1.27 Quà Năm Mới 2027: Admin tặng VIP chặn quảng cáo 1 ngày cho mọi thành viên
- **Mặc định chạy sẵn, không cần cài:**
  - Báo trước từ 00:00 31/12/2026.
  - **Miễn quảng cáo 00:00 01/01/2027 → 00:00 02/01/2027 (giờ VN)** cho mọi thành viên đã đăng nhập.
- **Cách hoạt động** (`src/lib/vipGift.ts`):
  - Không ghi VIP vào từng tài khoản. Trong khung giờ, `useVipStatus()` trả thêm `giftActive` / `noAds`.
  - Banner (top / header / catfish / 2 bên / trong trang), Popup QC, Click QC, Popunder, QC video trong trình phát đều tắt.
  - Chỉ chặn quảng cáo, không đổi gói VIP, huy hiệu, số dư.
  - Tới giờ bắt đầu / kết thúc, quảng cáo tự tắt / bật lại, không cần tải lại trang.
- **Thông báo khi vào web** (`VipGiftNotice.tsx`):
  - Trước giờ: "Bắt đầu lúc 00:00 · 01/01/2027" + đếm ngược.
  - Trong ngày, thành viên: "Đã kích hoạt cho <tên>" + đếm ngược tới lúc hết. Sau khi đóng có nút nhỏ góc màn hình "🎁 Miễn QC 13:59:55" để mở lại.
  - Trong ngày, khách: "Đăng nhập để nhận quà" + nút đăng nhập.
  - VIP thật: lời cảm ơn.
  - Mỗi trạng thái hiện tối đa 1 lần/ngày/trình duyệt. Không hiện ở trang xem phim / admin / đăng nhập. Đợi popup đếm ngược Năm Mới đóng rồi mới hiện.
- **Admin → Quảng cáo → tab "🎁 Tặng VIP"** (`site_config/vip_gift`, chỉ admin ghi được):
  - Bật/tắt; tiêu đề, lời nhắn.
  - Giờ báo trước / bắt đầu / kết thúc (giờ VN).
  - Tặng cho "thành viên đã đăng nhập" hoặc "tất cả mọi người"; bật/tắt popup.
  - Dòng trạng thái hiện tại.
- **Kiểm thử:** 11 trường hợp, đều đúng:
  - khách / thành viên / VIP thật;
  - trước giờ, trong ngày, sau đợt;
  - tua đúng lúc 00:00 (QC tự tắt, tự bật lại);
  - admin tắt; chế độ tất cả mọi người;
  - xếp hàng sau popup Năm Mới; điện thoại.

## 1.26 Catfish điện thoại trả về kiểu cũ (chỉ máy tính dùng bố cục mới)
- **Điện thoại (< 768px):** đúng như trước 1.22 — mọi banner xếp chồng dọc, mỗi banner rộng hết màn hình (cao tối đa 64px), hiện tất cả, không chuyển lượt, không chia cột. Có nút X đóng tất cả.
- **Máy tính:** giữ bố cục mới của 1.22–1.24 (ô cùng tỉ lệ, banner lẻ nằm giữa hàng trên, tối đa ~1/4 màn hình, tự chuyển lượt khi quá nhiều).
- Chừa chỗ cuối trang (`--dp-catfish-h`) vẫn giữ ở cả hai, để chữ cuối trang không bị khối banner che.

## 1.25 Catfish điện thoại: hiện đủ mọi banner cùng lúc
- Trước (1.22): điện thoại 1 cột, 3 banner mỗi lượt, tự chuyển lượt.
- Giờ: **hiện đủ mọi banner cùng lúc**.
  - Ít banner → 1 cột, mỗi banner rộng hết màn hình (~45px cao).
  - Nhiều banner (1 cột sẽ quá ~1/3 màn hình) → tự chuyển **2 cột**.
  - Banner lẻ nằm giữa hàng trên cùng.
  - Chỉ khi quá nhiều banner, 2 cột vẫn không vừa ~1/3 màn hình, mới chuyển lượt.
- **Đo thử:**

  | Điện thoại | Số banner | Hiện | Cột | Khối chiếm |
  |---|---|---|---|---|
  | iPhone 13 | 3 | 3/3 | 1 | 21% màn hình |
  | iPhone 13 | 7 | 7/7 | 2 | 15% |
  | iPhone 13 | 12 | 12/12 | 2 | 22% |
  | iPhone SE | 8 | 8/8 | 2 | 14% |
  | Pixel 7 | 8 | 8/8 | 2 | 12% |

## 1.24 Catfish: banner lẻ nằm giữa ở hàng trên · Banner top: 1 hàng ngang, banner nhỏ lại
- **Catfish:** số banner không chia hết số cột thì mấy banner dư nằm **giữa hàng trên cùng**, các hàng đầy xếp bên dưới (trước đây banner lẻ nằm lạc ở dưới đáy). Nền khối đổi sang đen cho liền mạch.
- **Banner top & dải header (máy tính):** chỉ **1 hàng ngang**, banner tự thu nhỏ cho vừa hết. Mỗi banner rộng tối thiểu ~190px (màn 1280px vừa 6 banner, cao ~25px; màn 1920px vừa 6 banner).
  - Nhiều hơn số đó thì tự chuyển lượt mỗi 6 giây như trước.
- Điện thoại giữ nguyên.

## 1.23 Banner top / header hiện đủ (trước đây chỉ lấy 4 banner đầu)
- **Lỗi:** code cắt cứng `slice(0, 4)` → banner top trong thanh đầu trang (máy tính) và dải header (máy tính) chỉ hiện 4 banner đầu. Dải header trên điện thoại chỉ hiện đúng 1 banner đầu. Các banner còn lại không bao giờ hiện.
- **Mới (`BannerRotator` trong `AdBanner.tsx`):**
  - Hiện hết banner, tối đa 4 banner mỗi hàng.
  - **Banner top:** màn cao ≥ 700px hiện 2 hàng (8 banner cùng lúc), màn thấp hơn 1 hàng.
  - **Dải header:** luôn 1 hàng (dải mỏng).
  - Nhiều hơn số ô → **tự chuyển lượt mỗi 6 giây** (rê chuột vào thì dừng, có chấm chỉ lượt). Lượt cuối thiếu thì lấy thêm banner từ đầu danh sách → luôn đầy ô.
  - Chiều cao thanh đầu trang không đổi khi chuyển lượt → trang không bị giật.
  - Điện thoại: dải header lần lượt chuyển qua từng banner (trước chỉ hiện banner đầu).
  - Mọi ô cùng tỉ lệ 728×90 → banner thẳng hàng.
- **Đo thử:** 1440×900 với 10 banner top: 8 banner + lượt 2 → đủ 10/10. 1366×768 với 4 top + 6 header: thanh đầu trang cao 174px (nếu để 2 hàng header thì sẽ là 221px).

## 1.22 Banner catfish (dính cuối màn hình) làm lại: không che nội dung, không lệch, không bị cắt
- **Lỗi cũ:**
  - Mỗi banner tự co theo kích thước riêng → các cột lệch nhau. Nhiều banner thì co tới mức không đọc được (24 banner chỉ còn cao 15px).
  - Khối banner che mất nội dung trang (nút xem, danh sách tập). Trên điện thoại 10 banner chiếm tới 71% màn hình.
- **Mới (`Catfish` trong `AdBanner.tsx`):**
  - Mọi banner cùng 1 ô tỉ lệ 728×90 (ảnh khác cỡ nằm giữa ô) → thẳng hàng; hàng cuối thiếu thì căn giữa.
  - Tự chọn số cột theo màn hình: máy tính 1–4 cột, điện thoại 1 cột.
    - Banner không nhỏ hơn 40px (máy tính) / 44px (điện thoại).
    - Cả khối tối đa ~24% (máy tính) / 22% (điện thoại) chiều cao màn hình.
  - Nhiều banner hơn số ô vừa khung → **tự chuyển lượt mỗi 6 giây** (có chấm chỉ lượt, bấm chấm để chuyển, rê chuột vào thì dừng). Banner nào cũng được hiện, không cái nào bị cắt.
  - Cuối trang tự chừa chỗ đúng bằng chiều cao khối banner (`--dp-catfish-h`) → chữ cuối footer không bị che. Nút "về đầu trang" đẩy lên trên khối banner.
- **Đo thử:**

  | Trường hợp | Khối banner (trước → sau) | Banner cao |
  |---|---|---|
  | Máy tính 1280×590, 10 banner | 31% → 18% màn hình | 51px, 2 lượt |
  | Máy tính 1366×768, 10 banner | → 17% màn hình | 41px, đủ trong 1 lượt |
  | Điện thoại, 10 banner | 71% → 21% màn hình | 45px, 4 lượt |

## 1.21 Popunder: kiểu "tab QC nằm phía sau" (mặc định)
- Chế độ Link QC có thêm mục **Kiểu mở**:
  - **⬇️ Tab QC nằm phía sau** (mặc định, popunder thật): người xem bấm 1 liên kết trong web (phim, thể loại…) → trang đó mở ở **tab mới ngay trước mặt**, tab cũ phía sau chuyển sang link QC.
    - Người xem không mất trang đang muốn xem, quay lại tab cũ bấm Back là về web.
  - **⬆️ Tab QC mở phía trước:** như bản 1.20 (bấm bất kỳ đâu, trình duyệt thường đưa tab QC lên trước).
- **Kiểu "nằm phía sau" không bật QC khi:**
  - bấm chỗ trống / vào video;
  - bấm liên kết ra web ngoài, liên kết tự mở tab mới, nút tải file;
  - giữ Ctrl/Cmd/Shift khi bấm;
  - đang ở trang loại trừ; còn trong thời gian chờ / giới hạn; tài khoản được miễn.
- **Trình duyệt chặn popup** → liên kết chạy bình thường trong tab hiện tại, không có QC và không tính lượt.
- Vẫn dùng chung giới hạn: chờ khi vào web, cách nhau X phút, tối đa X lần/ngày.
- **Kiểm thử:** 32 trường hợp. 31 đúng. Trường hợp "link ra web ngoài" vẫn đúng hành vi (không QC, chuyển trang bình thường), chỉ hiện trang lỗi vì máy thử không có mạng ra ngoài.

## 1.20 Quảng cáo Popunder
- **Admin → Quảng cáo → tab "🗂️ Popunder".** Lưu ở `site_config/popunder` (theo `supabase_security.sql` chỉ admin ghi được).
- **2 chế độ:**
  - **Link QC:** người xem bấm vào trang → mở link QC ở tab mới, rồi cố kéo trang phim lên lại trước. Nhiều link thì chọn ngẫu nhiên 1 link mỗi lần.
    - Chrome/Firefox/Safari bản mới thường không cho đẩy tab ra sau, nên tab QC có thể vẫn hiện lên trước. Admin có ghi chú rõ điều này.
  - **Mã mạng QC:** dán mã popunder của Adsterra / Monetag / PropellerAds… Mã chỉ chạy 1 lần mỗi lượt vào web, sau thời gian chờ.
    - Tần suất do mạng QC quyết định.
- **Tuỳ chỉnh:**
  - Chờ X giây khi vào web; cách nhau X phút; tối đa X lần/ngày (mỗi trình duyệt).
  - Bật/tắt riêng trên máy tính và trên điện thoại.
  - Miễn cho thành viên đã đăng nhập; không mở khi bấm vào trình phát video.
  - Danh sách trang không chạy, mặc định: Admin, Player Studio, `/mua-vip`, `/nap-tien`, `/auth`.
  - Nút "Xoá bộ đếm trên máy này" để tự thử.
- **Luôn miễn:** tài khoản Admin và VIP còn hạn.
- **Chung với Click QC:** bật cả hai thì mỗi cú bấm chỉ mở tối đa 1 tab.
- **Mở link an toàn:** tab QC mở ra không điều khiển ngược được tab của web (`opener = null`). Bị trình chặn popup chặn thì không tính lượt.
- **Sửa thêm:** lớp CSS `.admin-input` (tab Click QC đang dùng) trước đây chưa có kiểu, ô nhập bị trơn không viền. Giờ đã có khung như các ô nhập khác.
- **Kiểm thử:** 23 trường hợp trên trình duyệt đều đúng (khách, VIP, admin, thành viên, trang loại trừ, thời gian chờ, giới hạn ngày, bấm vào video, máy tính/điện thoại, chung với Click QC, chế độ mã mạng QC).

## 1.19 Sửa trang chủ điện thoại bị lệch / thu nhỏ
- **Lỗi:** một bình luận có chữ dài không ngắt được (link, chuỗi ký tự liền) ở khu "Bình luận mới" làm cột rộng ra theo chữ.
  - Cả trang rộng hơn màn hình (thử ở 360px: 585px), điện thoại thu nhỏ trang lại.
  - Các khung chỉ còn ~3/4 bề ngang, cột giờ của "Top cày phim" lọt ra ngoài.
- **Sửa:** lưới khu cộng đồng dùng cột `minmax(0,1fr)`, mọi ô `min-width: 0`, chữ dài tự xuống dòng.
  - Thêm lớp chặn cuối `overflow-x: clip` cho `html, body`, không phần tử nào làm trang cuộn ngang được nữa.
- Tên tài khoản là email chỉ hiện phần trước @ ở các bảng xếp hạng và bình luận trang chủ (không lộ email công khai).
- Logo Tết trên header nhỏ hơn một chút ở màn rất hẹp (<380px) để các nút không bị chật.

## 1.18 Logo màn chờ (loading) theo logo Tết mới
- Màn chờ khi mở web (`index.html`) giờ hiện **logo Tết hoa mai** trong mùa Năm Mới & Tết (26/12 → 20/2, giờ Việt Nam), giống header.
  - Noel (1/12 → 25/12): logo Noel. Ngày thường: logo gốc.
  - Xem thử: `?namMoi=1` / `?noel=1`.
- Trước đây màn chờ dùng quy tắc ngày cũ (Noel tới 10/1) nên vẫn hiện logo Noel.
- Có bản logo nhỏ riêng cho màn chờ (`logo-daophim-tet-sm.webp` 58KB / `.png` 128KB, thay cho bản gốc 388KB) để hiện ngay.
  - Trình duyệt không hỗ trợ WebP thì tự dùng PNG.
  - Cao 72px trên máy tính, 60px trên điện thoại, có ánh vàng nhẹ.

## 1.17 Sửa khoảng trống đen dưới video (trang xem phim, máy tính)
- **Lỗi:** trên máy tính, giữa trình phát và banner "Dưới video" có một khoảng trống đen rất lớn.
- **Nguyên nhân:** cột phải (thông tin phim + Đề xuất) đặt `grid-row: 1/-1`. Lưới không khai báo hàng cố định nên nó chỉ chiếm hàng đầu tiên, và vì cột phải cao hơn video nên hàng chứa video bị kéo giãn theo.
- **Sửa:** cột phải trải dài cả 4 hàng của cột trái (`grid-row: 1 / span 4`).
- **Kết quả đo** khoảng cách từ video tới banner: trước 709–1069px, sau 37–64px (1280, 1366, 1920px).

## 1.16 Khoá bảo mật dữ liệu: chỉ tài khoản Admin được sửa web
- ⚠️ **Bắt buộc:** chạy file **`supabase_security.sql`** 1 lần (Supabase → SQL Editor → New query → dán toàn bộ → Run). File này thay hẳn `supabase_admin_balance.sql`.
- **Trước đây**, ai biết cách đều có thể:
  - Sửa/xoá phim, banner, cài đặt web, thông báo, kênh TV.
  - Tạo mã VIP, xem toàn bộ mã VIP chưa dùng.
  - Đọc mã thẻ cào của người khác và lịch sử giao dịch của mọi người.
  - Tự bật VIP, tự đặt giải sự kiện cho mình.
- **Sau khi chạy file SQL:**
  - Chỉ tài khoản có `role = admin` mới ghi được dữ liệu web.
  - Người dùng thường chỉ ghi dữ liệu của chính mình: hồ sơ, bình luận, đánh giá, chat, phòng xem chung, voice, yêu cầu phim, gửi thẻ nạp (chỉ ở trạng thái "đang chờ"), tham gia sự kiện.
  - Bấm thích bình luận người khác chỉ đổi được lượt thích của chính mình.
  - Tiền, VIP, quyền, trạng thái khoá trong hồ sơ: người dùng không tự sửa được.
  - Mua VIP (`dp_buy_vip`), đổi mã VIP (`dp_redeem_vip_key`), chấm sao phim (`dp_vote_movie`), kiểm tra thẻ trùng (`dp_card_status`) chạy trên máy chủ.
  - Mã VIP chỉ admin xem được; thẻ nạp và giao dịch chỉ chủ nhân và admin xem được.
  - Kho ảnh: phải đăng nhập mới tải ảnh lên; chỉ chủ ảnh hoặc admin sửa/xoá ảnh.
  - Máy chủ nạp thẻ tự động (service_role) không bị ảnh hưởng.
- **Sửa lỗi của file SQL hôm trước:** bản cũ làm **số dư về 0** khi thành viên đổi giao diện/cập nhật hồ sơ.
  - Nếu đã chạy bản cũ: mục 5c cuối file SQL có câu lệnh xem ai bị mất và trả lại số dư theo giao dịch gần nhất.
- **Trang Admin:** đăng nhập bằng **tài khoản web có quyền Admin** (tên đăng nhập hoặc email + mật khẩu của tài khoản đó).
  - Đang đăng nhập web bằng tài khoản admin thì vào thẳng.
  - Mật khẩu Admin cũ viết trong code đã bỏ hẳn, cùng file `scripts/admin-hash.mjs`.
  - Tự ghi cờ `admin_auth` vào trình duyệt không còn vào được.
- **Chưa chạy file SQL thì web vẫn chạy như cũ:** mua VIP, đổi mã, chấm sao, kiểm tra thẻ tự dùng cách cũ.
- **App TV** (`daophim-native`): lưu phiên đăng nhập và gửi kèm khi tạo/vào phòng xem chung. Cần build lại APK.
  - Người đang dùng app TV bản mới sẽ phải đăng nhập lại 1 lần.
  - App TV bản cũ vẫn xem phim bình thường, chỉ phòng xem chung bị chặn ghi.
- **Đã thử:**
  - File SQL trên PostgreSQL 16 thật (chạy đè lên bản cũ, chạy 2 lần), 40+ tình huống với vai admin, người thường, khách, người bị khoá.
  - Trang Admin: 6 tình huống đăng nhập.
  - Mua VIP / đổi mã: cả khi đã và chưa chạy SQL.
  - App TV: không có Android SDK trong máy thử nên chưa biên dịch được, chỉ rà code.
- **Còn lại:** hồ sơ thành viên (có email) vẫn đọc công khai, vì đăng nhập bằng tên tài khoản và trang hồ sơ công khai cần đọc nó.

## 1.15 Chống soi mã nguồn bằng F12 trên máy tính
- **Chặn phím & chuột** (`src/lib/antiInspect.ts`):
  - Chặn F12, Ctrl+Shift+I/J/C/K, Ctrl+U (xem nguồn), Ctrl+S (lưu trang), Cmd+Opt+I/J/C/U trên Mac.
  - Chặn chuột phải trên máy tính (ô nhập chữ vẫn chuột phải để dán được). Bấm phím bị chặn thì hiện "🔒 Chức năng này đã bị tắt".
- **Phát hiện F12 đang mở:** che kín màn hình và dừng video; đóng F12 lại là xem tiếp.
  - Không phát hiện nhầm khi F12 đóng.
- **Console:** in cảnh báo "Dừng lại!" chống lừa dán mã "hack VIP" (kiểu Facebook).
- **Bản build:**
  - Không xuất source map, nên F12 không thấy code gốc `.tsx`, chỉ thấy code đã nén.
  - Bỏ các log gỡ lỗi (`console.log`) và chú thích thư viện.
- **Mật khẩu trang quản trị không còn nằm trong code:**
  - Trước đây tên và mật khẩu Admin nằm nguyên văn trong file JS: ai mở F12 tìm là thấy.
  - Giờ chỉ lưu mã băm một chiều PBKDF2-SHA256 (150.000 vòng). Mật khẩu cũ vẫn đăng nhập được.
  - *(Đã thay ở mục 1.16: trang Admin giờ đăng nhập bằng tài khoản web có quyền Admin, không còn mật khẩu riêng trong code.)*
- **Tự tắt khi:** chạy trên máy (localhost/mạng nội bộ), hoặc đã đăng nhập trang quản trị trong tab đó (chủ web vẫn dùng F12 được).
- ⚠️ **Đây là rào cản, không phải khoá tuyệt đối:** trình duyệt phải tải code về mới chạy được web, nên người rành kỹ thuật vẫn có cách xem. Vì vậy không để bí mật thật (mật khẩu, khoá máy chủ) trong code web.

## 1.14 Logo Tết hoa mai + hoa mai rơi + banner catfish PC hiện đủ
- **Logo mới** (`public/assets/logo-daophim-tet.png` / `.webp`): đã tách nền đen thành trong suốt, đặt lên mọi nền đều đẹp.
  - Header: cao 40px trên điện thoại, 48px trên máy tính. Footer: logo lớn.
  - Logo tự hiện trong mùa Năm Mới & Tết, hết mùa tự về logo thường.
- **Hiệu ứng hoa mai rơi** thay pháo giấy: bông mai 5 cánh vàng có nhuỵ, cánh mai lẻ chao lật trong gió, ánh sao vàng lấp lánh.
  - Hình hoa vẽ sẵn một lần rồi chỉ dán lại, nên nhẹ máy.
  - Máy yếu thì giảm số hoa; tự dừng khi chuyển tab.
  - Nút ✨ trên header bật/tắt hoa mai rơi.
- **Pháo hoa:** nổ thưa dịp giao thừa dương lịch (1–3/1) và đêm giao thừa + mùng 1–3 Tết Nguyên Đán (5/2 23h → 8/2/2027).
- **Mùa trang trí kéo dài tới Rằm tháng Giêng:** 26/12 → hết 20/2/2027. Đồng hồ đếm ngược trên header tự ẩn sau 15/1.
- **Banner catfish trên máy tính:**
  - Bỏ thanh cuộn: **mọi banner đều hiện ra cùng lúc**.
  - 1 banner: rộng 728px ở giữa. Từ 2 banner trở lên: xếp **2 cột** cạnh nhau; số lẻ thì banner cuối chiếm trọn hàng.
  - Chiều cao mỗi banner tự co (tối đa 90px) để cả khối **không quá ~30% màn hình**.
  - Nút X đóng tất cả luôn nằm trong màn hình; rê chuột vào từng banner có X riêng.
  - Điện thoại giữ như cũ.

## 1.13 Sửa lỗi cộng/trừ tiền thành viên + chặn tự cộng tiền
- **Lỗi cũ:** quy tắc bảo mật của Supabase chỉ cho mỗi người sửa hồ sơ của **chính mình**. Admin cộng tiền cho người khác thì Supabase lặng lẽ bỏ qua: web vẫn báo "✅ Đã cộng" nhưng số dư vẫn **0 đ**. Khoá/mở khoá, cấp quyền admin, xoá thành viên cũng bị y như vậy.
- **Lỗ hổng cũ:** ngược lại, người dùng lại **tự sửa được số dư và quyền admin của chính mình** qua trình duyệt.
- **Đã sửa:**
  - File mới **`supabase_admin_balance.sql`** *(đã gộp vào `supabase_security.sql` ở mục 1.16 — chạy file mới, bỏ file này)*:
    - Tài khoản có quyền **admin** được sửa/xoá hồ sơ thành viên khác.
    - Hàm cộng/trừ tiền chạy trên máy chủ (`admin_adjust_balance`): kiểm tra người gọi là admin, khoá dòng để bấm nhanh không lệch số, không cho trừ âm, cộng tiền và ghi lịch sử giao dịch cùng lúc.
    - Chặn người thường tự **tăng** số dư, tự đổi quyền, tự mở khoá (vẫn được trừ tiền của mình khi mua VIP). Hồ sơ mới tạo luôn bắt đầu với 0 đ, quyền thường.
    - Máy chủ nạp thẻ (dùng service_role) vẫn cộng tiền bình thường.
  - Web: nút Cộng/Trừ tiền gọi hàm trên. Lỗi báo rõ bằng tiếng Việt: chưa đăng nhập, tài khoản không phải admin, số dư không đủ, chưa chạy file SQL.
  - Mọi lệnh sửa/xoá dữ liệu bị Supabase chặn giờ **báo lỗi thật** thay vì báo thành công sai.
  - Mục Thành viên có dòng trạng thái "Đang đăng nhập web bằng … (Admin)" hoặc cảnh báo nếu tài khoản đang đăng nhập không phải admin.
- **Cách dùng:** chạy file SQL 1 lần, rồi **đăng nhập web bằng tài khoản có quyền Admin**, sau đó vào trang quản trị để cộng/trừ tiền.
  - Chưa có tài khoản admin nào: cuối file SQL có sẵn 1 dòng mẫu (bỏ dấu `--`, thay tên tài khoản) để cấp quyền admin.
- Đã chạy thử file SQL trên PostgreSQL 16 thật với mọi tình huống: admin cộng/trừ, người thường tự cộng tiền, người thường gọi hàm admin, khách chưa đăng nhập, máy chủ nạp thẻ, xoá hồ sơ.

## 1.12 Sửa danh sách thành viên chỉ hiện tối đa 1000 người
- Nguyên nhân: mỗi lần đọc, Supabase chỉ trả tối đa **1000 dòng**, mà hàm đọc dữ liệu dùng chung không chia trang, nên mọi danh sách quá 1000 dòng đều bị cắt.
- Đã sửa ở hàm dùng chung (`getDocs` trong `src/lib/firestore-compat.ts`): tự tải lần lượt từng trang 1000 dòng cho tới hết, sắp theo thứ tự cố định nên không trùng, không sót. Mọi bảng khác dùng hàm này (phim thủ công, thông báo…) cũng hết bị cắt ở 1000.
- Admin → Thành viên: hiện đủ tổng số, **thành viên mới đăng ký lên đầu**; tìm theo tên/email tìm được trong toàn bộ danh sách.

## 1.11 Giao diện mùa Năm Mới 2027 (thay cho Noel)
- **Tự đổi mùa theo giờ Việt Nam:** Noel từ 1/12 tới hết **25/12**; giao diện **Năm Mới** từ **26/12 tới hết 15/1**; sau đó về giao diện thường. Xem thử ngoài mùa: thêm `?namMoi=1` (năm mới) hoặc `?noel=1` (Noel) vào link.
- **Pháo giấy vàng kim** rơi khắp màn hình thay cho tuyết: giấy màu vàng, hồng, tím, xanh lơ lật bay cùng sao lấp lánh. Từ phút cuối giao thừa tới hết 3/1, thêm **pháo hoa** nổ thưa ở nửa trên màn hình.
  - Nút ✨ trên header để người xem tắt/bật hiệu ứng.
  - Máy yếu tự giảm số hạt; ai bật "giảm chuyển động" thì không chạy hiệu ứng.
- **Logo:** mũ tiệc vàng kim đung đưa trên biểu tượng và nhãn **2027** lấp lánh, cả trên header lẫn footer.
- **Header:**
  - Dây sao lấp lánh dưới header thay cho dây đèn Noel.
  - Mục **🎆 Năm Mới** trên menu, có vệt sáng chạy qua.
  - **Đồng hồ đếm ngược** viền vàng–hồng–tím (màn hình ≥1920px), bấm vào mở popup sự kiện. 60 giây cuối đồng hồ nhấp nháy đỏ, sau giao thừa đổi thành **"Happy 2027"**.
- **Poster lớn (máy tính):** chữ **2027** vàng kim mờ khổng lồ ở góc phải và ánh sáng pháo hoa. Nút xem phim có vòng sáng vàng–hồng.
- **Trang chủ:**
  - Tab **🎆 Năm Mới 2027**, ô chủ đề "Phim Năm Mới" vàng–tím có sao.
  - Hàng phim mới **"🎆 Phim Năm Mới"** gộp các từ khoá Năm Mới / New Year / Giao Thừa / Tết.
  - Trang chủ đề mới `/chu-de/nam-moi`.
- **Toàn web:**
  - Mép poster có viền vàng kim sáng.
  - Chữ nhấn tiêu đề có ngôi sao ✦ lấp lánh và đổi sang bảng màu vàng kim – tím – hồng.
  - Thanh bên trái có mục "Năm Mới" và mũ tiệc trên mục đang chọn.
  - Thanh điều hướng dưới (điện thoại) có dây sao, viền vàng và mũ tiệc.
- **Footer:** viền sáng vàng–hồng–tím và lời chúc "Đảo Phim chúc bạn năm mới 2027 an khang, thịnh vượng, xem phim thả ga!". Bấm vào lời chúc mở popup sự kiện.
- **Sửa tràn header trên máy tính:** từ hồi Noel, mục theo mùa làm header tràn ở màn hình 1536–1600px, mất nút Đăng nhập. Trong mùa lễ, ô tìm kiếm hẹp lại một chút, và mục "Song Ngữ" cùng nút "Tuỳ chỉnh giao diện" chỉ hiện từ 1760px. Đã kiểm tra từ 1280 tới 2560px.
- Code: `src/components/v2/NewYear.tsx`, khối CSS "MÙA NĂM MỚI 2027" cuối `src/index.css`.

## 1.10 Sửa banner catfish trên máy tính quá to, mất nút X
- PC: mỗi banner catfish cao tối đa 90px, khối rộng 728px (chuẩn banner catfish). Cả khối không cao quá 38% màn hình, nhiều banner thì cuộn bên trong.
- Nút X "Đóng tất cả" chuyển vào góc trên bên phải bên trong khối, luôn nhìn thấy và bấm được, rê chuột vào thì đỏ. Khi có nhiều banner, rê chuột vào từng banner sẽ hiện thêm nút X nhỏ để đóng riêng banner đó.
- Điện thoại giữ như cũ.
- Mẹo: ảnh catfish đẹp nhất là ảnh ngang tỉ lệ khoảng 728×90 hoặc 970×90; ảnh vuông/dọc sẽ bị thu nhỏ còn 90px chiều cao.

## 1.9 Sự kiện Năm Mới: tham gia trên web + Admin chọn người trúng
- **Nút "Tham gia ngay" ghi danh thẳng trên web** bằng tài khoản Đảo Phim, mỗi tài khoản 1 lần:
  - Chưa đăng nhập: nút đổi thành **"Đăng nhập để tham gia"** và đưa sang trang đăng nhập.
  - Bấm xong: hiện khung xanh **"Bạn đã tham gia sự kiện! Hãy chú ý mục Thông báo 🔔 — nếu trúng thưởng, Đảo Phim sẽ báo cho bạn ngay sau giao thừa."**, nút đổi thành **"Đã tham gia · Xem thông báo"**. Mở lại popup lúc nào cũng thấy trạng thái này.
  - Trang **Thông báo** có thẻ riêng "Bạn đã tham gia sự kiện tặng thẻ cào".
  - Tài khoản bị khoá không tham gia được. Hết giờ giao thừa thì đóng đăng ký.
- **Admin → Sự kiện năm mới → "Người tham gia & trao giải":**
  - Danh sách mọi người tham gia: tìm theo tên, lọc Đã trúng / Chưa trúng, xuất file CSV.
  - Chọn giải cho từng người rồi bấm **Trao giải**, hoặc **Quay ngẫu nhiên 1 người** (chỉ quay trong số người chưa trúng, bạn xác nhận lại trước khi trao).
  - Đếm số suất từng giải (vd 200K: 1/3); trao quá số lượng sẽ hỏi lại.
  - Gỡ giải nếu trao nhầm, xoá người gian lận khỏi danh sách.
  - Thấy được người trúng đã xem thông báo hay chưa.
- **Người trúng nhận thông báo** ngay khi vào web (web tự kiểm tra lại 2 phút/lần sau giao thừa):
  - Popup **"Bạn đã trúng thưởng"** có pháo hoa, thẻ cào "ĐÃ TRÚNG", hướng dẫn nhận thưởng và nút **Liên hệ nhận thưởng**.
  - Chuông thông báo có chấm đỏ.
  - Trang Thông báo có thẻ vàng "Chúc mừng! Bạn đã trúng …".
- Admin chỉnh thêm **Hướng dẫn nhận thưởng** và **Link liên hệ nhận thưởng** (Messenger/Zalo/Telegram…; để trống thì dùng link Facebook của web). "Link bài đăng sự kiện" giờ là tuỳ chọn.
- Không cần chạy SQL mới: dữ liệu lưu trong bảng `firestore_docs` sẵn có (mục `ny2027_entries`).
- ⚠️ Giống các mục Admin khác hiện nay, quyền ghi dữ liệu chưa được khoá ở phía máy chủ (đăng nhập Admin đang kiểm tra trên trình duyệt). Trước khi gửi mã thẻ, hãy đối chiếu với danh sách trúng thưởng do chính bạn trao trong Admin.
- Code: `src/lib/nyEntries.ts`, `src/pages/admin/NyWinnersPanel.tsx`, `src/components/NewYearEvent.tsx`.

## 1.8 Sự kiện Năm Mới 2027: đếm ngược + tặng thẻ cào
- **Popup khi vào web:** hiện 1 lần mỗi phiên, gồm:
  - Hiệu ứng "~~2026~~ → **2027**" chữ vàng phát sáng.
  - Đồng hồ đếm ngược Ngày : Giờ : Phút : Giây có hiệu ứng lật số. 60 giây cuối khung số chuyển đỏ nhấp nháy.
  - Dãy thẻ cào nhiều màu, có dải bạc "CÀO NGAY" ánh kim và số lượng giải.
  - Thể lệ bấm để mở, nút vàng **Tham gia ngay** có vệt sáng lướt qua, và nút **Để sau**.
- **Đúng 00:00 ngày 01/01/2027 (giờ Việt Nam):** popup tự đổi sang "Chúc Mừng Năm Mới 2027!" kèm **pháo hoa** và nút "Xem kết quả trao thưởng". Nội dung này hiện lại 1 lần cho mỗi người.
- **Dải đếm ngược ở trang chủ** (ngay dưới poster lớn): bấm vào sẽ mở lại popup.
- **Tự ẩn hẳn** sau ngày kết thúc (mặc định hết ngày 03/01/2027), hoặc khi Admin tắt sự kiện.
- Giờ giao thừa luôn tính theo **giờ Việt Nam (GMT+7)**, dù người xem ở nước nào.
- Không hiện popup ở trang xem phim, phòng xem chung, Shorts, Admin và đăng nhập. Người xem sẽ thấy khi sang trang khác.
- **Không chồng popup:** popup "Đối tác tài trợ" và "Cộng đồng" đợi người xem đóng popup sự kiện rồi mới hiện.
- **Admin → Sự kiện năm mới** (`/daophim/admin/su-kien-nam-moi`), có khung xem trước 2 trạng thái "Đang đếm ngược" và "Sau giao thừa". Chỉnh được:
  - Bật/tắt sự kiện, tiêu đề, mô tả.
  - Danh sách quà: mỗi dòng `Tên giải | số lượng`, ví dụ `Thẻ cào 100K | 5`.
  - Link tham gia, chữ trên nút, thể lệ, ngày kết thúc.
- ⚠️ **Quà, số lượng và thể lệ hiện tại chỉ là MẪU** — sửa lại đúng giải thật trước khi deploy.
- Web **không tự trao thẻ cào**: người xem bấm "Tham gia ngay" sẽ sang link bài đăng sự kiện của bạn (Facebook/Discord/Telegram…), và bạn tự chọn người trúng rồi gửi mã thẻ. Chưa nhập link tham gia thì nút dùng link Facebook ở mục Logo & thương hiệu.
- Code: `src/components/NewYearEvent.tsx`, `src/lib/newYearEvent.ts`, `src/lib/popupGate.ts`.

## 1.7 Poster lớn giữa màn hình (điện thoại): chuyển phim mượt
- **Sửa lỗi giật:** trước đây poster đổi từ dạng "thẻ bên" sang "thẻ giữa" thì bị tạo lại từ đầu, nên nó nhảy thẳng vào giữa và ảnh bị nháy. Giờ cùng một thẻ trượt từ bên vào giữa, ảnh không tải lại.
- **Hiệu ứng mới:**
  - Poster hai bên nghiêng nhẹ 3D vào trong, nhỏ lại và tối dần.
  - Poster vào giữa có vệt sáng lướt qua.
  - Chuyển động dùng đường cong mượt kiểu iOS, kéo dài 0,75 giây.
- **Nền mờ:** nền mới mờ dần lên trên nền cũ, không còn chớp tối khi đổi phim.
- **Chữ:** tên phim, nút, nhãn và mô tả hiện lần lượt từng dòng, có hiệu ứng mờ sang rõ.
- **Vuốt:** poster bám theo ngón tay, cập nhật theo từng khung hình nên không bị khựng. Vuốt nhanh thì kéo ngắn cũng chuyển phim.
- Ai bật "giảm chuyển động" trên máy thì chỉ thấy hiệu ứng mờ dần đơn giản.

## 1.6 Admin: mỗi mục có đường dẫn riêng
- Bấm mục nào trong Admin thì thanh địa chỉ đổi theo mục đó, ví dụ **Phim thủ công** → `daophim.online/daophim/admin/up-phim-thu-cong`.
- Bấm **Quay lại** (trình duyệt hoặc điện thoại) sẽ về mục trước đó trong Admin, không bị thoát ra ngoài. Đang gõ dở trong form thì quay lại vẫn còn nguyên.
- Tải lại trang (F5) vẫn ở đúng mục đang mở. Có thể lưu link mục hay dùng vào dấu trang.
- Gõ sai đường dẫn thì tự về trang Tổng quan. Tên tab trình duyệt hiện theo mục, ví dụ "Admin · Phim thủ công".
- Danh sách đường dẫn (sau `/daophim/admin/`):
  - *(trống)* Tổng quan
  - `up-phim-thu-cong` · `phim-sap-chieu` · `sua-phim-api` · `ghim-phim` · `phim-song-ngu` · `tv-truc-tuyen` · `livestream`
  - `thong-bao` · `quang-cao` · `logo-thuong-hieu`
  - `thanh-vien` · `nap-the` · `goi-vip` · `key-vip`
  - `chat-cong-dong` · `thong-bao-live` · `bao-tri` · `chan-ip` · `huong-dan`
  - App: `app/trang-chu` · `app/sua-phim` · `app/thong-bao` · `app/nut-tai-app`
- Muốn đổi tên đường dẫn: sửa `SECTION_SLUGS` trong `src/pages/admin/AdminShell.tsx`.

## 1.5 Admin: chỉnh dòng chữ đối tác cuối footer
- Vào **Admin → Logo & thương hiệu**: thêm ô **"Dòng chữ đối tác (cuối footer)"** có xem trước, và ô **"Link khi bấm vào dòng đối tác"** (tuỳ chọn).
- Bấm **Lưu** → mọi người đang mở web thấy ngay, không cần deploy lại (lưu chung trong `config/site_settings`).
- Để trống ô chữ = ẩn dòng này. Nếu chưa từng lưu, web vẫn hiện chữ cũ như trước.
- Có link thì dòng chữ bấm được, mở ở tab mới (gắn `rel="sponsored"` đúng chuẩn Google cho link quảng cáo).

## 1.4 Truyện tranh: nguồn otruyenapi ngừng hoạt động → trang bảo trì
- otruyenapi.com đã đóng cửa (trang chủ báo "website has been stopped"; mọi API và ảnh `img.otruyenapi.com` trả 404).
- Trang `/truyen-tranh` giờ hiện thông báo **"Truyện tranh đang đổi nguồn"**, có nút về trang chủ và xem phim hoạt hình. Trang không còn gọi API đã chết nên không bị trống hay treo.
- Trang được gắn `noindex` và tạm bỏ khỏi `sitemap.xml`, để Google không báo lỗi trang mỏng hoặc soft-404.
- **Khi có nguồn mới:** trong `src/pages/TruyenTranh.tsx` đổi `MANGA_SOURCE_PAUSED = true` thành `false` (và sửa `OTRUYEN_BASE`), rồi thêm lại dòng `'/truyen-tranh'` trong `scripts/gen-sitemap.mjs`. Code đọc truyện cũ vẫn được giữ nguyên.

## 1.3 Hiệu ứng Noel cho navbar & các mục
Tự bật từ 1/12 → 10/1 (xem thử ngoài mùa: thêm `?noel=1` vào link). Ngoài mùa mọi thứ tự ẩn.
- **Thanh điều hướng dưới (mobile):** tuyết đọng trên mép, dây đèn nháy, nón Noel trên mục đang chọn.
- **Thanh bên (PC):** thêm mục "Giáng Sinh" (icon cây thông, nhấp nháy), nón Noel trên mục đang chọn.
- **Header:** nút "🎄 Giáng Sinh" màu đỏ–xanh. **Tab mobile:** tab "🎄 Giáng Sinh".
- **Chủ đề:** thêm chủ đề "Phim Giáng Sinh" (`/chu-de/giang-sinh`), xếp đầu tiên trong mùa, có tuyết.
- **Trang chủ:** hàng mới "🎄 Phim Giáng Sinh" lấy phim thật (tìm "Giáng Sinh", "Noel", "Christmas", bỏ trùng).
- **Poster & tiêu đề:** tuyết đọng trên poster và chữ màu tiêu đề; màu chữ random đổi sang bảng màu Noel (đỏ/xanh lá/vàng/băng).
- **Footer:** tuyết đọng + lời chúc Giáng Sinh (bấm vào mở chủ đề Giáng Sinh), logo Noel.
- Sửa lỗi nón Noel bị trong suốt (trùng id gradient SVG).
- Người dùng bật "giảm chuyển động" thì đèn/nón không nháy.

## 1.2 Logo Noel mới
- Logo Noel mới (nón Noel, tuyết, dây đèn) đã tách nền đen thành trong suốt: `public/assets/logo-daophim-noel.png` và `.webp`.
- Tự dùng trong mùa Noel (1/12 → 10/1) ở header (PC và điện thoại), footer và màn hình chờ lúc mở web. Hết mùa thì tự quay về logo thường `logo-daophim.png`.
- Bỏ chiếc nón Noel vẽ thêm đè lên logo cũ (logo mới đã có sẵn nón).
- Xem thử ngoài mùa Noel: thêm `?noel=1` vào cuối link.

## 1.1 Sửa lỗi Google "Không thể tìm nạp" sitemap
- **Nguyên nhân:** tên miền chính `daophim.online` không truy cập được (chỉ `www` chạy), và `api.daophim.online` đã chết nên sitemap động bị lỗi Cloudflare 1016. **Phần tên miền phải sửa trên Cloudflare: xem mục 0 trong `SEO_GOOGLE.md`.**
- Cloudflare Worker (`worker/index.js`) nay **tự tạo** sitemap phim, thể loại, RSS và trang xem trước cho bot, không gọi sang server khác. Có lưu cache Cloudflare (sitemap 12 giờ, RSS 30 phút).
- Sitemap phim **chia nhỏ** (`worker/movieSitemaps.js`): `sitemap-movies.xml` (phim thủ công + phim vừa cập nhật) và 40 file `sitemap-movies-<loại>-<số>.xml`, tổng khoảng 5.000 phim (trước khoảng 2.000). Mỗi file chỉ tốn khoảng 3ms CPU, an toàn với gói Workers miễn phí (giới hạn 10ms).
- `public/sitemap-index.xml` tự sinh khi build, liệt kê đủ 43 sitemap.
- `api/_rateLimit.js`: bỏ `setInterval` ở phạm vi toàn cục (Cloudflare Workers không cho phép); nhận IP thật từ Cloudflare.
- Lưu ý: các file sitemap phim chia nhỏ chỉ chạy trên Cloudflare Worker (hosting đang dùng thật). Bản Vercel/Netlify cũ không có.

## 1.0 Tối ưu SEO + sơ đồ trang web cho Google
- **Sitemap mới** `public/sitemap.xml` (153 trang): trang chính, loại phim, 24 thể loại `/the-loai/*`, 24 quốc gia `/quoc-gia/*`, chủ đề, trọn bộ, diễn viên, lịch chiếu… Tự sinh lại mỗi lần `npm run build` (script `scripts/gen-sitemap.mjs`, đọc từ `src/lib/taxonomy.ts` + `src/lib/afData.ts`).
- **Sitemap thể loại** (`sitemap-categories.xml`) sửa lại: trước đây toàn link `/type/...?category=` bị canonical về trang khác nên Google bỏ qua; nay dùng link chuẩn `/the-loai/*`, `/quoc-gia/*`.
- **Sitemap phim** (`sitemap-movies.xml`) thêm toàn bộ **phim up thủ công** `/manual/:id` kèm ảnh.
- **Sửa lỗi canonical**: trang nào không khai báo `url` trước đây canonical trỏ về trang chủ (Google coi là bản sao) → nay tự dùng đúng đường dẫn hiện tại.
- Thêm tiêu đề/mô tả SEO cho: Lịch chiếu, Truyện tranh, TV trực tuyến, Xem chung, Trực tiếp, Trang thông tin; chặn index các trang riêng tư (Mua VIP, Nạp tiền, Chat, Phòng xem chung, trang xem phim thủ công).
- Tiêu đề + mô tả trang chủ ngắn gọn, có lời mời "vào xem ngay" (hiển thị trọn trên Google). Mô tả trang thể loại/quốc gia viết lại.
- `robots.txt` gọn lại: chặn trang riêng tư, bỏ Crawl-delay (làm Bing thu thập chậm), chỉ khai báo `sitemap-index.xml`. Cho phép `/movie/` để Google đi theo chuyển hướng 301 sang `/phim/`.
- Schema WebSite thêm tên gọi khác (DaoPhim, Dao Phim…) giúp Google hiện đúng tên web; bỏ preload ảnh banner cũ không còn dùng (trang tải nhanh hơn).
- **Nộp sitemap lên Google Search Console: xem `SEO_GOOGLE.md`.**

## 0.9 Logo tên phim trên banner PC (phim thủ công)
- Admin → Phim thủ công → khung "📌 Ghim lên banner trang chủ" có thêm ô **Logo tên phim trên banner PC**: dán link ảnh hoặc bấm **Tải lên** (có xem trước, nút Xóa).
- Tải lên: lưu vào Storage (thư mục `title-logos/`); nếu Storage lỗi thì tự thu nhỏ ảnh và lưu kèm phim.
- Banner hero trên **máy tính**: phim có logo sẽ hiện logo thay cho chữ tên phim, tên tiếng Việt hiện nhỏ bên dưới. Điện thoại vẫn hiện chữ như cũ.
- Trang chi tiết phim thủ công trên PC cũng hiện logo thay chữ.
- Link logo hỏng/không tải được → tự quay về hiện chữ.
- Nên dùng PNG/WebP **nền trong suốt**, ngang khoảng 800px. Trường dữ liệu: `titleLogoUrl` trong `manual_movies`.

## 0.8 Màu chữ nhấn ngẫu nhiên
- Chữ nhấn trong tiêu đề mục (`.dp-accent`) giờ lấy **ngẫu nhiên 1 trong 12 cặp màu gradient** mỗi lần mở trang.
- Hai tiêu đề liền nhau không trùng cặp màu; thứ tự 2 màu cũng được đảo ngẫu nhiên.
- Tiêu đề tải sau (cuộn trang, đổi trang) tự nhận màu mới.
- Vẫn giữ hiệu ứng ánh sáng lướt qua; tắt chuyển động nếu người dùng bật "giảm chuyển động".
- Sửa bảng màu trong `src/lib/accentRandom.ts` (mảng `PALETTE`).

## 0.7 Kiểu chữ tiêu đề mục mới

- Mọi tiêu đề mục (trang chủ, Music, chủ đề…) bỏ kiểu IN HOA, dùng chữ thường đậm như "Cổ Trang **Hot**".
- Phần chữ nhấn chuyển màu từ màu riêng của mục sang màu chủ đạo, kèm vệt sáng chạy qua khoảng 5 giây một lần. Class dùng chung là `.dp-accent`, màu nhấn đặt bằng biến `--acc`.
- Máy bật "giảm chuyển động" thì tắt vệt sáng, chỉ giữ màu chuyển sắc.

## 0.6 Sửa lỗi hiện mã lỗi + thanh điều hướng hiện ở mọi trang

**Không còn bảng đỏ "LỖI JS / LỖI PROMISE" hiện mã lỗi cho người xem**
- Lỗi lặt vặt (1 ảnh, 1 API, 1 script quảng cáo, mạng chập chờn) chỉ được ghi vào console. Trang vẫn chạy bình thường.
- Lỗi "Script error." từ script bên thứ ba (quảng cáo, thống kê, tiện ích trình duyệt) bị bỏ qua hẳn vì không phải lỗi của web.
- Một trang bị lỗi chỉ hiện thẻ "Trang này đang gặp trục trặc" (nút Thử lại / Trang chủ). Header và thanh điều hướng vẫn còn, chuyển trang khác là hết.
- Widget phụ bị lỗi (chat nổi, quảng cáo, thông báo, trợ lý…) chỉ ẩn riêng widget đó.
- Khi cả web không dựng được thì hiện bảng thân thiện "Trang chưa tải được" kèm nút Tải lại. Chi tiết kỹ thuật được thu gọn.
- **Admin/dev muốn xem lỗi chi tiết:** thêm `?debug=1` vào link (VD `https://ten-mien/?debug=1`). Khung lỗi đỏ nhỏ sẽ hiện ở cuối màn hình và có nút Đóng. Tắt bằng `?debug=0`. Danh sách lỗi gần nhất nằm trong `window.__dpErrors`.

**Lỗi thật đã sửa**
- Chặn IP nhầm: khi dịch vụ dò quốc gia bị quá tải và trả nội dung lạ, web từng coi người xem ở Việt Nam là "nước ngoài" và chặn luôn. Giờ chỉ tin mã quốc gia hợp lệ 2 chữ cái, nếu không thì thử dịch vụ khác hoặc cho vào.
- Trang phim thủ công (`/manual/...`, `/watch-manual/...`) văng lỗi Promise khi máy chủ lỗi, và trang xem thì quay vòng mãi. Giờ hiện "Không tìm thấy phim / chưa tải được" kèm nút Thử lại.
- Dữ liệu `localStorage` hỏng (yêu thích, lịch sử xem) từng làm sập trang Yêu thích, Lịch sử, Chi tiết phim, Xem phim. Giờ đọc an toàn bằng `lsJSON()`.
- Hồ sơ người khác (`/u/:uid`) không tải khung avatar, hiệu ứng tên và hạn VIP nên không hiện. Đã sửa.
- TypeScript: **44 lỗi → 0** (`npm run lint` sạch). Đã cài `@types/react` và `@types/react-dom`, thêm `src/vite-env.d.ts`, bỏ file chết `src/pages/Cinema.tsx` (không có route nào dùng).

**Thanh điều hướng hiện ở mọi trang**
- Thanh icon dọc bên trái (máy tính) giờ hiện cả ở trang xem phim, phòng xem chung, tin nhắn. Chỉ trang quản trị có khung riêng.
- Thanh dưới (điện thoại) hiện ở mọi trang, kể cả xem phim và đoạn chat, và **không còn tự ẩn khi cuộn**.
- Trang Tin nhắn chừa chỗ cho cả 2 thanh, không bị che.

## 0.5 Thêm các trang và tính năng kiểu auraflix

| Trang / tính năng | Đường dẫn | Ghi chú |
|---|---|---|
| Các chủ đề | `/chu-de` (cả `/topics`) | 24 thẻ màu bo góc. Trang chủ có nút "Tất cả 24 chủ đề". |
| Một chủ đề | `/chu-de/:slug` | Lưới poster, bộ lọc nhanh theo loại và năm, phân trang, gợi ý chủ đề khác. |
| Trọn bộ | `/tron-bo` và `/tron-bo/:slug` | Các phần đánh số 1..n theo năm phát hành, có tóm tắt và nút "Xem phần n". Khối "Trọn bộ" ở trang chủ trỏ về đây. |
| Diễn viên nổi bật | `/dien-vien` và `/dien-vien/:slug` | Lọc theo quốc gia, ô tìm tên, thẻ chữ cái đầu (không dùng ảnh người thật). Trang diễn viên tìm các tác phẩm tiêu biểu trên nguồn phim. |
| Shorts | `/shorts` | Lướt dọc trailer YouTube của phim mới và top 10. Mỗi lần chỉ phát 1 trailer. Có nút Thích, Chia sẻ, Chi tiết, Xem phim. Dùng phím ↑↓ trên máy tính. |
| Music | `/music` | Bảng xếp hạng, nhạc phim của phim đang hot, tuyển tập, đài phát, nghệ sĩ. **Đảo Phim không có kho nhạc riêng nên bấm vào sẽ mở YouTube ở tab mới.** |
| Trợ lý tìm phim | nút tròn bên phải | Hiểu câu kiểu "phim Hàn tình cảm 2024" hay "anime mới", rồi lọc phim theo thể loại, quốc gia, năm và loại phim. Có nút gợi ý ngẫu nhiên. **Không dùng mô hình AI.** Chạy trên trình duyệt, không tốn phí. |
| Trang phim | `/phim/:slug` | Tab **Trọn bộ** khi phim thuộc một loạt nhiều phần. Tên diễn viên có trong danh sách nổi bật thì mở trang diễn viên. |

- Thanh icon dọc bên trái: Trang chủ, Phim Hàn, Phim Trung, Duyệt Tìm, Xem TV, Xem Chung, Thư viện, **Shorts**, **Music**, Truyện Tranh.
- Menu "Thêm" ở header, menu ☰ trên điện thoại và footer có thêm Chủ đề, Trọn bộ, Diễn viên, Shorts, Music.
- Muốn thêm hoặc sửa chủ đề, loạt phim trọn bộ hay diễn viên: sửa `src/lib/afData.ts`.

## 0.4 Giao diện kiểu auraflix.vip (giữ logo, màu, nguồn phim Đảo Phim)

**Khung chung**
- Máy tính (≥1024px): thanh icon dọc bên trái — Trang chủ, Phim Hàn, Phim Trung, Duyệt Tìm, Xem TV, Xem Chung, Thư viện, Lịch chiếu, Truyện Tranh (`src/components/v2/SideRail.tsx`). Tự ẩn ở trang xem phim / tin nhắn.
- Header máy tính: logo trái; menu Phim Lẻ · Phim Bộ · TV Shows · Song Ngữ · Thể Loại ▾ · Quốc Gia ▾ · Thêm ▾; ô "Tìm kiếm phim, diễn viên"; nút viền "Đăng nhập". Đã thử 1024 / 1280 / 1440 / 1920px, không tràn.
- Header điện thoại: logo trái; bên phải quà · tuyết · chuông · tìm kiếm · nút lưới (mở menu).
- Thanh dưới điện thoại phẳng sát đáy: Trang chủ · Xem TV · Thư viện · Truyện · Tài khoản.
- Footer: logo + mô tả + mạng xã hội; cột Khám phá / Hỗ trợ / Liên hệ (có icon); đoạn giới thiệu + thẻ từ khoá.

**Banner máy tính**: tên phim màu nhấn, tên gốc màu nhấn, ô viền (năm, chất lượng, ngôn ngữ, số tập, điểm), thể loại, mô tả, nút play tròn lớn + cụm nút ♥ | ⓘ, dải ảnh nhỏ chọn phim góc dưới phải. Banner điện thoại giữ kiểu poster lớn ở giữa như đã làm trước.

**Trang chủ** (`src/components/v2/AuraBlocks.tsx`), tiêu đề mục IN HOA có phần màu nhấn:
1. BẠN ĐANG QUAN TÂM GÌ? — ô chủ đề bo cong lớn + nút "Tất cả chủ đề".
2. Thẻ "Đăng nhập để lưu phim xem tiếp" (4 lợi ích + hình minh hoạ).
3. Tiếp tục xem · Độc quyền Đảo Phim.
4. HOẠT HÌNH ANIME SIÊU HAY — tab theo series (Conan, Naruto, One Piece, Doraemon, Jujutsu Kaisen, Kimetsu, Pokémon, Dragon Ball): 1 thẻ lớn + 4 thẻ nhỏ.
5. Top 10 hôm nay · khung Mới cập nhật / Hàn / Trung / US-UK.
6. Khung cộng đồng: TOP BÌNH LUẬN (bình luận nhiều lượt thích), TOP CÀY PHIM (bảng xếp hạng thời gian xem tuần), TOP BÌNH LUẬN (người bình luận nhiều), TOP CẤP ĐỘ EXP, BÌNH LUẬN MỚI. Chưa có dữ liệu thì hiện ô "Chưa có dữ liệu…".
7. TRỌN BỘ — poster xếp hình quạt + "N phần" + khoảng năm (Conan, Doraemon, Harry Potter, Quá Nhanh Quá Nguy Hiểm, Người Nhện, Naruto, Avengers, Thần Bài). Series nào tìm được dưới 2 phim thì tự ẩn.
8. Phim Song Ngữ 4K — tab Tất cả / Song Ngữ / Phim 4K, nút "Khám phá ngay" + nút tạm dừng, dải phim tự chạy ngang (dùng danh sách Song Ngữ trong trang quản trị + phim 4K mới).
9. Các hàng phim còn lại như trước.

## 0.3 Trang chủ + header + menu + footer bố cục mới (tham khảo daophim.beer)

Giữ nguyên logo, tên, màu và nguồn phim của Đảo Phim; chỉ làm theo bố cục.

**Header**
- Điện thoại: nút ☰ bên trái logo (mở menu trượt), nút 🎁 quà mỗi ngày (vào Tu luyện / điểm danh), nút tuyết, chuông, tìm kiếm.
- Máy tính: ô "Tìm kiếm phim" + nút "Bộ lọc" cạnh logo; menu Phim Lẻ · Phim Bộ · Song Ngữ (MỚI) · Xem Chung (MỚI) · Thể Loại ▾ · Quốc Gia ▾ · Thêm ▾; nút trắng "Thành viên" khi chưa đăng nhập. Tự ẩn bớt mục ở màn nhỏ để không tràn (đã thử 1024 / 1280 / 1440 / 1920).

**Menu trượt (điện thoại)** — `src/components/v2/SideDrawer.tsx`
- "‹ Đóng Menu", Đăng nhập / tài khoản; Loại Phim, Quốc Gia, Thể Loại xổ ra; ô Xem Chung, Xem TV, Lịch Chiếu, Song Ngữ (nhãn MỚI), Chiếu Rạp, Truyện Tranh, Thư Viện, Chat, Tin Nhắn, Bảng Xếp Hạng; thẻ "Tải ứng dụng Đảo Phim".

**Trang chủ** — `src/components/v2/HomeBlocks.tsx`
- Hàng tab trên banner điện thoại: Đề xuất · Phim Bộ · Phim Lẻ · Song Ngữ · Xem Chung · Chiếu Rạp · Hoạt Hình.
- "Bạn đang quan tâm gì?": ô chủ đề màu có góc gấp, nút "+N chủ đề".
- Thẻ vàng "Đăng nhập để lưu phim xem tiếp" (chỉ hiện khi chưa đăng nhập; máy tính có 5 biểu tượng lợi ích).
- TOP 10 HÔM NAY: thẻ dọc có ô số "01", "02"…; máy tính có chữ dọc bên trái.
- Khung bo tròn 4 hàng: Phim Mới Cập Nhật / Hàn Quốc / Trung Quốc / US-UK (tiêu đề màu, "Xem toàn bộ", nhãn "PĐ. 8", "TM. Full", "LT. 11").
- BÌNH LUẬN MỚI: lấy bình luận thật mới nhất trên toàn site (ẩn nếu chưa có).
- Bảng xếp hạng 3 cột: Sôi nổi nhất (nhiều bình luận nhất 7 ngày), Yêu thích nhất (bình luận được thích nhiều nhất 30 ngày), Thể loại hot. Thiếu dữ liệu thì dùng Top 10 / phim chiếu rạp.
- Khung "Phim Song Ngữ – luyện nghe mượt hơn": dùng danh sách Song Ngữ admin chọn trong trang quản trị (ẩn nếu trống). Trang `/type/song-ngu` giờ cũng hiện đúng danh sách này.
- Các hàng kiểu mới: thẻ ngang có poster nhỏ chồng (Phim Việt, Hồng Kông, Thái Lan, Hoạt hình TQ), thẻ số nghiêng 1-2-3 (Phim Lẻ, Chiếu Rạp), thẻ nhãn giữa (Hành Động, Phim Bộ, Phim Nhật). Các mục chủ đề cũ còn lại vẫn ở bên dưới (đã bỏ mục trùng).
- Banner poster giữa trên điện thoại thu nhỏ một chút để nút "Xem phim" không bị thanh dưới che.

**Footer**: khẩu hiệu "Hoàng Sa & Trường Sa là của Việt Nam!", logo, nút mạng xã hội tròn, hàng liên kết, mô tả; máy tính có thêm thể loại / quốc gia.

## 0.2 Banner điện thoại kiểu poster lớn + trang trí Noel

- **Banner trang chủ trên điện thoại**:
  - Poster dọc lớn nằm giữa, viền trắng bo tròn. Hai poster bên cạnh ló ra và tối đi.
  - Kéo hoặc vuốt theo ngón tay để chuyển phim. Chạm poster bên cạnh để chuyển sang phim đó. Chạm poster giữa để mở trang phim.
  - Nền phía sau là ảnh poster làm mờ.
  - Bên dưới có tên phim, tên gốc, 2 nút **Xem phim / Thông tin**, các nhãn (năm, ngôn ngữ, tập), mô tả 3 dòng và chấm tiến độ.
  - Trên máy tính giữ nguyên banner cũ.
- **Noel** (tự bật từ **1/12 đến 10/1**):
  - **Tuyết rơi** trên toàn web, có cả bông tuyết 6 cánh xoay. Tuyết vẽ bằng canvas nên nhẹ: máy yếu thì giảm số bông, tự dừng khi chuyển tab, tắt nếu máy bật "giảm chuyển động".
  - **Nón Noel** trên logo Đảo Phim, đung đưa nhẹ.
  - **Dây đèn nháy** dưới thanh menu.
  - **Lớp tuyết đọng** trên nút "Xem phim".
  - **Nút ❄ trên header** để người xem bật/tắt tuyết. Lựa chọn được lưu lại trên máy.
- Muốn xem thử ngoài mùa Noel thì mở link có thêm `?noel=1`. Muốn đổi khoảng ngày thì sửa hàm `isXmasSeason` trong `src/components/v2/Xmas.tsx`.

---

## 0.1 Hồ sơ tài khoản mới: khung avatar, quỹ đạo 3D, bảng xếp hạng, tu luyện

### Trang trí hồ sơ (`/profile/edit`)
- **Thẻ xem trước** hiện banner, avatar có khung, tên có màu, cảnh giới và cấp, thanh EXP. Bấm **Lưu thay đổi** để lưu tất cả cùng lúc; trên điện thoại có thanh lưu nổi.
- **Đổi tên** riêng một ô, kiểm tra trùng như cũ.
- **Màu tên** gồm 7 kiểu (Bạc Hà, Đại Dương, Anh Đào, Hoàng Hôn, Hoàng Kim động, Cầu Vồng động). Mở khoá theo cấp.
- **Avatar**:
  - **Bộ sưu tập nhân vật**: 14 bộ, 336 avatar, có tìm kiếm và nút ngẫu nhiên. Một số bộ mở khoá theo cấp.
  - **Từ phim & anime**: tìm bất kỳ phim nào rồi lấy poster làm avatar tròn.
  - **Link ảnh / Tải lên**: dán link ảnh hoặc GIF, hoặc tải ảnh từ máy. Ảnh GIF giữ nguyên chuyển động.
- **Banner**:
  - **Ảnh phim & anime**: tìm phim rồi lấy ảnh ngang làm bìa.
  - **Hiệu ứng động**: 8 chủ đề, thêm 3 chủ đề mới là Đại dương, Neon đêm, Tuyết rơi.
  - **Tải ảnh / GIF**: giữ như cũ.
- **Khung**:
  - **Khung tĩnh** (34) và **Khung động** (34): vẽ bằng SVG ngay trong web, không tốn ảnh và nét ở mọi kích thước. Có mèo, thỏ, vương miện, hào quang, sừng quỷ, nơ, hoa anh đào, lửa, sét, tuyết, sao, nguyệt quế…
  - **Quỹ đạo 3D** (10): vòng quỹ đạo xoay quanh avatar, có lớp trước và lớp sau tạo chiều sâu.
    - **Tự động theo Cấp (mặc định)**: Bạch Ngân → Lục Bảo / Cực Quang → Tử Tinh / Tinh Hồng → Nham Thạch → Hoàng Kim / Thiên Hà.
    - **Quỹ Đạo Tối Thượng** cần Cấp 20 hoặc SSVIP.
  - Có ô tìm kiếm. Khung chưa mở có ổ khoá và ghi rõ điều kiện, ví dụ "Cấp 3+ (Bậc 3)".
  - **Khung VIP** mở ngay khi có gói VIP, hoặc khi đạt cấp cao hơn 2 bậc.
  - Nếu hết VIP, khung VIP tự quay về quỹ đạo theo cấp.
- Giữ nguyên các mục **Số dư, Mua VIP, Nạp thẻ**. Nút nạp thẻ trước đây trỏ sai sang `/nap-the`, nay đã sửa về `/nap-tien`.

### Trung tâm hồ sơ (`/profile/hub`)
Có 4 thẻ: **Xếp hạng · Khung VIP · Tu luyện · Hộp thư**. Có lối tắt ở trang Tài khoản.
- **Bảng Xếp Hạng Thời Gian Xem**:
  - Xem theo **Tháng / Tuần / Hôm nay**.
  - Bục vinh danh Top 3 có vương miện: Vua Cày Phim, Á Quân, Hạng Ba.
  - Từ hạng 4 trở đi hiện danh sách có avatar kèm khung, tên màu, cấp, "Đã xem N phim" và thời gian dạng "56g 32p".
  - Thanh dưới cùng hiện hạng của bạn.
- **Khung VIP**: xem trước toàn bộ khung VIP bằng avatar của bạn. Bấm **Trang bị** để dùng ngay.
- **Tu luyện**:
  - Cảnh giới hiện tại và thanh EXP lên cấp.
  - Con đường 6 cảnh giới, mỗi cảnh giới ghi rõ phần thưởng mở khoá (khung, màu tên, bộ avatar).
  - **Điểm danh hằng ngày +10 EXP**.
  - Bảng cách nhận EXP.
- **Hộp thư**: thông báo của web (có chấm chưa đọc), kèm lối tắt sang Tin nhắn, Lời mời kết bạn và Tất cả thông báo.

Khung và màu tên cũng hiện ở thẻ hồ sơ (bấm vào tên người bình luận), trang `/u/:uid` và thẻ thành viên ở trang Tài khoản.

### Lưu ý
- **Không cần chạy SQL mới.** Dữ liệu xếp hạng nằm trong `user_stats` có sẵn, thêm các trường `pDay/pWeek/pMonth`. Khung và màu tên lưu ở `users` (`frame`, `nameFx`).
- **Bảng xếp hạng bắt đầu tính từ khi cập nhật bản này.** Thời gian xem cũ chỉ cộng vào tổng giờ xem, không chia theo ngày, tuần, tháng.
- Bảng `user_stats` (đã có từ trước) vẫn cho phép trình duyệt tự ghi, nên người rành kỹ thuật có thể tự sửa số liệu của mình. Nếu cần chống gian lận thật sự, phải chuyển phần cộng giờ xem sang một hàm trên server (Supabase Edge Function / RPC).

---

## 0. Giao diện mới v2 "Cinema Aurora" (PC + điện thoại)

Làm lại toàn bộ phần nhìn thấy nhiều nhất. Mọi màu sắc vẫn đi theo **Trình tùy chỉnh giao diện**, nên đổi mẫu hay màu nhấn là giao diện mới đổi theo.

- **Header**: nằm trong suốt trên banner, cuộn xuống thì thành kính mờ. Menu dạng viên có vạch sáng ở mục đang mở. Menu **"Thêm"** gom tính năng, thể loại và quốc gia. Ô tìm kiếm mở bảng tìm nhanh **Ctrl + K**.
- **Thanh dưới trên điện thoại** gồm Trang chủ · Khám phá · nút Tìm kiếm nổi ở giữa · Thư viện · Tôi.
  - Thanh tự ẩn khi cuộn xuống, hiện lại khi cuộn lên. Chạm lại mục đang mở thì cuộn về đầu trang.
  - Mục "Tôi" có chấm đỏ khi có tin nhắn hoặc lời mời kết bạn.
- **Banner trang chủ (Hero)** kiểu điện ảnh, ảnh nền phủ toàn màn hình, có hiệu ứng zoom chậm và chuyển cảnh mờ dần.
  - Hiện điểm, năm, chất lượng, thể loại, mô tả và nút **Xem ngay / Xem tiếp tập X**.
  - Chuyển phim bằng phím ← →, vuốt trên điện thoại, hoặc dải poster chọn phim (màn hình rộng). Banner tự dừng khi rê chuột, chuyển tab hoặc cuộn khuất.
- **Thẻ phim mới**:
  - Trên PC, rê chuột thì poster nhô lên, phát sáng và hiện nút ▶ / **+ Danh sách** / **Xem nhanh**.
  - Trên điện thoại, **giữ tay 0,5 giây** để mở Xem nhanh.
  - Các trang Tìm kiếm, Danh sách, Lọc phim, Yêu thích… đều dùng thẻ mới.
- **Xem nhanh (Quick View)**: trên điện thoại là bảng trượt từ dưới lên (vuốt xuống để đóng), trên PC là hộp thoại.
  - Hiện mô tả, thể loại, diễn viên, danh sách tập và **trailer xem ngay tại chỗ**.
  - Có các nút + Danh sách, Chia sẻ, Gửi bạn bè, Xem tiếp.
- **Trang chủ** gồm:
  - Lối tắt nhanh (Lọc phim, Ngẫu nhiên, thể loại, quốc gia)
  - **Tiếp tục xem** có thanh tiến độ, số phút còn lại và nút xoá
  - Mới cập nhật, **Top 10** với số to viền nét
  - **Danh sách của tôi**, thẻ chủ đề, Độc quyền
  - Các mục theo chủ đề tự tải khi cuộn tới, có kiểu **Spotlight** (1 phim lớn + danh sách)
  - Nút **"Hôm nay xem gì?"** chọn ngẫu nhiên một phim
- **Trang chi tiết phim**:
  - Ảnh bìa tràn màn hình, poster và thông tin bên cạnh, nút Xem ngay / **Xem tiếp tập đang dở**. **Trailer** mở trong khung ngay trên trang.
  - Thanh tab dính khi cuộn: Tập phim · Thông tin · Hình ảnh · Diễn viên · Đề xuất.
  - Danh sách tập chia nhóm 50 tập. **Tập đang xem** được tô màu, **tập đã xem** hiện mờ. Có ô tìm tập và nút đảo thứ tự.
  - Mục "Có thể bạn cũng thích" luôn hiện. Bình luận và đánh giá xếp 2 cột trên PC.
  - Khung chờ dạng xương (skeleton) thay cho vòng xoay.
- **Thư viện `/thu-vien`**: gộp **Danh sách của tôi** và **Lịch sử xem** vào một trang. Có tìm kiếm, sắp xếp (mới thêm / tên / năm), chọn ngẫu nhiên và xoá lịch sử. Dữ liệu cũ (`favorites`, `watchHistory`) giữ nguyên.
- **Footer** mới dạng 4 cột, có thể loại và quốc gia dạng thẻ.
- **Chuyển trang mượt**: nội dung mới hiện dần và trượt nhẹ lên, không tải lại trang. Không áp cho trang xem phim và Đoạn chat. Thông báo nhỏ (toast) khi thêm hoặc bỏ phim khỏi danh sách.

File chính: `src/components/v2/` (`kit.tsx`, `MovieTile.tsx`, `QuickView.tsx`, `Hero.tsx`, `HomeFeed.tsx`), `src/lib/library.ts`, `src/pages/Home.tsx`, `src/pages/MovieDetail.tsx`, `src/pages/Library.tsx`, `src/components/Header.tsx`, `src/components/MobileBottomNav.tsx`, `src/components/Footer.tsx`, phần **GIAO DIỆN V2** cuối `src/index.css`.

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
