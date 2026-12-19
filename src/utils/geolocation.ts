export interface GeoCoordinates {
  latitude: number;
  longitude: number;
  label: string;
  source: 'gps' | 'manual' | 'coordinates';
}

export type GeolocationErrorCode =
  | 'unsupported'
  | 'permission_denied'
  | 'position_unavailable'
  | 'timeout';

export class BrowserGeolocationError extends Error {
  readonly code: GeolocationErrorCode;

  constructor(code: GeolocationErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

export function formatDistanceKm(km: number, intlLocale: string): string {
  try {
    const formatted = new Intl.NumberFormat(intlLocale, {
      minimumFractionDigits: km < 10 ? 1 : 0,
      maximumFractionDigits: 1,
    }).format(km);
    return `${formatted} km`;
  } catch {
    return `${km.toFixed(1)} km`;
  }
}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

/**
 * One-shot browser geolocation lookup. Never runs silently without user trigger
 * and never uses continuous watchPosition tracking.
 */
export function requestSingleBrowserLocation(label = 'Current Location'): Promise<GeoCoordinates> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(
        new BrowserGeolocationError(
          'unsupported',
          'Browser geolocation is not supported on this device.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          label,
          source: 'gps',
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new BrowserGeolocationError(
              'permission_denied',
              'Location permission was denied.'
            )
          );
        } else if (err.code === err.TIMEOUT) {
          reject(new BrowserGeolocationError('timeout', 'Location request timed out.'));
        } else {
          reject(
            new BrowserGeolocationError(
              'position_unavailable',
              'Current location could not be determined.'
            )
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  });
}

export async function geocodeManualLocation(
  query: string,
  signal?: AbortSignal
): Promise<GeoCoordinates> {
  const response = await fetch(`/api/location/geocode?q=${encodeURIComponent(query.trim())}`, {
    headers: { Accept: 'application/json' },
    signal,
  });

  const data = (await response.json().catch(() => ({}))) as {
    latitude?: number;
    longitude?: number;
    label?: string;
    source?: string;
    error?: string;
  };

  if (!response.ok || typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
    throw new Error(data.error || 'Unable to locate the entered area or PIN code.');
  }

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    label: data.label || query.trim(),
    source: data.source === 'coordinates' ? 'coordinates' : 'manual',
  };
}

export function sanitizeDialableDigits(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function buildCallHref(phone: string): string | null {
  const clean = sanitizeDialableDigits(phone);
  return clean ? `tel:${clean}` : null;
}

export function buildWhatsAppHref(whatsappNumber: string, text?: string): string | null {
  const digits = whatsappNumber.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  const base = `https://wa.me/${digits}`;
  if (text && text.trim()) {
    return `${base}?text=${encodeURIComponent(text.trim())}`;
  }
  return base;
}
