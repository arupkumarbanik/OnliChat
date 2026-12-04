/// <reference types="vite/client" />

/**
 * OmniChat Production & Environment Architecture Configuration
 *
 * Main Website: https://omnichat.example
 * Customer Dashboard: https://dashboard.omnichat.example
 * Production Widget: https://omnichat.example/widget.js
 */

const getMetaEnv = (): Record<string, any> => {
  try {
    return (import.meta as any).env || {};
  } catch {
    return {};
  }
};

export const isProduction = (): boolean => {
  if (typeof window === 'undefined') {
    return process.env.NODE_ENV === 'production';
  }

  const metaEnv = getMetaEnv();

  // Explicit env var
  if (metaEnv.VITE_ENV === 'production' || metaEnv.PROD) {
    // If running on localhost explicitly during local development preview, keep dev behavior unless explicitly forced
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return metaEnv.VITE_FORCE_PROD_URLS === 'true';
    }
    return true;
  }

  // Domain-based detection
  const host = window.location.hostname;
  return host === 'omnichat.example' || host === 'dashboard.omnichat.example' || host.endsWith('.omnichat.example');
};

export const isDashboardSubdomain = (): boolean => {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'dashboard.omnichat.example' || host.startsWith('dashboard.');
};

export const getPublicAppUrl = (): string => {
  const metaEnv = getMetaEnv();
  const envUrl = metaEnv.VITE_PUBLIC_APP_URL || metaEnv.VITE_APP_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '');
  }

  if (isProduction()) {
    return 'https://omnichat.example';
  }

  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  return 'http://localhost:3000';
};

export const getDashboardUrl = (): string => {
  const metaEnv = getMetaEnv();
  const envDashboard = metaEnv.VITE_DASHBOARD_URL;
  if (envDashboard) {
    return envDashboard.replace(/\/$/, '');
  }

  if (isProduction()) {
    return 'https://dashboard.omnichat.example';
  }

  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  return 'http://localhost:3000';
};

export const getWidgetScriptUrl = (): string => {
  const publicBase = getPublicAppUrl();
  return `${publicBase}/widget.js`;
};

/**
 * Standard Production Embed Snippet Generator
 * Guaranteed HTTPS in production, environment-aware, never exposes localhost in prod.
 */
export const getWidgetEmbedSnippet = (siteId: string): string => {
  const scriptUrl = getWidgetScriptUrl();
  const safeId = siteId || 'SITE_ID';
  return `<script
  src="${scriptUrl}"
  data-site-id="${safeId}"
  async>
</script>`;
};
