'use client';

import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, Keyboard } from 'lucide-react';

interface QrCameraScannerProps {
  onScan: (decodedText: string) => void;
  disabled?: boolean;
}

export function QrCameraScanner({ onScan, disabled = false }: QrCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ value: string; at: number }>({ value: '', at: 0 });
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [cameraActive, setCameraActive] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!cameraActive || disabled) return;

    let stream: MediaStream | null = null;
    let rafId: number | null = null;
    let cancelled = false;

    async function startCamera() {
      setCameraError(null);
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError('Câmera não disponível neste navegador. Use o campo abaixo.');
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
            };
          }
        ).BarcodeDetector;

        const nativeDetector = BarcodeDetectorCtor
          ? new BarcodeDetectorCtor({ formats: ['qr_code'] })
          : null;

        const tick = async () => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;

          if (v && v.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
            let detected = '';

            if (nativeDetector) {
              try {
                const codes = await nativeDetector.detect(v);
                if (codes && codes[0]?.rawValue) {
                  detected = codes[0].rawValue;
                }
              } catch {
                // Fallback to jsQR
              }
            }

            if (!detected && c) {
              const width = v.videoWidth;
              const height = v.videoHeight;
              if (width > 0 && height > 0) {
                c.width = width;
                c.height = height;
                const ctx = c.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(v, 0, 0, width, height);
                  const imgData = ctx.getImageData(0, 0, width, height);
                  const qr = jsQR(imgData.data, imgData.width, imgData.height, {
                    inversionAttempts: 'dontInvert',
                  });
                  if (qr?.data) {
                    detected = qr.data;
                  }
                }
              }
            }

            if (detected) {
              const now = Date.now();
              const isSameRecent =
                lastScannedRef.current.value === detected &&
                now - lastScannedRef.current.at < 3000;

              if (!isSameRecent) {
                lastScannedRef.current = { value: detected, at: now };
                if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                  try {
                    navigator.vibrate(80);
                  } catch {
                    // ignore
                  }
                }
                onScanRef.current(detected);
              }
            }
          }

          rafId = window.requestAnimationFrame(tick);
        };

        rafId = window.requestAnimationFrame(tick);
      } catch {
        setCameraError(
          'Permissão de câmera negada ou câmera indisponível. Libere o acesso à câmera no celular ou digite o código abaixo.'
        );
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraActive, disabled]);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onScan(manualCode.trim());
    setManualCode('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">
          Aponte a câmera do celular para o QR Code do participante
        </span>
        <button
          type="button"
          onClick={() => setCameraActive((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:border-[#1f2b45]"
        >
          {cameraActive ? (
            <>
              <CameraOff className="w-3.5 h-3.5" />
              Pausar Câmera
            </>
          ) : (
            <>
              <Camera className="w-3.5 h-3.5" />
              Ativar Câmera
            </>
          )}
        </button>
      </div>

      {cameraActive && !cameraError ? (
        <div className="relative mx-auto max-w-sm aspect-square rounded-3xl overflow-hidden bg-slate-950 border-2 border-[#1f2b45] shadow-inner">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          {/* Scanner Reticle */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-10">
            <div className="w-full h-full rounded-2xl border-2 border-[#f0cb69] shadow-[0_0_0_9999px_rgba(15,23,42,0.38)]" />
          </div>
        </div>
      ) : cameraError ? (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          {cameraError}
        </div>
      ) : null}

      {/* Direct QR Token / Code Input (handheld scanner or quick fallback) */}
      <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Keyboard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Ou cole/digite o código QR ou nº inscrição..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:border-[#1f2b45] outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !manualCode.trim()}
          className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#1f2b45] text-white hover:bg-[#2c3d61] disabled:opacity-50 shrink-0"
        >
          Confirmar
        </button>
      </form>
    </div>
  );
}
