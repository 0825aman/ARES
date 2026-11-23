'use client';

import { useEffect } from 'react';

/**
 * WxoChatWidget
 *
 * Injects the IBM watsonx Orchestrate webchat launcher on every page
 * (login, dashboard, and all authenticated routes).
 *
 * Agent: ARES Platform Assistant (57e9bf98)
 * Instance: au-syd-226967b2 / 952f5406 (au-syd region)
 */
export function WxoChatWidget() {
  useEffect(() => {
    if (document.getElementById('wxo-loader-script')) return;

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
      const wxoLoader = (
        window as Window & typeof globalThis & { wxoLoader?: { init: () => void } }
      ).wxoLoader;
      wxoLoader?.init();
    });

    document.head.appendChild(script);
  }, []);

  return null;
}
