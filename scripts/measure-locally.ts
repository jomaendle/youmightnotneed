/**
 * Builds a package here and gzips the result, for a new package bundlephobia
 * refuses to answer for. Follows bundlephobia's method: the package's main
 * entry, minified for production, with peer dependencies left out.
 *
 * The numbers are close to bundlephobia's and not equal, because the bundler
 * is a different one. Every entry made here says `measured: "local"`.
 */
import { execFile } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { build } from "rolldown";

const run = promisify(execFile);

export async function measureLocally(
  pkg: string,
  version = "latest",
): Promise<{ gzip: number; raw: number; version: string; measured: "local" }> {
  const dir = mkdtempSync(join(tmpdir(), "ymnn-size-"));
  try {
    writeFileSync(join(dir, "package.json"), '{"private":true}');
    // The package is only ever bundled, so its install scripts never run.
    await run(
      "npm",
      [
        "install",
        "--ignore-scripts",
        "--legacy-peer-deps",
        "--no-audit",
        "--no-fund",
        `${pkg}@${version}`,
      ],
      { cwd: dir },
    );
    const manifest = JSON.parse(
      readFileSync(join(dir, "node_modules", pkg, "package.json"), "utf8"),
    ) as { version: string; peerDependencies?: Record<string, string> };
    const peers = Object.keys(manifest.peerDependencies ?? {});

    const src = join(dir, "src");
    mkdirSync(src);
    const input = join(src, "entry.js");
    const name = JSON.stringify(pkg);
    writeFileSync(input, `import * as all from ${name};\nexport { all };\n`);
    const unresolved: string[] = [];
    const { output } = await build({
      input,
      cwd: dir,
      write: false,
      // The bundler leaves an import it cannot find out of the bundle and only
      // warns, which would record a size that is too small.
      onLog: (_level, log) => {
        if (log.code === "UNRESOLVED_IMPORT") unresolved.push(log.message);
      },
      platform: "browser",
      external: (id) => peers.some((p) => id === p || id.startsWith(`${p}/`)),
      transform: { define: { "process.env.NODE_ENV": '"production"' } },
      output: { minify: true, codeSplitting: false },
    });
    if (unresolved.length > 0) {
      throw new Error(`unresolved import: ${unresolved.join("; ")}`);
    }
    const code = output
      .map((file) => (file.type === "chunk" ? file.code : ""))
      .join("");
    return {
      gzip: gzipSync(code).length,
      raw: Buffer.byteLength(code),
      version: manifest.version,
      measured: "local",
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
