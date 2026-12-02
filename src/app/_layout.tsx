import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  Figtree_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/figtree";
import { IBMPlexMono_400Regular, IBMPlexMono_600SemiBold } from "@expo-google-fonts/ibm-plex-mono";
import { ReemKufi_700Bold } from "@expo-google-fonts/reem-kufi";
import { Fraunces_700Bold_Italic } from "@expo-google-fonts/fraunces";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { Platform, View, useWindowDimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { StoreProvider } from "../data/store";
import { APP_MAX_WIDTH } from "../layout";
import { color } from "../theme";

// Web only: inputs draw their own focus state (the sunken field), so drop the browser's ring.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const css = document.createElement('style');
  css.textContent = 'input:focus, textarea:focus { outline: none; }';
  document.head.appendChild(css);
}

export default function RootLayout() {
  // The single-file web preview ships its fonts inline (scripts/pack-web.mjs) and sets this flag.
  const inlineFonts = Platform.OS === 'web' && typeof window !== 'undefined' && (window as unknown as { __SUFRA_INLINE_FONTS?: boolean }).__SUFRA_INLINE_FONTS;
  const [loaded, fontError] = useFonts(inlineFonts ? {} : {
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_800ExtraBold,
    ReemKufi_700Bold,
    IBMPlexMono_400Regular,
    IBMPlexMono_600SemiBold,
    Fraunces_700Bold_Italic,
    // Archivo at 75% width, weight 800, cut from the variable font (assets/fonts).
    ArchivoCondensed_800: require("../../assets/fonts/ArchivoCondensed_800.ttf"),
  });

  const { width } = useWindowDimensions();
  const wide = Platform.OS === "web" && width > APP_MAX_WIDTH;

  if (!loaded)
    return <View style={{ flex: 1, backgroundColor: color.paper }} />;

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        {/* On wide web screens the app is a centred phone-width column, not a stretched phone. */}
        <View style={{ flex: 1, backgroundColor: color.sunken }}>
          <View
            style={[
              { flex: 1, width: "100%", backgroundColor: color.paper },
              wide && {
                maxWidth: APP_MAX_WIDTH,
                alignSelf: "center",
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderColor: color.line,
              },
            ]}
          >
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: color.paper },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="restaurant/[id]" />
              <Stack.Screen name="user/[id]" />
              <Stack.Screen name="post/[id]" />
              <Stack.Screen name="welcome" options={{ animation: "fade" }} />
              <Stack.Screen name="order" />
              <Stack.Screen name="friends" />
              <Stack.Screen name="people" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="edit-profile" options={{ presentation: "modal" }} />
              <Stack.Screen name="leaderboard" />
              <Stack.Screen name="list/[id]" />
              <Stack.Screen name="guide/[key]" />
              <Stack.Screen name="search" options={{ animation: "fade" }} />
              <Stack.Screen name="new-list" options={{ presentation: "modal" }} />
              <Stack.Screen name="rate" options={{ presentation: "modal" }} />
              <Stack.Screen name="recap" options={{ presentation: "fullScreenModal", animation: "fade" }} />
            </Stack>
          </View>
        </View>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
