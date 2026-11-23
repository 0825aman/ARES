'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * WxoChatWidget
 *
 * Custom draggable launcher shell around the IBM watsonx Orchestrate webchat.
 * - IBM's showLauncher: true → panel opens on load via openChatByDefault
 * - We control visibility of the whole IBM widget wrapper via CSS class
 * - Our button is draggable and snaps to screen edges
 *
 * Agent: ARES Platform Assistant (57e9bf98)
 * Instance: au-syd-226967b2 / 952f5406 (au-syd region)
 */

const BUTTON_SIZE = 56;
const WXO_HIDE_CLASS = 'wxo-hidden';

export function WxoChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [wxoReady, setWxoReady] = useState(false);

  const btnRef = useRef<HTMLButtonElement>(null);
  const dragStart = useRef({ mx: 0, my: 0, bx: 0, by: 0 });
  const hasDragged = useRef(false);

  // ── 1. Load IBM wxo loader ─────────────────────────────────────────────────
  useEffect(() => {
    if (document.getElementById('wxo-loader-script')) {
      setWxoReady(true);
      return;
    }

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
      const loader = (
        window as Window &
          typeof globalThis & { wxoLoader?: { init: () => void } }
      ).wxoLoader;
      loader?.init();
      // After IBM renders its widget into the DOM, immediately hide it
      // so it only appears when user clicks our custom button
      setTimeout(() => {
        const ibmRoot = findIbmRoot();
        if (ibmRoot) ibmRoot.classList.add(WXO_HIDE_CLASS);
        setWxoReady(true);
      }, 800);
    });

    document.head.appendChild(script);
  }, []);

  // ── 2. Toggle: add/remove hide class on the IBM widget root element ────────
  const toggleChat = () => {
    if (!wxoReady) return;

    // IBM mounts its widget as a direct child of <body> after the React root.
    // We walk body's children to find the IBM widget wrapper (not #root, not script).
    const ibmRoot = findIbmRoot();

    if (isOpen) {
      ibmRoot?.classList.add(WXO_HIDE_CLASS);
      setIsOpen(false);
    } else {
      ibmRoot?.classList.remove(WXO_HIDE_CLASS);
      setIsOpen(true);
    }
  };

  const findIbmRoot = (): HTMLElement | null => {
    // IBM renders a div directly under body — not #root and not script/style tags
    for (const child of Array.from(document.body.children)) {
      const el = child as HTMLElement;
      if (
        el.id !== 'root' &&
        el.tagName !== 'SCRIPT' &&
        el.tagName !== 'STYLE' &&
        el.tagName !== 'NOSCRIPT' &&
        el.tagName !== 'LINK'
      ) {
        return el;
      }
    }
    return null;
  };

  // ── 3. Drag logic ──────────────────────────────────────────────────────────
  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    hasDragged.current = false;
    setIsDragging(true);

    const btn = btnRef.current!.getBoundingClientRect();
    dragStart.current = { mx: e.clientX, my: e.clientY, bx: btn.left, by: btn.top };

    const onMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - dragStart.current.mx;
      const dy = ev.clientY - dragStart.current.my;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasDragged.current = true;

      const newX = Math.max(0, Math.min(window.innerWidth - BUTTON_SIZE, dragStart.current.bx + dx));
      const newY = Math.max(0, Math.min(window.innerHeight - BUTTON_SIZE, dragStart.current.by + dy));

      if (btnRef.current) {
        btnRef.current.style.left = `${newX}px`;
        btnRef.current.style.top = `${newY}px`;
        btnRef.current.style.right = 'auto';
        btnRef.current.style.bottom = 'auto';
      }
    };

    const onMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      const finalX = parseFloat(btnRef.current?.style.left ?? '0');
      const finalY = parseFloat(btnRef.current?.style.top ?? '0');
      snapToEdge(finalX, finalY);

      if (!hasDragged.current) toggleChat();
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  // Touch support
  const onTouchStart = (e: React.TouchEvent) => {
    hasDragged.current = false;
    const t = e.touches[0];
    const btn = btnRef.current!.getBoundingClientRect();
    dragStart.current = { mx: t.clientX, my: t.clientY, bx: btn.left, by: btn.top };

    const onTouchMove = (ev: TouchEvent) => {
      ev.preventDefault();
      const touch = ev.touches[0];
      const dx = touch.clientX - dragStart.current.mx;
      const dy = touch.clientY - dragStart.current.my;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasDragged.current = true;

      const newX = Math.max(0, Math.min(window.innerWidth - BUTTON_SIZE, dragStart.current.bx + dx));
      const newY = Math.max(0, Math.min(window.innerHeight - BUTTON_SIZE, dragStart.current.by + dy));

      if (btnRef.current) {
        btnRef.current.style.left = `${newX}px`;
        btnRef.current.style.top = `${newY}px`;
        btnRef.current.style.right = 'auto';
        btnRef.current.style.bottom = 'auto';
      }
    };

    const onTouchEnd = () => {
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
      const finalX = parseFloat(btnRef.current?.style.left ?? '0');
      const finalY = parseFloat(btnRef.current?.style.top ?? '0');
      snapToEdge(finalX, finalY);
      if (!hasDragged.current) toggleChat();
    };

    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
  };

  const snapToEdge = (x: number, y: number) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const padding = 16;
    const dists = {
      left: x,
      right: w - x - BUTTON_SIZE,
      top: y,
      bottom: h - y - BUTTON_SIZE,
    };
    const nearest = (Object.keys(dists) as (keyof typeof dists)[]).reduce(
      (a, b) => (dists[a] < dists[b] ? a : b)
    );

    let snapX = x;
    let snapY = y;
    if (nearest === 'left') snapX = padding;
    else if (nearest === 'right') snapX = w - BUTTON_SIZE - padding;
    else if (nearest === 'top') snapY = padding;
    else snapY = h - BUTTON_SIZE - padding;

    snapX = Math.max(padding, Math.min(w - BUTTON_SIZE - padding, snapX));
    snapY = Math.max(padding, Math.min(h - BUTTON_SIZE - padding, snapY));

    if (btnRef.current) {
      btnRef.current.style.left = `${snapX}px`;
      btnRef.current.style.top = `${snapY}px`;
      btnRef.current.style.right = 'auto';
      btnRef.current.style.bottom = 'auto';
    }
  };

  return (
    <>
      {/* Draggable ARES launcher button */}
      <button
        ref={btnRef}
        onMouseDown={onMouseDown}
        onTouchStart={onTouchStart}
        aria-label={isOpen ? 'Close ARES Assistant' : 'Open ARES Assistant'}
        style={{
          position: 'fixed',
          right: '24px',
          bottom: '24px',
          width: `${BUTTON_SIZE}px`,
          height: `${BUTTON_SIZE}px`,
          borderRadius: '50%',
          border: '2px solid rgba(0,255,170,0.6)',
          cursor: isDragging ? 'grabbing' : 'grab',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: isOpen
            ? 'linear-gradient(135deg, #00ffaa 0%, #0066ff 100%)'
            : 'linear-gradient(135deg, #0a0a1a 0%, #0d1f3c 100%)',
          boxShadow: isOpen
            ? '0 0 20px rgba(0,255,170,0.7), 0 4px 24px rgba(0,0,0,0.5)'
            : '0 0 12px rgba(0,255,170,0.3), 0 4px 16px rgba(0,0,0,0.6)',
          transition: isDragging ? 'none' : 'background 0.3s ease, box-shadow 0.3s ease',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          touchAction: 'none',
        }}
      >
        {isOpen ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke="#0a0a1a" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path d="M12 2l2.4 7.2H22l-6.2 4.5 2.4 7.3L12 17l-6.2 4 2.4-7.3L2 9.2h7.6L12 2z"
              fill="url(#star-grad)" />
            <defs>
              <linearGradient id="star-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#00ffaa"/>
                <stop offset="100%" stopColor="#0066ff"/>
              </linearGradient>
            </defs>
          </svg>
        )}
      </button>

      <style>{`
        /* Start with IBM widget hidden — only show when isOpen */
        .${WXO_HIDE_CLASS} {
          display: none !important;
        }
        /* Override IBM Carbon tokens with ARES cyan theme */
        :root {
          --cds-interactive: #00ffaa !important;
          --cds-link-primary: #00cc88 !important;
          --cds-button-primary: #00ffaa !important;
          --cds-button-primary-hover: #00cc88 !important;
          --cds-focus: #00ffaa !important;
        }
      `}</style>
    </>
  );
}
