// Makes the RealtimeKit app and the audio-only preset that the Worker uses. Safe to run again.
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env, NAME = process.env.RTK_APP_NAME || "tuntun", PRESET = "tuntun_voice";
if (!account || !token) { console.error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN first."); process.exit(1); }
const call = async (path, body) => {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/realtime/kit${path}`, { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const d = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${JSON.stringify(d?.errors ?? d?.error ?? "")}`);
  return d.data ?? d.result;
};
const app = (await call("/apps")).find((a) => a.name === NAME) ?? await call("/apps", { name: NAME }).then((r) => r.app ?? r);
const presets = await call(`/${app.id}/presets`);
if (!presets.some((p) => p.name === PRESET)) {
  const like = presets.find((p) => p.name === "group_call_participant"), { permissions, ui, config } = await call(`/${app.id}/presets/${like.id}`);
  await call(`/${app.id}/presets`, { name: PRESET, ui, config: { ...config, view_type: "AUDIO_ROOM" }, permissions: { // the room type also decides the price: voice is billed at a quarter of video
    ...permissions, can_edit_display_name: false, can_record: false, can_livestream: false, transcription_enabled: false,
    media: { audio: { can_produce: "ALLOWED" }, video: { can_produce: "NOT_ALLOWED" }, screenshare: { can_produce: "NOT_ALLOWED" } },
    chat: { public: { can_send: false, text: false, files: false }, private: { can_send: false, can_receive: false, text: false, files: false } },
    polls: { can_create: false, can_vote: false, can_view: false }, plugins: { can_close: false, can_start: false, can_edit_config: false, config: {} },
  } });
}
console.log(`RTK_ACCOUNT_ID=${account}\nRTK_APP_ID=${app.id}\npreset: ${PRESET}`);
