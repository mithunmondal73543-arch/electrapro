import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  ElectricianAvailability,
  ElectricianProfile,
  ElectricianVerificationStatus,
  ModuleRouteId,
} from '../types/index.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import {
  adminSetVerificationStatus,
  getElectricianProfileByUid,
  listRegisteredElectricians,
  updateMyAvailability,
  upsertMyElectricianProfile,
} from '../services/electricianService.ts';
import {
  BrowserGeolocationError,
  calculateDistanceKm,
  geocodeManualLocation,
  requestSingleBrowserLocation,
  type GeoCoordinates,
} from '../utils/geolocation.ts';
import { ElectricianCard } from '../components/ElectricianCard.tsx';
import { cn } from '../utils/formatters.ts';

interface ElectricianDirectoryPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

type DirectoryTab = 'find' | 'register' | 'admin';
type RadiusOption = 10 | 25 | 50 | 'all';
type SortOption = 'distance' | 'rating';

const SKILL_OPTIONS = [
  'Home Wiring & Faults',
  'MCB & Distribution Board',
  'Fans & Lighting',
  'Sockets & Switches',
  'Inverter & UPS',
  'AC & Heavy Appliances',
  'Earthing & Surge Protection',
  'EV Charger Setup',
  '3-Phase & Commercial',
] as const;

