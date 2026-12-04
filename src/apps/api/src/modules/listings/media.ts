import { BadRequestException } from "@nestjs/common";
import sharp from "sharp";
export async function imageBytes(value: string, size = 1200) {
  try {
    const image = sharp(Buffer.from(value, "base64"), {
      limitInputPixels: 24000000,
    });
    const meta = await image.metadata();
    if (!["jpeg", "webp", "png"].includes(meta.format ?? "")) throw Error();
    return await image
      .rotate()
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
  } catch {
    throw new BadRequestException("Choose a valid JPEG, PNG or WebP image.");
  }
}
