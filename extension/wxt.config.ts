import { defineConfig } from 'wxt';
import { getBaselineHostPatterns, getOptionalHostPatterns, BACKEND_API_ORIGIN } from './lib/registry/platforms';

export default defineConfig({
  manifest: {
    name: 'Skanda AI Guardian — Endpoint Sensor',
    description: 'Privacy-preserving endpoint DLP sensor for enterprise GenAI governance.',
    version: '1.0.0',
    manifest_version: 3,
    permissions: ['storage', 'alarms'],
    host_permissions: [...getBaselineHostPatterns(), BACKEND_API_ORIGIN],
    optional_host_permissions: getOptionalHostPatterns(),
    options_ui: {
      page: 'options.html',
      open_in_tab: true
    },
    action: {
      default_title: 'Skanda AI Guardian'
    },
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
    }
  }
});
