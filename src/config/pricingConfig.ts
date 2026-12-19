export type CurrencyCode = 'INR' | 'USD';

export type BillingCycle = 'monthly' | 'yearly';

export type PlanTierId = 'free' | 'starter' | 'professional' | 'business';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  regionLabel: string;
  locale: string;
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR (₹)',
    regionLabel: 'India',
    locale: 'en-IN',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD ($)',
    regionLabel: 'International',
    locale: 'en-US',
  },
};

export interface PlanEntitlementLimits {
  aiReportsPerMonth: number;
  maxTeamMembers: number;
  maxEquipmentRecords: number | null; // null = unlimited within org scope
  pdfExportTier: 'basic' | 'standard' | 'advanced';
  reportHistoryEnabled: boolean;
  visualization3dTier: 'none' | 'basic' | 'interactive';
  maintenanceSchedulingEnabled: boolean;
  industrialDashboardEnabled: boolean;
  workOrdersEnabled: boolean;
}

export interface LocalizedPlanPrice {
  monthly: number;
  yearlyMonthlyEquivalent: number;
  yearlyTotal: number;
}

export interface PricingPlanConfig {
  id: PlanTierId;
  name: string;
  audience: string;
  summary: string;
  highlighted: boolean;
  ctaLabel: string;
  prices: Record<CurrencyCode, LocalizedPlanPrice>;
  limits: PlanEntitlementLimits;
  features: string[];
}

