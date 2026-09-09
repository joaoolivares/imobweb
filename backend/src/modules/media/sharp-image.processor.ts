import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { ImageProcessor, ProcessedImage } from './image-processor';

@Injectable()
export class SharpImageProcessor implements ImageProcessor {
  async optimize(input: { buffer: Buffer; mimeType: string }): Promise<ProcessedImage> {
    if (input.mimeType === 'application/pdf') {
      return { buffer: input.buffer, mimeType: input.mimeType };
    }

    const image = sharp(input.buffer).rotate();
    const metadata = await image.metadata();
    const buffer = await image.webp({ quality: 85 }).toBuffer();

    return {
      buffer,
      mimeType: 'image/webp',
      width: metadata.width,
      height: metadata.height,
    };
  }
}
