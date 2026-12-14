import { BarcodeDetector as FallbackBarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';
import readerWasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// Keep the fallback decoder on our own origin. The package default downloads
// its WASM from a third-party CDN, which can leave the camera open but idle.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => path.endsWith('.wasm') ? readerWasmUrl : prefix + path,
  },
});

export interface QrDetector {
  detect(source: HTMLVideoElement | HTMLImageElement): Promise<Array<{ rawValue: string }>>;
}

type DetectorConstructor = new (options: { formats: string[] }) => QrDetector;

export const createQrDetector = (preferNative = true): { detector: QrDetector; native: boolean } => {
  const nativeConstructor = (globalThis as typeof globalThis & { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
  if (preferNative && nativeConstructor) {
    try {
      return { detector: new nativeConstructor({ formats: ['qr_code'] }), native: true };
    } catch {
      // Some browsers expose the API without supporting QR codes.
    }
  }
  return { detector: new FallbackBarcodeDetector({ formats: ['qr_code'] }), native: false };
};
