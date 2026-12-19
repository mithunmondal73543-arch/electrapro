import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Box,
  Calculator,
  Cpu,
  CreditCard,
  Factory,
  FileBarChart2,
  Home,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { ExperienceMode, ModuleRouteId, SidebarGroup } from '../types/index.ts';

export interface ModuleRegistryEntry {
  id: ModuleRouteId;
  label: string;
  shortLabel: string;
  description: string;
  group: SidebarGroup;
  modes: ExperienceMode[];
  icon: LucideIcon;
  phaseLabel: string;
  isImplemented: boolean;
  plannedCapabilities: string[];
  firestoreCollections: string[];
}

export const SIDEBAR_GROUP_LABELS: Record<SidebarGroup, string> = {
  home: 'Home Care',
  operations: 'Operations',
  engineering: 'Engineering Tools',
  network: 'Field & Commercial',
  system: 'Administration',
};

export const APP_MODULES: ModuleRegistryEntry[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    description: 'Facility equipment metrics, maintenance schedules, and activity overview.',
    group: 'operations',
    modes: ['home', 'professional'],
    icon: LayoutDashboard,
    phaseLabel: 'Active Module',
    isImplemented: true,
    plannedCapabilities: [
      'Real-time equipment inventory counters',
      'Pending and completed maintenance tracking',
      'Monthly inspection and report analytics',
      'Quick work-order and diagnostic shortcuts',
    ],
    firestoreCollections: ['equipment', 'maintenance_tasks', 'ai_reports'],
  },
  {
    id: 'home-assistant',
    label: 'Home Electrical Assistant',
    shortLabel: 'Assistant',
    description: 'Friendly homeowner guidance, safety triage, and planned AI chat/voice structure.',
    group: 'home',
    modes: ['home', 'professional'],
    icon: MessageSquare,
    phaseLabel: 'Active Module',
    isImplemented: true,
    plannedCapabilities: [
      'Simple everyday problem chat without engineering jargon',
      'Voice input and spoken electrical safety guidance',
      'Problem photo upload for visible indicator inspection',
      'Multilingual support matching your selected language',
    ],
    firestoreCollections: ['service_requests', 'ai_reports'],
  },
  {
    id: 'ai-reports',
    label: 'AI Maintenance Reports',
    shortLabel: 'AI Reports',
    description: 'Server-side Gemini diagnostic summaries, anomaly reviews, and inspection PDFs.',
    group: 'operations',
    modes: ['professional'],
    icon: FileBarChart2,
    phaseLabel: 'Active Module',
    isImplemented: true,
    plannedCapabilities: [
      'Structured fault and thermal anomaly synthesis via server-side Gemini API',
      'NEC / NFPA 70B compliance checklist drafting',
      'Versioned report archive per switchgear and transformer asset',
      'Exportable maintenance audit packages',
    ],
    firestoreCollections: ['ai_reports', 'equipment', 'facilities'],
  },
  {
    id: 'equipment',
    label: 'Equipment Management',
    shortLabel: 'Equipment',
    description: 'Registry of switchgear, transformers, panels, breakers, and UPS assets.',
    group: 'operations',
    modes: ['professional'],
    icon: Cpu,
    phaseLabel: 'Planned Preview Shell',
    isImplemented: false,
    plannedCapabilities: [
      'Asset hierarchy by site, building, and electrical room',
      'Nameplate ratings, voltage class, and arc-flash boundary records',
      'Preventive maintenance intervals and service history',
      'Lockout/tagout status tracking',
    ],
    firestoreCollections: ['equipment', 'facilities', 'maintenance_tasks'],
  },
  {
    id: 'visualization-3d',
    label: '3D Electrical Visualization',
    shortLabel: '3D Visualization',
    description: 'Interactive 3D electrical room twins, busbar routing, and clearance inspection.',
    group: 'engineering',
    modes: ['professional'],
    icon: Box,
    phaseLabel: 'Dedicated Shell · Phase 3 Engine',
    isImplemented: false,
    plannedCapabilities: [
      'Interactive Three.js / WebGL electrical room navigation',
      'Live circuit isolation and upstream/downstream trace highlighting',
      'Equipment click-to-inspect thermal and load telemetry overlays',
      'Arc-flash boundary and NEC working-clearance spatial checks',
    ],
    firestoreCollections: ['facilities', 'equipment'],
  },
  {
    id: 'calculators',
    label: 'Electrical Calculators',
    shortLabel: 'Calculators',
    description: 'Voltage drop, conductor ampacity, conduit fill, and load calculation tools.',
    group: 'engineering',
    modes: ['professional'],
    icon: Calculator,
    phaseLabel: 'Planned Preview Shell',
    isImplemented: false,
    plannedCapabilities: [
      'Single-phase and three-phase voltage drop calculator',
      'Copper and aluminum conductor ampacity sizing',
      'Conduit fill and panelboard demand load calculations',
      'Save calculation snapshots to facility equipment records',
    ],
    firestoreCollections: ['equipment', 'facilities'],
  },
  {
    id: 'industrial-maintenance',
    label: 'Industrial Maintenance',
    shortLabel: 'Industrial',
    description: 'Substation PM workflows, infrared thermography cycles, and shutdown planning.',
    group: 'engineering',
    modes: ['professional'],
    icon: Factory,
    phaseLabel: 'Planned Preview Shell',
    isImplemented: false,
    plannedCapabilities: [
      'Multi-site preventive maintenance calendar and shutdown windows',
      'Medium-voltage switchgear and transformer testing schedules',
      'Infrared thermography and ultrasonic inspection workflows',
      'Compliance audit trails for manufacturing facilities',
    ],
    firestoreCollections: ['facilities', 'maintenance_tasks', 'audit_logs'],
  },
  {
    id: 'homeowner-services',
    label: 'Homeowner Services',
    shortLabel: 'Homeowner',
    description: 'Residential panel upgrades, EV charger readiness, and inspection requests.',
    group: 'network',
    modes: ['home', 'professional'],
    icon: Home,
    phaseLabel: 'Planned Preview Shell',
    isImplemented: false,
    plannedCapabilities: [
      'Residential electrical panel capacity intake forms',
      'EV charger and backup generator service scoping',
      'Home inspection request tracking and appointment scheduling',
      'Clear homeowner maintenance checklists',
    ],
    firestoreCollections: ['service_requests', 'electricians'],
  },
  {
    id: 'electrician-directory',
    label: 'Electrician Directory',
    shortLabel: 'Electricians',
    description: 'Verified commercial, industrial, and residential licensed electrical contractors.',
    group: 'network',
    modes: ['home', 'professional'],
    icon: Users,
    phaseLabel: 'Active Module',
    isImplemented: true,
    plannedCapabilities: [
      'Automatic 10 km nearby search via browser location or PIN code',
      'Direct Call Now and WhatsApp contact actions',
      'Electrician registration, Google login, and availability status',
      'Genuine customer ratings and admin profile verification',
    ],
    firestoreCollections: ['electricians', 'service_requests'],
  },
  {
    id: 'subscription-plans',
    label: 'Subscription Plans',
    shortLabel: 'Subscriptions',
    description: 'Organization tier comparison, seat allocations, and billing management.',
    group: 'system',
    modes: ['home', 'professional'],
    icon: CreditCard,
    phaseLabel: 'Active Module',
    isImplemented: true,
    plannedCapabilities: [
      'Starter, Professional Industrial, and Enterprise multi-site tiers',
      'AI report quota and 3D workspace seat management',
      'Invoice history and organization billing contacts',
      'Role-based seat assignment controls',
    ],
    firestoreCollections: ['subscriptions', 'organizations'],
  },
  {
    id: 'settings',
    label: 'Settings',
    shortLabel: 'Settings',
    description: 'Workspace preferences, Firebase connection status, and notification rules.',
    group: 'system',
    modes: ['home', 'professional'],
    icon: Settings,
    phaseLabel: 'Active Module',
    isImplemented: true,
    plannedCapabilities: [
      'Organization profile and engineering unit preferences (NEC / IEC)',
      'Firebase Authentication and Firestore readiness diagnostics',
      'Maintenance reminder thresholds and alert routing',
      'API health verification',
    ],
    firestoreCollections: ['organizations'],
  },
  {
    id: 'admin-dashboard',
    label: 'Admin Dashboard',
    shortLabel: 'Admin',
    description: 'Platform governance, organization oversight, role policies, and audit logs.',
    group: 'system',
    modes: ['professional'],
    icon: ShieldCheck,
    phaseLabel: 'Planned Preview Shell',
    isImplemented: false,
    plannedCapabilities: [
      'Organization-wide user role and access control (RBAC)',
      'Firestore security rule and audit log inspection',
      'Contractor directory approval queue',
      'Platform usage and report generation oversight',
    ],
    firestoreCollections: ['organizations', 'audit_logs', 'subscriptions'],
  },
];

export const ROUTE_TO_TITLE: Record<ModuleRouteId, string> = APP_MODULES.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  { landing: 'ElectraPro' } as Record<ModuleRouteId, string>
);

export const SYSTEM_INDICATOR_ICON = Activity;
