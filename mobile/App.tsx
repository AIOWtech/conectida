import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Linking,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";

const CONECTIDA_URL = "https://conectida.vercel.app";

function ConectidaLoader() {
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 1250,
        useNativeDriver: true,
      }),
    );

    animation.start();
    return () => animation.stop();
  }, [rotation]);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["45deg", "405deg"],
  });

  return (
    <View style={styles.loadingOverlay}>
      <View style={styles.logoTile}>
        <View style={styles.logoRing} />
        <Animated.View
          pointerEvents="none"
          style={[styles.orbit, { transform: [{ rotate: spin }] }]}
        >
          <View style={styles.orbitDot} />
        </Animated.View>
      </View>
      <Text style={styles.loadingText}>Loading Conectida…</Text>
    </View>
  );
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [loadError, setLoadError] = useState(false);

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
      <StatusBar style="light" backgroundColor="#003f35" />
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
            setLoadError(false);
            // Only cover the WebView during the first page load. Later in-app
            // navigation should not bring the native splash back over the page.
            if (!hasLoadedOnce) setLoading(true);
          }}
          onLoadEnd={() => {
            setHasLoadedOnce(true);
            setLoading(false);
          }}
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
          onNavigationStateChange={(navigation) => {
            canGoBackRef.current = navigation.canGoBack;
          }}
          onShouldStartLoadWithRequest={(request) => {
            if (request.url.startsWith("https://") || request.url.startsWith("http://")) {
              return true;
            }
            Linking.openURL(request.url).catch(() => undefined);
            return false;
          }}
          cacheEnabled
          mixedContentMode="never"
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction
          applicationNameForUserAgent="ConectidaAndroid"
        />

        {loading && !loadError && <ConectidaLoader />}

        {loadError && (
          <View style={styles.errorOverlay}>
            <View style={styles.logoTileSmall}>
              <View style={styles.logoRingSmall} />
              <View style={styles.logoDotSmall} />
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
    backgroundColor: "#003f35",
  },
  container: {
    flex: 1,
    backgroundColor: "#003f35",
  },
  webView: {
    flex: 1,
    backgroundColor: "#fbfaf6",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#003f35",
  },
  logoTile: {
    width: 280,
    height: 280,
    maxWidth: "78%",
    maxHeight: "78%",
    borderRadius: 66,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#00745d",
    shadowColor: "#00a982",
    shadowOpacity: 0.28,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  logoRing: {
    position: "absolute",
    width: 178,
    height: 178,
    borderRadius: 89,
    borderWidth: 21,
    borderColor: "#ffffff",
  },
  orbit: {
    position: "absolute",
    width: 210,
    height: 210,
    alignItems: "center",
  },
  orbitDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#ffb000",
    marginTop: 0,
    shadowColor: "#ffb000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  loadingText: {
    marginTop: 30,
    color: "#e8f5ef",
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: "#003f35",
  },
  logoTileSmall: {
    width: 58,
    height: 58,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#00745d",
    marginBottom: 20,
  },
  logoRingSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 5,
    borderColor: "#ffffff",
  },
  logoDotSmall: {
    position: "absolute",
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#ffb000",
    top: 9,
    right: 9,
  },
  errorTitle: {
    color: "#ffffff",
    fontSize: 21,
    fontWeight: "800",
    textAlign: "center",
  },
  errorMessage: {
    color: "#c4d8d0",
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
    backgroundColor: "#ffb000",
    paddingHorizontal: 24,
    marginTop: 24,
  },
  retryText: {
    color: "#173c32",
    fontSize: 14,
    fontWeight: "800",
  },
});
