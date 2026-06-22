/**
 * E-Ghars App
 * https://e-ghars.ae/
 *
 * @format
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  View,
  Image,
  Dimensions,
  ActivityIndicator,
  Linking,
  AppState,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import InAppBrowser from 'react-native-inappbrowser-reborn';

const { width } = Dimensions.get('window');

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const appStateRef = useRef<string>(AppState.currentState);

  // Splash will hide when WebView signals readiness (onLoadEnd)

  // Handle inbound deep links (e.g., com.eghars://auth/callback)
  // Delay activation until after the splash screen is hidden
  useEffect(() => {
    if (showSplash) return;

    const handleUrl = async (url?: string | null) => {
      if (!url) return;
      try {
        if (url.startsWith('com.eghars://auth/callback')) {
          // Complete session with your auth provider here
          // Example: await supabase.auth.getSessionFromUrl(url)
        }
      } catch {
        // no-op: ensure deep link handling never crashes the app
      }
    };

    Linking.getInitialURL().then(handleUrl).catch(() => {});

    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    const appStateSub = AppState.addEventListener('change', (next) => {
      appStateRef.current = next;
    });
    return () => {
      // RN 0.82: remove with .remove if available
      // @ts-ignore
      sub?.remove ? sub.remove() : undefined;
      // @ts-ignore
      appStateSub?.remove ? appStateSub.remove() : undefined;
    };
  }, [showSplash]);

  useEffect(() => {
    if (!showSplash) return;
    const t = setTimeout(() => {
      setShowSplash(false);
    }, 6000);
    return () => clearTimeout(t);
  }, [showSplash]);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <WebViewScreen onWebReady={() => setShowSplash(false)} />
      {showSplash && <SplashScreen />}
    </SafeAreaProvider>
  );
}

function SplashScreen() {
  return (
    <View style={styles.splashContainer}>
      <Image
        source={require('./assets/images/app-icon.jpeg')}
        style={styles.logo}
        resizeMode="contain"
      />
      {/* <ActivityIndicator
        size="large"
        color="#4CAF50"
        style={styles.loader}
      /> */}
    </View>
  );
}

function WebViewScreen({ onWebReady }: { onWebReady?: () => void }) {
  const openInApp = async (url: string) => {
    try {
      if (await InAppBrowser.isAvailable()) {
        await InAppBrowser.open(url, {
          dismissButtonStyle: 'close',
          preferredBarTintColor: '#2E7D32',
          preferredControlTintColor: '#ffffff',
          animated: true,
          modalPresentationStyle: 'automatic',
          enableBarCollapsing: true,
          // iOS only
          ephemeralWebSession: true,
        });
        return;
      }
    } catch {}
    Linking.openURL(url).catch(() => {});
  };
  return (
    <SafeAreaView style={styles.container}>
      <WebView
        source={{ uri: 'https://e-ghars.ae/' }}
        style={styles.webview}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
          </View>
        )}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        originWhitelist={["*"]}
        onLoadEnd={() => {
          onWebReady?.();
        }}
        onLoadProgress={({ nativeEvent }) => {
          if (nativeEvent.progress > 0.1) {
            onWebReady?.();
          }
        }}
        onShouldStartLoadWithRequest={(req) => {
          const url = req?.url || '';
          const getHost = (u: string) => {
            const m = u.match(/^https?:\/\/([^\/]+)\/?.*/i);
            return m?.[1] || '';
          };
          const host = getHost(url);

          const sameOrigin = host === 'e-ghars.ae' || host.endsWith('.e-ghars.ae');
          if (sameOrigin) return true;

          // Allow Apple Sign In to work inside the WebView (fixes Guideline 2.1)
          if (host === 'appleid.apple.com') {
            return true;
          }

          const isGoogleOAuth = host === 'accounts.google.com' || url.includes('oauth2');
          const isIntent = url.startsWith('intent://');
          const isStripeCheckout = host === 'checkout.stripe.com';
          const isPayPal = host.endsWith('paypal.com');

          // Fix Guideline 3.2.2: Open donations/payments in external browser
          if (isStripeCheckout || isPayPal) {
            Linking.openURL(url).catch(() => {});
            return false;
          }

          if (isGoogleOAuth || isIntent) {
            setTimeout(() => {
              if (AppState.currentState === 'active') {
                openInApp(url);
              }
            }, 0);
            return false;
          }
          return true;
        }}
        onError={(syntheticEvent) => {
          // Log WebView errors to help diagnose foreground/background issues
          // eslint-disable-next-line no-console
          console.log('WebView onError', syntheticEvent?.nativeEvent);
          onWebReady?.();
        }}
        onHttpError={(syntheticEvent) => {
          // eslint-disable-next-line no-console
          console.log('WebView onHttpError', syntheticEvent?.nativeEvent);
          onWebReady?.();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f2f1ec',
  },
  splashContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f2f1ec',
  },
  logo: {
    resizeMode: 'contain',
     width: width * 0.9,
     height: width * 0.9,
    // maxWidth: 200,
    // maxHeight: 200,
    marginBottom: 30,
  },
  loader: {
    marginTop: 20,
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
});

export default App;
