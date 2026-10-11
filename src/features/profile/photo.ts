import sharp from 'sharp';
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export async function normalizePhoto(input: Buffer) {
 if (!input.length || input.length>MAX_PHOTO_BYTES) throw new Error('Invalid photo size');
 const image=sharp(input,{limitInputPixels:25_000_000,failOn:'warning'});
 const meta=await image.metadata();
 if (!['jpeg','png','webp'].includes(meta.format ?? '') || (meta.pages ?? 1)>1) throw new Error('Unsupported image');
 // EXIF/GPSを引き継がず、保存形式・寸法・サイズを固定する。
 const side=Math.min(512,meta.width ?? 512,meta.height ?? 512);
 const result=await image.rotate().resize(side,side,{fit:'cover'}).webp({quality:80}).timeout({seconds:5}).toBuffer();
 if (result.length>524288) throw new Error('Image too large');
 return result;
}
