import { useRouter } from "expo-router";
import { View } from "react-native";
import { useSession } from "../state/session";
import { useTogether } from "../state/together";
import { Btn, Page, Panel, Row, T, Title } from "../ui/kit";
import { SettingsBody } from "../ui/settings";
import { C } from "../ui/theme";

export default function Settings() {
  const go = useRouter(), { me, status, logout } = useSession();
  return (
    <Page title="Settings" onBack={() => (go.canGoBack() ? go.back() : go.replace("/"))} width={620} testID="settings">
      <Panel><SettingsBody /></Panel>
      {status === "in" ? <>
        <Panel style={{ gap: 12 }}>
          <Title size={21}>You</Title>
          <Row style={{ justifyContent: "space-between" }} wrap><View><T face="bold" size={18}>{me?.name}</T><T color={C.mute}>{`${me?.pronouns} · ${me?.handle}`}</T></View><Btn small title="Change how you look" onPress={() => go.push("/character")} /></Row>
          {me?.guest ? <><T>You are playing without an account, so this device is the only place your progress can be opened.</T><Btn title="Add an email and password" kind="gold" onPress={() => go.push("/enter")} testID="claim" /></> : <T color={C.mute}>{`Signed in as ${me?.email}`}</T>}
          <Btn title="Test your microphone" icon="mic" onPress={() => go.push("/voice")} testID="mic-test" />
          {me?.guest ? null : <Btn title="Sign out" kind="quiet" onPress={() => { useTogether.getState().clear(); void logout().then(() => go.replace("/")); }} />}
        </Panel>
      </> : null}
    </Page>
  );
}
