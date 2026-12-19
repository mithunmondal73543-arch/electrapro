import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Camera, ImagePlus, Loader2, RefreshCw, Send, Trash2, UploadCloud, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../utils/formatters.ts';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export interface SelectedPhotoPayload {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  dataUrl: string;
  base64Data: string;
}

interface PhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendPhoto: (photo: SelectedPhotoPayload, note: string) => Promise<boolean>;
  isSending: boolean;
  serverError: string | null;
  preferCamera?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PhotoUploadModal({
  isOpen,
  onClose,
  onSendPhoto,
  isSending,
  serverError,
  preferCamera = false,
}: PhotoUploadModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [selectedPhoto, setSelectedPhoto] = useState<SelectedPhotoPayload | null>(null);
  const [note, setNote] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const resetModalState = useCallback(() => {
    setSelectedPhoto(null);
    setNote('');
    setDragActive(false);
    setLocalError(null);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  }, []);

  const handleClose = useCallback(() => {
    if (isSending) return;
    resetModalState();
    onClose();
  }, [isSending, onClose, resetModalState]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  const processFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      setLocalError(null);

      const mime = file.type.toLowerCase();
      if (!ALLOWED_TYPES.has(mime)) {
        setLocalError(t('homeAssistant.photoModal.invalidType'));
        return;
      }

      if (file.size === 0 || file.size > MAX_FILE_BYTES) {
        setLocalError(t('homeAssistant.photoModal.invalidSize'));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        const base64Data = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
        if (!result || !base64Data) {
          setLocalError(t('homeAssistant.photoModal.readError'));
          return;
        }
        setSelectedPhoto({
          fileName: file.name,
          fileSizeBytes: file.size,
          mimeType: mime,
          dataUrl: result,
          base64Data,
        });
      };
      reader.onerror = () => {
        setLocalError(t('homeAssistant.photoModal.readError'));
      };
      reader.readAsDataURL(file);
    },
    [t]
  );

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    processFile(file);
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isSending) setDragActive(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (isSending) return;
    const file = event.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleSubmit = async () => {
    if (!selectedPhoto || isSending) return;
    const ok = await onSendPhoto(selectedPhoto, note.trim());
    if (ok) {
      resetModalState();
      onClose();
    }
  };

  if (!isOpen) return null;

  const displayedError = localError || serverError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0F172A] max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id={titleId}
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t('homeAssistant.photoModal.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {t('homeAssistant.photoModal.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSending}
            aria-label={t('common.close')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Hidden Inputs */}
        <input
          ref={galleryInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileInputChange}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleFileInputChange}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        />

        {/* Body */}
        <div className="p-5 space-y-4">
          {!selectedPhoto ? (
            <>
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  'rounded-xl border-2 border-dashed p-6 text-center transition-colors',
                  dragActive
                    ? 'border-[#1E3A8A] bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30'
                    : 'border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/50'
                )}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#1E3A8A] shadow-xs border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t('homeAssistant.photoModal.dragTitle')}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t('homeAssistant.photoModal.dragHint')}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      !preferCamera
                        ? 'bg-[#0F172A] text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                    )}
                  >
                    <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {t('homeAssistant.photoModal.chooseGallery')}
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                      preferCamera
                        ? 'bg-[#0F172A] text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                    )}
                  >
                    <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {t('homeAssistant.photoModal.takePhoto')}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 space-y-1">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  {t('homeAssistant.photoModal.supportedLabel')}
                </div>
                <div>{t('homeAssistant.photoModal.supportedDetail')}</div>
                <div className="text-slate-500 dark:text-slate-400">
                  {t('homeAssistant.photoModal.privacyNote')}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                <img
                  src={selectedPhoto.dataUrl}
                  alt={selectedPhoto.fileName}
                  className="max-h-64 w-full object-contain mx-auto"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[240px]">
                  {selectedPhoto.fileName}
                </span>
                <span className="font-mono tabular-nums">
                  {formatBytes(selectedPhoto.fileSizeBytes)}
                </span>
              </div>

              <div>
                <label
                  htmlFor="photo-note-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {t('homeAssistant.photoModal.noteLabel')}
                </label>
                <textarea
                  id="photo-note-input"
                  rows={2}
                  value={note}
                  disabled={isSending}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t('homeAssistant.photoModal.notePlaceholder')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('homeAssistant.photoModal.changePhoto')}
                  </button>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => setSelectedPhoto(null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('homeAssistant.photoModal.removePhoto')}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void handleSubmit()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-70 cursor-pointer whitespace-nowrap"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {t('homeAssistant.photoModal.analyzing')}
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      {t('homeAssistant.photoModal.sendPhoto')}
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {isSending && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-200">
              {t('homeAssistant.photoModal.progressHint')}
            </div>
          )}

          {displayedError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {displayedError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
