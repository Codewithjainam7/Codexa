// Codexa Chrome Extension - Content Script for GitHub PR & Repository Integration
(function() {
  'use strict';

  const CODEXA_ENDPOINT = 'https://codexa-ye85.onrender.com';

  function injectCodexaBadge() {
    if (document.getElementById('codexa-github-badge')) return;

    // Detect GitHub Pull Request or Repository header
    const prHeader = document.querySelector('.gh-header-actions') || 
                     document.querySelector('.pagehead-actions') ||
                     document.querySelector('#partial-discussion-header');

    if (!prHeader) return;

    const currentUrl = window.location.href;
    const badgeContainer = document.createElement('div');
    badgeContainer.id = 'codexa-github-badge';
    badgeContainer.style.cssText = `
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin-left: 8px;
      vertical-align: middle;
    `;

    const auditBtn = document.createElement('button');
    auditBtn.type = 'button';
    const svgNs = 'http://www.w3.org/2000/svg';
    const iconSvg = document.createElementNS(svgNs, 'svg');
    iconSvg.setAttribute('width', '14');
    iconSvg.setAttribute('height', '14');
    iconSvg.setAttribute('viewBox', '0 0 24 24');
    iconSvg.setAttribute('fill', 'none');
    iconSvg.setAttribute('stroke', 'currentColor');
    iconSvg.setAttribute('stroke-width', '2');
    iconSvg.setAttribute('stroke-linecap', 'round');
    iconSvg.setAttribute('stroke-linejoin', 'round');
    iconSvg.style.cssText = 'margin-right: 4px; vertical-align: -2px;';
    const shieldPath = document.createElementNS(svgNs, 'path');
    shieldPath.setAttribute('d', 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z');
    iconSvg.appendChild(shieldPath);
    const labelSpan = document.createElement('span');
    labelSpan.textContent = 'Codexa Audit';
    auditBtn.appendChild(iconSvg);
    auditBtn.appendChild(labelSpan);
    auditBtn.style.cssText = `
      background: #0f172a;
      color: #38bdf8;
      border: 1px solid #0284c7;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      padding: 3px 10px;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
    `;

    auditBtn.addEventListener('mouseenter', () => {
      auditBtn.style.background = '#0284c7';
      auditBtn.style.color = '#ffffff';
    });
    auditBtn.addEventListener('mouseleave', () => {
      auditBtn.style.background = '#0f172a';
      auditBtn.style.color = '#38bdf8';
    });

    auditBtn.addEventListener('click', () => {
      const match = window.location.pathname.match(/^\/([^\/]+)\/([^\/]+)/);
      if (match) {
        const repoUrl = `https://github.com/${match[1]}/${match[2]}`;
        window.open(`${CODEXA_ENDPOINT}/?repo=${encodeURIComponent(repoUrl)}`, '_blank');
      } else {
        window.open(CODEXA_ENDPOINT, '_blank');
      }
    });

    badgeContainer.appendChild(auditBtn);
    prHeader.appendChild(badgeContainer);
  }

  // Observe SPA page navigation on GitHub
  const observer = new MutationObserver(() => {
    injectCodexaBadge();
  });

  observer.observe(document.body, { childList: true, subtree: true });
  injectCodexaBadge();
})();
