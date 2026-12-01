const { readFileSync } = require("node:fs");
const ts = require("typescript");

// Compile TypeScript in memory so the app's relative imports work in the Node runner.
require.extensions[".ts"] = (module, filename) => {
  const { outputText } = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(outputText, filename);
};

function load(file) {
  require(file);
}

load("./dates.test.js");
load("./counts.test.js");
load("./registers.test.js");
load("./discrepancies.test.js");
load("./seed.test.js");
load("./storage.test.js");
load("./backup.test.js");
load("./csv.test.js");
