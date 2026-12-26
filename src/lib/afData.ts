/* ════════════════════════════════════════════════════════════════════
   Dữ liệu dùng chung cho các trang kiểu auraflix:
   · TOPIC_DEFS   — "Chủ đề" (/chu-de, /chu-de/:slug) → ánh xạ sang bộ lọc KKPhim
   · COLLECTIONS  — "Trọn bộ" (/tron-bo/:slug) → loạt phim nhiều phần
   · ACTORS       — "Diễn viên nổi bật" (/dien-vien) → tác phẩm tiêu biểu
   Mọi dữ liệu phim vẫn lấy từ nguồn của Đảo Phim (phimapi/KKPhim).
   ════════════════════════════════════════════════════════════════════ */

export type TopicQuery =
  | { kind: 'filter'; type?: string; category?: string; country?: string; year?: string; lang?: string }
  | { kind: 'search'; q: string; key?: string };

export interface TopicDef { slug: string; title: string; c: string; desc: string; query: TopicQuery }

export const TOPIC_DEFS: TopicDef[] = [
  { slug: 'k-drama', title: 'K-Drama Hàn Quốc', c: '#d9558f', desc: 'Phim bộ Hàn Quốc mới cập nhật', query: { kind: 'filter', type: 'phim-bo', country: 'han-quoc' } },
  { slug: 'healing', title: 'Phim Hàn Chữa Lành', c: '#3aa889', desc: 'Nhẹ nhàng, ấm áp, chữa lành tâm hồn', query: { kind: 'filter', category: 'tam-ly', country: 'han-quoc' } },
  { slug: 'c-historical', title: 'Cổ Trang Trung Quốc', c: '#d0803f', desc: 'Cung đấu, tiên hiệp, kiếm hiệp', query: { kind: 'filter', category: 'co-trang', country: 'trung-quoc' } },
  { slug: 'school-youth', title: 'Thanh Xuân Vườn Trường', c: '#d9558f', desc: 'Tuổi học trò trong trẻo', query: { kind: 'filter', category: 'hoc-duong' } },
  { slug: 'anime-new', title: 'Anime Mới', c: '#3aa889', desc: 'Hoạt hình Nhật Bản mới cập nhật', query: { kind: 'filter', type: 'hoat-hinh', country: 'nhat-ban' } },
  { slug: 'action', title: 'Hành Động Gay Cấn', c: '#2f8f6b', desc: 'Cháy nổ, rượt đuổi nghẹt thở', query: { kind: 'filter', category: 'hanh-dong' } },
  { slug: 'theatrical', title: 'Phim Chiếu Rạp', c: '#d9558f', desc: 'Bom tấn ra rạp mới nhất', query: { kind: 'filter', type: 'phim-chieu-rap' } },
  { slug: 'horror', title: 'Kinh Dị Rùng Rợn', c: '#7c4dd8', desc: 'Dành cho người cứng bóng vía', query: { kind: 'filter', category: 'kinh-di' } },
  { slug: 'romance', title: 'Tình Cảm Lãng Mạn', c: '#3b7fe0', desc: 'Ngọt ngào, rung động', query: { kind: 'filter', category: 'tinh-cam' } },
  { slug: 'martial-arts', title: 'Võ Thuật Kinh Điển', c: '#c2477a', desc: 'Quyền cước, kiếm hiệp', query: { kind: 'filter', category: 'vo-thuat' } },
  { slug: 'crime', title: 'Phá Án Hình Sự', c: '#2f8f6b', desc: 'Trinh thám, điều tra, tội phạm', query: { kind: 'filter', category: 'hinh-su' } },
  { slug: 'sci-fi', title: 'Khoa Học Viễn Tưởng', c: '#3b7fe0', desc: 'Vũ trụ, tương lai, công nghệ', query: { kind: 'filter', category: 'vien-tuong' } },
  { slug: 'gameshow', title: 'Game Show Thực Tế', c: '#3b7fe0', desc: 'TV Shows, chương trình thực tế', query: { kind: 'filter', type: 'tv-shows' } },
  { slug: 'comedy', title: 'Giải Trí Cực Mạnh', c: '#d0803f', desc: 'Hài hước, xả stress', query: { kind: 'filter', category: 'hai-huoc' } },
  { slug: 'dubbed', title: 'Lồng Tiếng Cực Mạnh', c: '#2f8f6b', desc: 'Phim lồng tiếng Việt', query: { kind: 'filter', type: 'phim-long-tieng' } },
  { slug: 'thuyet-minh', title: 'Thuyết Minh Hay', c: '#c2477a', desc: 'Phim có thuyết minh tiếng Việt', query: { kind: 'filter', type: 'phim-thuyet-minh' } },
  { slug: 'marvel', title: 'Marvel Studios', c: '#c53b3b', desc: 'Vũ trụ siêu anh hùng Marvel', query: { kind: 'search', q: 'Marvel' } },
  { slug: 'conan', title: 'Thám Tử Conan', c: '#3aa889', desc: 'Toàn bộ phim Conan', query: { kind: 'search', q: 'Thám Tử Lừng Danh Conan' } },
  { slug: 'harry-potter', title: 'Harry Potter', c: '#d0803f', desc: 'Thế giới phù thuỷ', query: { kind: 'search', q: 'Harry Potter' } },
  { slug: 'doraemon', title: 'Doraemon', c: '#3b82c4', desc: 'Chú mèo máy đến từ tương lai', query: { kind: 'search', q: 'Doraemon' } },
  { slug: 'thai-lan', title: 'Phim Thái Lan', c: '#0ea5a4', desc: 'Phim bộ Thái Lan', query: { kind: 'filter', type: 'phim-bo', country: 'thai-lan' } },
  { slug: 'viet-nam', title: 'Phim Việt Nam', c: '#c53b3b', desc: 'Điện ảnh và phim bộ Việt', query: { kind: 'filter', country: 'viet-nam' } },
  { slug: 'exclusive-vietsub', title: 'Vietsub Độc Quyền', c: '#7c4dd8', desc: 'Phim Vietsub mới nhất', query: { kind: 'filter', type: 'phim-vietsub' } },
  { slug: 'featured-pick', title: 'Phim Hay Tuyển Chọn', c: '#c2477a', desc: 'Phim lẻ đáng xem', query: { kind: 'filter', type: 'phim-le' } },
  { slug: 'nam-moi', title: 'Phim Năm Mới', c: '#b7791f', desc: 'Phim giao thừa, năm mới, Tết sum vầy', query: { kind: 'search', q: 'Năm Mới' } },
  { slug: 'giang-sinh', title: 'Phim Giáng Sinh', c: '#c53b3b', desc: 'Phim Noel ấm áp cho mùa lễ hội', query: { kind: 'search', q: 'Giáng Sinh' } },
];
export const topicBySlug = (s?: string) => TOPIC_DEFS.find(t => t.slug === s);

