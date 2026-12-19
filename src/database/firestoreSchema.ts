import firebaseConfig from '../../firebase-applet-config.json';

export interface FirebaseClientConfigStatus {
  isConfigured: boolean;
  missingKeys: string[];
  projectId: string | null;
}

export const FIRESTORE_COLLECTIONS = {
  organizations: 'organizations',
  facilities: 'facilities',
  equipment: 'equipment',
  maintenanceTasks: 'maintenance_tasks',
  aiReports: 'ai_reports',
  electricians: 'electricians',
  serviceRequests: 'service_requests',
  subscriptions: 'subscriptions',
  auditLogs: 'audit_logs',
} as const;

export function getFirebaseConfigStatus(): FirebaseClientConfigStatus {
  const missingKeys: string[] = [];
  if (!firebaseConfig.apiKey) missingKeys.push('apiKey');
  if (!firebaseConfig.authDomain) missingKeys.push('authDomain');
  if (!firebaseConfig.projectId) missingKeys.push('projectId');
  if (!firebaseConfig.appId) missingKeys.push('appId');
  if (!firebaseConfig.firestoreDatabaseId) missingKeys.push('firestoreDatabaseId');

  return {
    isConfigured: missingKeys.length === 0,
    missingKeys,
    projectId: firebaseConfig.projectId || null,
  };
}

export interface EquipmentRepository {
  listByFacility(facilityId: string): Promise<never[]>;
  getById(equipmentId: string): Promise<null>;
}

/**
 * Phase 2 stub repository. Real Firestore queries will replace this
 * once Firebase Authentication and Firestore are provisioned.
 */
export const phase2EquipmentRepository: EquipmentRepository = {
  async listByFacility() {
    return [];
  },
  async getById() {
    return null;
  },
};
