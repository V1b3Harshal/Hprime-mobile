import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

// ─── Logger ──────────────────────────────────────────────────────────────────
const TAG = '[Hprime Player]';
const log = {
  info: (msg: string) => console.log(`${TAG} ℹ️  ${msg}`),
  ok: (msg: string) => console.log(`${TAG} ✅ ${msg}`),
  warn: (msg: string) => console.log(`${TAG} ⚠️  ${msg}`),
  block: (msg: string) => console.log(`${TAG} 🚫 ${msg}`),
};

// ─── Fake user agents — rotate on each "Fix Stream" ─────────────────────────
const USER_AGENTS = [
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.6422.165 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 13; SM-S901B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
];
const pickUA = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

// ─── Props ───────────────────────────────────────────────────────────────────
export interface StreamPlayerProps {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  season?: number;
  episode?: number;
  provider: string;
  workerUrl: string;
  onProgress?: (seconds: number, duration: number) => void;
  onAdBlocked?: () => void;
  refreshKey: number;
}

export default function StreamPlayer({
  tmdbId, mediaType, season, episode, provider, workerUrl, onProgress, onAdBlocked, refreshKey,
}: StreamPlayerProps) {
  const webViewRef = useRef<WebView>(null);
  const [userAgent, setUserAgent] = useState(pickUA);

  // Rotate identity on each "Fix Stream"
  useEffect(() => {
    setUserAgent(pickUA());
  }, [refreshKey]);

  // ─── Build embed URL ────────────────────────────────────────────────────
  const embedUrl = useMemo(() => {
    const cb = Math.floor(Math.random() * 10000000) + refreshKey;

    if (provider === 'embedmaster') {
      const path = mediaType === 'movie'
        ? `/movie/${tmdbId}`
        : `/tv/${tmdbId}/${season}/${episode}`;
      const url = `https://embedmaster.link${path}?cb=${cb}`;
      log.info(`EMBED URL: ${url}`);
      return url;
    }

    if (provider === 'peachify') {
      const path = mediaType === 'movie'
        ? `/embed/movie/${tmdbId}`
        : `/embed/tv/${tmdbId}/${season}/${episode}`;
      return `https://peachify.top${path}?autoPlay=true&accent=e50914&cast=hide&pip=hide&cb=${cb}`;
    }

    const base = `${workerUrl}/proxy?provider=${provider}&type=${mediaType}&id=${tmdbId}`;
    return mediaType === 'tv'
      ? `${base}&season=${season}&episode=${episode}&cb=${cb}`
      : `${base}&cb=${cb}`;
  }, [provider, mediaType, tmdbId, season, episode, workerUrl, refreshKey]);

  const beforeJS = useMemo(() => {
    // ─── Core Stealth Script ──────────────────────────────────────────────
    // This script mocks almost everything Turnstile looks for:
    // 1. WebDriver flag (The big one)
    // 2. Plugins array (Real browsers have them, WebViews don't)
    // 3. Languages (Empty in some WebViews)
    // 4. Permissions API (Missing in many WebViews)
    // 5. MaxTouchPoints (Physical device signal)
    const stealthScript = `
      (function() {
        try {
          Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
          Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
          Object.defineProperty(navigator, 'languages', { get: () => ['en-US', 'en'] });
          Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
          
          if (!navigator.permissions) {
            navigator.permissions = {
              query: (q) => Promise.resolve({ state: 'granted' })
            };
          }

          // Spoof dimensions
          Object.defineProperty(window, 'outerWidth', { get: () => window.innerWidth || 390, configurable: true });
          Object.defineProperty(window, 'outerHeight', { get: () => window.innerHeight || 844, configurable: true });

          // Block popups and ads aggressively
          window.open = function() { return { focus: function() {}, close: function() {} }; };
          window.alert = function() {};
          window.confirm = function() { return true; };
          window.prompt = function() { return null; };

          document.addEventListener('click', function(e) {
            var t = e.target;
            while (t && t.tagName !== 'A') { t = t.parentNode; }
            if (t && t.tagName === 'A') {
              // Prevent opening in new window/tab
              if (t.target === '_blank' || t.getAttribute('target') === '_blank') {
                t.target = '_self';
                t.setAttribute('target', '_self');
              }
              // Prevent navigation to suspicious domains (not explicitly blocked by WebView)
              var href = t.href.toLowerCase();
              if (href.indexOf('cloud') === -1 && href.indexOf('embed') === -1 && href.indexOf(window.location.hostname) === -1) {
                // If it's not a known provider, it might be an ad
                // e.g. clicking on the player background
              }
            }
          }, true);

          // Remove ads that might overlay the player
          setInterval(function() {
            var selectors = ['.ad-banner', '.adsbygoogle', 'iframe[id*="google_ads"]', 'div[class*="ad-"]', 'div[id*="ad-"]', '.popunder', '.popup'];
            selectors.forEach(function(s) {
              document.querySelectorAll(s).forEach(function(el) { el.remove(); });
            });
          }, 1000);
        } catch(e) {}

        // Global console suppression
        window.console.log = function() {};
        window.console.warn = function() {};
        window.console.error = function() {};
      })();
    `;

    if (provider === 'embedmaster') {
      return `(function(){
        ${stealthScript}
        // Embedmaster specific: debugger/devtool blocking
        try {
          var _origSetInterval = window.setInterval;
          window.setInterval = function(fn, ms) {
            if (typeof fn === 'function' && fn.toString().indexOf('debugger') !== -1) return 0;
            return _origSetInterval.apply(window, arguments);
          };
          
          var _origCreate = document.createElement;
          document.createElement = function(tag) {
            var el = _origCreate.call(document, tag);
            if (tag.toLowerCase() === 'script') {
              var _realSetAttribute = el.setAttribute.bind(el);
              el.setAttribute = function(name, value) {
                if (name === 'src' && typeof value === 'string' && value.indexOf('devtool') !== -1) return;
                return _realSetAttribute(name, value);
              };
            }
            return el;
          };
        } catch(e){}
      })();true;`;
    }

    return `${stealthScript} true;`;
  }, [provider]);

  const afterJS = `(function(){
  var s = document.createElement('style');
  s.textContent = 'html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:#000!important}.ad-overlay, .ads-container, .popunder, .popup, #ads, [id*="pop"], [class*="pop"] { display: none !important; pointer-events: none !important; opacity: 0 !important; visibility: hidden !important; }';
  document.head.appendChild(s);

  // MutationObserver to catch and kill ads early
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) { // ELEMENT_NODE
          const tag = node.tagName.toLowerCase();
          const id = node.id || '';
          const cls = node.className || '';
          if (tag === 'iframe' && !id.includes('player') && !cls.includes('player')) {
            node.remove();
          }
          if (id.includes('ad') || cls.includes('ad') || id.includes('pop') || cls.includes('pop')) {
            node.remove();
          }
        }
      });
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener('message', function(e) {
    var d = e.data;
    if (!d) return;
    try {
      if (d.source === 'embedmaster_player' || (d.type && d.type === 'PLAYER_EVENT')) {
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(d));
      }
    } catch(err){}
  });
})();true;`;

  const handleShouldStartLoad = (req: { url: string; isTopFrame?: boolean }) => {
    const url = req.url.toLowerCase();

    // Whitelist core browser protocols
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('javascript:')) {
      return true;
    }

    // Specific ad domains to block immediately
    const blacklistedDomains = [
      'googleads', 'doubleclick', 'adnxs', 'rubiconproject', 'pubmatic', 
      'openx', 'appnexus', 'media.net', 'adform', 'taboola', 'outbrain',
      'yandex.ru', 'mail.ru', 'onclickads', 'popads', 'propellerads'
    ];

    if (blacklistedDomains.some(domain => url.includes(domain))) {
      log.block(`BLOCKED DOMAIN: ${url.substring(0, 50)}...`);
      return false;
    }

    if (provider === 'embedmaster') {
      // For Embedmaster, we only allow its own domain and its known player engine domains
      const allowed = url.includes('embedmaster.link') || 
                      url.includes('embdmstrplayer.com') || 
                      url.includes('cloudflare.com'); // Needed for Turnstile
      
      if (!allowed) {
        log.block(`PREVENTED NAVIGATION: ${url.substring(0, 80)}`);
        onAdBlocked?.();
        return false;
      }
      return true;
    }

    if (provider === 'peachify') {
      const allowed = url.includes('peachify.top') || url.includes('cloudflare.com');
      if (!allowed) {
        log.block(`PREVENTED NAVIGATION: ${url.substring(0, 80)}`);
        onAdBlocked?.();
        return false;
      }
      return true;
    }

    // Default to allowing workerUrl related requests
    return url.includes(workerUrl) || url.includes('cloudflare.com');
  };

  if (Platform.OS === 'web') {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden', position: 'relative' }}>
        <iframe
          src={embedUrl}
          style={{ 
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%', 
            height: '100%', 
            border: 'none', 
            overflow: 'hidden',
            display: 'block'
          }}
          allowFullScreen
          allow="autoplay; fullscreen; picture-in-picture"
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <WebView
        ref={webViewRef}
        key={`${provider}-${refreshKey}`}
        source={{
          uri: embedUrl,
          headers: {
            'Referer': embedUrl,
          },
        }}
        originWhitelist={['https://*', 'http://*', 'about:blank', 'about:srcdoc', 'blob:']}
        userAgent={userAgent}
        style={{ flex: 1, backgroundColor: '#000' }}
        allowsFullscreenVideo={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        mixedContentMode="always"
        cacheEnabled={true}
        scrollEnabled={true}
        incognito={false}
        setSupportMultipleWindows={false}
        thirdPartyCookiesEnabled={true} // Critical for some verification flows
        sharedCookiesEnabled={true}
        injectedJavaScriptBeforeContentLoaded={beforeJS}
        injectedJavaScriptBeforeContentLoadedForMainFrameOnly={false}
        injectedJavaScript={afterJS}
        injectedJavaScriptForMainFrameOnly={false}
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.source === 'embedmaster_player' && onProgress) {
              if (data.event === 'timeupdate' && data.info) {
                onProgress(data.info.currentTime || 0, data.info.duration || 0);
              }
            }
            if (data.type === 'PLAYER_EVENT' && onProgress) {
              onProgress(data.data.player_progress, data.data.player_duration);
            }
          } catch (e) { }
        }}
      />
    </View>
  );
}