export const PRICING_PLANS: PricingPlanConfig[] = [
  {
    id: 'free',
    name: 'Free',
    audience: 'For Evaluation & Solo Technicians',
    summary: 'Essential electrical calculators and limited trial diagnostics for individual users.',
    highlighted: false,
    ctaLabel: 'Select Free Plan',
    prices: {
      INR: { monthly: 0, yearlyMonthlyEquivalent: 0, yearlyTotal: 0 },
      USD: { monthly: 0, yearlyMonthlyEquivalent: 0, yearlyTotal: 0 },
    },
    limits: {
      aiReportsPerMonth: 5,
      maxTeamMembers: 1,
      maxEquipmentRecords: 15,
      pdfExportTier: 'basic',
      reportHistoryEnabled: false,
      visualization3dTier: 'none',
      maintenanceSchedulingEnabled: false,
      industrialDashboardEnabled: false,
      workOrdersEnabled: false,
    },
    features: [
      '5 AI reports per month',
      'Basic PDF export',
      'Basic electrical calculators',
      'Limited equipment records',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'For Independent Electricians',
    summary: 'Expanded monthly AI diagnostics, persistent report archive, and basic 3D layouts.',
    highlighted: false,
    ctaLabel: 'Upgrade to Starter',
    prices: {
      INR: { monthly: 299, yearlyMonthlyEquivalent: 239, yearlyTotal: 2868 },
      USD: { monthly: 5, yearlyMonthlyEquivalent: 4, yearlyTotal: 48 },
    },
    limits: {
      aiReportsPerMonth: 50,
      maxTeamMembers: 1,
      maxEquipmentRecords: 75,
      pdfExportTier: 'standard',
      reportHistoryEnabled: true,
      visualization3dTier: 'basic',
      maintenanceSchedulingEnabled: false,
      industrialDashboardEnabled: false,
      workOrdersEnabled: false,
    },
    features: [
      '50 AI reports per month',
      'PDF export',
      'Report history',
      'Basic 3D visualization',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    audience: 'For Electrical Engineers & Facility Leads',
    summary: 'Complete equipment lifecycle registry, interactive 3D twin, and maintenance scheduling.',
    highlighted: true,
    ctaLabel: 'Upgrade to Professional',
    prices: {
      INR: { monthly: 799, yearlyMonthlyEquivalent: 639, yearlyTotal: 7668 },
      USD: { monthly: 12, yearlyMonthlyEquivalent: 10, yearlyTotal: 120 },
    },
    limits: {
      aiReportsPerMonth: 200,
      maxTeamMembers: 1,
      maxEquipmentRecords: 500,
      pdfExportTier: 'advanced',
      reportHistoryEnabled: true,
      visualization3dTier: 'interactive',
      maintenanceSchedulingEnabled: true,
      industrialDashboardEnabled: false,
      workOrdersEnabled: false,
    },
    features: [
      '200 AI reports per month',
      'Advanced AI report tools',
      'Equipment management',
      'Interactive 3D visualization',
      'Maintenance scheduling',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    audience: 'For Industrial Teams & Contractors',
    summary: 'Multi-seat operations with industrial dashboard, work orders, and team access control.',
    highlighted: false,
    ctaLabel: 'Upgrade to Business',
    prices: {
      INR: { monthly: 1999, yearlyMonthlyEquivalent: 1599, yearlyTotal: 19188 },
      USD: { monthly: 29, yearlyMonthlyEquivalent: 23, yearlyTotal: 276 },
    },
    limits: {
      aiReportsPerMonth: 500,
      maxTeamMembers: 5,
      maxEquipmentRecords: null,
      pdfExportTier: 'advanced',
      reportHistoryEnabled: true,
      visualization3dTier: 'interactive',
      maintenanceSchedulingEnabled: true,
      industrialDashboardEnabled: true,
      workOrdersEnabled: true,
    },
    features: [
      'Up to 5 team members',
      '500 AI reports per month',
      'Industrial dashboard',
      'Work orders',
      'Team management',
    ],
  },
];

export interface ComparisonRow {
  label: string;
  values: Record<PlanTierId, string>;
}

export const PRICING_COMPARISON_ROWS: ComparisonRow[] = [
  {
    label: 'AI Maintenance Reports / Month',
    values: {
      free: '5 reports',
      starter: '50 reports',
      professional: '200 reports',
      business: '500 reports',
    },
  },
  {
    label: 'Team Members',
    values: {
      free: '1 user',
      starter: '1 user',
      professional: '1 user',
      business: 'Up to 5 members',
    },
  },
  {
    label: 'Equipment Registry Capacity',
    values: {
      free: 'Limited (15 assets)',
      starter: 'Up to 75 assets',
      professional: 'Up to 500 assets',
      business: 'Full facility registry',
    },
  },
  {
    label: 'PDF Export & Report History',
    values: {
      free: 'Basic PDF only',
      starter: 'PDF + Report history',
      professional: 'Advanced AI tools + History',
      business: 'Advanced AI tools + History',
    },
  },
  {
    label: '3D Electrical Visualization',
    values: {
      free: 'Not included',
      starter: 'Basic 3D viewer',
      professional: 'Interactive 3D twin',
      business: 'Interactive 3D twin',
    },
  },
  {
    label: 'Maintenance Scheduling & Work Orders',
    values: {
      free: 'Not included',
      starter: 'Not included',
      professional: 'Maintenance scheduling',
      business: 'Scheduling + Work orders',
    },
  },
  {
    label: 'Industrial Dashboard & Team Management',
    values: {
      free: 'Not included',
      starter: 'Not included',
      professional: 'Not included',
      business: 'Included',
    },
  },
];

export interface PricingFaqItem {
  question: string;
  answer: string;
}

export const PRICING_FAQ_ITEMS: PricingFaqItem[] = [
  {
    question: 'Are paid subscriptions and online payments active right now?',
    answer:
      'No. Payment processing is not active yet in this foundation phase. Plan tiers and usage limits are structured so server-side enforcement and checkout can be enabled cleanly in a later milestone.',
  },
  {
    question: 'How are AI report quotas enforced?',
    answer:
      'Monthly AI report limits (5, 50, 200, or 500 reports) are stored in a central configurable policy and will be validated strictly on the backend API and Firestore security layer before generating Gemini reports.',
  },
  {
    question: 'Can I switch between INR and USD pricing views?',
    answer:
      'Yes. ElectraPro supports localized INR (₹) pricing for India and USD ($) pricing for international teams. Additional regional currencies can be added to the pricing configuration without modifying UI components.',
  },
  {
    question: 'What is included in yearly billing?',
    answer:
      'Yearly billing provides roughly 20% savings compared to monthly rates for Starter, Professional, and Business plans while keeping the exact same monthly AI report allowances.',
  },
];

export function formatPlanCurrencyAmount(amount: number, currency: CurrencyCode): string {
  const config = SUPPORTED_CURRENCIES[currency];
  return new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: config.code,
    maximumFractionDigits: 0,
  }).format(amount);
}

export const CURRENCY_STORAGE_KEY = 'electrapro-currency';
export const CURRENCY_CHANGE_EVENT = 'electrapro-currency-updated';

export function persistCurrencyPreference(currency: CurrencyCode): void {
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<CurrencyCode>(CURRENCY_CHANGE_EVENT, { detail: currency }));
    }
  } catch {
    // Ignore storage errors
  }
}

export function detectDefaultCurrency(): CurrencyCode {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved === 'INR' || saved === 'USD') {
      return saved;
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = navigator.language || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta') || lang.endsWith('-IN')) {
      return 'INR';
    }
  } catch {
    // Fallback to USD
  }
  return 'USD';
}
