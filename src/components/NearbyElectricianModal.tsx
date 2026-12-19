import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ElectricianProfile, ModuleRouteId } from '../types/index.ts';
import { listRegisteredElectricians } from '../services/electricianService.ts';
import {
  BrowserGeolocationError,
  calculateDistanceKm,
  geocodeManualLocation,
  requestSingleBrowserLocation,
  type GeoCoordinates,
} from '../utils/geolocation.ts';
import { ElectricianCard } from './ElectricianCard.tsx';
import { cn } from '../utils/formatters.ts';

interface NearbyElectricianModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: ModuleRouteId) => void;
  isEmergencyContext?: boolean;
}

type RadiusOption = 10 | 25 | 50 | 'all';
type SortOption = 'distance' | 'rating';

export function NearbyElectricianModal({
  isOpen,
  onClose,
  onNavigate,
  isEmergencyContext = false,
}: NearbyElectricianModalProps) {
  const { t } = useTranslation();
  const titleId = useId();

  const [location, setLocation] = useState<GeoCoordinates | null>(null);
  const [showLocationForm, setShowLocationForm] = useState(true);
  const [locatingGps, setLocatingGps] = useState(false);
  const [manualQuery, setManualQuery] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [radiusKm, setRadiusKm] = useState<RadiusOption>(10);
  const [sortBy, setSortBy] = useState<SortOption>('distance');

  const [electricians, setElectricians] = useState<ElectricianProfile[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const fetchDirectory = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const items = await listRegisteredElectricians(60);
      setElectricians(items);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : t('electricianFinder.loadError')
      );
    } finally {
      setLoadingList(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isOpen) return;
    void fetchDirectory();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, fetchDirectory, onClose]);

  const handleRequestGps = async () => {
    setLocationError(null);
    setLocatingGps(true);
    try {
      const coords = await requestSingleBrowserLocation(t('electricianFinder.currentLocationLabel'));
      setLocation(coords);
      setShowLocationForm(false);
    } catch (err) {
      if (err instanceof BrowserGeolocationError) {
        if (err.code === 'permission_denied') {
          setLocationError(t('electricianFinder.errors.permissionDenied'));
        } else if (err.code === 'unsupported') {
          setLocationError(t('electricianFinder.errors.gpsUnsupported'));
        } else if (err.code === 'timeout') {
          setLocationError(t('electricianFinder.errors.gpsTimeout'));
        } else {
          setLocationError(t('electricianFinder.errors.gpsUnavailable'));
        }
      } else {
        setLocationError(t('electricianFinder.errors.gpsUnavailable'));
      }
      setShowLocationForm(true);
    } finally {
      setLocatingGps(false);
    }
  };

  const handleManualSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    setLocationError(null);
    setGeocoding(true);
    try {
      const coords = await geocodeManualLocation(manualQuery);
      setLocation(coords);
      setShowLocationForm(false);
    } catch (err) {
      setLocationError(
        err instanceof Error ? err.message : t('electricianFinder.errors.geocodeFailed')
      );
    } finally {
      setGeocoding(false);
    }
  };

  const filteredResults = useMemo(() => {
    const withDistance = electricians.map((item) => ({
      item,
      distanceKm: location
        ? calculateDistanceKm(location.latitude, location.longitude, item.latitude, item.longitude)
        : null,
    }));

    const withinRadius =
      location && radiusKm !== 'all'
        ? withDistance.filter((entry) => entry.distanceKm !== null && entry.distanceKm <= radiusKm)
        : withDistance;

    withinRadius.sort((a, b) => {
      if (sortBy === 'rating') {
        const ratingA = a.item.averageRating ?? -1;
        const ratingB = b.item.averageRating ?? -1;
        if (ratingB !== ratingA) return ratingB - ratingA;
        if (b.item.reviewCount !== a.item.reviewCount) return b.item.reviewCount - a.item.reviewCount;
      }
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.item.verificationStatus === 'verified' && b.item.verificationStatus !== 'verified') {
        return -1;
      }
      return 0;
    });

    return withinRadius;
  }, [electricians, location, radiusKm, sortBy]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 flex w-full max-w-2xl flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0B1220] max-h-[92vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 rounded-t-2xl dark:border-slate-800 dark:bg-[#0F172A]">
          <div>
            <h2
              id={titleId}
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {t('electricianFinder.popupTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {t('electricianFinder.popupSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isEmergencyContext && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-xs leading-relaxed text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-100">
              <div className="flex items-center gap-2 font-bold text-red-900 dark:text-red-200">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('electricianFinder.emergencyHeader')}</span>
              </div>
              <p className="mt-1.5">{t('electricianFinder.emergencyNote')}</p>
            </div>
          )}

          {/* Location Permission & Manual PIN Fallback */}
          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                <MapPin className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span>
                  {location
                    ? t('electricianFinder.activeLocation', { label: location.label })
                    : t('electricianFinder.locationStepTitle')}
                </span>
              </div>
              {location && !showLocationForm && (
                <button
                  type="button"
                  onClick={() => setShowLocationForm(true)}
                  className="text-xs font-medium text-[#1E3A8A] hover:underline dark:text-blue-400 cursor-pointer"
                >
                  {t('electricianFinder.changeLocation')}
                </button>
              )}
            </div>

            {showLocationForm && (
              <>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {t('electricianFinder.locationPrivacyDesc')}
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={locatingGps}
                    onClick={() => void handleRequestGps()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {locatingGps ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LocateFixed className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{t('electricianFinder.useCurrentLocation')}</span>
                  </button>

                  <form
                    onSubmit={(e) => void handleManualSearch(e)}
                    className="flex flex-1 items-center gap-2"
                  >
                    <label htmlFor="popup-manual-location" className="sr-only">
                      {t('electricianFinder.manualPlaceholder')}
                    </label>
                    <input
                      id="popup-manual-location"
                      type="text"
                      value={manualQuery}
                      onChange={(e) => setManualQuery(e.target.value)}
                      placeholder={t('electricianFinder.manualPlaceholder')}
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={geocoding || !manualQuery.trim()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {geocoding ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{t('electricianFinder.searchLocationBtn')}</span>
                    </button>
                  </form>
                </div>
              </>
            )}

            {locationError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{locationError}</span>
              </div>
            )}
          </section>

          {/* Radius & Sort Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 me-1">
                {t('electricianFinder.radiusLabel')}:
              </span>
              {([10, 25, 50, 'all'] as const).map((r) => (
                <button
                  key={String(r)}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    radiusKm === r
                      ? 'bg-[#0F172A] text-white dark:bg-blue-600'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  )}
                >
                  {r === 'all'
                    ? t('electricianFinder.radiusAll')
                    : t('electricianFinder.radiusKm', { km: r })}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setSortBy('distance')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer',
                  sortBy === 'distance'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                {t('electricianFinder.sortDistance')}
              </button>
              <button
                type="button"
                onClick={() => setSortBy('rating')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer',
                  sortBy === 'rating'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1E3A8A] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                {t('electricianFinder.sortRating')}
              </button>
            </div>
          </div>

          {/* Results List / Honest Empty States */}
          {loadingList ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <span>{t('electricianFinder.loadingDirectory')}</span>
            </div>
          ) : listError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
            >
              {listError}
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-[#0F172A] space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {electricians.length === 0
                  ? t('electricianFinder.emptyNoDbTitle')
                  : t('electricianFinder.emptyRadiusTitle', {
                      km: radiusKm === 'all' ? '' : radiusKm,
                    })}
              </h3>
              <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {electricians.length === 0
                  ? t('electricianFinder.emptyNoDbDesc')
                  : t('electricianFinder.emptyRadiusDesc')}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {electricians.length > 0 && radiusKm !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setRadiusKm(radiusKm === 10 ? 25 : radiusKm === 25 ? 50 : 'all')}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] dark:bg-blue-600 cursor-pointer"
                  >
                    {t('electricianFinder.expandRadiusBtn')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate('electrician-directory');
                  }}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{t('electricianFinder.registerCta')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredResults.map(({ item, distanceKm }) => (
                <ElectricianCard
                  key={item.id}
                  electrician={item}
                  distanceKm={distanceKm}
                  onReviewSubmitted={fetchDirectory}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3.5 rounded-b-2xl dark:border-slate-800 dark:bg-[#0F172A]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('electrician-directory');
            }}
            className="text-xs font-medium text-[#1E3A8A] hover:underline dark:text-blue-400 cursor-pointer"
          >
            {t('electricianFinder.openFullDirectory')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
