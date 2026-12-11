(() => {
  const root = document.documentElement;
  const launchParams = location.hash + location.search;
  const launchedInTelegram = /[?#&]tgWebApp(?:Platform|Version|Data)=/.test(launchParams);
  if (!launchedInTelegram && !window.Telegram?.WebApp?.initData) return;

  root.classList.add('telegram');

  function connect() {
    const app = window.Telegram?.WebApp;
    if (!app) return;

    const syncViewport = () => {
      if (app.viewportStableHeight > 0) {
        root.style.setProperty('--app-height', `${app.viewportStableHeight}px`);
      }
      for (const side of ['top', 'right', 'bottom', 'left']) {
        root.style.setProperty(`--app-safe-${side}`, `${app.safeAreaInset?.[side] || 0}px`);
        root.style.setProperty(`--app-content-${side}`, `${app.contentSafeAreaInset?.[side] || 0}px`);
      }
    };
    app.onEvent('viewportChanged', ({isStateStable} = {}) => {
      if (isStateStable !== false) syncViewport();
    });
    for (const event of ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged']) {
      app.onEvent(event, syncViewport);
    }
    app.onEvent('deactivated', () => window.dispatchEvent(new Event('vanishing-background')));

    const pause = document.getElementById('pause-btn');
    if (app.BackButton) {
      const syncBack = () => pause.hidden ? app.BackButton.hide() : app.BackButton.show();
      new MutationObserver(syncBack).observe(pause, {attributes: true, attributeFilter: ['hidden']});
      app.BackButton.onClick(() => {
        const dialog = document.querySelector('dialog[open]');
        if (dialog) dialog.close();
        else if (!pause.hidden) pause.click();
      });
      syncBack();
    }

    if (app.isVersionAtLeast?.('7.7')) app.disableVerticalSwipes();
    if (app.isVersionAtLeast?.('8.0')) {
      const fullscreen = document.getElementById('fullscreen-btn');
      const label = () => { fullscreen.textContent = app.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'; };
      fullscreen.hidden = false;
      fullscreen.addEventListener('click', () => {
        if (app.isFullscreen) app.exitFullscreen();
        else app.requestFullscreen();
      });
      app.onEvent('fullscreenChanged', label);
      label();
    }
    syncViewport();
    app.expand();
    app.ready();
  }

  if (window.Telegram?.WebApp) connect();
  else {
    const sdk = document.createElement('script');
    sdk.src = 'https://telegram.org/js/telegram-web-app.js';
    sdk.onload = connect;
    document.head.append(sdk);
  }
})();
