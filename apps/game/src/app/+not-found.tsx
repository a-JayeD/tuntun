import { useRouter } from "expo-router";
import { View } from "react-native";
import { useSession } from "../state/session";
import { Backdrop } from "../ui/backdrop";
import { Btn, Panel, T, Title } from "../ui/kit";

export default function Lost() {
  const go = useRouter(), signedIn = useSession((s) => s.status === "in");
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 20 }} testID="lost">
      <Backdrop shade={0.4} />
      <Panel pad={24} style={{ width: "100%", maxWidth: 440, gap: 16 }}>
        <Title size={26}>There is no station here</Title>
        <T>The map ends a little before this point. Nothing of yours is lost.</T>
        <Btn kind="gold" title={signedIn ? "Back to the map" : "Back to the lighthouse"} onPress={() => go.replace(signedIn ? "/map" : "/")} />
      </Panel>
    </View>
  );
}
