import type { SupportedLanguageCode } from '../i18n/languages.ts';

export interface GenerateAiReportRequest {
  languageCode: SupportedLanguageCode;
  assetCode: string;
  equipmentName: string;
  specifications: string;
  measurements: string;
  observations: string;
}

export interface GeneratedAiReportResponse {
  languageCode: SupportedLanguageCode;
  languageNativeName: string;
  dir: 'ltr' | 'rtl';
  assetCode: string;
  equipmentName: string;
  specifications: string;
  measurements: string;
  reportTitle: string;
  executiveSummary: string;
  technicalFindings: string;
  recommendations: string[];
  generatedAt: string;
  modelUsed: string;
}

export async function generateMaintenanceReport(
  payload: GenerateAiReportRequest
): Promise<GeneratedAiReportResponse> {
  const response = await fetch('/api/ai-reports/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as GeneratedAiReportResponse & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data;
}
