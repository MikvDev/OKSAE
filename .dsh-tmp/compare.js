// Compare the user's real logo geometry against the PNG artwork, and print silhouettes.
const { maskFrom, iou } = require("./leadcheck.js");
const N = 400;
const A = maskFrom(process.argv[2], "alpha", N); // source PNG
const B = maskFrom(process.argv[3], "dark", N);  // rendered logo

console.log(`PNG   bbox ${A.box && A.box.join("x")} cover ${(A.cover * 100).toFixed(2)}%`);
console.log(`LOGO  bbox ${B.box && B.box.join("x")} cover ${(B.cover * 100).toFixed(2)}%`);
console.log(`IoU PNG vs LOGO = ${iou(A.mask, B.mask).toFixed(4)}`);

function show(M, N, label) {
  console.log(`\n${label}`);
  const W = 76, H = 38;
  for (let ry = 0; ry < H; ry++) {
    let line = "";
    for (let rx = 0; rx < W; rx++) {
      let s = 0, n = 0;
      const x0 = Math.floor(rx * N / W), x1 = Math.floor((rx + 1) * N / W);
      const y0 = Math.floor(ry * N / H), y1 = Math.floor((ry + 1) * N / H);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += M[y * N + x]; n++; }
      line += (n ? s / n : 0) > 0.5 ? "#" : ".";
    }
    console.log("|" + line + "|");
  }
}
show(A.mask, N, "SOURCE PNG mark:");
show(B.mask, N, "USER'S LOGO (real vector):");
