import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View } from 'react-native';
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
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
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
  refreshKey: number;
}

export default function StreamPlayer({
  tmdbId, mediaType, season, episode, provider, workerUrl, onProgress, refreshKey,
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
    if (provider === 'embedmaster') {
      return `(function(){
  try {
    Object.defineProperty(window,'outerWidth',{get:function(){return window.innerWidth||screen.width},configurable:true});
    Object.defineProperty(window,'outerHeight',{get:function(){return window.innerHeight||screen.height},configurable:true});
  } catch(e){}

  var _origSetInterval = window.setInterval;
  window.setInterval = function(fn, ms) {
    if (typeof fn === 'function') {
      var src = fn.toString();
      if (src.indexOf('debugger') !== -1) { return 0; }
    }
    if (typeof fn === 'string' && fn.indexOf('debugger') !== -1) { return 0; }
    return _origSetInterval.apply(window, arguments);
  };

  window.open = function(){ return {focus:function(){},close:function(){},closed:true,document:{write:function(){},close:function(){}}}; };

  var _origCreate = document.createElement;
  document.createElement = function(tag) {
    var el = _origCreate.call(document, tag);
    if (tag.toLowerCase() === 'script') {
      var _realSetAttribute = el.setAttribute.bind(el);
      el.setAttribute = function(name, value) {
        if (name === 'src' && typeof value === 'string' &&
            (value.indexOf('disable-devtool') !== -1 || value.indexOf('devtool') !== -1)) {
          return;
        }
        return _realSetAttribute(name, value);
      };
      try {
        var desc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
        if (desc && desc.set) {
          var realSet = desc.set;
          Object.defineProperty(el, 'src', {
            get: function() { return el.getAttribute('src') || ''; },
            set: function(v) {
              if (typeof v === 'string' && (v.indexOf('disable-devtool') !== -1 || v.indexOf('devtool') !== -1)) {
                return;
              }
              realSet.call(el, v);
            },
            configurable: true
          });
        }
      } catch(e){}
    }
    return el;
  };

  document.addEventListener('click', function(e) {
    var t = e.target;
    while (t && t.tagName !== 'A') { t = t.parentNode; }
    if (t && t.tagName === 'A' && t.target === '_blank') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  var s = document.createElement('style');
  s.textContent = [
    'div[style*="z-index: 2147483647"]',
    '#disable-devtool-detected',
    '.devtools-detector',
    '[class*="devtool"]'
  ].join(',') + '{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;width:0!important;height:0!important;position:absolute!important;overflow:hidden!important;}';
  (document.head || document.documentElement).appendChild(s);
})();true;`;
    }

    return `(function(){
  window.open = function(){ return null; };
  document.addEventListener('click', function(e) {
    var t = e.target;
    while (t && t.tagName !== 'A') { t = t.parentNode; }
    if (t && t.tagName === 'A' && t.target === '_blank') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
})();true;`;
  }, [provider]);

  const afterJS = `(function(){
  var s = document.createElement('style');
  s.textContent = 'html,body{margin:0!important;padding:0!important;width:100%!important;height:100%!important;overflow:hidden!important;background:#000!important}';
  document.head.appendChild(s);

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

    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('javascript:')) {
      return true;
    }

    if (provider === 'embedmaster') {
      if (req.isTopFrame !== false) {
        const allowed = url.includes('embedmaster.link') || url.includes('embdmstrplayer.com');
        if (!allowed) {
          log.block(`AD REDIRECT: ${url.substring(0, 80)}`);
        }
        return allowed;
      }
      return true;
    }

    if (provider === 'peachify') {
      if (req.isTopFrame !== false) {
        return url.includes('peachify.top');
      }
      return true;
    }

    return url.includes(workerUrl);
  };

  return (
    <View className="flex-1 bg-black">
      <WebView
        ref={webViewRef}
        key={`${provider}-${refreshKey}`}
        source={{
          uri: embedUrl,
          headers: {
            'Referer': '',
          },
        }}
        userAgent={userAgent}
        className="flex-1 bg-black"
        allowsFullscreenVideo={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        injectedJavaScriptBeforeContentLoaded={beforeJS}
        injectedJavaScriptBeforeContentLoadedForMainFrameOnly={true}
        injectedJavaScript={afterJS}
        injectedJavaScriptForMainFrameOnly={true}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        cacheEnabled={false}
        webviewDebuggingEnabled={false}
        setSupportMultipleWindows={false}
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
