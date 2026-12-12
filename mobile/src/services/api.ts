import { Platform } from 'react-native';
import { getApiBaseUrl, isApiConfigured } from '@/config/env';

export interface HealthCheckResponse {
  status: string;
  demo_mode: boolean;
}

export interface PredictResponse {
  status: 'success';
  prediction: 'PCOS Detected' | 'No PCOS';
  confidence: number;
  probabilities: {
    pcos: number;
    normal: number;
  };
  heatmap_url: string | null;
  demo_mode: boolean;
  disclaimer: string;
  clinical_data: {
    age: number;
    weight: number;
    symptoms: string;
  };
}

export interface PredictRequestParams {
  imageUri: string;
  fileName?: string;
  mimeType?: string;
  age: number;
  weight: number;
  symptoms: string;
}

const PREDICT_TIMEOUT_MS = 60_000; // 60 seconds (handles model cold start)
const HEALTH_TIMEOUT_MS = 8_000;

/**
 * Checks server health and demo mode state.
 */
export async function checkBackendHealth(): Promise<{
  ok: boolean;
  demo_mode?: boolean;
  error?: string;
}> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return {
      ok: false,
      error: 'EXPO_PUBLIC_API_URL is not set. Please configure .env with your backend URL.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!res.ok) {
      return {
        ok: false,
        error: `Backend returned HTTP ${res.status}: ${res.statusText}`,
      };
    }

    const data = (await res.json()) as HealthCheckResponse;
    return {
      ok: true,
      demo_mode: Boolean(data.demo_mode),
    };
  } catch (err: any) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      return {
        ok: false,
        error: 'Health check timed out. Backend may be offline or unreachable.',
      };
    }
    return {
      ok: false,
      error: err.message || 'Unable to reach backend server.',
    };
  }
}

/**
 * Uploads clinical inputs and ultrasound scan to {API_URL}/predict.
 * Uses fetch + FormData with AbortController 60s timeout.
 */
export async function submitPrediction(
  params: PredictRequestParams,
  externalSignal?: AbortSignal
): Promise<PredictResponse> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      'Backend URL is not configured. Please set EXPO_PUBLIC_API_URL in your .env file.'
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, PREDICT_TIMEOUT_MS);

  // Link external signal if provided
  if (externalSignal) {
    externalSignal.addEventListener('abort', () => controller.abort());
  }

  const formData = new FormData();

  // Deduce image name and MIME type
  const uri = params.imageUri;
  // Android content:// URIs often have no extension, so prefer the picker's MIME type
  const lastSegment = uri.split('/').pop() ?? '';
  const rawExt = lastSegment.includes('.') ? lastSegment.split('.').pop()!.toLowerCase() : '';
  const isPng = params.mimeType ? params.mimeType === 'image/png' : rawExt === 'png';
  const cleanExt = isPng ? 'png' : 'jpg';
  const filename = params.fileName || `ultrasound_${Date.now()}.${cleanExt}`;
  const mimeType = params.mimeType || (cleanExt === 'png' ? 'image/png' : 'image/jpeg');

  // In web browsers (Platform.OS === 'web'), FormData expects a real Blob or File.
  // In React Native (iOS / Android), FormData expects { uri, name, type }.
  if (Platform.OS === 'web') {
    try {
      const imgRes = await fetch(uri);
      const blob = await imgRes.blob();
      const file = new File([blob], filename, { type: mimeType });
      formData.append('image', file);
    } catch {
      formData.append('image', {
        uri: PlatformNormalizeUri(uri),
        name: filename,
        type: mimeType,
      } as any);
    }
  } else {
    formData.append('image', {
      uri: PlatformNormalizeUri(uri),
      name: filename,
      type: mimeType,
    } as any);
  }

  formData.append('age', String(params.age));
  formData.append('weight', String(params.weight));
  formData.append('symptoms', params.symptoms.trim() || 'None');

  try {
    const response = await fetch(`${baseUrl}/predict`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
    });

    clearTimeout(timeoutId);

    const text = await response.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Non-JSON response
    }

    if (!response.ok) {
      if (json && json.error) {
        // Backend specific error message (400, 413, 500)
        throw new Error(json.error);
      }
      if (response.status === 413) {
        throw new Error('Image too large (max 5 MB). Please choose a smaller ultrasound image.');
      }
      throw new Error(`Server returned error ${response.status}: ${response.statusText || text}`);
    }

    if (!json || json.status !== 'success') {
      throw new Error(
        json?.error || 'Invalid or unexpected response structure returned by the AI server.'
      );
    }

    return json as PredictResponse;
  } catch (err: any) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      throw new Error(
        'Request timed out after 60 seconds. The server might be warming up (first request cold start). Please check your connection and tap Retry.'
      );
    }

    // Network error (e.g. Wi-Fi disconnect, wrong IP)
    const msg = String(err.message || '');
    if (
      msg.includes('Network request failed') ||
      msg.includes('Failed to fetch') ||
      msg.includes('NetworkError')
    ) {
      throw new Error(
        `Unable to connect to the backend server at "${baseUrl}". Ensure your phone and laptop are on the same Wi-Fi and the backend is running.`
      );
    }

    throw err;
  }
}

/**
 * Normalizes file URI for both iOS and Android.
 */
function PlatformNormalizeUri(uri: string): string {
  // On Android, file:// is standard; on iOS it works directly.
  return uri;
}
