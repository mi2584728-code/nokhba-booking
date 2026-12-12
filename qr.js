/* Minimal QR encoder used only for the student attendance cards.
   Fixed format: version 1 (21 x 21), error correction level L, mask 0.
   That holds 17 bytes of text, and a student code is 7 characters. */

const QR_SIZE = 21;
const QR_DATA_CODEWORDS = 19;
const QR_ECC_CODEWORDS = 7;

const QR_EXP = new Array(512);
const QR_LOG = new Array(256);

(function buildGaloisTables() {
  let value = 1;

  for (let i = 0; i < 255; i++) {
    QR_EXP[i] = value;
    QR_LOG[value] = i;
    value = value << 1;

    if (value & 0x100) {
      value = value ^ 0x11d;
    }
  }

  for (let i = 255; i < 512; i++) {
    QR_EXP[i] = QR_EXP[i - 255];
  }
})();

function qrMultiply(a, b) {
  if (a === 0 || b === 0) {
    return 0;
  }

  return QR_EXP[QR_LOG[a] + QR_LOG[b]];
}

/* Generator polynomial for the error correction codewords. */
function qrGenerator(degree) {
  let poly = [1];

  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);

    for (let j = 0; j < poly.length; j++) {
      next[j] = next[j] ^ poly[j];
      next[j + 1] = next[j + 1] ^ qrMultiply(poly[j], QR_EXP[i]);
    }

    poly = next;
  }

  return poly;
}

function qrErrorCodewords(data, degree) {
  const generator = qrGenerator(degree);
  const result = new Array(degree).fill(0);

  data.forEach(function (byte) {
    const factor = byte ^ result[0];
    result.shift();
    result.push(0);

    for (let i = 0; i < degree; i++) {
      result[i] = result[i] ^ qrMultiply(generator[i + 1], factor);
    }
  });

  return result;
}

function pushBits(bits, value, count) {
  for (let i = count - 1; i >= 0; i--) {
    bits.push((value >> i) & 1);
  }
}

function qrDataCodewords(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const bits = [];

  pushBits(bits, 0b0100, 4);
  pushBits(bits, bytes.length, 8);
  bytes.forEach(function (byte) { pushBits(bits, byte, 8); });

  const capacity = QR_DATA_CODEWORDS * 8;
  pushBits(bits, 0, Math.min(4, capacity - bits.length));

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords = [];

  for (let i = 0; i < bits.length; i = i + 8) {
    let byte = 0;

    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | bits[i + j];
    }

    codewords.push(byte);
  }

  const padding = [0xec, 0x11];
  let index = 0;

  while (codewords.length < QR_DATA_CODEWORDS) {
    codewords.push(padding[index % 2]);
    index = index + 1;
  }

  return codewords;
}

function qrBlank() {
  const modules = [];
  const reserved = [];

  for (let row = 0; row < QR_SIZE; row++) {
    modules.push(new Array(QR_SIZE).fill(false));
    reserved.push(new Array(QR_SIZE).fill(false));
  }

  return { modules: modules, reserved: reserved };
}

function qrPlaceFinder(matrix, row, col) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const y = row + r;
      const x = col + c;

      if (y < 0 || y >= QR_SIZE || x < 0 || x >= QR_SIZE) {
        continue;
      }

      const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const border = r === 0 || r === 6 || c === 0 || c === 6;
      const centre = r >= 2 && r <= 4 && c >= 2 && c <= 4;

      matrix.modules[y][x] = inside && (border || centre);
      matrix.reserved[y][x] = true;
    }
  }
}

function qrPlaceTiming(matrix) {
  for (let i = 8; i < QR_SIZE - 8; i++) {
    const dark = i % 2 === 0;
    matrix.modules[6][i] = dark;
    matrix.reserved[6][i] = true;
    matrix.modules[i][6] = dark;
    matrix.reserved[i][6] = true;
  }
}

