// A bad connection for testing: node tools/slow-net.mjs <listen port> <target port> [one-way ms=90] [jitter ms=40] [kilobits per second=1600]
import net from "node:net";
const [listen, target, ms = 90, jitter = 40, kbps = 1600] = process.argv.slice(2).map(Number);
/** Bytes leave no faster than the line allows, and arrive late, but always in order. */
const lag = (from, to) => {
  let free = 0, last = 0, over = false, timer = null; const queue = [];
  const send = () => {
    timer = null; while (queue.length && queue[0].at <= Date.now()) { const { d } = queue.shift(); if (!to.destroyed) to.write(d); }
    if (queue.length) timer = setTimeout(send, Math.max(1, queue[0].at - Date.now())); else if (over) to.end();
  };
  from.on("data", (d) => {
    const now = Date.now(); free = Math.max(now, free) + (d.length * 8) / kbps; last = Math.max(last, free + ms + Math.random() * jitter);
    queue.push({ at: last, d }); timer ??= setTimeout(send, last - now);
    if (free - now > 400) { from.pause(); setTimeout(() => from.resume(), free - now - 200); }
  });
  const finish = () => { over = true; if (!queue.length) to.end(); };
  from.on("end", finish); from.on("close", finish); from.on("error", () => to.destroy());
};
net.createServer((a) => { const b = net.connect(target, "127.0.0.1"); lag(a, b); lag(b, a); }).listen(listen, "127.0.0.1", () => console.log(`http://127.0.0.1:${listen} is http://127.0.0.1:${target}, ${ms} to ${ms + jitter} ms each way at ${kbps} kbit/s`));
