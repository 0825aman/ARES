'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * WxoChatWidget
 *
 * Mounts the IBM watsonx Orchestrate launcher on authenticated application routes.
 * Suppressed completely on /login (including when signing out back to /login),
 * and constrained to z-wxo (40) with safe bottom/right margins.
 */
export function WxoChatWidget() {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const syncVisibility = (hidden: boolean) => {
      if (hidden) {
        document.documentElement.dataset.wxoHidden = 'true';
      } else {
        delete document.documentElement.dataset.wxoHidden;
      }

      const nodes = document.querySelectorAll<HTMLElement>(
        '[data-ares-wxo-host="true"], #WACWidget, #WACContainer, [id*="wxo" i]:not(#wxo-loader-script), [class*="wxo" i]',
      );
      nodes.forEach((node) => {
        if (hidden) {
          node.setAttribute('aria-hidden', 'true');
        } else {
          node.removeAttribute('aria-hidden');
        }
      });
    };

    if (isLoginPage) {
      syncVisibility(true);
      return;
    }

    syncVisibility(false);

    const tagWxoNode = (el: HTMLElement) => {
      const id = el.id || '';
      const cls = typeof el.className === 'string' ? el.className : '';
      const hasIframe = el.querySelector?.('iframe[src*="watson-orchestrate"]');
      if (
        id.startsWith('WAC') ||
        /wxo/i.test(id) ||
        /wxo/i.test(cls) ||
        Boolean(hasIframe)
      ) {
        el.dataset.aresWxoHost = 'true';
      }
    };

    document.querySelectorAll<HTMLElement>('body > *').forEach(tagWxoNode);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            tagWxoNode(node);
          }
        });
      }
    });

    observer.observe(document.body, { childList: true });

    if (!document.getElementById('wxo-loader-script')) {
      (window as Window & typeof globalThis & { wxOConfiguration?: unknown }).wxOConfiguration = {
        orchestrationID:
          'd4b0858d3a4e467fb53e1237b62a22b4_952f5406-2b07-4727-8d20-10b9d3777059',
        hostURL: 'https://au-syd.watson-orchestrate.cloud.ibm.com',
        instanceUrl:
          'https://api.au-syd.watson-orchestrate.cloud.ibm.com/instances/952f5406-2b07-4727-8d20-10b9d3777059',
        rootElementID: 'root',
        showLauncher: true,
        crn: 'crn:v1:bluemix:public:watsonx-orchestrate:au-syd:a/d4b0858d3a4e467fb53e1237b62a22b4:952f5406-2b07-4727-8d20-10b9d3777059::',
        deploymentPlatform: 'ibmcloud',
        trustedOrigins: [
          'https://ares-frontend-ycxo.onrender.com',
          'http://localhost:3000',
        ],
        chatOptions: {
          agentId: '57e9bf98-b5df-4fb5-aa61-38b2afc9fd89',
          agentEnvironmentId: '4ebc7744-4e52-4c31-b206-932930324089',
        },
      };

      const script = document.createElement('script');
      script.id = 'wxo-loader-script';
      script.src =
        'https://au-syd.watson-orchestrate.cloud.ibm.com/wxochat/wxoLoader.js?embed=true';

      script.addEventListener('load', () => {
        if (window.location.pathname === '/login') {
          syncVisibility(true);
          return;
        }
        const wxoLoader = (
          window as Window & typeof globalThis & { wxoLoader?: { init: () => void } }
        ).wxoLoader;
        wxoLoader?.init();
      });

      document.head.appendChild(script);
    }

    return () => {
      observer.disconnect();
    };
  }, [isLoginPage]);

  return null;
}
