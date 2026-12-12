/**
 * Configuration module for PCOSDetect.
 * Reads backend API URL dynamically from EXPO_PUBLIC_API_URL.
 * No hardcoded backend URLs anywhere in the app.
 */

import { Platform } from 'react-native';

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';

/**
 * Cleaned API Base URL with trailing slashes stripped.
 */
export const API_BASE_URL = rawApiUrl.trim().replace(/\/+$/, '');

/**
 * Returns the configured backend API Base URL.
 * When running in a local browser on localhost/127.0.0.1, routes to localhost:5001
 * so local Wi-Fi DHCP IP changes do not break browser requests.
 */
export function getApiBaseUrl(): string {
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return 'http://localhost:5001';
  }
  return API_BASE_URL;
}

/**
 * Checks whether an API URL has been configured.
 */
export function isApiConfigured(): boolean {
  return API_BASE_URL.length > 0;
}