/* ─── Trọn bộ: loạt phim nhiều phần ─── */
export interface CollectionDef { slug: string; name: string; q: string; key: string; desc?: string }
export const COLLECTIONS: CollectionDef[] = [
  { slug: 'detective-conan', name: 'Thám Tử Lừng Danh Conan', q: 'Thám Tử Lừng Danh Conan', key: 'conan' },
  { slug: 'doraemon', name: 'Doraemon', q: 'Doraemon', key: 'doraemon' },
  { slug: 'harry-potter', name: 'Harry Potter', q: 'Harry Potter', key: 'harry potter' },
  { slug: 'fast-furious', name: 'Quá Nhanh Quá Nguy Hiểm', q: 'Quá Nhanh Quá Nguy Hiểm', key: 'quá nhanh' },
  { slug: 'spider-man', name: 'Người Nhện', q: 'Người Nhện', key: 'người nhện' },
  { slug: 'naruto', name: 'Naruto', q: 'Naruto', key: 'naruto' },
  { slug: 'avengers', name: 'Biệt Đội Siêu Anh Hùng', q: 'Avengers', key: 'avengers|biệt đội siêu anh hùng' },
  { slug: 'than-bai', name: 'Thần Bài', q: 'Thần Bài', key: 'thần bài' },
  { slug: 'one-piece', name: 'Đảo Hải Tặc', q: 'One Piece', key: 'one piece|đảo hải tặc' },
  { slug: 'john-wick', name: 'Sát Thủ John Wick', q: 'John Wick', key: 'john wick' },
  { slug: 'mission-impossible', name: 'Nhiệm Vụ Bất Khả Thi', q: 'Nhiệm Vụ Bất Khả Thi', key: 'nhiệm vụ bất khả thi|mission' },
  { slug: 'ip-man', name: 'Diệp Vấn', q: 'Diệp Vấn', key: 'diệp vấn|ip man' },
];
export const collectionBySlug = (s?: string) => COLLECTIONS.find(c => c.slug === s);

