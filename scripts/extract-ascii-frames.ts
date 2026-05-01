import fs from "fs";
import path from "path";

const sourcePath = process.argv[2] || "animations/cosimo-galluzzi.tsx";
const outputDir = process.argv[3] || "animations/ascii";

const targetWidth = Number(process.env.ASCII_WIDTH || 80);
const targetHeight = Number(process.env.ASCII_HEIGHT || 30);

function unescapeFrame(raw: string, quote: string) {
  if (quote === "`") {
    return raw
      .replace(/\\`/g, "`")
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\\\/g, "\\");
  }

  return JSON.parse(`${quote}${raw}${quote}`) as string;
}

function findArrayBody(source: string) {
  const startMatch = source.match(/const\s+FRAMES\s*=\s*\[/);

  if (!startMatch || startMatch.index === undefined) {
    throw new Error("Could not find const FRAMES = [...] in source file.");
  }

  const start = startMatch.index + startMatch[0].length;
  let depth = 1;
  let i = start;
  let inString: string | null = null;
  let escaped = false;

  while (i < source.length) {
    const char = source[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === inString) {
        inString = null;
      }

      i++;
      continue;
    }

    if (char === '"' || char === "'" || char === "`") {
      inString = char;
      i++;
      continue;
    }

    if (char === "[") depth++;
    if (char === "]") depth--;

    if (depth === 0) {
      return source.slice(start, i);
    }

    i++;
  }

  throw new Error("Could not find the end of FRAMES array.");
}

function extractFrames(source: string) {
  const body = findArrayBody(source);
  const frames: string[] = [];

  let i = 0;

  while (i < body.length) {
    const quote = body[i];

    if (quote !== '"' && quote !== "'" && quote !== "`") {
      i++;
      continue;
    }

    let j = i + 1;
    let escaped = false;
    let raw = "";

    while (j < body.length) {
      const char = body[j];

      if (escaped) {
        raw += "\\" + char;
        escaped = false;
        j++;
        continue;
      }

      if (char === "\\") {
        escaped = true;
        j++;
        continue;
      }

      if (char === quote) {
        break;
      }

      raw += char;
      j++;
    }

    if (j >= body.length) {
      throw new Error("Unclosed string inside FRAMES array.");
    }

    const frame = unescapeFrame(raw, quote);

    if (frame.includes("\n")) {
      frames.push(frame);
    }

    i = j + 1;
  }

  if (frames.length === 0) {
    throw new Error("No frames found.");
  }

  return frames;
}

function getLines(frame: string) {
  return frame.replace(/\r/g, "").split("\n");
}

function getGlobalBounds(frames: string[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const frame of frames) {
    const lines = getLines(frame);

    for (let y = 0; y < lines.length; y++) {
      const line = lines[y];

      for (let x = 0; x < line.length; x++) {
        if (line[x] !== " ") {
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
    }
  }

  if (!Number.isFinite(minX)) {
    return {
      minX: 0,
      minY: 0,
      maxX: targetWidth - 1,
      maxY: targetHeight - 1
    };
  }

  const padX = Math.max(4, Math.floor((maxX - minX + 1) * 0.02));
  const padY = Math.max(2, Math.floor((maxY - minY + 1) * 0.03));

  return {
    minX: Math.max(0, minX - padX),
    minY: Math.max(0, minY - padY),
    maxX: maxX + padX,
    maxY: maxY + padY
  };
}

const density =
  " .'`,^:;Il!i><~+_-?][}{)(|/tfjrxnuvczXYJCLQ0OZwmp#MW&8%B@$";

function scoreChar(char: string) {
  if (char === " ") return 0;

  const index = density.indexOf(char);

  if (index !== -1) {
    return index + 1;
  }

  if (/[A-Z]/.test(char)) return 45;
  if (/[a-z]/.test(char)) return 35;
  if (/[0-9]/.test(char)) return 40;
  if (/[^\s]/.test(char)) return 30;

  return 1;
}

function pickMostImportantChar(chars: string[]) {
  let best = " ";
  let bestScore = 0;

  for (const char of chars) {
    const score = scoreChar(char);

    if (score > bestScore) {
      best = char;
      bestScore = score;
    }
  }

  return best;
}

function resizeFrame(frame: string, bounds: ReturnType<typeof getGlobalBounds>) {
  const lines = getLines(frame);
  const sourceWidth = bounds.maxX - bounds.minX + 1;
  const sourceHeight = bounds.maxY - bounds.minY + 1;

  const result: string[] = [];

  for (let y = 0; y < targetHeight; y++) {
    let row = "";

    const startY = bounds.minY + Math.floor((y / targetHeight) * sourceHeight);
    const endY =
      bounds.minY + Math.floor(((y + 1) / targetHeight) * sourceHeight);

    for (let x = 0; x < targetWidth; x++) {
      const startX = bounds.minX + Math.floor((x / targetWidth) * sourceWidth);
      const endX =
        bounds.minX + Math.floor(((x + 1) / targetWidth) * sourceWidth);

      const chars: string[] = [];

      for (let sy = startY; sy <= Math.max(startY, endY); sy++) {
        const line = lines[sy] || "";

        for (let sx = startX; sx <= Math.max(startX, endX); sx++) {
          chars.push(line[sx] || " ");
        }
      }

      row += pickMostImportantChar(chars);
    }

    result.push(row);
  }

  return result.join("\n");
}

function main() {
  if (!fs.existsSync(sourcePath)) {
    console.error(`Source file not found: ${sourcePath}`);
    process.exit(1);
  }

  const source = fs.readFileSync(sourcePath, "utf8");
  const frames = extractFrames(source);
  const bounds = getGlobalBounds(frames);

  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });

  frames.forEach((frame, index) => {
    const resized = resizeFrame(frame, bounds);
    const file = path.join(
      outputDir,
      `frame_${String(index).padStart(3, "0")}.txt`
    );

    fs.writeFileSync(file, resized);
  });

  console.log(`Extracted ${frames.length} frames.`);
  console.log(`Output: ${outputDir}`);
  console.log(`Size: ${targetWidth}x${targetHeight}`);
  console.log("Fitted into CV layout.");
}

main();