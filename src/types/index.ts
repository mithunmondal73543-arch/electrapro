export type ExperienceMode = 'home' | 'professional';

export type ModuleRouteId =
  | 'landing'
  | 'dashboard'
  | 'home-assistant'
  | 'ai-reports'
  | 'equipment'
  | 'visualization-3d'
  | 'calculators'
  | 'homeowner-services'
  | 'electrician-directory'
  | 'industrial-maintenance'
  | 'subscription-plans'
  | 'settings'
  | 'admin-dashboard';

export type SidebarGroup = 'home' | 'operations' | 'engineering' | 'network' | 'system';

export interface NavModuleItem {
  id: ModuleRouteId;
  label: string;
  shortLabel: string;
  description: string;
  group: SidebarGroup;
  phase: 'foundation' | 'upcoming';
}

export type EquipmentStatus = 'operational' | 'maintenance_due' | 'offline' | 'inspection_scheduled';

export interface EquipmentStatusSummary {
  status: EquipmentStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface MaintenanceActivityItem {
  id: string;
  assetCode: string;
  assetName: string;
  action: string;
  assignee: string;
  timestamp: string;
  category: 'inspection' | 'repair' | 'report' | 'calibration';
}

export interface MonthlyMaintenanceMetric {
  month: string;
  completed: number;
  pending: number;
  reportsGenerated: number;
}

export interface DashboardKPIs {
  totalEquipment: number | null;
  pendingMaintenance: number | null;
  completedMaintenance: number | null;
  generatedReports: number | null;
}

export interface DashboardOverviewResponse {
  dataSource: 'awaiting_firestore' | 'sample_preview';
  databaseConnected: boolean;
  lastCheckedAt: string;
  kpis: DashboardKPIs;
  equipmentStatus: EquipmentStatusSummary[];
  recentActivities: MaintenanceActivityItem[];
  monthlyAnalytics: MonthlyMaintenanceMetric[];
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
}

export interface AuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
  photoURL: string | null;
}

export interface AuthState {
  status: 'loading' | 'unconfigured' | 'signed_out' | 'signed_in';
  isConfigured: boolean;
  user: AuthUser | null;
  providerName: string;
  phaseNotice: string;
}

export type ElectricianAvailability = 'available' | 'busy' | 'offline';
export type ElectricianVerificationStatus = 'unverified' | 'pending_review' | 'verified';

export interface ElectricianProfile {
  id: string;
  ownerUid: string;
  displayName: string;
  businessName: string;
  phone: string;
  whatsappNumber: string;
  photoUrl: string;
  serviceArea: string;
  city: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  skills: string[];
  availabilityStatus: ElectricianAvailability;
  verificationStatus: ElectricianVerificationStatus;
  licenseNumber: string;
  bio: string;
  ratingSum: number;
  reviewCount: number;
  averageRating: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ElectricianReview {
  id: string;
  electricianId: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string | null;
}

export interface ElectricianRegistrationInput {
  displayName: string;
  businessName: string;
  phone: string;
  whatsappNumber: string;
  photoUrl: string;
  serviceArea: string;
  city: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  skills: string[];
  availabilityStatus: ElectricianAvailability;
  licenseNumber: string;
  bio: string;
}

