import type { ModuleRouteId } from '../types/index.ts';
import { APP_MODULES } from '../components/navigationConfig.ts';
import { ModulePlaceholder } from '../components/ModulePlaceholder.tsx';

interface ModulePageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

function getModule(id: ModuleRouteId) {
  const found = APP_MODULES.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Module ${id} not found in registry`);
  }
  return found;
}

export function EquipmentPage({ onNavigate }: ModulePageProps) {
  return (
    <ModulePlaceholder
      moduleInfo={getModule('equipment')}
      onNavigate={onNavigate}
      relatedModules={[
        { id: 'visualization-3d', label: '3D Electrical Visualization' },
        { id: 'ai-reports', label: 'AI Maintenance Reports' },
      ]}
    />
  );
}

export function CalculatorsPage({ onNavigate }: ModulePageProps) {
  return (
    <ModulePlaceholder
      moduleInfo={getModule('calculators')}
      onNavigate={onNavigate}
      relatedModules={[
        { id: 'equipment', label: 'Equipment Management' },
        { id: 'industrial-maintenance', label: 'Industrial Maintenance' },
      ]}
    />
  );
}

export function HomeownerServicesPage({ onNavigate }: ModulePageProps) {
  return (
    <ModulePlaceholder
      moduleInfo={getModule('homeowner-services')}
      onNavigate={onNavigate}
      relatedModules={[
        { id: 'electrician-directory', label: 'Electrician Directory' },
        { id: 'subscription-plans', label: 'Subscription Plans' },
      ]}
    />
  );
}

export function IndustrialMaintenancePage({ onNavigate }: ModulePageProps) {
  return (
    <ModulePlaceholder
      moduleInfo={getModule('industrial-maintenance')}
      onNavigate={onNavigate}
      relatedModules={[
        { id: 'equipment', label: 'Equipment Management' },
        { id: 'visualization-3d', label: '3D Electrical Visualization' },
      ]}
    />
  );
}

export function AdminDashboardPage({ onNavigate }: ModulePageProps) {
  return (
    <ModulePlaceholder
      moduleInfo={getModule('admin-dashboard')}
      onNavigate={onNavigate}
      relatedModules={[
        { id: 'settings', label: 'Settings' },
        { id: 'subscription-plans', label: 'Subscription Plans' },
      ]}
    />
  );
}
