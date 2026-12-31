import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, View } from "react-native";
import { askToInstall, canAsk, device } from "../lib/install";
import { APK } from "../lib/platform";
import { tell } from "../lib/words";
import { Btn, Page, Panel, Row, T, Title } from "../ui/kit";
import { C } from "../ui/theme";

const Steps = ({ list }: { list: string[] }) => <View style={{ gap: 9 }}>{list.map((s, n) => <Row key={s} gap={12} style={{ alignItems: "flex-start" }}><T face="heavy" color={C.lamp} style={{ width: 20 }}>{`${n + 1}`}</T><T style={{ flex: 1 }}>{s}</T></Row>)}</View>;
/** How to have the game on a phone's home screen. */
export default function Get() {
  const go = useRouter(), [added, setAdded] = useState(false);
  const android = (
    <Panel key="android" style={{ gap: 14 }}>
      <Title size={23}>Android</Title>
      <T color={C.mute}>{tell("Download the app and open the file. Your progress is the same as on the web if you sign in with an account.")}</T>
      <Btn kind="gold" icon="download" title="Download for Android" onPress={() => void Linking.openURL(APK)} testID="get-apk" />
      <Steps list={[tell("Open tuntun.apk when the download is done."), tell("If your phone asks, allow your browser to install apps."), tell("Tap Install, then open Tuntun.")]} />
      {canAsk() ? <><T size={15} color={C.mute}>{tell("Or put the web version on your home screen, without downloading anything.")}</T><Btn small title={added ? "Added" : "Add to home screen"} disabled={added} onPress={() => void askToInstall().then(setAdded)} testID="add-home" /></> : null}
    </Panel>
  );
  const iphone = (
    <Panel key="iphone" style={{ gap: 14 }}>
      <Title size={23}>iPhone and iPad</Title>
      <T color={C.mute}>{tell("Apple only allows apps from its own store, so add the game to your home screen. It opens full screen, like an app.")}</T>
      <Steps list={[tell("Open this page in Safari."), tell("Tap Share, then Add to Home Screen."), tell("Open Tuntun from your home screen and hold the phone sideways.")]} />
    </Panel>
  );
  return <Page title="Get the app" onBack={() => (go.canGoBack() ? go.back() : go.replace("/"))} width={640} testID="get">{device === "iphone" ? [iphone, android] : [android, iphone]}</Page>;
}
