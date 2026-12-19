import { useCallback, useEffect, useState } from 'react';
import {
  CURRENCY_CHANGE_EVENT,
  detectDefaultCurrency,
  persistCurrencyPreference,
  type CurrencyCode,
} from '../config/pricingConfig.ts';

export function useCurrencyPreference(): [CurrencyCode, (next: CurrencyCode) => void] {
  const [currency, setCurrencyState] = useState<CurrencyCode>(detectDefaultCurrency);

  useEffect(() => {
    const onCurrencyUpdated = (event: Event) => {
      const next = (event as CustomEvent<CurrencyCode>).detail;
      if (next === 'INR' || next === 'USD') {
        setCurrencyState(next);
      }
    };
    window.addEventListener(CURRENCY_CHANGE_EVENT, onCurrencyUpdated);
    return () => window.removeEventListener(CURRENCY_CHANGE_EVENT, onCurrencyUpdated);
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    persistCurrencyPreference(next);
  }, []);

  return [currency, setCurrency];
}
