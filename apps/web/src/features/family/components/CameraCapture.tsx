import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X, AlertCircle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';

type CameraCaptureProps = {
  onCapture: (file: File) => void;
  onClose: () => void;
  defaultFacingMode?: 'user' | 'environment';
  shape?: 'circle' | 'rounded';
};

export function CameraCapture({
  onCapture,
  onClose,
  defaultFacingMode = 'user',
  shape = 'circle',
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(defaultFacingMode);

  useEffect(() => {
    let isCancelled = false;

    async function startCamera() {
      setIsLoading(true);
      setError(null);

      // Stop previous tracks if any
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Seu navegador ou dispositivo não possui suporte para acesso direto à câmera.');
        setIsLoading(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 640 },
            height: { ideal: 640 },
          },
          audio: false,
        });

        if (isCancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setIsLoading(false);
      } catch (err: any) {
        if (isCancelled) return;
        setIsLoading(false);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setError('Permissão de acesso à câmera negada. Habilite o acesso nas permissões do navegador.');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setError('Nenhum dispositivo de câmera foi encontrado conectado.');
        } else {
          setError('Erro ao iniciar a câmera: ' + (err.message || 'Falha inesperada.'));
        }
      }
    }

    startCamera();

    return () => {
      isCancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [facingMode]);

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    // Square crop centered
    const size = Math.min(video.videoWidth, video.videoHeight);
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const startX = (video.videoWidth - size) / 2;
    const startY = (video.videoHeight - size) / 2;

    ctx.drawImage(video, startX, startY, size, size, 0, 0, size, size);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `avatar-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        // Stop stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        onCapture(file);
      },
      'image/jpeg',
      0.9,
    );
  };

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleClose = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    onClose();
  };

  return (
    <div
      data-testid="camera-capture"
      className="relative flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-slate-900 p-3.5 text-white shadow-inner dark:border-slate-800"
    >
      <div className="flex w-full items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
          <Camera className="h-4 w-4 text-indigo-400" />
          Tirar foto com a câmera
        </span>
        <button
          type="button"
          onClick={handleClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          title="Fechar câmera"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-2 py-6 px-4 text-center">
          <AlertCircle className="h-8 w-8 text-amber-400" />
          <p className="text-xs text-slate-300 max-w-xs">{error}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            className="mt-2 text-xs"
          >
            Fechar e carregar arquivo
          </Button>
        </div>
      ) : (
        <>
          <div
            data-testid="camera-preview-frame"
            className={`relative aspect-square w-48 sm:w-56 overflow-hidden border-4 border-indigo-500/40 bg-black shadow-lg ${
              shape === 'rounded' ? 'rounded-2xl' : 'rounded-full'
            }`}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs text-slate-300">
                Iniciando câmera...
              </div>
            )}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="primary"
              onClick={handleCapturePhoto}
              disabled={isLoading}
              className="text-xs px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500"
            >
              <Camera className="h-3.5 w-3.5 mr-1.5" />
              Capturar Foto
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={toggleFacingMode}
              disabled={isLoading}
              title="Inverter Câmera"
              className="text-xs px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleClose}
              className="text-xs px-2.5 py-1.5 text-slate-400 hover:text-white hover:bg-slate-800"
            >
              Cancelar
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
