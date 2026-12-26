import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import AttackSurfaceMap from '../AttackSurfaceMap';
import SbomDependencyGraph from '../SbomDependencyGraph';
import CognitiveComplexityHeatmap from '../CognitiveComplexityHeatmap';
import { calculateSeverityBreakdown } from '../../lib/riskCalculator';
import { detectLanguageFromPath } from '../../lib/langDetector';
import { getSeverityPriority, getSeverityLabel } from '../../lib/severityBadges';
import { isSafeHttpUrl } from '../../lib/urlUtils';
import { isValidZipFile, normalizeGitHubRepoUrl } from '../../lib/validators';
import { truncateMiddle } from '../../lib/stringUtils';
import { formatPercentage } from '../../lib/formatters';
import { matchFindingFields } from '../../lib/searchMatcher';
import { formatRelativeTime } from '../../lib/dateUtils';
import { safePercentage } from '../../lib/numberUtils';
import { safeStorage } from '../../lib/storageUtils';
import { debounce } from '../../lib/debounce';
import { isEscapeKey, isEnterKey } from '../../lib/keyCodes';
import { hexToRgba } from '../../lib/colorUtils';
import { THEME_TOKENS } from '../../lib/themeTokens';
import CapsuleFindingCard from '../CapsuleFindingCard';

describe('Dashboard Visual Components', () => {
  it('AttackSurfaceMap toggles Crit/High Only filter accurately', () => {
    const findings = [
      { id: '1', ruleId: 'CR-SQL-001', severity: 'CRITICAL', title: 'SQLi', filePath: 'src/Repo.java', startLine: 12 },
      { id: '2', ruleId: 'CR-CORS-001', severity: 'LOW', title: 'TLS Check', filePath: 'src/Cors.java', startLine: 5 }
    ];
    render(<AttackSurfaceMap findings={findings} />);

    const toggle = screen.getByRole('button', { name: /All Severities/i });
    expect(toggle).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: /Crit\/High Only/i })).toBeInTheDocument();
  });

  it('SbomDependencyGraph maps live CR-DEP-001 findings and filters copyleft risks', () => {
    const liveFindings = [
      {
        ruleId: 'CR-DEP-001',
        severity: 'CRITICAL',
        title: 'Vulnerable Dependency: log4j-core:2.14.1',
        description: 'Remote code execution CVE-2021-44228',
        filePath: 'pom.xml',
        remediation: 'Upgrade to 2.22.1'
      },
      {
        ruleId: 'CR-LIC-001',
        severity: 'MEDIUM',
        title: 'High-Risk Copyleft License Detected: gnu-lib (GPL-3.0)',
        description: 'Viral copyleft risk',
        filePath: 'package.json',
        remediation: 'Use MIT alternative'
      }
    ];
    render(<SbomDependencyGraph findings={liveFindings} />);

    expect(screen.getByText(/1 Copyleft/i)).toBeInTheDocument();
    expect(screen.getByText(/1 CVE Alert/i)).toBeInTheDocument();
    expect(screen.getAllByText(/log4j-core/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /License Risks/i }));
    expect(screen.getByText(/Showing 1 evaluated packages/i)).toBeInTheDocument();
  });

  it('CognitiveComplexityHeatmap displays hotspot badge for CogC >= 20', () => {
    const files = [
      { name: 'ComplexEngine.java', cognitive: 26, cyclomatic: 19, methods: 10, loc: 310 },
      { name: 'Helper.java', cognitive: 5, cyclomatic: 4, methods: 3, loc: 50 }
    ];
    render(<CognitiveComplexityHeatmap files={files} />);

    expect(screen.getByText(/1 Hotspot \(≥20\)/i)).toBeInTheDocument();
    expect(screen.getByText(/ComplexEngine\.java/i)).toBeInTheDocument();

    const sortBtn = screen.getByRole('button', { name: /Sort: CogC/i });
    fireEvent.click(sortBtn);
    expect(screen.getByRole('button', { name: /Sort: LOC/i })).toBeInTheDocument();
  });

  it('frontend lib helpers classify severities and extensionless Dockerfiles accurately', () => {
    const breakdown = calculateSeverityBreakdown([
      { severity: 'CRITICAL' },
      { severity: 'HIGH' },
      { severity: 'LOW' }
    ]);
    expect(breakdown).toEqual({ critical: 1, high: 1, medium: 0, low: 1, info: 0, total: 3 });
    expect(detectLanguageFromPath('infra/Dockerfile.prod')).toBe('dockerfile');
    expect(detectLanguageFromPath('main.tf')).toBe('hcl');
    expect(getSeverityPriority('CRITICAL')).toBeGreaterThan(getSeverityPriority('LOW'));

    expect(isSafeHttpUrl('https://github.com/org/repo')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isValidZipFile({ name: 'ARCHIVE.ZIP', type: '', size: 1024 }).valid).toBe(true);
    expect(normalizeGitHubRepoUrl('https://github.com/org/repo.git/')).toBe('https://github.com/org/repo');
    expect(truncateMiddle('backend/src/main/java/com/codexa/rules/SqlInjectionRule.java', 30)).toContain('...');
    expect(formatPercentage(3, 4)).toBe('75%');
    expect(matchFindingFields({ ruleId: 'CR-SQL-001', title: 'SQL Injection', filePath: 'UserRepo.java' }, 'sql userrepo')).toBe(true);
    expect(formatRelativeTime('not-a-date')).toBe('Just now');
    expect(safePercentage(15, 20)).toBe(75);
    safeStorage.setJson('codexa_test_key', { ok: true });
    expect(safeStorage.getJson('codexa_test_key')).toEqual({ ok: true });
    const fn = debounce(() => {}, 50);
    expect(typeof fn.cancel).toBe('function');
    fn.cancel();
    expect(isEscapeKey({ key: 'Escape' })).toBe(true);
    expect(isEnterKey({ key: 'Enter' })).toBe(true);
    expect(hexToRgba('not-a-hex', 0.5)).toBe('rgba(255, 255, 255, 0.5)');
    expect(THEME_TOKENS.light.bgApp).toBe('#F8FAFC');
    expect(getSeverityLabel('CRITICAL')).toBe('Critical');
    expect(matchFindingFields({ ruleId: 'CR-SQL-001', severity: 'CRITICAL', title: 'SQLi' }, 'rule:cr-sql sev:crit')).toBe(true);
    expect(matchFindingFields({ ruleId: 'CR-SQL-001', severity: 'LOW', title: 'SQLi' }, 'sev:crit')).toBe(false);
  });

  it('CapsuleFindingCard supports keyboard Enter/Space toggle and ARIA expanded state', () => {
    const finding = {
      id: 'f-1',
      ruleId: 'CR-SQL-001',
      severity: 'CRITICAL',
      title: 'SQL Injection',
      filePath: 'UserRepo.java',
      startLine: 18,
      description: 'Unsanitized SQL query',
      remediation: 'Use PreparedStatement'
    };
    const getSeverityBadge = (sev) => <span>{sev}</span>;
    render(<CapsuleFindingCard finding={finding} getSeverityBadge={getSeverityBadge} />);

    const card = screen.getByRole('button');
    expect(card).toHaveAttribute('aria-expanded', 'false');
    fireEvent.keyDown(card, { key: 'Enter' });
    const desc = screen.getByText(/Unsanitized SQL query/i);
    expect(desc).toBeInTheDocument();
    fireEvent.keyDown(desc, { key: 'Escape' });
  });
});