/* ─── Diễn viên nổi bật ─── */
export interface ActorDef { slug: string; name: string; latin: string; country: string; works: string[] }
const A = (slug: string, name: string, latin: string, country: string, works: string[]): ActorDef => ({ slug, name, latin, country, works });
export const ACTOR_COUNTRIES = ['Trung Quốc', 'Hàn Quốc', 'Hồng Kông', 'Âu Mỹ', 'Việt Nam', 'Thái Lan'];
export const ACTORS: ActorDef[] = [
  A('trieu-lo-tu', 'Triệu Lộ Tư', 'Zhao Lusi', 'Trung Quốc', ['Vụng Trộm Không Thể Giấu', 'Tinh Hán Xán Lạn']),
  A('bach-loc', 'Bạch Lộc', 'Bai Lu', 'Trung Quốc', ['Trường Nguyệt Tẫn Minh', 'Ninh An Như Mộng', 'Châu Sinh Như Cố']),
  A('tieu-chien', 'Tiêu Chiến', 'Xiao Zhan', 'Trung Quốc', ['Trần Tình Lệnh', 'Ngọc Cốt Dao']),
  A('vuong-nhat-bac', 'Vương Nhất Bác', 'Wang Yibo', 'Trung Quốc', ['Trần Tình Lệnh', 'Hữu Phỉ']),
  A('dich-le-nhiet-ba', 'Địch Lệ Nhiệt Ba', 'Dilraba Dilmurat', 'Trung Quốc', ['Tam Sinh Tam Thế Chẩm Thượng Thư', 'Trường Ca Hành']),
  A('duong-tu', 'Dương Tử', 'Yang Zi', 'Trung Quốc', ['Hương Mật Tựa Khói Sương', 'Trường Tương Tư']),
  A('duong-mich', 'Dương Mịch', 'Yang Mi', 'Trung Quốc', ['Tam Sinh Tam Thế Thập Lý Đào Hoa', 'Hộc Châu Phu Nhân']),
  A('trieu-le-dinh', 'Triệu Lệ Dĩnh', 'Zhao Liying', 'Trung Quốc', ['Hoa Thiên Cốt', 'Dữ Phượng Hành']),
  A('luu-diec-phi', 'Lưu Diệc Phi', 'Liu Yifei', 'Trung Quốc', ['Mộng Hoa Lục', 'Mulan']),
  A('thanh-nghi', 'Thành Nghị', 'Cheng Yi', 'Trung Quốc', ['Liên Hoa Lâu', 'Lưu Ly Mỹ Nhân Sát']),
  A('la-van-hi', 'La Vân Hi', 'Luo Yunxi', 'Trung Quốc', ['Lưu Ly Mỹ Nhân Sát', 'Trường Nguyệt Tẫn Minh']),
  A('ngo-loi', 'Ngô Lỗi', 'Wu Lei', 'Trung Quốc', ['Tinh Hán Xán Lạn']),
  A('truong-lang-hach', 'Trương Lăng Hách', 'Zhang Linghe', 'Trung Quốc', ['Ninh An Như Mộng']),
  A('nham-gia-luan', 'Nhậm Gia Luân', 'Ren Jialun', 'Trung Quốc', ['Châu Sinh Như Cố']),
  A('vuong-hac-de', 'Vương Hạc Đệ', 'Dylan Wang', 'Trung Quốc', ['Thương Lan Quyết', 'Vườn Sao Băng']),
  A('ngu-thu-han', 'Ngu Thư Hân', 'Esther Yu', 'Trung Quốc', ['Thương Lan Quyết']),
  A('duong-duong', 'Dương Dương', 'Yang Yang', 'Trung Quốc', ['Em Là Niềm Kiêu Hãnh Của Anh', 'Toàn Chức Cao Thủ']),
  A('thanh-long', 'Thành Long', 'Jackie Chan', 'Hồng Kông', ['Câu Chuyện Cảnh Sát', 'Giờ Cao Điểm']),
  A('chau-tinh-tri', 'Châu Tinh Trì', 'Stephen Chow', 'Hồng Kông', ['Tuyệt Đỉnh Kung Fu', 'Đội Bóng Thiếu Lâm']),
  A('chan-tu-dan', 'Chân Tử Đan', 'Donnie Yen', 'Hồng Kông', ['Diệp Vấn']),
  A('luu-duc-hoa', 'Lưu Đức Hoa', 'Andy Lau', 'Hồng Kông', ['Vô Gian Đạo']),
  A('chau-nhuan-phat', 'Châu Nhuận Phát', 'Chow Yun-fat', 'Hồng Kông', ['Thần Bài', 'Ngọa Hổ Tàng Long']),
  A('ly-lien-kiet', 'Lý Liên Kiệt', 'Jet Li', 'Hồng Kông', ['Hoàng Phi Hồng', 'Anh Hùng']),
  A('kim-soo-hyun', 'Kim Soo-hyun', 'Kim Soo Hyun', 'Hàn Quốc', ['Nữ Hoàng Nước Mắt', 'Vì Sao Đưa Anh Tới', 'Điên Thì Có Sao']),
  A('kim-ji-won', 'Kim Ji-won', 'Kim Ji Won', 'Hàn Quốc', ['Nữ Hoàng Nước Mắt']),
  A('park-seo-joon', 'Park Seo-joon', 'Park Seo Joon', 'Hàn Quốc', ['Thư Ký Kim Sao Thế', 'Tầng Lớp Itaewon']),
  A('lee-min-ho', 'Lee Min-ho', 'Lee Min Ho', 'Hàn Quốc', ['Người Thừa Kế', 'Huyền Thoại Biển Xanh']),
  A('song-joong-ki', 'Song Joong-ki', 'Song Joong Ki', 'Hàn Quốc', ['Vincenzo', 'Hậu Duệ Mặt Trời', 'Cậu Út Nhà Tài Phiệt']),
  A('song-hye-kyo', 'Song Hye-kyo', 'Song Hye Kyo', 'Hàn Quốc', ['Vinh Quang Trong Thù Hận', 'Hậu Duệ Mặt Trời']),
  A('hyun-bin', 'Hyun Bin', 'Hyun Bin', 'Hàn Quốc', ['Hạ Cánh Nơi Anh']),
  A('son-ye-jin', 'Son Ye-jin', 'Son Ye Jin', 'Hàn Quốc', ['Hạ Cánh Nơi Anh']),
  A('gong-yoo', 'Gong Yoo', 'Gong Yoo', 'Hàn Quốc', ['Yêu Tinh', 'Chuyến Tàu Sinh Tử']),
  A('ma-dong-seok', 'Ma Dong-seok', 'Don Lee', 'Hàn Quốc', ['Vây Hãm', 'Chuyến Tàu Sinh Tử']),
  A('iu', 'IU (Lee Ji-eun)', 'Lee Ji Eun', 'Hàn Quốc', ['Khách Sạn Ánh Trăng']),
  A('lee-jung-jae', 'Lee Jung-jae', 'Lee Jung Jae', 'Hàn Quốc', ['Trò Chơi Con Mực']),
  A('jun-ji-hyun', 'Jun Ji-hyun', 'Jun Ji Hyun', 'Hàn Quốc', ['Vì Sao Đưa Anh Tới', 'Huyền Thoại Biển Xanh']),
  A('byeon-woo-seok', 'Byeon Woo-seok', 'Byeon Woo Seok', 'Hàn Quốc', ['Cõng Anh Mà Chạy']),
  A('tom-holland', 'Tom Holland', 'Tom Holland', 'Âu Mỹ', ['Người Nhện']),
  A('robert-downey-jr', 'Robert Downey Jr.', 'Robert Downey Jr.', 'Âu Mỹ', ['Người Sắt', 'Oppenheimer']),
  A('keanu-reeves', 'Keanu Reeves', 'Keanu Reeves', 'Âu Mỹ', ['John Wick', 'Ma Trận']),
  A('tom-cruise', 'Tom Cruise', 'Tom Cruise', 'Âu Mỹ', ['Nhiệm Vụ Bất Khả Thi', 'Top Gun']),
  A('leonardo-dicaprio', 'Leonardo DiCaprio', 'Leonardo DiCaprio', 'Âu Mỹ', ['Titanic', 'Inception']),
  A('dwayne-johnson', 'Dwayne Johnson', 'Dwayne Johnson', 'Âu Mỹ', ['Jumanji', 'Quá Nhanh Quá Nguy Hiểm']),
  A('timothee-chalamet', 'Timothée Chalamet', 'Timothee Chalamet', 'Âu Mỹ', ['Dune']),
  A('margot-robbie', 'Margot Robbie', 'Margot Robbie', 'Âu Mỹ', ['Barbie']),
  A('cillian-murphy', 'Cillian Murphy', 'Cillian Murphy', 'Âu Mỹ', ['Oppenheimer', 'Peaky Blinders']),
  A('tran-thanh', 'Trấn Thành', 'Tran Thanh', 'Việt Nam', ['Bố Già', 'Nhà Bà Nữ', 'Mai']),
  A('tuan-tran', 'Tuấn Trần', 'Tuan Tran', 'Việt Nam', ['Bố Già', 'Mai']),
  A('ly-hai', 'Lý Hải', 'Ly Hai', 'Việt Nam', ['Lật Mặt']),
  A('ngo-thanh-van', 'Ngô Thanh Vân', 'Veronica Ngo', 'Việt Nam', ['Hai Phượng']),
  A('mario-maurer', 'Mario Maurer', 'Mario Maurer', 'Thái Lan', ['Tình Người Duyên Ma']),
  A('bright-vachirawit', 'Bright Vachirawit', 'Bright Vachirawit', 'Thái Lan', ['2gether']),
];
export const actorBySlug = (s?: string) => ACTORS.find(a => a.slug === s);
