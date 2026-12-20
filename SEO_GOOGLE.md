# Hướng dẫn SEO & nộp sơ đồ trang web (sitemap) lên Google

## 1. Sau khi deploy, kiểm tra các link này mở được
- https://daophim.online/robots.txt
- https://daophim.online/sitemap-index.xml  ← **file chính để nộp cho Google**
- https://daophim.online/sitemap.xml (trang chính, thể loại, quốc gia, chủ đề, trọn bộ, diễn viên — tự sinh khi build)
- https://daophim.online/sitemap-movies.xml (phim thủ công + ~2000 phim mới, tự cập nhật)
- https://daophim.online/sitemap-categories.xml, https://daophim.online/sitemap-images.xml

## 2. Nộp sitemap vào Google Search Console
1. Vào **https://search.google.com/search-console** bằng tài khoản Google quản lý web.
2. Chọn tài sản **daophim.online**.
   - Chưa có tài sản: bấm **Thêm tài sản → Tiền tố URL** → nhập `https://daophim.online/` → chọn cách xác minh **Tệp HTML**.
     Web đã có sẵn file `google6337eab08b61cb9a.html` và thẻ meta xác minh, nên bấm **Xác minh** là xong.
3. Menu trái: **Lập chỉ mục → Sơ đồ trang web**.
4. Ô "Thêm sơ đồ trang web mới": gõ `sitemap-index.xml` → bấm **Gửi**.
5. Sau vài phút đến vài ngày, cột Trạng thái hiện **Thành công** và số URL đã phát hiện.
   - Nếu trước đây đã nộp `sitemap-categories.xml` thì cứ để, file đó nay đã trỏ đúng link chuẩn.

## 3. Đẩy nhanh lập chỉ mục các trang quan trọng
Ô tìm ở trên cùng Search Console (**Kiểm tra URL**) → dán link → **Yêu cầu lập chỉ mục**. Nên làm cho:
- `https://daophim.online/`
- `https://daophim.online/type/phim-bo`, `/type/phim-le`, `/type/hoat-hinh`
- `https://daophim.online/quoc-gia/han-quoc`, `/quoc-gia/trung-quoc`, `/the-loai/hanh-dong`
- Các phim thủ công mới đăng: `https://daophim.online/manual/<mã phim>`

(Google giới hạn khoảng 10–20 lượt yêu cầu/ngày.)

## 4. Bing / Cốc Cốc
- **Bing Webmaster Tools** (https://www.bing.com/webmasters) → **Nhập từ Google Search Console** → xong trong 1 phút.
- Web đã có IndexNow (`check-new-movies`) để báo phim mới cho Bing/Yandex tự động.

## 5. Để lên top nhanh hơn (việc cần làm ngoài code)
- **Liên kết về web (backlink)**: fanpage Facebook, nhóm, TikTok, YouTube, Telegram… đều đặt link `https://daophim.online`.
  Gửi mình link các trang mạng xã hội chính thức để điền vào mục `sameAs` (giúp Google nhận diện thương hiệu "Đảo Phim").
- **Dùng một tên thống nhất**: "Đảo Phim" ở mọi nơi.
- **Đăng phim thủ công đều đặn**, mô tả phim tự viết (đây là nội dung riêng, Google đánh giá cao hơn nội dung trùng với web khác).
- **Thời gian**: Google cần khoảng 2–8 tuần để thu thập và xếp hạng. Từ khoá tên web ("đảo phim", "daophim") lên nhanh nhất,
  sau đó là tên phim cụ thể; từ khoá chung như "xem phim" rất cạnh tranh, không thể đảm bảo top 1.
- Theo dõi **Hiệu suất** trong Search Console để biết từ khoá nào đang có lượt hiển thị/nhấp.
