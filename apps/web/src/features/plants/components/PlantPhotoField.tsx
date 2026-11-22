import { useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Trash2, Upload } from 'lucide-react';
import { Button } from '../../../components/ui';
import { CameraCapture } from '../../family/components/CameraCapture';
import { useUploadPlantPhoto } from '../hooks/usePlants';

export type PlantPhotoFieldProps = {
  label: string;
  photoUrl: string | null;
  onChange: (photoUrl: string | null) => void;
  onUploadingChange?: (isUploading: boolean) => void;
};

/**
 * Campo reutilizável para envio de foto por arquivo ou captura via câmera traseira em moldura arredondada.
 */
export function PlantPhotoField({
  label,
  photoUrl,
  onChange,
  onUploadingChange,
}: PlantPhotoFieldProps) {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadMutation = useUploadPlantPhoto();

  const handleUploadFile = async (file: File) => {
    setUploadError(null);
    onUploadingChange?.(true);
    try {
      const result = await uploadMutation.mutateAsync(file);
      onChange(result.photoUrl);
      setIsCameraOpen(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Não foi possível enviar a foto.',
      );
    } finally {
      onUploadingChange?.(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await handleUploadFile(file);
  };

  return (
    <div className="space-y-2.5">
      <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </span>

      {photoUrl && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
          <img
            src={photoUrl}
            alt={label}
            className="h-44 w-full object-cover"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remover foto"
            className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-slate-900"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remover
          </button>
        </div>
      )}

      {!isCameraOpen && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
            <Upload className="h-3.5 w-3.5 text-indigo-500" />
            <span>{uploadMutation.isPending ? 'Enviando...' : 'Escolher arquivo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              disabled={uploadMutation.isPending}
              className="hidden"
            />
          </label>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsCameraOpen(true)}
            disabled={uploadMutation.isPending}
            className="px-3 py-2 text-xs"
          >
            <Camera className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Tirar foto agora
          </Button>
        </div>
      )}

      {!photoUrl && !isCameraOpen && (
        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <ImagePlus className="h-3.5 w-3.5 shrink-0" />
          Formatos aceitos: JPEG, PNG, WEBP ou GIF.
        </p>
      )}

      {isCameraOpen && (
        <CameraCapture
          defaultFacingMode="environment"
          shape="rounded"
          onCapture={handleUploadFile}
          onClose={() => setIsCameraOpen(false)}
        />
      )}

      {uploadError && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {uploadError}
        </p>
      )}
    </div>
  );
}