export function ElectricianDirectoryPage({ onNavigate }: ElectricianDirectoryPageProps) {
  const { t } = useTranslation();
  const { user, isAdmin, authError, signInWithGoogle, signOutUser } = useAuth();

  const [activeTab, setActiveTab] = useState<DirectoryTab>('find');

  // Directory Search & Filter State
  const [location, setLocation] = useState<GeoCoordinates | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [manualQuery, setManualQuery] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [radiusKm, setRadiusKm] = useState<RadiusOption>(10);
  const [sortBy, setSortBy] = useState<SortOption>('distance');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [keywordFilter, setKeywordFilter] = useState('');

  const [electricians, setElectricians] = useState<ElectricianProfile[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Electrician Registration & Profile Form State
  const [loadingMyProfile, setLoadingMyProfile] = useState(false);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);
  const [myVerificationStatus, setMyVerificationStatus] =
    useState<ElectricianVerificationStatus>('pending_review');

  const [displayName, setDisplayName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [serviceArea, setServiceArea] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Home Wiring & Faults']);
  const [availabilityStatus, setAvailabilityStatus] =
    useState<ElectricianAvailability>('available');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [bio, setBio] = useState('');

  const [formLocating, setFormLocating] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const fetchDirectory = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const rows = await listRegisteredElectricians(60);
      setElectricians(rows);
    } catch (err) {
      setListError(err instanceof Error ? err.message : t('electricianFinder.loadError'));
    } finally {
      setLoadingList(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchDirectory();
  }, [fetchDirectory]);

  useEffect(() => {
    if (!user) {
      setHasExistingProfile(false);
      return;
    }

    let cancelled = false;
    setLoadingMyProfile(true);
    void getElectricianProfileByUid(user.uid)
      .then((profile) => {
        if (cancelled) return;
        if (profile) {
          setHasExistingProfile(true);
          setMyVerificationStatus(profile.verificationStatus);
          setDisplayName(profile.displayName);
          setBusinessName(profile.businessName);
          setPhone(profile.phone);
          setWhatsappNumber(profile.whatsappNumber);
          setPhotoUrl(profile.photoUrl);
          setServiceArea(profile.serviceArea);
          setCity(profile.city);
          setPinCode(profile.pinCode);
          setLatInput(String(profile.latitude));
          setLngInput(String(profile.longitude));
          setSelectedSkills(
            profile.skills.length > 0 ? profile.skills : ['Home Wiring & Faults']
          );
          setAvailabilityStatus(profile.availabilityStatus);
          setLicenseNumber(profile.licenseNumber);
          setBio(profile.bio);
        } else {
          setHasExistingProfile(false);
          setDisplayName(user.displayName || '');
          setPhotoUrl(user.photoURL || '');
        }
      })
      .catch(() => {
        // Ignore silent fetch error on initial form prefill
      })
      .finally(() => {
        if (!cancelled) setLoadingMyProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleRequestGps = async () => {
    setLocationError(null);
    setLocatingGps(true);
    try {
      const coords = await requestSingleBrowserLocation(t('electricianFinder.currentLocationLabel'));
      setLocation(coords);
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
    } catch (err) {
      setLocationError(
        err instanceof Error ? err.message : t('electricianFinder.errors.geocodeFailed')
      );
    } finally {
      setGeocoding(false);
    }
  };

  const handleFillFormWithGps = async () => {
    setFormError(null);
    setFormLocating(true);
    try {
      const coords = await requestSingleBrowserLocation();
      setLatInput(String(coords.latitude));
      setLngInput(String(coords.longitude));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('electricianFinder.errors.gpsUnavailable')
      );
    } finally {
      setFormLocating(false);
    }
  };

  const handleLookupFormCoords = async () => {
    const queryParts = [serviceArea.trim(), city.trim(), pinCode.trim()].filter(Boolean);
    if (queryParts.length === 0) {
      setFormError(t('electricianFinder.registration.enterAreaFirst'));
      return;
    }
    setFormError(null);
    setFormLocating(true);
    try {
      const coords = await geocodeManualLocation(queryParts.join(', '));
      setLatInput(String(coords.latitude));
      setLngInput(String(coords.longitude));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('electricianFinder.errors.geocodeFailed')
      );
    } finally {
      setFormLocating(false);
    }
  };

  const handleToggleSkill = (skill: string) => {
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) {
        return prev.length > 1 ? prev.filter((s) => s !== skill) : prev;
      }
      if (prev.length >= 12) return prev;
      return [...prev, skill];
    });
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const parsedLat = Number(latInput);
    const parsedLng = Number(lngInput);
    if (!latInput.trim() || !lngInput.trim() || !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setFormError(t('electricianFinder.registration.coordsRequired'));
      return;
    }

    setSavingProfile(true);
    try {
      const saved = await upsertMyElectricianProfile({
        displayName,
        businessName,
        phone,
        whatsappNumber,
        photoUrl,
        serviceArea,
        city,
        pinCode,
        latitude: parsedLat,
        longitude: parsedLng,
        skills: selectedSkills,
        availabilityStatus,
        licenseNumber,
        bio,
      });
      setHasExistingProfile(true);
      setMyVerificationStatus(saved.verificationStatus);
      setFormSuccess(t('electricianFinder.registration.savedSuccess'));
      await fetchDirectory();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('electricianFinder.registration.saveError')
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuickAvailability = async (nextStatus: ElectricianAvailability) => {
    setAvailabilityStatus(nextStatus);
    if (!hasExistingProfile) return;
    setFormError(null);
    setFormSuccess(null);
    try {
      await updateMyAvailability(nextStatus);
      setFormSuccess(t('electricianFinder.registration.availabilityUpdated'));
      await fetchDirectory();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('electricianFinder.registration.saveError')
      );
    }
  };

  const handleAdminVerifyChange = async (
    electricianId: string,
    status: ElectricianVerificationStatus
  ) => {
    await adminSetVerificationStatus(electricianId, status);
    await fetchDirectory();
  };

  const filteredResults = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    const mapped = electricians
      .filter((item) => {
        if (verifiedOnly && item.verificationStatus !== 'verified') return false;
        if (!q) return true;
        return (
          item.displayName.toLowerCase().includes(q) ||
          item.businessName.toLowerCase().includes(q) ||
          item.serviceArea.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.pinCode.toLowerCase().includes(q) ||
          item.skills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .map((item) => ({
        item,
        distanceKm: location
          ? calculateDistanceKm(location.latitude, location.longitude, item.latitude, item.longitude)
          : null,
      }));

    const withinRadius =
      location && radiusKm !== 'all'
        ? mapped.filter((entry) => entry.distanceKm !== null && entry.distanceKm <= radiusKm)
        : mapped;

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
      return 0;
    });

    return withinRadius;
  }, [electricians, keywordFilter, location, radiusKm, sortBy, verifiedOnly]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('electricianFinder.directoryTitle')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t('electricianFinder.directorySubtitle')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('home-assistant')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          {t('electricianFinder.backToAssistant')}
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('find')}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
            activeTab === 'find'
              ? 'bg-[#0F172A] text-white dark:bg-blue-600'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          )}
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          {t('electricianFinder.tabs.find')}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
            activeTab === 'register'
              ? 'bg-[#0F172A] text-white dark:bg-blue-600'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          )}
        >
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          {hasExistingProfile
            ? t('electricianFinder.tabs.manageProfile')
            : t('electricianFinder.tabs.register')}
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
              activeTab === 'admin'
                ? 'bg-[#0F172A] text-white dark:bg-blue-600'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t('electricianFinder.tabs.adminVerify')}
          </button>
        )}
      </div>

      {/* TAB 1: FIND NEARBY ELECTRICIANS */}
      {activeTab === 'find' && (
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F172A] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <MapPin className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                <span>
                  {location
                    ? t('electricianFinder.activeLocation', { label: location.label })
                    : t('electricianFinder.locationStepTitle')}
                </span>
              </div>
              {location && (
                <button
                  type="button"
                  onClick={() => setLocation(null)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  {t('electricianFinder.clearLocation')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <button
                  type="button"
                  disabled={locatingGps}
                  onClick={() => void handleRequestGps()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {locatingGps ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LocateFixed className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{t('electricianFinder.useCurrentLocation')}</span>
                </button>
              </div>

              <form
                onSubmit={(e) => void handleManualSearch(e)}
                className="flex items-center gap-2 lg:col-span-5"
              >
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder={t('electricianFinder.manualPlaceholder')}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={geocoding || !manualQuery.trim()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {geocoding ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{t('electricianFinder.searchLocationBtn')}</span>
                </button>
              </form>

              <div className="lg:col-span-3">
                <input
                  type="search"
                  value={keywordFilter}
                  onChange={(e) => setKeywordFilter(e.target.value)}
                  placeholder={t('electricianFinder.filterSkillsPlaceholder')}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            {locationError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{locationError}</span>
              </div>
            )}

            {/* Radius, Sort & Verified Filter */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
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
                      'rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap',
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

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1E3A8A]"
                  />
                  <span>{t('electricianFinder.verifiedOnlyFilter')}</span>
                </label>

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
            </div>
          </section>

          {loadingList ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500 dark:text-slate-400">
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
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0F172A] space-y-3">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {electricians.length === 0
                  ? t('electricianFinder.emptyNoDbTitle')
                  : t('electricianFinder.emptyRadiusTitle', {
                      km: radiusKm === 'all' ? '' : radiusKm,
                    })}
              </h2>
              <p className="mx-auto max-w-lg text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {electricians.length === 0
                  ? t('electricianFinder.emptyNoDbDesc')
                  : t('electricianFinder.emptyRadiusDesc')}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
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
                  onClick={() => setActiveTab('register')}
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
      )}

      {/* TAB 2: ELECTRICIAN REGISTRATION & LOGIN */}
      {activeTab === 'register' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A] space-y-5">
          {!user ? (
            <div className="mx-auto max-w-md py-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-[#1E3A8A] dark:bg-slate-800 dark:text-blue-400">
                <LogIn className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {t('electricianFinder.registration.loginTitle')}
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t('electricianFinder.registration.loginDesc')}
              </p>
              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
                >
                  {authError}
                </div>
              )}
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{t('electricianFinder.signInGoogleBtn')}</span>
              </button>
            </div>
          ) : loadingMyProfile ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{t('common.loading')}</span>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {hasExistingProfile
                      ? t('electricianFinder.registration.manageTitle')
                      : t('electricianFinder.registration.createTitle')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {user.email || user.displayName} ·{' '}
                    {myVerificationStatus === 'verified'
                      ? t('electricianFinder.verification.verified')
                      : myVerificationStatus === 'pending_review'
                        ? t('electricianFinder.verification.pending')
                        : t('electricianFinder.verification.unverified')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('electricianFinder.signOutBtn')}</span>
                </button>
              </div>

              {hasExistingProfile && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t('electricianFinder.registration.quickAvailability')}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['available', 'busy', 'offline'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => void handleQuickAvailability(status)}
                        className={cn(
                          'rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer',
                          availabilityStatus === status
                            ? 'bg-[#0F172A] text-white dark:bg-blue-600'
                            : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        )}
                      >
                        {t(`electricianFinder.availability.${status}`)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.fullNameLabel')} *
                    </label>
                    <input
                      required
                      maxLength={80}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.businessNameLabel')}
                    </label>
                    <input
                      maxLength={100}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.phoneLabel')} *
                    </label>
                    <input
                      required
                      type="tel"
                      maxLength={24}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.whatsappLabel')}
                    </label>
                    <input
                      type="tel"
                      maxLength={24}
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.serviceAreaLabel')} *
                    </label>
                    <input
                      required
                      maxLength={120}
                      value={serviceArea}
                      onChange={(e) => setServiceArea(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t('electricianFinder.registration.cityLabel')} *
                      </label>
                      <input
                        required
                        maxLength={80}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t('electricianFinder.registration.pinCodeLabel')}
                      </label>
                      <input
                        maxLength={16}
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Coordinates Capture */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {t('electricianFinder.registration.coordsLabel')} *
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={formLocating}
                        onClick={() => void handleFillFormWithGps()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('electricianFinder.useCurrentLocation')}
                      </button>
                      <button
                        type="button"
                        disabled={formLocating}
                        onClick={() => void handleLookupFormCoords()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <Search className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('electricianFinder.registration.lookupFromArea')}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      type="number"
                      step="any"
                      value={latInput}
                      onChange={(e) => setLatInput(e.target.value)}
                      placeholder="Latitude (e.g. 22.5726)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <input
                      required
                      type="number"
                      step="any"
                      value={lngInput}
                      onChange={(e) => setLngInput(e.target.value)}
                      placeholder="Longitude (e.g. 88.3639)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Skills Selection */}
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    {t('electricianFinder.skillsLabel')} *
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SKILL_OPTIONS.map((skill) => {
                      const active = selectedSkills.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => handleToggleSkill(skill)}
                          className={cn(
                            'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                            active
                              ? 'bg-[#0F172A] text-white dark:bg-blue-600'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          )}
                        >
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.licenseLabel')}
                    </label>
                    <input
                      maxLength={64}
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t('electricianFinder.registration.photoUrlLabel')}
                    </label>
                    <input
                      type="url"
                      maxLength={500}
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('electricianFinder.registration.bioLabel')}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('electricianFinder.registration.verificationHonestyNote')}
                </p>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
                  >
                    {formError}
                  </div>
                )}

                {formSuccess && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{formSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>
                    {hasExistingProfile
                      ? t('electricianFinder.registration.updateBtn')
                      : t('electricianFinder.registration.submitBtn')}
                  </span>
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* TAB 3: ADMIN VERIFICATION QUEUE */}
      {activeTab === 'admin' && isAdmin && (
        <section className="space-y-3">
          {electricians.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
              {t('electricianFinder.emptyNoDbTitle')}
            </div>
          ) : (
            electricians.map((item) => (
              <ElectricianCard
                key={item.id}
                electrician={item}
                isAdminView
                onAdminVerifyChange={handleAdminVerifyChange}
                onReviewSubmitted={fetchDirectory}
              />
            ))
          )}
        </section>
      )}
    </div>
  );
}
