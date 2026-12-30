/** Glue emscripten của libarchive.js (ESM, không có khai báo kiểu). Xem engine.ts. */
declare module 'libarchive.js/src/webworker/wasm-gen/libarchive.js' {
  const factory: (moduleArg?: Record<string, unknown>) => Promise<unknown>;
  export default factory;
}
