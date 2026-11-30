import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkRelease,
  publishCommands,
  readPlan,
  registryInstalls,
} from "./release-rules.ts";

const root = process.cwd();
const argv = process.argv.slice(2);
const mode = argv.find(
  (arg) => arg === "--dry-run" || arg === "--publish" || arg === "--smoke",
);
const tagAt = argv.indexOf("--tag");
const tag = tagAt >= 0 ? argv[tagAt + 1] : process.env.RELEASE_TAG || undefined;

function fail(message) {
  process.stderr.write(`release: ${message}\n`);
  process.exit(1);
}

function run(command, args, options = {}) {
  execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });
}

function output(command, args) {
  return execFileSync(command, args, {
    cwd: root,
    encoding: "utf8",
  }).trim();
}

function plan() {
  const errors = checkRelease(root, tag);
  if (errors.length > 0) {
    fail(errors.join("\nrelease: "));
  }
  return readPlan(root);
}

function printDryRun(next) {
  const installs = registryInstalls(next);
  process.stdout.write(`release: dry run for ${next.version}\n`);
  process.stdout.write(`release: npm ${next.npmName}@${next.version}\n`);
  process.stdout.write(`release: dart ${next.dartName} ${next.version}\n`);
  process.stdout.write(`release: go ${next.goModule}@v${next.version}\n`);
  process.stdout.write(`release: would tag ${next.goTag}\n`);
  for (const step of publishCommands()) {
    process.stdout.write(
      `release: would run ${step.command} ${step.args.join(" ")}\n`,
    );
  }
  process.stdout.write(`release: smoke would run ${installs.npm}\n`);
  process.stdout.write(`release: smoke would run ${installs.dart}\n`);
  process.stdout.write(`release: smoke would run ${installs.go}\n`);
}

function publish(next) {
  if (tag === undefined) {
    fail("--publish needs --tag vX.Y.Z");
  }
  for (const step of publishCommands()) {
    run(step.command, step.args, {
      cwd: join(root, step.cwd),
    });
  }
  const remote = output("git", [
    "ls-remote",
    "--tags",
    "origin",
    `refs/tags/${next.goTag}`,
  ]);
  const head = output("git", ["rev-parse", "HEAD"]);
  if (remote !== "") {
    const [sha] = remote.split(/\s+/);
    if (sha !== head) {
      fail(`${next.goTag} already points to another commit`);
    }
    process.stdout.write(`release: ${next.goTag} already exists\n`);
    return;
  }
  run("git", ["tag", next.goTag]);
  run("git", ["push", "origin", `refs/tags/${next.goTag}`]);
}

async function retry(label, action, attempts = 18) {
  let last;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return action();
    } catch (error) {
      last = error;
      process.stderr.write(
        `release: ${label} attempt ${attempt} failed, retrying\n`,
      );
      await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
  }
  throw last;
}

async function smoke(next) {
  const temp = mkdtempSync(join(tmpdir(), "address-block-smoke-"));
  const spec = join(root, "spec");
  try {
    const npmDir = join(temp, "npm");
    mkdirSync(npmDir);
    writeFileSync(
      join(npmDir, "package.json"),
      JSON.stringify({ name: "address-block-smoke", private: true, type: "module" }),
    );
    writeFileSync(
      join(npmDir, "check.mjs"),
      readFileSync(join(root, "scripts/release/npm-smoke.mjs")),
    );
    await retry("npm install", () =>
      run("npm", ["install", "--ignore-scripts", `${next.npmName}@${next.version}`], {
        cwd: npmDir,
      }),
    );
    run(process.execPath, ["check.mjs", spec], { cwd: npmDir });

    const dartDir = join(temp, "dart");
    mkdirSync(dartDir);
    writeFileSync(
      join(dartDir, "pubspec.yaml"),
      [
        "name: address_block_smoke",
        "publish_to: none",
        "environment:",
        "  sdk: ^3.4.0",
        "dependencies:",
        `  ${next.dartName}: ${next.version}`,
        "",
      ].join("\n"),
    );
    writeFileSync(
      join(dartDir, "check.dart"),
      readFileSync(join(root, "scripts/release/dart-smoke.dart")),
    );
    await retry("dart pub get", () =>
      run("dart", ["pub", "get"], { cwd: dartDir }),
    );
    run("dart", ["run", "check.dart", spec], { cwd: dartDir });

    const bin = join(temp, "bin");
    mkdirSync(bin);
    await retry("go install", () =>
      run("go", ["install", `${next.goPackage}@v${next.version}`], {
        env: { ...process.env, GOBIN: bin },
      }),
    );
    run(join(bin, "verify-2"), [
      "-grid",
      join(spec, "bands-2.json"),
      "-grid-vectors",
      `${join(spec, "grid-vectors-3.json")},${join(spec, "grid-vectors-4.json")}`,
      "-vectors",
      join(spec, "vectors-2.json"),
      "-words",
      join(spec, "words-4.txt"),
    ]);
    process.stdout.write(
      "release: smoke passed for npm, pub.dev and the Go proxy\n",
    );
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const next = plan();
if (mode === "--dry-run") {
  printDryRun(next);
} else if (mode === "--publish") {
  publish(next);
} else if (mode === "--smoke") {
  await smoke(next);
} else {
  fail("use --dry-run, --publish --tag vX.Y.Z, or --smoke");
}
