import fs from "fs";
import os from "os";
import path from "path";
import ssh2 from "ssh2";
import pty from "node-pty";

const { Server } = ssh2;

const publicPort = Number(process.env.PUBLIC_CV_PORT || 2222);
const adminPort = Number(process.env.ADMIN_CV_PORT || 6722);
const adminUser = process.env.ADMIN_USER || "admin";
const adminPassword = process.env.ADMIN_PASSWORD || "change-me";
const hostKeyPath =
  process.env.HOST_KEY_PATH || "./host_keys/ssh_host_ed25519_key";

function readHostKey() {
  if (!fs.existsSync(hostKeyPath)) {
    console.error(`Host key not found: ${hostKeyPath}`);
    console.error("Run docker-entrypoint.sh or generate host key first.");
    process.exit(1);
  }

  return fs.readFileSync(hostKeyPath);
}

function spawnTerminal(command: string, cols: number, rows: number) {
  return pty.spawn("npm", ["run", command], {
    name: "xterm-256color",
    cols,
    rows,
    cwd: process.cwd(),
    env: {
      ...process.env,
      TERM: "xterm-256color",
      FORCE_COLOR: "1"
    }
  });
}

function startPublicServer(privateKey: Buffer) {
  const server = new Server(
    {
      hostKeys: [privateKey]
    },
    (client) => {
      client.on("authentication", (ctx) => {
        ctx.accept();
      });

      client.on("ready", () => {
        client.on("session", (accept) => {
          const session = accept();

          let term: ReturnType<typeof spawnTerminal> | null = null;
          let cols = 120;
          let rows = 40;

          session.on("pty", (acceptPty, _reject, info) => {
            cols = info.cols || cols;
            rows = info.rows || rows;
            acceptPty?.();
          });

          session.on("window-change", (_accept, _reject, info) => {
            if (term) {
              term.resize(info.cols || cols, info.rows || rows);
            }
          });

          session.on("shell", (acceptShell) => {
            const stream = acceptShell();

            term = spawnTerminal("dev", cols, rows);

            term.onData((data) => {
              stream.write(data);
            });

            term.onExit(() => {
              stream.exit(0);
              stream.end();
            });

            stream.on("data", (data: Buffer) => {
              term?.write(data.toString());
            });

            stream.on("close", () => {
              term?.kill();
            });
          });
        });
      });
    }
  );

  server.listen(publicPort, "0.0.0.0", () => {
    console.log(`Public CV SSH server running on port ${publicPort}`);
  });
}

function startAdminServer(privateKey: Buffer) {
  const server = new Server(
    {
      hostKeys: [privateKey]
    },
    (client) => {
      client.on("authentication", (ctx) => {
        if (
          ctx.method === "password" &&
          ctx.username === adminUser &&
          ctx.password === adminPassword
        ) {
          ctx.accept();
          return;
        }

        ctx.reject(["password"]);
      });

      client.on("ready", () => {
        client.on("session", (accept) => {
          const session = accept();

          let term: ReturnType<typeof spawnTerminal> | null = null;
          let cols = 120;
          let rows = 40;

          session.on("pty", (acceptPty, _reject, info) => {
            cols = info.cols || cols;
            rows = info.rows || rows;
            acceptPty?.();
          });

          session.on("window-change", (_accept, _reject, info) => {
            if (term) {
              term.resize(info.cols || cols, info.rows || rows);
            }
          });

          session.on("shell", (acceptShell) => {
            const stream = acceptShell();

            term = spawnTerminal("admin", cols, rows);

            term.onData((data) => {
              stream.write(data);
            });

            term.onExit(() => {
              stream.exit(0);
              stream.end();
            });

            stream.on("data", (data: Buffer) => {
              term?.write(data.toString());
            });

            stream.on("close", () => {
              term?.kill();
            });
          });
        });
      });
    }
  );

  server.listen(adminPort, "0.0.0.0", () => {
    console.log(`Admin CV SSH server running on port ${adminPort}`);
    console.log(`Admin username: ${adminUser}`);
  });
}

fs.mkdirSync(path.dirname(hostKeyPath), { recursive: true });
fs.mkdirSync("./data", { recursive: true });

const privateKey = readHostKey();

console.log(`Running on ${os.hostname()}`);
startPublicServer(privateKey);
startAdminServer(privateKey);