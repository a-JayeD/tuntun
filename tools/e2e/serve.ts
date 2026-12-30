/** The whole game on one port with a throwaway database: npx tsx tools/e2e/serve.ts [port] */
import { startStack } from "../../apps/server/test/stack";
const port = Number(process.argv[2] ?? 8790);
const s = await startStack({ port, pg: port - 3000 });
console.log(`READY ${s.base}`);
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => void s.stop().then(() => process.exit(0)));
setInterval(() => {}, 1e6);
