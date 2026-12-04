export const LAMP_ART_SIZE = { width: 360, height: 340 };

const goldStops = [[0, "#714522"], [.2, "#d59649"], [.37, "#fff3ba"], [.54, "#c48740"], [.78, "#91542c"], [1, "#f3cc80"]] as const;
const jadeStops = [[0, "#f0ffcd"], [.22, "#b7e3a2"], [.55, "#63ac80"], [.8, "#23776c"], [1, "#133e46"]] as const;
const jadeDarkStops = [[0, "#89c392"], [.23, "#427f69"], [.57, "#1b655f"], [1, "#123b42"]] as const;

type Stop = readonly [number, string];

export function paintCloudLotus(canvas: HTMLCanvasElement, locked: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = LAMP_ART_SIZE;
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  function gradient(x0: number, y0: number, x1: number, y1: number, stops: readonly Stop[]) {
    const paint = ctx!.createLinearGradient(x0, y0, x1, y1);
    for (const [step, color] of stops) paint.addColorStop(step, color);
    return paint;
  }

  const gold = gradient(90, 48, 260, 298, goldStops);
  const goldEdge = gradient(110, 62, 235, 275, [[0, "#492d1f"], [.38, "#ffebb4"], [.65, "#a46632"], [1, "#512e21"]]);
  const rim = gradient(70, 233, 277, 274, goldStops);
  const jade = gradient(109, 204, 259, 273, jadeStops);
  const jadeDark = gradient(80, 182, 221, 304, jadeDarkStops);
  const glass = gradient(146, 102, 217, 236, [[0, "#cbf4be"], [.14, "#88c999"], [.48, "#448f78"], [.66, "#347c70"], [1, "#153f4e"]]);
  const gleam = gradient(179, 122, 190, 236, [[0, "#c9f5ced9"], [.35, "#9ed5b359"], [1, "#75d4ae00"]]);
  const brass = gradient(130, 274, 160, 313, [[0, "#7c4925"], [.23, "#e9ba6d"], [.38, "#8d5a32"], [.66, "#523829"], [1, "#bc8548"]]);

  function fill(path: string, paint: string | CanvasGradient, outline?: string | CanvasGradient, lineWidth = 1) {
    const shape = new Path2D(path);
    ctx!.fillStyle = paint;
    ctx!.fill(shape);
    if (outline) {
      ctx!.strokeStyle = outline;
      ctx!.lineWidth = lineWidth;
      ctx!.stroke(shape);
    }
  }

  function stroke(path: string, paint: string | CanvasGradient, lineWidth = 1) {
    ctx!.strokeStyle = paint;
    ctx!.lineWidth = lineWidth;
    ctx!.stroke(new Path2D(path));
  }

  function oval(x: number, y: number, rx: number, ry: number, paint: string | CanvasGradient) {
    ctx!.fillStyle = paint;
    ctx!.beginPath();
    ctx!.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx!.fill();
  }

  function bilateral(draw: () => void) {
    draw();
    ctx!.save();
    ctx!.translate(width, 0);
    ctx!.scale(-1, 1);
    draw();
    ctx!.restore();
  }

  if (!locked) {
    const shadow = ctx.createRadialGradient(180, 310, 1, 180, 310, 126);
    shadow.addColorStop(0, "#081d29ad");
    shadow.addColorStop(1, "#081d2900");
    oval(180, 310, 118, 15, shadow);
  }

  // Pierced golden mount. The cloud arcs double as handles.
  bilateral(() => {
    const cloudHandle = "M114 248C96 244 74 221 63 194C53 168 57 145 68 132C72 126 82 126 85 135C88 143 78 147 75 140C70 151 70 165 76 183C82 199 93 213 105 221C110 225 118 222 115 216C113 212 108 215 106 213C103 207 111 201 117 204C129 210 130 226 119 235L126 242Z";
    fill(cloudHandle, gold, "#553927", 1.6);
    stroke("M111 240C79 223 58 183 63 154C64 143 73 126 80 134M112 208Q120 207 125 220Q124 228 117 230", "#ffedb5ad", 1.5);
    stroke("M82 194Q64 171 70 150M95 218Q106 230 117 226", "#6f824fbc", 1.4);

    const crane = "M89 208C84 197 88 177 99 161C93 143 108 121 121 111C132 102 150 94 170 62L177 64C166 103 131 111 116 142C109 153 109 163 116 168C120 169 129 165 128 158C126 152 119 156 118 152C116 146 126 141 132 146C146 155 136 174 124 179C116 183 107 181 103 178C96 190 97 202 103 212Z";
    fill(crane, jadeDark, goldEdge, 2.6);
    stroke("M92 199C91 180 102 168 102 157C103 135 123 116 143 104Q165 88 173 64M107 169Q113 178 126 171Q137 165 131 154", gold, 2.2);
    stroke("M114 140C114 138 129 115 151 103M113 149Q119 137 128 130", "#cfefbae0", 1.1);
    fill("M67 174Q57 155 44 150Q42 161 54 171Q59 175 67 174Z", jade, goldEdge, 1.2);
  });

  // Gilded roof crown and glazed glass chamber.
  fill("M146 103Q170 81 173 68L187 68Q190 81 214 103L231 115Q211 127 180 126Q149 127 129 115Z", jadeDark, goldEdge, 2.4);
  fill("M130 114Q150 120 180 119Q210 120 230 114L228 121Q208 131 180 130Q151 131 132 121Z", gold, "#5a3d29", 1.4);
  stroke("M142 111Q166 97 180 76Q194 97 218 111M152 114Q171 105 180 89Q189 105 207 114", "#bdebc19c", 1.3);
  fill("M172 69L169 59L180 41L191 59L188 69Q181 76 172 69Z", gold, goldEdge, 1.2);
  fill("M172 60L180 45L184 58L180 64Z", "#fff4c5", "#d7ad68", .9);
  fill("M180 64L191 59L188 68L180 72Z", "#9b592e");
  oval(180, 58, 2.5, 2.5, "#ffffe4");

  const chamber = "M148 127Q146 150 126 177L134 219Q153 239 179 242Q208 239 226 219L234 177Q214 150 212 127Q180 115 148 127Z";
  fill(chamber, glass, "#173f3f", 3);
  fill("M148 129Q163 134 165 135L151 177L155 216L134 219L126 177Z", "#cef0b875");
  fill("M212 130Q196 131 193 136L210 177L206 220L226 219L234 177Z", "#19435380");
  fill("M165 135Q180 128 194 135L210 177L204 219Q195 230 180 235Q165 230 155 219L150 176Z", gleam);
  fill("M132 194Q143 205 156 204Q168 206 180 203Q195 208 207 202Q222 202 229 192L226 219Q202 240 180 242Q151 239 134 219Z", "#103e45a0");

  const glow = ctx.createRadialGradient(180, 176, 1, 180, 176, 53);
  for (const [step, color] of [[0, "#ffeda9de"], [.23, "#f0dc809d"], [.53, "#e2e99e60"], [1, "#dde48c00"]] as const) glow.addColorStop(step, color);
  oval(180, 176, 51, 61, glow);

  // The six talismans leave their colors in the light inside the lamp.
  fill("M180 143C184 157 199 170 198 183C197 194 190 201 180 205C169 202 163 194 162 183C161 169 176 157 180 143Z", "#ffbf68b0");
  fill("M181 151C186 165 193 174 193 183C193 193 187 199 180 201C172 199 167 192 167 185C167 176 176 161 181 151Z",
    gradient(171, 149, 188, 204, [[0, "#f3ffd0"], [.34, "#fff3a9"], [.67, "#ffd364"], [1, "#f89655"]]), "#ffeeb1", 1.3);
  fill("M180 163C178 174 187 175 187 185Q187 193 180 197Q173 194 174 186Q174 182 180 175Z", "#ffffda");
  stroke("M179 152Q181 161 187 169M175 184Q170 194 179 198", "#fffef1", 1.6);
  for (const [x, y, color] of [[158, 167, "#f3e4a2"], [200, 173, "#c2ffe2"], [160, 182, "#f9a687"], [203, 190, "#b3d8ff"], [175, 154, "#ffe999"], [194, 159, "#f5c6f4"]] as const) {
    stroke(`M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}`, color, 1.3);
  }

  stroke(chamber, goldEdge, 3.1);
  bilateral(() => {
    stroke("M164 130Q161 152 149 177L154 220Q162 229 180 239", "#613c27", 3.7);
    stroke("M164 130Q161 152 149 177L154 220Q162 229 180 239", gold, 2.15);
    stroke("M150 141Q144 160 132 175Q143 172 147 164M132 193Q139 186 145 192Q144 198 138 202Q139 206 148 212", "#edc786ad", 1);
    stroke("M143 209L137 217M154 213L151 221", "#fff5b5", 1.2);
    fill("M121 178L130 169L139 177L130 185Z", gold, "#643f2c", 1.15);
    fill("M126 177L130 173L134 177L130 181Z", "#b5e4b4", "#fff0ba", .65);
  });
  stroke("M129 176Q179 190 231 176M136 217Q180 232 224 217", gold, 2.5);
  stroke("M139 174Q180 184 221 175M148 218Q180 227 213 217", "#ffeeacbf", .95);

  // Lotus pedestal with carved veins and raised metal edging.
  oval(180, 264, 104, 21, "#0f4249");
  fill("M89 272Q99 302 120 306Q177 320 240 306Q258 303 271 272L255 267Q180 283 105 267Z", brass, "#4b3426", 2.2);
  fill("M118 290Q142 301 180 302Q217 301 242 290L233 303Q180 316 127 303Z", jadeDark, goldEdge, 2);
  stroke("M111 283Q146 299 180 298Q214 299 249 283M127 306Q178 316 233 307", rim, 2);
  stroke("M138 300Q180 310 222 300", "#b2e3b2a0", 1);
  for (let i = -3; i <= 3; i++) {
    const x = 180 + i * 13.4;
    const y = 305 - Math.abs(i) * .95;
    fill(`M${x} ${y-4}l3 3-3 3-3-3Z`, i === 0 ? "#fff0a3" : "#deb76d");
  }

  bilateral(() => {
    fill("M176 269C150 278 121 276 101 263C85 253 76 235 62 219C88 220 111 225 133 235Q155 243 176 269Z", jadeDark, goldEdge, 1.7);
    stroke("M69 223C90 233 110 250 135 258Q150 262 163 267M84 229Q107 235 119 244", "#a6dba8af", 1.2);
    fill("M165 271C141 274 115 262 105 244Q95 219 87 201C113 206 139 217 151 238Q161 251 165 271Z", jade, goldEdge, 2.0);
    stroke("M91 205C103 227 117 248 153 267M109 217Q125 235 133 244M113 238Q119 249 131 251", "#e3ffd4c0", 1.2);
    fill("M165 278C145 278 132 262 128 245Q123 227 123 208C144 216 158 229 168 252Q173 266 165 278Z", jade, goldEdge, 2.2);
    stroke("M127 215Q137 224 144 246Q149 263 163 273M137 229Q145 235 151 252M142 251Q151 265 161 268", "#efffe2b5", 1.2);
    fill("M174 282Q162 293 143 287Q119 281 111 271Q133 268 151 273Q164 276 174 282Z", jadeDark, rim, 1.3);
    stroke("M116 273Q132 277 152 283Q163 284 168 282", "#efffbfa6", 1.1);
  });

  const frontPetal = "M180 220C193 232 201 250 198 266Q194 279 180 288Q166 279 162 266C159 250 167 232 180 220Z";
  fill(frontPetal, gradient(163, 225, 196, 280, jadeStops), goldEdge, 2.3);
  fill("M180 224Q170 247 180 285Q190 247 180 224Z", "#edf8b46b");
  stroke("M180 225Q174 258 180 282M169 248Q171 260 177 266M190 247Q189 257 183 266", "#efffda", 1.35);
  fill("M180 268L186 275L180 282L174 275Z", gold, "#604a2c", 1);
  oval(180.5, 274, 2, 2, "#fff7d1");
  stroke("M95 265Q105 276 122 278M242 276Q255 275 265 265", "#fff0b4bb", 1.45);

  if (locked) {
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = gradient(90, 75, 280, 302, [[0, "#687767"], [1, "#43594e"]]);
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "source-over";
  }
}

