import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const VERSION = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const NPM_NAME = "address-block";
const DART_NAME = "address_block";
const GO_MODULE = "github.com/mcchukwu/address-block/spec";
const REPOSITORY = "github.com/mcchukwu/address-block";

interface PackageJson {
  name?: string;
  version?: string;
  private?: boolean;
  repository?: { url?: string } | string;
}

export interface Pins {
  release: string;
  grid: { version: string; files: Record<string, string> };
  address: { version: string; files: Record<string, string> };
}

export interface ReleasePlan {
  version: string;
  npmName: string;
  dartName: string;
  goModule: string;
  goPackage: string;
  goTag: string;
}

export interface ReleaseCommand {
  command: string;
  args: string[];
  cwd?: string;
}

function read(path: string): string {
  return readFileSync(path, "utf8");
}

function capture(text: string, pattern: RegExp): string | undefined {
  return text.match(pattern)?.[1];
}

function repositoryOf(pkg: PackageJson | undefined): string {
  if (pkg === undefined) {
    return "";
  }
  if (typeof pkg.repository === "string") {
    return pkg.repository;
  }
  return pkg.repository?.url ?? "";
}

export function readPlan(root: string): ReleasePlan {
  const pkg = JSON.parse(
    read(join(root, "packages/npm/package.json")),
  ) as PackageJson;
  if (pkg.name === undefined || pkg.version === undefined) {
    throw new Error("packages/npm/package.json needs a name and version");
  }
  const pubspec = read(join(root, "packages/dart/pubspec.yaml"));
  const goMod = read(join(root, "spec/go.mod"));
  const dartName = capture(pubspec, /^name:\s*(\S+)/m);
  const goModule = capture(goMod, /^module\s+(\S+)/m);
  if (dartName === undefined || goModule === undefined) {
    throw new Error("cannot read the Dart package name or Go module path");
  }
  return {
    version: pkg.version,
    npmName: pkg.name,
    dartName,
    goModule,
    goPackage: `${goModule}/cmd/verify-2`,
    goTag: `spec/v${pkg.version}`,
  };
}

export function checkPins(root: string, pins: Pins): string[] {
  const errors: string[] = [];
  for (const section of [pins.grid, pins.address]) {
    for (const [file, expected] of Object.entries(section.files)) {
      let actual: string;
      try {
        actual = createHash("sha256")
          .update(readFileSync(join(root, "spec", file)))
          .digest("hex");
      } catch {
        errors.push(`${file} is missing`);
        continue;
      }
      if (actual !== expected) {
        errors.push(`${file} hash does not match the pin`);
      }
    }
  }
  return errors;
}

export function checkRelease(root: string, tag?: string): string[] {
  const errors: string[] = [];
  const plan = readPlan(root);
  const pins = JSON.parse(read(join(root, "spec/pins.json"))) as Pins;
  const npm = JSON.parse(
    read(join(root, "packages/npm/package.json")),
  ) as PackageJson;
  const rootPkg = JSON.parse(read(join(root, "package.json"))) as PackageJson;
  const pubspec = read(join(root, "packages/dart/pubspec.yaml"));

  if (!VERSION.test(plan.version)) {
    errors.push(`version ${plan.version} is not semver`);
  }
  if (pins.release !== plan.version) {
    errors.push(
      `pins release ${pins.release} does not match version ${plan.version}`,
    );
  }
  if (pins.grid.version !== "grid-2") {
    errors.push("pins grid version must be grid-2");
  }
  if (pins.address.version !== "cell-address-2") {
    errors.push("pins address version must be cell-address-2");
  }
  errors.push(...checkPins(root, pins));

  if (rootPkg.name !== NPM_NAME) {
    errors.push(`root package name must be ${NPM_NAME}`);
  }
  if (npm.name !== NPM_NAME) {
    errors.push(`npm package name must be ${NPM_NAME}`);
  }
  if (npm.private === true) {
    errors.push("npm package must not be private");
  }
  if (!repositoryOf(npm).includes(REPOSITORY)) {
    errors.push(`npm repository must point to ${REPOSITORY}`);
  }
  if (plan.dartName !== DART_NAME) {
    errors.push(`dart package name must be ${DART_NAME}`);
  }
  const dartVersion = capture(pubspec, /^version:\s*(\S+)/m);
  if (dartVersion !== plan.version) {
    errors.push(
      `dart version ${dartVersion ?? "missing"} does not match ${plan.version}`,
    );
  }
  const dartRepository = capture(pubspec, /^repository:\s*(\S+)/m);
  if (dartRepository === undefined || !dartRepository.includes(REPOSITORY)) {
    errors.push(`dart repository must point to ${REPOSITORY}`);
  }
  if (plan.goModule !== GO_MODULE) {
    errors.push(`go module must be ${GO_MODULE}`);
  }
  if (tag !== undefined && tag !== `v${plan.version}`) {
    errors.push(`tag ${tag} does not match version ${plan.version}`);
  }
  return errors;
}

export function publishCommands(): ReleaseCommand[] {
  return [
    {
      command: "npm",
      args: ["publish", "--provenance", "--access", "public"],
      cwd: "packages/npm",
    },
    {
      command: "dart",
      args: ["pub", "publish", "--force"],
      cwd: "packages/dart",
    },
  ];
}

export function registryInstalls(
  plan: ReleasePlan,
): Record<"npm" | "dart" | "go", string> {
  return {
    npm: `npm install ${plan.npmName}@${plan.version}`,
    dart: `dart pub add ${plan.dartName}:${plan.version}`,
    go: `go install ${plan.goPackage}@v${plan.version}`,
  };
}
