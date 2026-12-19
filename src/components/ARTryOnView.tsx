import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Info } from 'lucide-react';
import type { GemstoneType, GoldColor, Product, SurfaceFinish } from '../types/jewelry';
import { Jewelry3DViewer } from './Jewelry3DViewer';

interface ARTryOnViewProps {
  products: Product[];
  selectedProduct: Product;
  onSelectProduct: (p: Product) => void;
  goldColor: GoldColor;
  finish: SurfaceFinish;
  gemstone: GemstoneType;
}

export function ARTryOnView({
  products,
  selectedProduct,
  onSelectProduct,
  goldColor,
  finish,
  gemstone,
}: ARTryOnViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [overlayScale, setOverlayScale] = useState(0.55);
  const [overlayY, setOverlayY] = useState(0);
  const [capabilities, setCapabilities] = useState<{
    hasGetUserMedia: boolean;
    hasWebXR: boolean;
    webxrArSupported: boolean | null;
  }>({
    hasGetUserMedia: false,
    hasWebXR: false,
    webxrArSupported: null,
  });

  useEffect(() => {
    const hasMedia = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
    const hasXR = typeof navigator !== 'undefined' && 'xr' in navigator;
    setCapabilities({ hasGetUserMedia: hasMedia, hasWebXR: hasXR, webxrArSupported: null });
    if (hasXR && navigator.xr) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((supported) =>
          setCapabilities((prev) => ({ ...prev, webxrArSupported: supported }))
        )
        .catch(() =>
          setCapabilities((prev) => ({ ...prev, webxrArSupported: false }))
        );
    }
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is not supported on this device or browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera permission was denied.';
      setCameraError(msg);
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F5EFE6]/10 pb-6">
        <div>
          <p className="text-xs text-[#C9A96E] mb-2">Virtual Try-On · Device Capability Check</p>
          <h1 className="font-serif-display text-4xl md:text-5xl text-[#F5EFE6]">
            Live Camera Alignment Studio
          </h1>
          <p className="text-sm text-[#A69F95] mt-2 max-w-2xl">
            Request your device camera to preview real jewelry proportions against your wrist, neck, or ear. No camera frames are recorded, saved, or transmitted off your device.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#A69F95] space-y-1">
          <div>Camera API: {capabilities.hasGetUserMedia ? 'Available' : 'Unavailable'}</div>
          <div>
            WebXR AR:{' '}
            {capabilities.webxrArSupported === null
              ? capabilities.hasWebXR
                ? 'Checking...'
                : 'Not Supported'
              : capabilities.webxrArSupported
              ? 'Supported'
              : 'Unsupported on this browser'}
          </div>
          <div>Landmark Auto-Tracking: Manual Calibration Mode</div>
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-lg bg-[#131317] border border-[#F5EFE6]/10 text-xs text-[#A69F95]">
        <Info className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Transparent Capability Notice: Automatic MediaPipe hand/face landmark tracking is marked{' '}
          <span className="font-mono text-[#F5EFE6]">AWAITING_EXTERNAL_SERVICE</span> until verified WASM model hosting and real-device calibration pass QA. You can use the live camera feed below for manual proportion alignment or inspect any piece in full interactive 3D.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="relative w-full h-[460px] md:h-[540px] rounded-lg overflow-hidden bg-[#111116] border border-[#F5EFE6]/12">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] ${cameraActive ? 'block' : 'hidden'}`}
            />

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-5">
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.name}
                  referrerPolicy="no-referrer"
                  className="w-40 h-40 object-cover rounded-lg border border-[#F5EFE6]/10 opacity-85"
                />
                <div className="space-y-2 max-w-md">
                  <p className="font-serif-display text-2xl text-[#F5EFE6]">
                    Privacy-First Camera Access
                  </p>
                  <p className="text-xs text-[#A69F95] leading-relaxed">
                    Your video stream stays exclusively inside your local browser session. Stop the camera anytime.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#F5EFE6] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    className="accent-[#C9A96E]"
                  />
                  I understand my camera stream is processed locally only.
                </label>
                <button
                  type="button"
                  disabled={!privacyAccepted}
                  onClick={startCamera}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-40 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Enable Camera Preview</span>
                </button>
                {cameraError && (
                  <p className="text-xs text-[#E58D8D] max-w-md">{cameraError}</p>
                )}
              </div>
            )}

            {cameraActive && (
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ transform: `translateY(${overlayY}px) scale(${overlayScale})` }}
              >
                <div className="w-[340px] h-[340px] pointer-events-auto">
                  <Jewelry3DViewer
                    modelType={selectedProduct.modelType}
                    modelUrl={selectedProduct.modelUrl}
                    goldColor={goldColor}
                    finish={finish}
                    gemstone={gemstone}
                    lighting="gallery"
                    heightClass="h-[340px]"
                    minimal
                  />
                </div>
              </div>
            )}
          </div>

          {cameraActive && (
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-[#131317] border border-[#F5EFE6]/10">
              <div className="flex flex-wrap items-center gap-6 text-xs text-[#A69F95]">
                <label className="flex items-center gap-2">
                  <span>Scale</span>
                  <input
                    type="range"
                    min="0.35"
                    max="1.2"
                    step="0.05"
                    value={overlayScale}
                    onChange={(e) => setOverlayScale(Number(e.target.value))}
                    className="accent-[#C9A96E] w-28"
                  />
                </label>
                <label className="flex items-center gap-2">
                  <span>Vertical Offset</span>
                  <input
                    type="range"
                    min="-140"
                    max="140"
                    step="5"
                    value={overlayY}
                    onChange={(e) => setOverlayY(Number(e.target.value))}
                    className="accent-[#C9A96E] w-28"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={stopCamera}
                className="flex items-center gap-2 px-4 py-2 text-xs rounded border border-[#9E2A2B]/60 text-[#F5EFE6] hover:bg-[#9E2A2B]/20 transition-colors"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span>Stop Camera</span>
              </button>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <h2 className="font-serif-display text-2xl text-[#F5EFE6]">Select Piece</h2>
          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProduct(p)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-colors ${
                  p.id === selectedProduct.id
                    ? 'bg-[#1B1B21] border-[#C9A96E]'
                    : 'bg-[#131317] border-[#F5EFE6]/10 hover:border-[#F5EFE6]/30'
                }`}
              >
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-cover rounded shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#F5EFE6] truncate">{p.name}</div>
                  <div className="text-xs text-[#A69F95] font-mono">
                    {p.sku} · {p.weightGrams}g
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
