import { checkFreeze } from "./word-freeze-rules.ts";

const errors = checkFreeze(process.cwd());
if (errors.length > 0) {
  process.stderr.write(`word freeze: ${errors.join("\nword freeze: ")}\n`);
  process.exit(1);
}
process.stdout.write("word freeze: the list and every implementation agree\n");
