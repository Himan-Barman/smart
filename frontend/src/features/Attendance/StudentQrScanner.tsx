import React, { useEffect, useRef, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { createQrDetector, type QrDetector } from './qrDecoder';

interface StudentQrScannerProps {
  onCode: (value: string) => void;
  onError: (message: string) => void;
}

const cameraErrorMessage = (error: unknown): string => {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera access is blocked. Allow camera permission for this site, then try again.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera was found on this device.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'The camera is in use by another app. Close it there and try again.';
  }
  return 'The camera could not start. Check your browser settings and try again.';
};

export const StudentQrScanner: React.FC<StudentQrScannerProps> = ({ onCode, onError }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const onErrorRef = useRef(onError);
  const [cameraReady, setCameraReady] = useState(false);
  onCodeRef.current = onCode;
  onErrorRef.current = onError;

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let failedDecodes = 0;
    let detector: QrDetector | null = null;
    let native = false;
    const video = videoRef.current;

    const stopCamera = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
    const fail = (message: string) => {
      if (!active) return;
      active = false;
      stopCamera();
      onErrorRef.current(message);
    };
    const scheduleNextFrame = (delay = 160) => {
      if (active) timer = window.setTimeout(() => void scanFrame(), delay);
    };
    const scanFrame = async () => {
      if (!active || !video || !detector) return;
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) {
        scheduleNextFrame();
        return;
      }
      try {
        const detected = await detector.detect(video);
        if (!active) return;
        failedDecodes = 0;
        const code = detected.find((item) => item.rawValue.trim())?.rawValue;
        if (code) {
          active = false;
          onCodeRef.current(code);
          return;
        }
      } catch {
        if (!active) return;
        if (native) {
          try {
            ({ detector, native } = createQrDetector(false));
          } catch {
            fail('The QR reader could not start. Refresh the page and try again.');
            return;
          }
          scheduleNextFrame(0);
          return;
        }
        failedDecodes += 1;
        if (failedDecodes >= 2) {
          fail('The QR reader could not load. Check your connection and tap Scan Board QR again.');
          return;
        }
      }
      scheduleNextFrame();
    };
    const start = async () => {
      if (!video || !window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        fail('Camera scanning needs a secure browser with camera access. Open this site over HTTPS.');
        return;
      }
      try {
        ({ detector, native } = createQrDetector());
        const opened = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!active) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = opened;
        video.srcObject = opened;
        await video.play();
        if (!active) return;
        setCameraReady(true);
        scheduleNextFrame(0);
      } catch (error) {
        fail(cameraErrorMessage(error));
      }
    };

    void start();
    return () => {
      active = false;
      stopCamera();
    };
  }, []);

  return (
    <div className="attendance-camera">
      <video ref={videoRef} autoPlay muted playsInline aria-label="Live camera for attendance QR scanning" />
      <div className="attendance-camera__guide" aria-hidden="true"><ScanLine size={46} /></div>
      <span className="attendance-camera__status" role="status">
        {cameraReady ? 'Point the camera at the QR on your faculty’s screen' : 'Starting camera and QR reader…'}
      </span>
    </div>
  );
};
