// Chuẩn hoá ảnh tải lên: xoay theo EXIF, thu nhỏ tối đa 512px, xuất JPEG.
// (Tách từ trang hồ sơ cũ để dùng lại.)
export function normalizeImage(file: File): Promise<Blob> {
    return new Promise(async (resolve, reject) => {
      try {
        const MAX = 512;

        // createImageBitmap với imageOrientation:'none' = ignore EXIF hoàn toàn
        // nhưng ta cần biết orientation để vẽ đúng → đọc EXIF thủ công
        const arrayBuf = await file.arrayBuffer();
        let orientation = 1;
        try {
          const view = new DataView(arrayBuf);
          if (view.getUint16(0, false) === 0xFFD8) {
            let offset = 2;
            while (offset < view.byteLength - 2) {
              const marker = view.getUint16(offset, false);
              offset += 2;
              if (marker === 0xFFE1) {
                offset += 2; // skip length
                if (view.getUint32(offset, false) === 0x45786966) { // "Exif"
                  offset += 6;
                  const little = view.getUint16(offset, false) === 0x4949;
                  const ifdOffset = offset + view.getUint32(offset + 4, little);
                  const tags = view.getUint16(ifdOffset, little);
                  for (let i = 0; i < tags; i++) {
                    const tag = view.getUint16(ifdOffset + 2 + i * 12, little);
                    if (tag === 0x0112) {
                      orientation = view.getUint16(ifdOffset + 2 + i * 12 + 8, little);
                      break;
                    }
                  }
                }
                break;
              } else if ((marker & 0xFF00) !== 0xFF00) break;
              else { const len = view.getUint16(offset, false); offset += len; }
            }
          }
        } catch (_) {}

        // Tạo bitmap với imageOrientation:'none' = raw pixels, không apply EXIF
        const blob0 = new Blob([arrayBuf], { type: file.type });
        const bitmap = await createImageBitmap(blob0, { imageOrientation: 'none' });

        const rawW = bitmap.width;
        const rawH = bitmap.height;

        // Với orientation 5-8, width/height bị swap
        const swapped = [5, 6, 7, 8].includes(orientation);
        const srcW = swapped ? rawH : rawW;
        const srcH = swapped ? rawW : rawH;
        const scale = Math.min(MAX / srcW, MAX / srcH, 1);
        const dstW = Math.round(srcW * scale);
        const dstH = Math.round(srcH * scale);

        const canvas = document.createElement('canvas');
        canvas.width = dstW;
        canvas.height = dstH;
        const ctx = canvas.getContext('2d')!;

        ctx.save();
        // Apply transform ngược lại để cancel EXIF orientation
        switch (orientation) {
          case 1: break;
          case 2: ctx.translate(dstW, 0); ctx.scale(-1, 1); break;
          case 3: ctx.translate(dstW, dstH); ctx.rotate(Math.PI); break;
          case 4: ctx.translate(0, dstH); ctx.scale(1, -1); break;
          case 5: ctx.rotate(Math.PI / 2); ctx.scale(1, -1); break;
          case 6: ctx.translate(dstW, 0); ctx.rotate(Math.PI / 2); break;
          case 7: ctx.translate(dstW, dstH); ctx.rotate(Math.PI / 2); ctx.scale(1, -1); break;
          case 8: ctx.translate(0, dstH); ctx.rotate(-Math.PI / 2); break;
        }

        if (swapped) ctx.drawImage(bitmap, 0, 0, rawW, rawH, 0, 0, dstH, dstW);
        else ctx.drawImage(bitmap, 0, 0, rawW, rawH, 0, 0, dstW, dstH);
        ctx.restore();
        bitmap.close();

        canvas.toBlob(
          (b) => b ? resolve(b) : reject(new Error('toBlob failed')),
          'image/jpeg', 0.88
        );
      } catch (err) { reject(err); }
    });
  }
