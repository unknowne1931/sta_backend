import { createCanvas } from "canvas";

// ----------------------------------------------
// constants
// ----------------------------------------------
const WIDTH = 400;
const HEIGHT = 250;

const SHAPES = ["circle", "star", "triangle"];

const COLORS = [
  "#e74c3c", "#3498db", "#2ecc71",
  "#f1c40f", "#9b59b6", "#e67e22",
  "#1abc9c", "#34495e"
];

// Watermark reservation zone (bottom-right)
const WATERMARK_TEXT = "Powered by AVI";
const WATERMARK_FONT = "bold 12px Sans-Serif";
const WATERMARK_PADDING = 8;
const WATERMARK_ZONE = {
  x: WIDTH - 120,
  y: HEIGHT - 24,
  w: 120,
  h: 24
};

const rand = (a, b) =>
  Math.floor(Math.random() * (b - a + 1)) + a;

const randomColor = () => COLORS[rand(0, COLORS.length - 1)];

// ----------------------------------------------
// difficulty (EVERYTHING RANDOM)
// gapRatio controls gap length as a fraction of box size
// e.g. 0.1 = 10%, 0.2 = 20%, 0.35 = 35%
// ----------------------------------------------
export function getDifficultiesByPer(per) {
  const boxCount = per;

  const minBroken = rand(1, Math.floor(boxCount * 0.3));
  const maxBroken = rand(minBroken + 1, Math.floor(boxCount * 0.7));

  return {
    boxes: boxCount,
    size: [30, 30],
    broken: [minBroken, maxBroken],
    gapRatio: 0.2   // 🔧 CONTROL GAP SIZE HERE (fraction of box size)
  };
}

// ----------------------------------------------
// overlap check
// ----------------------------------------------
function overlap(a, b) {
  return !(
    a.x + a.w < b.x ||
    a.x > b.x + b.w ||
    a.y + a.h < b.y ||
    a.y > b.y + b.h
  );
}

// ----------------------------------------------
// options generator (with "None of the above")
// returns { options, answer }
// ----------------------------------------------
// ----------------------------------------------
// options generator (with "None of the above")
// always returns 5 options: 4 numeric + "None of the above"
// returns { options, answer }
// ----------------------------------------------
export function generateOptions(correct) {
  const NONE = "None of the above";

  const noneIsCorrect = Math.random() < 0.2;

  if (noneIsCorrect) {
    // Correct answer is "None of the above"
    // Generate 4 distinct numeric options, none equal to `correct`
    const set = new Set();
    let i = 1;
    while (set.size < 4) {
      const up = correct + i;
      if (up !== correct) set.add(up);
      const down = correct - i;
      if (down !== correct && down >= 0) set.add(down);
      i++;
    }
    const numericOptions = [...set].slice(0, 4).sort(() => Math.random() - 0.5);
    return {
      options: [...numericOptions, NONE], // 4 numeric + NONE = 5 total
      answer: NONE
    };
  }

  // Correct answer is a numeric value
  // Generate 3 other distinct numeric options + correct = 4 numeric + NONE = 5 total
  const set = new Set([correct]);
  let i = 1;
  while (set.size < 4) {
    set.add(correct + i);
    if (correct - i >= 0) set.add(correct - i);
    i++;
  }
  const numericOptions = [...set].sort(() => Math.random() - 0.5);
  return {
    options: [...numericOptions, NONE], // 4 numeric + NONE = 5 total
    answer: correct
  };
}

// ----------------------------------------------
// generate boxes (TRUE RANDOM)
// ----------------------------------------------
export function generateBoxesData(difficulty) {
  const boxes = [];
  let tries = 0;

  while (boxes.length < difficulty.boxes && tries < 5000) {
    const size = rand(...difficulty.size);
    const x = rand(4, WIDTH - size - 4);
    const y = rand(4, HEIGHT - size - 4);

    const test = { x, y, w: size, h: size };

    // Skip if it would overlap the watermark zone
    if (overlap(test, WATERMARK_ZONE)) {
      tries++;
      continue;
    }

    if (!boxes.some(b => overlap(test, b))) {
      boxes.push({
        ...test,
        shape: SHAPES[rand(0, SHAPES.length - 1)],
        color: randomColor(),
        complete: true
      });
    }
    tries++;
  }

  // RANDOMLY MARK BROKEN BOXES
  const brokenCount = rand(...difficulty.broken);
  const shuffled = [...boxes].sort(() => Math.random() - 0.5);

  shuffled.slice(0, brokenCount).forEach(b => {
    b.complete = false;
    b.color = randomColor();
  });

  return boxes;
}

