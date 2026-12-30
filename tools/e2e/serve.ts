/** The whole game on one port with a throwaway database: npx tsx tools/e2e/serve.ts [port] */
import { startStack } from "../../apps/server/test/stack";
const port = Number(process.argv[2] ?? 8790);
// Voice stays off unless the RTK_ values are in the environment, so an ordinary run never uses up real voice minutes.
const s = await startStack({ port, pg: port - 3000, vars: Object.fromEntries(["RTK_ACCOUNT_ID", "RTK_APP_ID", "RTK_API_TOKEN"].map((k) => [k, process.env[k] ?? ""])) });
console.log(`READY ${s.base}`);
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => void s.stop().then(() => process.exit(0)));
setInterval(() => {}, 1e6);