/* Format bits: error level L plus the mask number, with its BCH check bits. */
function qrFormatBits(levelBits, mask) {
  let value = (levelBits << 3) | mask;
  let rest = value;

  for (let i = 0; i < 10; i++) {
    rest = (rest << 1) ^ ((rest >> 9) * 0x537);
  }

  return ((value << 10) | rest) ^ 0x5412;
}

function qrPlaceFormat(matrix, mask) {
  const bits = qrFormatBits(0b01, mask);
  const bit = function (index) { return ((bits >> index) & 1) !== 0; };

  /* First copy runs down column 8, next to the top-left finder. */
  for (let i = 0; i <= 5; i++) {
    matrix.modules[i][8] = bit(i);
    matrix.reserved[i][8] = true;
  }

  matrix.modules[7][8] = bit(6);
  matrix.reserved[7][8] = true;
  matrix.modules[8][8] = bit(7);
  matrix.reserved[8][8] = true;

  for (let i = 8; i < 15; i++) {
    matrix.modules[6 + i][8] = bit(i);
    matrix.reserved[6 + i][8] = true;
  }

  /* Second copy runs along row 8, above the bottom-left finder. */
  for (let i = 0; i < 8; i++) {
    matrix.modules[8][QR_SIZE - 1 - i] = bit(i);
    matrix.reserved[8][QR_SIZE - 1 - i] = true;
  }

  matrix.modules[8][7] = bit(8);
  matrix.reserved[8][7] = true;

  for (let i = 9; i < 15; i++) {
    matrix.modules[8][15 - i - 1] = bit(i);
    matrix.reserved[8][15 - i - 1] = true;
  }

  matrix.modules[QR_SIZE - 8][8] = true;
  matrix.reserved[QR_SIZE - 8][8] = true;
}

/* Fills the free modules two columns at a time, bottom to top, then top to bottom. */
function qrPlaceData(matrix, codewords) {
  let index = 0;
  const totalBits = codewords.length * 8;

  for (let right = QR_SIZE - 1; right >= 1; right = right - 2) {
    if (right === 6) {
      right = 5;
    }

    for (let step = 0; step < QR_SIZE; step++) {
      for (let pair = 0; pair < 2; pair++) {
        const x = right - pair;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? QR_SIZE - 1 - step : step;

        if (matrix.reserved[y][x] || index >= totalBits) {
          continue;
        }

        matrix.modules[y][x] = ((codewords[index >> 3] >> (7 - (index & 7))) & 1) !== 0;
        index = index + 1;
      }
    }
  }
}

function qrApplyMask(matrix, mask) {
  for (let y = 0; y < QR_SIZE; y++) {
    for (let x = 0; x < QR_SIZE; x++) {
      if (matrix.reserved[y][x]) {
        continue;
      }

      const flip = mask === 0 && (x + y) % 2 === 0;

      if (flip) {
        matrix.modules[y][x] = !matrix.modules[y][x];
      }
    }
  }
}

function qrMatrix(text) {
  const matrix = qrBlank();

  qrPlaceFinder(matrix, 0, 0);
  qrPlaceFinder(matrix, 0, QR_SIZE - 7);
  qrPlaceFinder(matrix, QR_SIZE - 7, 0);
  qrPlaceTiming(matrix);
  qrPlaceFormat(matrix, 0);

  const data = qrDataCodewords(text);
  qrPlaceData(matrix, data.concat(qrErrorCodewords(data, QR_ECC_CODEWORDS)));
  qrApplyMask(matrix, 0);

  return matrix.modules;
}

/* Paints the code on a canvas with the four module quiet zone around it. */
function drawQr(canvas, text, scale) {
  const modules = qrMatrix(text);
  const quiet = 4;
  const side = (QR_SIZE + quiet * 2) * scale;
  const context = canvas.getContext('2d');

  canvas.width = side;
  canvas.height = side;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, side, side);
  context.fillStyle = '#12212b';

  for (let row = 0; row < QR_SIZE; row++) {
    for (let col = 0; col < QR_SIZE; col++) {
      if (modules[row][col]) {
        context.fillRect((col + quiet) * scale, (row + quiet) * scale, scale, scale);
      }
    }
  }
}
