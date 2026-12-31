import { AlegreyaSans_400Regular } from "@expo-google-fonts/alegreya-sans/400Regular";
import { AlegreyaSans_500Medium } from "@expo-google-fonts/alegreya-sans/500Medium";
import { AlegreyaSans_700Bold } from "@expo-google-fonts/alegreya-sans/700Bold";
import { AlegreyaSans_800ExtraBold } from "@expo-google-fonts/alegreya-sans/800ExtraBold";
import { IMFellEnglish_400Regular } from "@expo-google-fonts/im-fell-english/400Regular";
import { IMFellEnglish_400Regular_Italic } from "@expo-google-fonts/im-fell-english/400Regular_Italic";
import { Kalam_400Regular } from "@expo-google-fonts/kalam/400Regular";
import { YoungSerif_400Regular } from "@expo-google-fonts/young-serif/400Regular";
import { useFonts } from "expo-font";
import { NavigationBar } from "expo-navigation-bar";
import { Stack, usePathname, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSoundHost } from "../audio/useSoundHost";
import { WEB } from "../lib/platform";
import { room, useRoom } from "../state/room";
import { useSession, useSettings } from "../state/session";
import { BANGLA_FONTS } from "../ui/bangla-font";
import { Sideways } from "../ui/sideways";
import { Toasts } from "../ui/toasts";
import { Doorbell } from "../ui/together";
import { C } from "../ui/theme";
import { VoiceHost } from "../voice/VoiceHost";
import { useTalkKey } from "../voice/dock";

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Layout() {
  const [ready, failed] = useFonts({ AlegreyaSans_400Regular, AlegreyaSans_500Medium, AlegreyaSans_700Bold, AlegreyaSans_800ExtraBold, IMFellEnglish_400Regular, IMFellEnglish_400Regular_Italic, Kalam_400Regular, YoungSerif_400Regular, ...BANGLA_FONTS });
  const status = useSession((s) => s.status), go = ready || !!failed;
  useEffect(() => { void useSession.getState().boot(); }, []);
  useEffect(() => { if (go && status !== "loading") void SplashScreen.hideAsync().catch(() => {}); }, [go, status]);
  useEffect(() => {
    // The network or the app came back: do not sit out the rest of the retry delay.
    const back = () => room.nudge(), s = AppState.addEventListener("change", (a) => { if (a === "active") back(); });
    if (Platform.OS === "web") window.addEventListener("online", back);
    return () => { s.remove(); if (Platform.OS === "web") window.removeEventListener("online", back); };
  }, []);
  if (!go || status === "loading") return <View style={{ flex: 1, backgroundColor: C.deep }} />;
  return <Shell />;
}
function Shell() {
  useSoundHost(); useTalkKey(); useFollow();
  const signedIn = useSession((s) => s.status === "in"), hasRoom = useRoom((s) => !!s.duoId), { access } = useSettings();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider>
      {/* Nothing of the phone's own over the story: a swipe from the edge brings the clock and the buttons back for a moment. */}
      <StatusBar style="light" hidden={!WEB} />{WEB ? null : <NavigationBar hidden />}
      <View style={{ flex: 1, backgroundColor: C.deep }}>
        <Stack screenOptions={{ headerShown: false, animation: access.reduceMotion ? "none" : "fade", contentStyle: { backgroundColor: C.deep } }}>
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="map" /><Stack.Screen name="together" /><Stack.Screen name="lobby" /><Stack.Screen name="character" /><Stack.Screen name="voice" /><Stack.Screen name="album" /><Stack.Screen name="progress" /><Stack.Screen name="play" options={{ gestureEnabled: false }} />
          </Stack.Protected>
        </Stack>
        {hasRoom ? <VoiceHost /> : null}
        <Doorbell />
        <Toasts />
        <Sideways />
      </View>
    </SafeAreaProvider></GestureHandlerRootView>
  );
}
/** The room decides where the pair are. When one of them starts a chapter or stops it, the other's screen follows. */
function useFollow() {
  const phase = useRoom((s) => s.lobby?.phase), path = usePathname(), go = useRouter();
  useEffect(() => {
    if (phase === "playing" && path === "/lobby") go.replace("/play");
    if (phase === "lobby" && path === "/play") go.replace("/lobby");
  }, [phase, path, go]);
}