const relicGlyphs = [
  "M12 24C3 22 3 10 9 6C16 2 23 7 23 14Q23 20 16 21Q10 21 10 15Q10 11 14 10Q18 10 18 14Q18 16 15 16M8 25L8 21M21 25L20 21",
  "M6 12L10 16L14 8L18 16L22 12L20 22H8Z M8 25H20 M21 4Q14 4 17 10Q19 12 23 9Q18 10 21 4Z",
  "M14 4L25 13L14 24L3 13Z M3 13H25 M14 4L10 13L14 24L18 13Z",
  "M14 24C8 22 5 19 5 15Q11 15 14 20Q17 15 23 15Q23 21 14 24Z M14 18Q8 13 14 7Q20 13 14 18Z M14 3V7 M12 5H16",
  "M21 21C11 24 5 17 7 11Q8 7 13 5Q7 16 21 21Z M21 5V13 M17 9H25 M23 16V19 M21 17H25",
  "M14 4Q18 9 16 13Q22 9 25 14Q24 20 17 19Q16 25 14 25Q12 25 11 19Q4 20 3 14Q6 9 12 13Q10 9 14 4Z M10 16H18 M14 14V18",
] as const;

export function paintRelicGlyph(canvas: HTMLCanvasElement, index: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(canvas.width / 28, 0, 0, canvas.height / 28, 0, 0);
  ctx.clearRect(0, 0, 28, 28);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#fff5cb";
  ctx.stroke(new Path2D(relicGlyphs[index]));
}
