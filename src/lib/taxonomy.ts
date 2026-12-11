// Danh mục chuẩn KKPhim (slug khớp API phimapi.com) — dùng chung cho menu, trang Lọc phim, bảng lệnh.
export interface Opt { label: string; value: string }

export const TYPES: Opt[] = [
  { label: 'Phim bộ', value: 'phim-bo' },
  { label: 'Phim lẻ', value: 'phim-le' },
  { label: 'Hoạt hình', value: 'hoat-hinh' },
  { label: 'TV Shows', value: 'tv-shows' },
];

export const GENRE_LIST: Opt[] = [
  { label: 'Hành Động', value: 'hanh-dong' }, { label: 'Tình Cảm', value: 'tinh-cam' }, { label: 'Hài Hước', value: 'hai-huoc' },
  { label: 'Cổ Trang', value: 'co-trang' }, { label: 'Tâm Lý', value: 'tam-ly' }, { label: 'Hình Sự', value: 'hinh-su' },
  { label: 'Chiến Tranh', value: 'chien-tranh' }, { label: 'Thể Thao', value: 'the-thao' }, { label: 'Võ Thuật', value: 'vo-thuat' },
  { label: 'Viễn Tưởng', value: 'vien-tuong' }, { label: 'Phiêu Lưu', value: 'phieu-luu' }, { label: 'Khoa Học', value: 'khoa-hoc' },
  { label: 'Kinh Dị', value: 'kinh-di' }, { label: 'Âm Nhạc', value: 'am-nhac' }, { label: 'Thần Thoại', value: 'than-thoai' },
  { label: 'Tài Liệu', value: 'tai-lieu' }, { label: 'Gia Đình', value: 'gia-dinh' }, { label: 'Chính Kịch', value: 'chinh-kich' },
  { label: 'Bí Ẩn', value: 'bi-an' }, { label: 'Học Đường', value: 'hoc-duong' }, { label: 'Kinh Điển', value: 'kinh-dien' },
  { label: 'Lịch Sử', value: 'lich-su' }, { label: 'Miền Tây', value: 'mien-tay' }, { label: 'Trẻ Em', value: 'tre-em' },
];

export const COUNTRY_LIST: Opt[] = [
  { label: 'Hàn Quốc', value: 'han-quoc' }, { label: 'Trung Quốc', value: 'trung-quoc' }, { label: 'Âu Mỹ', value: 'au-my' },
  { label: 'Nhật Bản', value: 'nhat-ban' }, { label: 'Thái Lan', value: 'thai-lan' }, { label: 'Việt Nam', value: 'viet-nam' },
  { label: 'Đài Loan', value: 'dai-loan' }, { label: 'Hồng Kông', value: 'hong-kong' }, { label: 'Ấn Độ', value: 'an-do' },
  { label: 'Anh', value: 'anh' }, { label: 'Pháp', value: 'phap' }, { label: 'Canada', value: 'canada' },
  { label: 'Đức', value: 'duc' }, { label: 'Tây Ban Nha', value: 'tay-ban-nha' }, { label: 'Thổ Nhĩ Kỳ', value: 'tho-nhi-ky' },
  { label: 'Nga', value: 'nga' }, { label: 'Úc', value: 'uc' }, { label: 'Philippines', value: 'philippines' },
  { label: 'Indonesia', value: 'indonesia' }, { label: 'Malaysia', value: 'malaysia' }, { label: 'Brazil', value: 'brazil' },
  { label: 'Ý', value: 'y' }, { label: 'Mexico', value: 'mexico' }, { label: 'Quốc gia khác', value: 'quoc-gia-khac' },
];

export const LANGS: Opt[] = [
  { label: 'Vietsub', value: 'vietsub' },
  { label: 'Thuyết minh', value: 'thuyet-minh' },
  { label: 'Lồng tiếng', value: 'long-tieng' },
];

export const SORTS: Opt[] = [
  { label: 'Mới cập nhật', value: 'modified.time' },
  { label: 'Năm phát hành', value: 'year' },
  { label: 'Theo mã phim', value: '_id' },
];

const NOW = new Date().getFullYear();
export const YEAR_LIST: Opt[] = Array.from({ length: NOW - 1999 }, (_, i) => ({ label: String(NOW - i), value: String(NOW - i) }));

export const labelOf = (list: Opt[], v: string) => list.find(o => o.value === v)?.label || v;
