import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import type { WebViewNavigation } from "react-native-webview";

const CONECTIDA_URL = "https://conectida.vercel.app";

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const handleNavigationChange = useCallback((navigation: WebViewNavigation) => {
    canGoBackRef.current = navigation.canGoBack;
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBackRef.current) {
        webViewRef.current?.goBack();
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, []);

  const retry = () => {
    setLoadError(false);
    setLoading(true);
    webViewRef.current?.reload();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#fbfaf6" />
      <View style={styles.container}>
        <WebView
          ref={webViewRef}
          source={{ uri: CONECTIDA_URL }}
          style={styles.webView}
          originWhitelist={["https://*", "http://*"]}
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures
          pullToRefreshEnabled
          onLoadStart={() => {
            setLoading(true);
            setLoadError(false);
          }}
          onLoadEnd={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setLoadError(true);
          }}
          onHttpError={(event) => {
            if (event.nativeEvent.statusCode >= 500) {
              setLoading(false);
              setLoadError(true);
            }
          }}
          onNavigationStateChange={handleNavigationChange}
          onShouldStartLoadWithRequest={(request) => {
            if (request.url.startsWith("https://") || request.url.startsWith("http://")) {
              return true;
            }
            Linking.openURL(request.url).catch(() => undefined);
            return false;
          }}
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#0f5c4d" />
              <Text style={styles.loadingText}>Loading Conectida…</Text>
            </View>
          )}
          startInLoadingState
          cacheEnabled
          mixedContentMode="never"
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction
          applicationNameForUserAgent="ConectidaAndroid"
        />

        {loading && !loadError && (
          <View pointerEvents="none" style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#0f5c4d" />
            <Text style={styles.loadingText}>Loading Conectida…</Text>
          </View>
        )}

        {loadError && (
          <View style={styles.errorOverlay}>
            <View style={styles.logoMark}>
              <Text style={styles.logoLetter}>C</Text>
            </View>
            <Text style={styles.errorTitle}>Couldn't load Conectida</Text>
            <Text style={styles.errorMessage}>
              Check your internet connection and try again.
            </Text>
            <Pressable accessibilityRole="button" onPress={retry} style={styles.retryButton}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fbfaf6",
  },
  container: {
    flex: 1,
    backgroundColor: "#fbfaf6",
  },
  webView: {
    flex: 1,
    backgroundColor: "#fbfaf6",
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fbfaf6",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fbfaf6",
  },
  loadingText: {
    marginTop: 12,
    color: "#52645d",
    fontSize: 14,
    fontWeight: "600",
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: "#fbfaf6",
  },
  logoMark: {
    width: 58,
    height: 58,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0f5c4d",
    marginBottom: 20,
  },
  logoLetter: {
    color: "#ffffff",
    fontSize: 30,
    fontWeight: "800",
  },
  errorTitle: {
    color: "#183b32",
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center",
  },
  errorMessage: {
    color: "#68776f",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 9,
  },
  retryButton: {
    minHeight: 48,
    minWidth: 140,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: "#0f5c4d",
    paddingHorizontal: 24,
    marginTop: 24,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
});
