import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  NAV_DESTINATIONS,
  findDestinationId,
  pathForModule,
  moduleFromLocation,
  getBreadcrumbs,
} from '../../src/navigation/navConfig';
import { LEGACY_ROUTE_MAP } from '../../src/navigation/legacyRouteMap';

const appSource = fs.readFileSync(path.resolve(__dirname, '../../src/App.tsx'), 'utf8');
const appRouteKeys = Array.from(new Set(Array.from(appSource.matchAll(/case '([^']+)':/g), (m) => m[1])));

describe('single navigation config', () => {
  it('has exactly ten destinations with Administration placed at the bottom', () => {
    expect(NAV_DESTINATIONS.map((d) => d.id)).toEqual([
      'home', 'compliance', 'organisation', 'risks_controls', 'evidence', 'audits', 'ai_governance', 'monitoring', 'reports', 'admin',
    ]);
    expect(NAV_DESTINATIONS.find((d) => d.id === 'admin')?.placement).toBe('bottom');
  });

  it('every sidebar link opens a screen that exists in App.tsx', () => {
    for (const d of NAV_DESTINATIONS) {
      expect(appRouteKeys, `destination ${d.id}`).toContain(d.moduleId);
      for (const l of d.links) expect(appRouteKeys, `link ${l.moduleId}`).toContain(l.moduleId);
    }
  });

  it('every legacy route key in App.tsx resolves to a new location (nothing orphaned)', () => {
    expect(appRouteKeys.length).toBeGreaterThanOrEqual(375);
    const unmapped = appRouteKeys.filter((k) => !(k in LEGACY_ROUTE_MAP));
    expect(unmapped).toEqual([]);
    const homeless = appRouteKeys.filter(
      (k) => !['onboarding', 'public'].includes(LEGACY_ROUTE_MAP[k].destination) && findDestinationId(k) === null,
    );
    expect(homeless).toEqual([]);
  });

  it('builds real URLs and still reads old ?module= links', () => {
    expect(pathForModule('risk_register')).toBe('/app/risk_register');
    expect(moduleFromLocation({ pathname: '/app/risk_register', search: '' })).toBe('risk_register');
    expect(moduleFromLocation({ pathname: '/', search: '?module=soa&tab=x' })).toBe('soa');
    expect(moduleFromLocation({ pathname: '/', search: '' })).toBeNull();
  });

  it('gives plain-language breadcrumbs', () => {
    expect(getBreadcrumbs('risk_register')).toEqual(['Risks & Controls', 'Risk list']);
    expect(getBreadcrumbs('soa_matrix')[0]).toBe('My Compliance');
  });
});
