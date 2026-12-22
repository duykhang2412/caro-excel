// Sinh public/chessengine.js (chạy trong trình duyệt) từ src/chess.mjs (máy chủ) để 2 bên dùng CHUNG một bộ luật.
// Mỗi lần sửa luật trong src/chess.mjs, chạy lại:  node tools/gen-chess-engine.mjs
import { readFileSync, writeFileSync } from "node:fs";
const src = readFileSync(new URL("../src/chess.mjs", import.meta.url), "utf8");
const cut = src.indexOf("const TTL");
const body = src.slice(0, cut).replace(/^import .*$/gm, "").replace(/^export /gm, "");
writeFileSync(new URL("../public/chessengine.js", import.meta.url),
  "// TỰ SINH từ src/chess.mjs bằng tools/gen-chess-engine.mjs. KHÔNG sửa tay.\n(function () {\n" + body + "\nwindow.CHESSENG = { legal: legal, apply: apply, inCheck: inCheck, thin: thin, START: START };\n})();\n");
console.log("ok");
