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

// ─── Mobile-authentic user agents (must match actual mobile fingerprint) ─────
// Key insight: UA must be a MOBILE agent because the device exposes mobile
// touch/screen signals. A desktop UA from a mobile device is a red flag.
const MOBILE_USER_AGENTS = [
  'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.122 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.122 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 13; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.6422.165 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; Pixel 7a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.122 Mobile Safari/537.36',
];
const pickUA = () => MOBILE_USER_AGENTS[Math.floor(Math.random() * MOBILE_USER_AGENTS.length)];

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
  onFullscreenRequest?: () => void;
  refreshKey: number;
}

export default function StreamPlayer({
  tmdbId, mediaType, season, episode, provider, workerUrl, onProgress, onAdBlocked, onFullscreenRequest, refreshKey,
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

  // ─── Stealth Script (injected BEFORE page loads) ─────────────────────────
  // Strategy: Be MINIMAL. Only hide the WebView flag and block popups.
  // Do NOT spoof plugins, languages, etc. — Turnstile cross-checks these
  // against the actual platform and inconsistencies RAISE the bot score.
  const beforeJS = useMemo(() => {
    const stealthCore = `
      (function() {
        try {
          // 1. The ONLY critical spoof: hide the webdriver flag.
          //    This is what every bot detector checks first.
          Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined,
            configurable: true
          });

          // 2. Chrome runtime stub — real Chrome mobile has this, WebView doesn't.
          if (!window.chrome) {
            window.chrome = {
              runtime: {},
              loadTimes: function() { return {}; },
              csi: function() { return {}; },
              app: { isInstalled: false }
            };
          }

          // 3. Block popups and ad redirects
          window.open = function() { return { focus: function(){}, close: function(){}, closed: true, document: { write: function(){}, close: function(){} } }; };
          window.alert = function() {};
          window.confirm = function() { return true; };
          window.prompt = function() { return null; };

          // 4. Prevent _blank targets from triggering new windows
          document.addEventListener('click', function(e) {
            var t = e.target;
            while (t && t.tagName !== 'A') { t = t.parentNode; }
            if (t && t.tagName === 'A' && t.target === '_blank') {
              t.target = '_self';
              t.setAttribute('target', '_self');
            }
          }, true);

          // 5. Intercept requestFullscreen — tell React Native to handle it natively.
          //    Without this, the iframe's fullscreen API temporarily unlocks orientation
          //    and the OS snaps to portrait before re-applying landscape.
          var _origRequestFullscreen = Element.prototype.requestFullscreen;
          Element.prototype.requestFullscreen = function() {
            try {
              window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: 'FULLSCREEN_REQUEST' })
              );
            } catch(e2) {}
            // Still call the original so the iframe's internal state is consistent
            return _origRequestFullscreen ? _origRequestFullscreen.apply(this, arguments) : Promise.resolve();
          };


          // 5. Periodic ad element cleanup — but NEVER touch Turnstile/Cloudflare elements
          setInterval(function() {
            var selectors = [
              '.ad-banner', '.adsbygoogle', 'iframe[id*="google_ads"]',
              'div[class*="popunder"]', 'div[class*="popup"]',
              'div[id*="pop-"]', '.ads-container'
            ];
            selectors.forEach(function(s) {
              document.querySelectorAll(s).forEach(function(el) {
                // CRITICAL: never remove Cloudflare/Turnstile elements
                var html = el.outerHTML || '';
                if (html.indexOf('cloudflare') === -1 && html.indexOf('turnstile') === -1 && html.indexOf('cf-') === -1) {
                  el.remove();
                }
              });
            });
          }, 2000);

          // 6. Suppress console to avoid leaking debug info to the page
          window.console.log = function() {};
          window.console.warn = function() {};
          window.console.error = function() {};
        } catch(e) {}
      })();
    `;

    if (provider === 'embedmaster') {
      return `(function(){
        ${stealthCore}
        // Embedmaster specific: block their debugger/devtools detection
        try {
          var _origSetInterval = window.setInterval;
          window.setInterval = function(fn, ms) {
            if (typeof fn === 'function' && fn.toString().indexOf('debugger') !== -1) return 0;
            return _origSetInterval.apply(window, arguments);
          };
        } catch(e){}
      })();true;`;
    }

    return `${stealthCore} true;`;
  }, [provider]);

  // ─── Post-load Script (injected AFTER page loads) ──────────────────────
  // Focuses on visual cleanup and message forwarding.
  // The MutationObserver now has a Turnstile-safe whitelist.
  const afterJS = `(function(){
    var s = document.createElement('style');
    s.textContent = 'html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:#000!important}' +
      '.ad-overlay,.ads-container,.popunder,.popup,#ads,[id*="pop"],[class*="pop"]{display:none!important;pointer-events:none!important;opacity:0!important;visibility:hidden!important}';
    document.head.appendChild(s);

    // MutationObserver — kill ad elements but PROTECT Turnstile/Cloudflare iframes
    var observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
          if (node.nodeType !== 1) return; // only ELEMENT_NODE
          var tag = node.tagName ? node.tagName.toLowerCase() : '';
          var id = (node.id || '').toLowerCase();
          var cls = (node.className && typeof node.className === 'string') ? node.className.toLowerCase() : '';
          var src = (node.src || '').toLowerCase();

          // NEVER touch Cloudflare / Turnstile elements
          if (src.indexOf('cloudflare') !== -1 || src.indexOf('turnstile') !== -1 ||
              id.indexOf('cf-') !== -1 || cls.indexOf('cf-') !== -1 ||
              id.indexOf('turnstile') !== -1 || cls.indexOf('turnstile') !== -1 ||
              src.indexOf('challenges') !== -1) {
            return; // leave it alone
          }

          // Kill ad iframes (but not the main player iframe)
          if (tag === 'iframe') {
            var isPlayer = id.indexOf('player') !== -1 || cls.indexOf('player') !== -1 ||
                           src.indexOf('embedmaster') !== -1 || src.indexOf('embdmstr') !== -1 ||
                           src.indexOf('peachify') !== -1 || src.indexOf('vidsrc') !== -1 ||
                           src.indexOf('vidrock') !== -1 || src.indexOf('111movies') !== -1;
            if (!isPlayer) {
              node.remove();
              return;
            }
          }

          // Kill known ad containers
          if ((id.indexOf('ad') !== -1 && id.indexOf('load') === -1) ||
              cls.indexOf('popunder') !== -1 || cls.indexOf('popup') !== -1) {
            node.remove();
          }
        });
      });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    // Forward player messages to React Native
    window.addEventListener('message', function(e) {
      var d = e.data;
      if (!d) return;
      try {
        if (d.source === 'embedmaster_player' || (d.type && (d.type === 'PLAYER_EVENT' || d.type === 'MEDIA_DATA'))) {
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(d));
        }
      } catch(err){}
    });
  })();true;`;

  // ─── Navigation Guard (URL-level ad blocking) ─────────────────────────
  const handleShouldStartLoad = (req: { url: string; isTopFrame?: boolean }) => {
    const url = req.url.toLowerCase();

    // Always allow internal browser protocols
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('javascript:')) {
      return true;
    }

    // CRITICAL: Always allow Cloudflare / Turnstile challenge domains
    if (url.includes('challenges.cloudflare.com') ||
        url.includes('cloudflare.com/cdn-cgi') ||
        url.includes('turnstile') ||
        url.includes('cloudflare.com')) {
      return true;
    }

    // Known ad domains to hard-block
    const blacklistedDomains = [
      'googleads', 'doubleclick', 'adnxs', 'rubiconproject', 'pubmatic',
      'openx', 'appnexus', 'media.net', 'adform', 'taboola', 'outbrain',
      'yandex.ru', 'mail.ru', 'onclickads', 'popads', 'propellerads',
      'guarriancha', 'sambaraethoses', 'nectsideaments', 'masonerthoria',
    ];

    if (blacklistedDomains.some(domain => url.includes(domain))) {
      log.block(`BLOCKED DOMAIN: ${url.substring(0, 80)}...`);
      onAdBlocked?.();
      return false;
    }

    if (provider === 'embedmaster') {
      const allowed = url.includes('embedmaster.link') ||
                      url.includes('embdmstrplayer.com') ||
                      url.includes('embdmstr');
      // Already handled cloudflare above, so just check embedmaster domains
      if (!allowed) {
        log.block(`PREVENTED NAVIGATION: ${url.substring(0, 80)}`);
        onAdBlocked?.();
        return false;
      }
      return true;
    }

    if (provider === 'peachify') {
      const allowed = url.includes('peachify.top');
      if (!allowed) {
        log.block(`PREVENTED NAVIGATION: ${url.substring(0, 80)}`);
        onAdBlocked?.();
        return false;
      }
      return true;
    }

    // Default: allow workerUrl-related requests
    return url.includes(workerUrl);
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
        originWhitelist={['https://*', 'http://*', 'about:blank', 'about:srcdoc', 'blob:*']}
        userAgent={userAgent}
        style={{ flex: 1, backgroundColor: '#000' }}
        allowsFullscreenVideo={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        mixedContentMode="compatibility"
        cacheEnabled={true}
        scrollEnabled={true}
        incognito={false}
        setSupportMultipleWindows={false}
        thirdPartyCookiesEnabled={true}
        sharedCookiesEnabled={true}
        injectedJavaScriptBeforeContentLoaded={beforeJS}
        injectedJavaScriptBeforeContentLoadedForMainFrameOnly={true}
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
              const progress = data.data.player_progress !== undefined ? data.data.player_progress : data.data.currentTime;
              const duration = data.data.player_duration !== undefined ? data.data.player_duration : data.data.duration;
              if (progress !== undefined && duration !== undefined) {
                onProgress(progress, duration);
              }
            }
            // Iframe requested fullscreen — tell native to lock landscape
            if (data.type === 'FULLSCREEN_REQUEST') {
              onFullscreenRequest?.();
            }
          } catch (e) { }
        }}
      />
    </View>
  );
}
