import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TOUCH } from "../lib/platform";
import { useSession } from "../state/session";
import { Backdrop } from "../ui/backdrop";
import { Btn, Field, IconBtn, Note, Panel, Pick, T, Title, useTask } from "../ui/kit";
import { C, useSpace } from "../ui/theme";
import { words } from "../lib/words";

type Mode = "guest" | "register" | "login";
export default function Enter() {
  const q = useLocalSearchParams<{ mode?: Mode; code?: string }>(), go = useRouter(), i = useSafeAreaInsets(), { short } = useSpace(), { me, claim, guest, login, register } = useSession(), claiming = !!me?.guest;
  const [mode, setMode] = useState<Mode>(claiming ? "register" : q.mode ?? "guest"), [name, setName] = useState(""), [email, setEmail] = useState(""), [password, setPassword] = useState(""), [bad, setBad] = useState<Record<string, string>>({}), task = useTask();
  const submit = () => {
    const b: Record<string, string> = {};
    if (!claiming && mode !== "login" && name.trim().length < 2) b.name = "Use at least two letters.";
    if (mode !== "guest") { if (!/^\S+@\S+\.\S+$/.test(email.trim())) b.email = "That doesn't look like an email address."; if (mode === "register" ? password.length < 8 : !password) b.password = mode === "register" ? "Use at least eight characters." : "Enter your password."; }
    setBad(b); if (Object.keys(b).length) return;
    void task.run(async () => {
      if (claiming) { await claim(email.trim(), password); go.back(); return; }
      if (mode === "guest") await guest(name.trim()); else if (mode === "register") await register(name.trim(), email.trim(), password); else await login(email.trim(), password);
      const after = q.code ? `/i/${q.code}` : "/map";
      go.replace((mode === "login" ? after : `/character?first=1${q.code ? `&code=${q.code}` : ""}`) as never);
    });
  };
  return (
    <View style={{ flex: 1 }}>
      <Backdrop shade={0.45} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 18, paddingTop: (short ? 16 : 70) + i.top, paddingBottom: 24 + i.bottom }} keyboardShouldPersistTaps="handled">
          <Panel style={{ width: "100%", maxWidth: 440, gap: short ? 11 : 16 }} pad={short ? 16 : 22}>
            <Title size={27}>{claiming ? "Keep your progress" : mode === "login" ? "Welcome back" : "Who is travelling?"}</Title>
            {claiming ? <T color={C.mute}>Add an email and password, and this traveller will be waiting on any device you sign in on.</T> : <Pick<Mode> label="" value={mode} onChange={(m) => { setMode(m); setBad({}); task.setError(null); }} small options={[{ value: "guest", label: "Just play" }, { value: "register", label: "New account" }, { value: "login", label: "Sign in" }]} />}
            {!claiming && mode !== "login" ? <Field label="Your name" value={name} onChangeText={setName} maxLength={20} autoFocus={!TOUCH} error={bad.name} placeholder={words("What should they call you?")} autoComplete="nickname" testID="name" onSubmitEditing={mode === "guest" ? submit : undefined} /> : null}
            {mode !== "guest" ? <>
              <Field label="Email" value={email} onChangeText={setEmail} error={bad.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" testID="email" />
              <Field label="Password" value={password} onChangeText={setPassword} error={bad.password} secureTextEntry autoComplete={mode === "login" ? "current-password" : "new-password"} help={mode === "register" ? "Eight characters or more." : undefined} testID="password" onSubmitEditing={submit} />
            </> : <T size={15} color={C.mute}>No sign-up needed. Your progress stays on this device until you add an email.</T>}
            {task.error ? <Note tone="bad">{task.error}</Note> : null}
            <Btn kind="gold" title={claiming ? "Save my progress" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Start playing"} busy={task.busy} onPress={submit} testID="submit" />
          </Panel>
        </ScrollView>
      </KeyboardAvoidingView>
      <IconBtn icon="back" label="Back" onPress={() => (go.canGoBack() ? go.back() : go.replace("/"))} style={{ position: "absolute", left: 14 + i.left, top: 14 + i.top }} />
    </View>
  );
}