// ----------------------------------------------
// drawing helpers
// ----------------------------------------------
function drawStar(ctx, x, y, size) {
  const spikes = 5;
  const outer = size / 2;
  const inner = outer / 2.5;
  let rot = Math.PI / 2 * 3;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(x, y - outer);

  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(x + Math.cos(rot) * outer, y + Math.sin(rot) * outer);
    rot += step;
    ctx.lineTo(x + Math.cos(rot) * inner, y + Math.sin(rot) * inner);
    rot += step;
  }

  ctx.closePath();
  ctx.stroke();
}

// gapRatio is now passed in — defaults to 0.2 if not provided
function drawBoxBorderWithGap(ctx, x, y, size, broken, gapRatio = 0.2) {
  const gapEdge = broken ? rand(0, 3) : -1;

  // 🔧 GAP LENGTH now driven by gapRatio (fraction of box size)
  const gapSize = broken ? Math.floor(size * gapRatio) : 0;

  // Safe clamp so gapPos never goes out of range even for large gaps
  const maxStart = Math.max(5, size - gapSize - 5);
  const gapPos = broken ? rand(5, maxStart) : 0;

  ctx.lineWidth = 2;

  // top
  ctx.beginPath();
  if (gapEdge === 0) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + gapPos, y);
    ctx.moveTo(x + gapPos + gapSize, y);
    ctx.lineTo(x + size, y);
  } else ctx.strokeRect(x, y, size, 0);
  ctx.stroke();

  // right
  ctx.beginPath();
  if (gapEdge === 1) {
    ctx.moveTo(x + size, y);
    ctx.lineTo(x + size, y + gapPos);
    ctx.moveTo(x + size, y + gapPos + gapSize);
    ctx.lineTo(x + size, y + size);
  } else ctx.strokeRect(x + size, y, 0, size);
  ctx.stroke();

  // bottom
  ctx.beginPath();
  if (gapEdge === 2) {
    ctx.moveTo(x, y + size);
    ctx.lineTo(x + gapPos, y + size);
    ctx.moveTo(x + gapPos + gapSize, y + size);
    ctx.lineTo(x + size, y + size);
  } else ctx.strokeRect(x, y + size, size, 0);
  ctx.stroke();

  // left
  ctx.beginPath();
  if (gapEdge === 3) {
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + gapPos);
    ctx.moveTo(x, y + gapPos + gapSize);
    ctx.lineTo(x, y + size);
  } else ctx.strokeRect(x, y, 0, size);
  ctx.stroke();
}

// ----------------------------------------------
// draw image
// gapRatio is passed through so you control it from outside
// ----------------------------------------------
export function drawImage(boxes, gapRatio = 0.2) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f1f0f0";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  boxes.forEach(b => {
    ctx.strokeStyle = b.color;

    // pass gapRatio down to the border drawer
    drawBoxBorderWithGap(ctx, b.x, b.y, b.w, !b.complete, gapRatio);

    if (b.shape === "circle") {
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w * 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (b.shape === "triangle") {
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, b.y + b.h * 0.25);
      ctx.lineTo(b.x + b.w * 0.75, b.y + b.h * 0.75);
      ctx.lineTo(b.x + b.w * 0.25, b.y + b.h * 0.75);
      ctx.closePath();
      ctx.stroke();
    }

    if (b.shape === "star") {
      drawStar(ctx, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.7);
    }
  });

  // "Powered by AVI" watermark (bottom-right) — never overlapped by boxes
  ctx.save();
  ctx.font = WATERMARK_FONT;
  ctx.fillStyle = "#888";
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText(WATERMARK_TEXT, WIDTH - WATERMARK_PADDING, HEIGHT - 6);
  ctx.restore();

  return canvas.toBuffer("image/png");
}

// ----------------------------------------------
// image → base64
// ----------------------------------------------
export async function uploadImage(buffer) {
  return { image: buffer.toString("base64") };
}