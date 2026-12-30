/**
 * Khai báo kiểu tối thiểu cho imagetracerjs 1.2.6 (Unlicense, gói UMD/CommonJS không kèm .d.ts).
 * Chỉ khai báo các hàm nội bộ ta gọi trực tiếp trong ./trace.ts (để báo tiến độ theo từng màu
 * và chỉ vẽ những lớp màu cần thiết).
 */
declare module 'imagetracerjs' {
  export interface RGBA {
    r: number;
    g: number;
    b: number;
    a: number;
  }
  export interface ImgData {
    width: number;
    height: number;
    data: Uint8ClampedArray | Uint8Array;
  }
  export interface TracerOptions {
    ltres: number;
    qtres: number;
    pathomit: number;
    rightangleenhance: boolean;
    colorsampling: number;
    numberofcolors: number;
    mincolorratio: number;
    colorquantcycles: number;
    layering: number;
    blurradius: number;
    blurdelta: number;
    pal?: RGBA[];
    [key: string]: unknown;
  }
  export interface Segment {
    type: 'L' | 'Q';
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    x3?: number;
    y3?: number;
  }
  export interface TracedPath {
    segments: Segment[];
    boundingbox: number[];
    holechildren: number[];
    isholepath: boolean;
  }
  export interface Quantized {
    /** Chỉ số màu của từng điểm ảnh, có viền 1 ô (kích thước (h+2) × (w+2)), -1 = viền. */
    array: number[][];
    palette: RGBA[];
  }
  export interface PathScan {
    points: { x: number; y: number }[];
    boundingbox: number[];
    holechildren: number[];
    isholepath: boolean;
  }
  export interface ImageTracer {
    checkoptions(options?: Partial<TracerOptions>): TracerOptions;
    colorquantization(imgd: ImgData, options: TracerOptions): Quantized;
    layeringstep(ii: Quantized, cnum: number): number[][];
    pathscan(arr: number[][], pathomit: number): PathScan[];
    internodes(paths: PathScan[], options: TracerOptions): unknown[];
    batchtracepaths(internodepaths: unknown[], ltres: number, qtres: number): TracedPath[];
  }
  const tracer: ImageTracer;
  export default tracer;
}
