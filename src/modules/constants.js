const TO_RADIAN = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const INV_TWO_PI = 8192 / TWO_PI;

const TEX_COORDS = [0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1];
const VERTICES = [
  -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5,
];

const FPS_NORMAL = 30; // Used for delta time normalization, not the actual framerate.
const EPSILON = 1e-6;
const MAX_PARTICLES = 500000;
const MAX_BATCH = 8192;
const VERTS_PER_PARTICLE = 6;
const FLOATS_PER_VERTEX = 8; // x, y, u, v, r, g, b, a
const STRIDE = FLOATS_PER_VERTEX * 4;
const FRAMES_PER_LIFE_UNIT = 30;
const TEXTURE_MIN_SIZE = 256;
const TEXTURE_MAX_SIZE_LIMIT = 2048;
const TEXTURE_CONTENT_RATIO = 1; // leaves >= 1/16 transparent border per side
const batchData = new Float32Array(MAX_BATCH * VERTS_PER_PARTICLE * FLOATS_PER_VERTEX);

/**
 * @typedef {([Number, Number, Number] | [Number, Number, Number, Number] | String)} Color
 */

/**
 * @typedef {Object} Scale
 * @property {Number} width - Width in pixels
 * @property {Number} height - Height in pixels
 */

/** @type {Scale} */
const DEFAULT_SCALE = {
  width: 480, // px
  height: 360 // px
};

const sinTable = new Float32Array(8192);
const cosTable = new Float32Array(8192);
for (let i = 0; i < 8192; i++) {
  const angle = (i / 8192) * TWO_PI;
  sinTable[i] = Math.sin(angle);
  cosTable[i] = Math.cos(angle);
}

const _base64SvgHeader = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI";
const PRESET_SHAPES = Object.assign(Object.create(null), {
  square: "1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDUwIDUwIj48cGF0aCBkPSJNMCA1MC41VjBoNTB2NTAuNXoiIGZpbGw9IiNmZmYiLz48L3N2Zz4=",
  circle: "1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDQ5LjUgNDkuNSI+PHBhdGggZD0iTTAgMjQuNTVDMCAxMC45OTIgMTAuOTkyIDAgMjQuNTUgMFM0OS4xIDEwLjk5MiA0OS4xIDI0LjU1IDM4LjEwOCA0OS4xIDI0LjU1IDQ5LjEgMCAzOC4xMDggMCAyNC41NSIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==",
  triangle: "0OS4wOTgiIGhlaWdodD0iNDIuNTIiIHZpZXdCb3g9IjAgMCA0OS4wOTggNDIuNTIiPjxwYXRoIGQ9Ik0wIDQyLjUyIDI0LjU1IDAgNDkuMSA0Mi41MnoiIGZpbGw9IiNmZmYiLz48L3N2Zz4=",
  star: "1MCIgaGVpZ2h0PSI1MCIgdmlld0JveD0iMCAwIDEuNSAxLjUiPjxwYXRoIGQ9Ik0xLjM3NS42MTNBLjA2LjA2IDAgMCAwIDEuMzIzLjU3TC45NjcuNTIxLjgwNS4yMmEuMDYzLjA2MyAwIDAgMC0uMTEgMEwuNTM2LjUyMS4xOC41N2EuMDYuMDYgMCAwIDAtLjA1MS4wNDMuMDYuMDYgMCAwIDAgLjAxOC4wNjNsLjI1Ni4yMzMtLjA2My4zMjhhLjA2My4wNjMgMCAwIDAgLjA5MS4wN2wuMzE5LS4xNTguMzIuMTU4YS4xLjEgMCAwIDAgLjAyOC4wMDYuMDYzLjA2MyAwIDAgMCAuMDYzLS4wNzRMMS4wOTguOTExbC4yNTYtLjIzM2EuMDYuMDYgMCAwIDAgLjAyMS0uMDY1IiBmaWxsPSIjZmZmIi8+PC9zdmc+",
});
for (const key in PRESET_SHAPES) {
  PRESET_SHAPES[key] = _base64SvgHeader + PRESET_SHAPES[key];
}

const BACKUP_URL = PRESET_SHAPES.square;

const CSS_BLEND_MODES = {
  "default": "normal",
  "additive": "plus-lighter",
  "additive with alpha": "plus-lighter",
  "multiply": "multiply",
};

const DEFAULT_EMITTER_SETTING = {
  maxP: { val: 100, inf: 0 },
  emission: { val: 1, inf: 0 },
  time: { val: 0.8, inf: 0.4 },
  speed: { val: 15, inf: 0 },
  xPos: { val: 0, inf: 0 },
  yPos: { val: 0, inf: 0 },
  gravX: { val: 0, inf: 0 },
  gravY: { val: -1.5, inf: 0 },
  sDir: { val: 0, inf: 25 },
  eDir: { val: 0, inf: 0 },
  sSpin: { val: 0, inf: 0 },
  eSpin: { val: 45, inf: 135 },
  sSize: { val: 25, inf: 10 },
  eSize: { val: 15, inf: 5 },
  sStreX: { val: 100, inf: 0 },
  eStreX: { val: 100, inf: 0 },
  sStreY: { val: 100, inf: 0 },
  eStreY: { val: 100, inf: 0 },
  accelRad: { val: 0, inf: 0 },
  accelTan: { val: 0, inf: 0 },
  sinW: { val: 0, inf: 0 },
  cosW: { val: 0, inf: 0 },
  sinS: { val: 1, inf: 0 },
  cosS: { val: 1, inf: 0 },
  fIn: { val: 0, inf: 5 },
  fOut: { val: 15, inf: 2 },
  sCol: { val: [255, 0, 255] /* #ff00ff */, inf: 0 },
  eCol: { val: [0, 0, 255] /* #0000ff */, inf: 0 },
};