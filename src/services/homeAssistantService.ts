import type { SupportedLanguageCode } from '../i18n/languages.ts';

export interface HomeChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  imagePreviewUrl?: string;
  imageName?: string;
  isEmergency?: boolean;
  safetyWarning?: string;
  recommendElectrician?: boolean;
}

export interface HomeAssistantChatPayload {
  languageCode: SupportedLanguageCode;
  messages: Array<{
    role: 'user' | 'assistant';
    text: string;
    hasImage?: boolean;
  }>;
  image?: {
    mimeType: string;
    data: string;
  };
}

export interface HomeAssistantChatResponse {
  reply: string;
  isEmergency: boolean;
  safetyWarning: string;
  recommendElectrician: boolean;
  languageCode: SupportedLanguageCode;
  modelUsed: string;
  respondedAt: string;
}

export async function sendHomeAssistantMessage(
  payload: HomeAssistantChatPayload,
  signal?: AbortSignal
): Promise<HomeAssistantChatResponse> {
  const response = await fetch('/api/home-assistant/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });

  const data = (await response.json().catch(() => ({}))) as Partial<HomeAssistantChatResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return {
    reply: data.reply || '',
    isEmergency: Boolean(data.isEmergency),
    safetyWarning: data.safetyWarning || '',
    recommendElectrician: Boolean(data.recommendElectrician),
    languageCode: data.languageCode || payload.languageCode,
    modelUsed: data.modelUsed || 'gemini-4-hydrogen',
    respondedAt: data.respondedAt || new Date().toISOString(),
  };
}
