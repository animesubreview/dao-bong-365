// Thẻ phim dùng trong các trang dạng lưới (Tìm kiếm, Danh sách, Lọc phim, Yêu thích…)
// → dùng chung thẻ v2: rê chuột có nút Xem/+ Danh sách/Xem nhanh, giữ tay trên điện thoại để Xem nhanh.
import React from 'react';
import { PosterTile } from './v2/MovieTile';

export default function MovieCard({ movie, className }: any) {
  return (
    <div className={className}>
      <PosterTile m={movie} size="grid" />
    </div>
  );
}
