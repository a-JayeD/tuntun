import { QUICK_PHRASES } from "@tuntun/content";
import { useEffect, useRef, useState } from "react";
import { ScrollView, type ScrollViewInstance, TextInput, View } from "react-native";
import { TOUCH } from "../lib/platform";
import { spoken, words } from "../lib/words";
import { partnerOf, room, useRoom } from "../state/room";
import { Btn, IconBtn, Row, Sheet, T } from "./kit";
import { C, SEAT, useSkin } from "./theme";

/** The web version of the text box knows only the older name for "stay in the box after sending". */
const KEEP_TYPING = { blurOnSubmit: false } as object;

/** Everything voice can do, in writing. */
export function ChatSheet({ open, onClose }: { open: boolean; onClose(): void }) {
  const { chat, seat, lobby } = useRoom(), [text, setText] = useState(""), s = useSkin(), list = useRef<ScrollViewInstance>(null), mate = partnerOf(lobby, seat);
  useEffect(() => { if (open) room.readChat(); }, [open, chat.length]);
  const send = () => { const t = text.trim(); if (!t) return; room.chat(t.slice(0, 300)); setText(""); };
  return (
    <Sheet open={open} onClose={onClose} title={mate ? `Notes to ${mate.name}` : "Notes"} testID="chat-sheet" foot={<Row gap={8}><TextInput testID="chat-input" accessibilityLabel={spoken("Write a message")} value={text} onChangeText={setText} maxLength={300} onSubmitEditing={send} submitBehavior="submit" {...KEEP_TYPING} placeholder={words("Write a message")} placeholderTextColor={C.dim} autoFocus={!TOUCH} style={{ flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: s.line, paddingHorizontal: 14, color: C.text, fontFamily: s.font("medium"), fontSize: 17 * s.scale }} /><Btn title="Send" kind="gold" onPress={send} disabled={!text.trim()} testID="chat-send" /></Row>}>
      <ScrollView ref={list} style={{ maxHeight: 260 }} contentContainerStyle={{ gap: 8 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}>
        {chat.length ? chat.map((m) => { const mine = m.seat === seat; return <View key={m.id} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "82%", borderRadius: 13, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: "#16303f", borderLeftWidth: mine ? 0 : 3, borderRightWidth: mine ? 3 : 0, borderColor: SEAT[m.seat] }}><T raw>{m.text}</T></View>; }) : <T color={C.mute}>Nothing written yet. Messages stay between the two of you.</T>}
      </ScrollView>
      <Row wrap gap={7}>{QUICK_PHRASES.map((q) => <Btn key={q.id} small title={words(q.text)} onPress={() => { room.quick(q.id); onClose(); }} />)}</Row>
    </Sheet>
  );
}
export function ChatButton({ size }: { size?: number }) { const [open, setOpen] = useState(false), unread = useRoom((s) => s.unread); return <><IconBtn icon="chat" label="Text chat and quick phrases" size={size ?? 42} badge={unread} onPress={() => setOpen(true)} testID="open-chat" /><ChatSheet open={open} onClose={() => setOpen(false)} /></>; }
