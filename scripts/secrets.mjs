import { execFileSync } from "node:child_process";
import { findSecrets } from "./secret-rules.ts";

const MAX_BUFFER = 512 * 1024 * 1024;
const repo = process.env.SECRET_SCAN_REPO ?? process.cwd();

function git(args, options = {}) {
  return execFileSync("git", ["-C", repo, ...args], {
    maxBuffer: MAX_BUFFER,
    ...options,
  });
}

function listObjects() {
  const output = git(["rev-list", "--objects", "--all"], {
    encoding: "utf8",
  });
  const paths = new Map();
  for (const line of output.split("\n")) {
    if (line.length === 0) {
      continue;
    }
    const separator = line.indexOf(" ");
    if (separator === -1) {
      continue;
    }
    const oid = line.slice(0, separator);
    const path = line.slice(separator + 1);
    if (!paths.has(oid)) {
      paths.set(oid, path);
    }
  }
  return paths;
}

function scanBlobs(paths) {
  const oids = [...paths.keys()];
  if (oids.length === 0) {
    return { scanned: 0, findings: [] };
  }

  const output = git(["cat-file", "--batch"], {
    input: `${oids.join("\n")}\n`,
  });
  const findings = [];
  let scanned = 0;
  let offset = 0;

  while (offset < output.length) {
    const headerEnd = output.indexOf(10, offset);
    if (headerEnd === -1) {
      break;
    }
    const header = output.subarray(offset, headerEnd).toString("utf8");
    offset = headerEnd + 1;
    const [oid, type, sizeText] = header.split(" ");
    const size = Number(sizeText);

    if (type === "missing") {
      continue;
    }
    if (!Number.isFinite(size)) {
      break;
    }

    const content = output.subarray(offset, offset + size);
    offset += size + 1;

    if (type !== "blob" || content.includes(0)) {
      continue;
    }

    scanned += 1;
    const secrets = findSecrets(content.toString("utf8"));
    if (secrets.length > 0) {
      findings.push({
        path: paths.get(oid) ?? "(unknown)",
        rules: secrets.map((secret) => secret.rule),
      });
    }
  }

  return { scanned, findings };
}

const { scanned, findings } = scanBlobs(listObjects());

if (findings.length > 0) {
  for (const finding of findings) {
    process.stderr.write(`${finding.path}: ${finding.rules.join(", ")}\n`);
  }
  process.stderr.write(
    `secret scan: ${findings.length} file(s) with secrets in ${scanned} blobs\n`,
  );
  process.exit(1);
}

process.stdout.write(`secret scan: ${scanned} blobs clean\n`);
