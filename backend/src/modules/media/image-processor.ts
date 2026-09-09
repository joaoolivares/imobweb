export const IMAGE_PROCESSOR = Symbol('IMAGE_PROCESSOR');

export interface ProcessedImage {
  buffer: Buffer;
  mimeType: string;
  width?: number;
  height?: number;
}

export interface ImageProcessor {
  optimize(input: { buffer: Buffer; mimeType: string }): Promise<ProcessedImage>;
}
