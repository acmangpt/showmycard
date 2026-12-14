declare module "jpeg-js" {
  interface JpegRaw {
    width: number;
    height: number;
    data: Uint8Array;
  }
  const jpeg: {
    decode: (buffer: Uint8Array, opts?: { useTArray?: boolean; maxMemoryUsageInMB?: number }) => JpegRaw;
    encode: (image: JpegRaw, quality?: number) => { data: Uint8Array };
  };
  export default jpeg;
}

declare module "pngjs" {
  interface PngRaw {
    width: number;
    height: number;
    data: Uint8Array;
  }
  const pngjs: {
    PNG: { sync: { read: (buffer: Buffer) => PngRaw } };
  };
  export default pngjs;
}
