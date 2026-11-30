import * as twgl from "https://cdn.jsdelivr.net/npm/twgl.js@4/dist/4.x/twgl-full.module.min.js";
import {FrameLoop} from "https://cdn.jsdelivr.net/gh/SharkPool-SP/js-utils/Frameloop.js";

/**
 * @author Vicente G. (@SharkPool-SP)
 *
 * @version 2026.1.3.0
 */

/* Engine Constants */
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
const TEXTURE_CONTENT_RATIO = 1//0.875; // leaves >= 1/16 transparent border per side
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

const engineVertShader = `
attribute vec2 a_position;
attribute vec2 a_texcoord;
attribute vec4 a_color;

varying vec2 v_texcoord;
varying vec4 v_color;

void main() {
  gl_Position = vec4(a_position, 0, 1);
  v_texcoord = a_texcoord;
  v_color = a_color;
}`;
const engineFragShader = `
precision mediump float;

uniform sampler2D u_texture;

varying vec2 v_texcoord;
varying vec4 v_color;

void main() {
  vec4 tex = texture2D(u_texture, v_texcoord);
  gl_FragColor = tex * vec4(v_color.rgb * v_color.a, v_color.a);
}`;

/* Engine Utility */
const fastSin = (rads) => sinTable[Math.floor(rads * INV_TWO_PI) & 8191];
const fastCos = (rads) => cosTable[Math.floor(rads * INV_TWO_PI) & 8191];

const rng = (val, inf) => val + (Math.random() * 2 - 1) * inf;

const clamp = (min, max, value) => {
  return value > max ? max : min > value ? min : value;
};

const nextPowerOfTwo = (n) => 2 ** Math.ceil(Math.log2(Math.max(1, n)));

const textureCanvas = document.createElement("canvas");
const createParticleTexture = (img, gl) => {
  const textureMaxSize = Math.min(TEXTURE_MAX_SIZE_LIMIT, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096);
  const width = Math.max(1, img.width);
  const height = Math.max(1, img.height);
  const maxDim = Math.max(width, height);
  const contentScale = Math.min(
    Math.max(maxDim, TEXTURE_MIN_SIZE),
    textureMaxSize * TEXTURE_CONTENT_RATIO
  ) / maxDim;

  const contentWidth = width * contentScale;
  const contentHeight = height * contentScale;
  textureCanvas.width = Math.max(16, nextPowerOfTwo(contentWidth / TEXTURE_CONTENT_RATIO));
  textureCanvas.height = Math.max(16, nextPowerOfTwo(contentHeight / TEXTURE_CONTENT_RATIO));

  const ctx = textureCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    (textureCanvas.width - contentWidth) / 2,
    (textureCanvas.height - contentHeight) / 2,
    contentWidth,
    contentHeight
  );

  const texture = twgl.createTexture(gl, {
    src: textureCanvas,
    flipY: true,
    premultiplyAlpha: true,
    min: gl.LINEAR_MIPMAP_LINEAR,
    mag: gl.LINEAR,
    wrap: gl.CLAMP_TO_EDGE,
    auto: false,
  });

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.generateMipmap(gl.TEXTURE_2D);

  return {
    tWidth: width,
    tHeight: height,
    padX: textureCanvas.width / contentWidth,
    padY: textureCanvas.height / contentHeight,
    texture,
  };
};

const image2Texture = (url, gl, callback) => {
  const img = new Image();
  img.crossOrigin = "Anonymous";
  img.src = url;
  img.onerror = (e) => console.error("Error loading texture:", e);
  img.onload = () => {
    try {
      callback(createParticleTexture(img, gl));
    } catch (e) {
      console.error("Error creating texture:", e);
    }
  };
};

const shiftRGB = (rgbSetting) => {
  return rgbSetting.val.map((c) => clamp(0, 255, rng(c, rgbSetting.inf)));
};

const toRGB = (v) => {
  if (Array.isArray(v) && v.length >= 3) {
    return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
  }

  if (typeof v === "number") return [(v >> 16) & 255, (v >> 8) & 255, v & 255];

  if (typeof v === "string") {
    let hex = v.trim().replace(/^#/, "");
    if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
      const n = parseInt(hex, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
  }

  return [0, 0, 0];
};

const rollMaxParticles = (emitter) => {
  const option = emitter.opts.maxP;
  emitter.maxP = Math.max(
    0,
    Math.min(MAX_PARTICLES, Math.round(rng(option.val, option.inf)))
  );
};

const spawnParticle = (opts, px, py) => {
  const life = rng(opts.time.val, opts.time.inf);
  const lifeFrames = life * FRAMES_PER_LIFE_UNIT;
  if (lifeFrames <= 0) return null;

  const x = px + rng(opts.xPos.val, opts.xPos.inf);
  const y = py + rng(opts.yPos.val * -1, opts.yPos.inf);
  return {
    ind: 0,
    lifeFrames,
    speed: rng(opts.speed.val, opts.speed.inf),
    x,
    y,
    bx: x,
    by: y,
    ox: px,
    oy: py,
    dir0: rng(opts.sDir.val - 90, opts.sDir.inf),
    eDir: rng(opts.eDir.val - 90, opts.eDir.inf),
    spin0: rng(opts.sSpin.val - 90, opts.sSpin.inf),
    eSpin: rng(opts.eSpin.val - 90, opts.eSpin.inf),
    size0: rng(opts.sSize.val, opts.sSize.inf) * 0.01,
    eSize: rng(opts.eSize.val, opts.eSize.inf) * 0.01,
    streX0: rng(opts.sStreX.val, opts.sStreX.inf) * 0.01,
    eStreX: rng(opts.eStreX.val, opts.eStreX.inf) * 0.01,
    streY0: rng(opts.sStreY.val, opts.sStreY.inf) * 0.01,
    eStreY: rng(opts.eStreY.val, opts.eStreY.inf) * 0.01,
    gravX: rng(opts.gravX.val, opts.gravX.inf),
    gravY: rng(opts.gravY.val, opts.gravY.inf),
    accelRad: rng(opts.accelRad.val, opts.accelRad.inf),
    accelTan: rng(opts.accelTan.val, opts.accelTan.inf),
    sinW: rng(opts.sinW.val, opts.sinW.inf),
    cosW: rng(opts.cosW.val, opts.cosW.inf),
    sinS: rng(opts.sinS.val, opts.sinS.inf),
    cosS: rng(opts.cosS.val, opts.cosS.inf),
    fIn: Math.max(0, rng(opts.fIn.val, opts.fIn.inf)),
    fOut: Math.max(0, rng(opts.fOut.val, opts.fOut.inf)),
    sCol: shiftRGB(opts.sCol),
    eCol: shiftRGB(opts.eCol),
  };
};

const createBlendModes = (gl) => {
  return {
    "default": [gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.FUNC_ADD],
    "additive": [gl.ONE, gl.ONE, gl.ZERO, gl.ONE, gl.FUNC_ADD],
    "additive with alpha": [gl.ONE, gl.ONE, gl.ONE, gl.ONE, gl.FUNC_ADD],
    "subtract": [gl.ONE, gl.ONE, gl.ZERO, gl.ONE, gl.FUNC_REVERSE_SUBTRACT],
    "subtract with alpha": [gl.ONE, gl.ONE, gl.ONE, gl.ONE, gl.FUNC_REVERSE_SUBTRACT],
    "multiply": [gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.FUNC_ADD],
    "invert": [gl.ONE_MINUS_DST_COLOR,  gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE,  gl.FUNC_ADD],
    "mask": [gl.ZERO, gl.SRC_ALPHA, gl.ZERO, gl.SRC_ALPHA, gl.FUNC_ADD],
  };
};

/* Quartz Engine Class */
class QuartzParticles {
  static DEFAULT_SCALE = DEFAULT_SCALE;
  static PRESET_SHAPES = PRESET_SHAPES;
  static BLEND_MODES = Object.keys(CSS_BLEND_MODES);

  static deltaTime = 0;
  static _lastTime = performance.now();
  static _frameLoop = new FrameLoop(0);

  static {
    QuartzParticles._frameLoop.onFrame(() => {
      const now = performance.now();
      QuartzParticles.deltaTime = Math.min((now - QuartzParticles._lastTime) / 1000, 0.1) * FPS_NORMAL;
      QuartzParticles._lastTime = now;
    });
  }

  constructor() {
    this.engine = null;
    this.emitters = null;
  }

  /**
   * Initializes the particle engine in a new canvas.
   * @param {Scale} scale A scale object that sets the size of the engine.
   * @return {<canvas>} newly created canvas
   */
  initialize(scale = DEFAULT_SCALE) {
    const canvas = document.createElement("canvas");
    this.initializeFromCanvas(canvas, scale);

    return canvas;
  }

  /**
   * Initializes the particle engine using a pre-existing canvas.
   * @param {<canvas>} canvas the canvas element
   * @param {Scale} [optScale] (optional) A scale object that sets the size of the engine.
   *                           Uses the inputted canvas size by default.
   */
  initializeFromCanvas(canvas, optScale) {
    const ctxOpts = { premultipliedAlpha: true, preserveDrawingBuffer: true };
    const gl = canvas.getContext("webgl2", ctxOpts) ?? canvas.getContext("webgl", ctxOpts);

    if (optScale && optScale.width && optScale.height) {
      canvas.width = optScale.width;
      canvas.height = optScale.height;
    }

    const stageWidth = canvas.width;
    const stageHeight = canvas.height;
    const projection = twgl.m4.ortho(0, stageWidth, stageHeight, 0, -1, 1);
    const programInfo = twgl.createProgramInfo(gl, [
      engineVertShader,
      engineFragShader,
    ]);
    const batchBuffer = gl.createBuffer();
    const aPosition = gl.getAttribLocation(programInfo.program, "a_position");
    const aTexcoord = gl.getAttribLocation(programInfo.program, "a_texcoord");
    const aColor = gl.getAttribLocation(programInfo.program, "a_color");
    const uTexture = gl.getUniformLocation(programInfo.program, "u_texture");

    gl.enable(gl.BLEND);

    this.engine = {
      canvas, gl,
      programInfo, projection,
      batchBuffer, aPosition, aTexcoord, aColor, uTexture,
      dirtyCanvas: false,
      noTrails: true,
      stageWidth, stageHeight,
      renderWidth: stageWidth,
      renderHeight: stageHeight,
      quality: 1,
      paused: false,
      blendMode: QuartzParticles.BLEND_MODES[0],
    };
    this.emitters = new Map();
  }

  /**
   * Deletes the engine.
   */
  disposeEngine() {
    if (!this.engine) return;
    this.stopLoop();
    this.disposeAllEmitters();

    this.engine.gl.deleteBuffer(this.engine.batchBuffer);
    this.engine.gl.deleteProgram(this.engine.programInfo.program);
    const glExtension = this.engine.gl.getExtension("WEBGL_lose_context");
    if (glExtension) {
      try {
        glExtension.loseContext();
      } catch(e) {
        console.warn("QuartzParticles could not close this context: " + e);
      }
    }

    this.engine.canvas.remove();
    this.engine = null;
    this.emitters.clear();
  }

  /**
   * Automatically starts and updates the engine in a loop.
   */
  startLoop () {
    if (!this.engine || this._isInGlobalLoop) return;

    const frameLoop = QuartzParticles._frameLoop;
    this._isInGlobalLoop = true;
    this._frameLoopCallback = this._frameLoopCallback.bind(this);
    frameLoop.onFrame(this._frameLoopCallback);
    if (frameLoop.listeners.length) frameLoop.start();
  }

  /**
   * Stops the automatic engine update loop.
   */
  stopLoop () {
    if (!this.engine || !this._isInGlobalLoop) return;

    this._isInGlobalLoop = false;
    const frameLoop = QuartzParticles._frameLoop;
    frameLoop.offFrame(this._frameLoopCallback);
    if (!frameLoop.listeners.length) frameLoop.stop();
  }

  /**
   * Freezes/unfreezes the engine.
   * @param {Boolean} paused True if this option is enabled.
   */
  setPaused(paused) {
    if (this.engine) this.engine.paused = !!paused;
    if (this.engine && paused) this._flushDrainingEmitters();
  }

  /**
   * Toggles particle trails.
   * @param {Boolean} enabled True if this option is enabled.
   */
  setTrails(enabled) {
    if (this.engine) this.engine.noTrails = !enabled;
  }

  /**
   * Sets the blend mode. See QuartzParticles.BLEND_MODES for valid names.
   * @param {String} mode Blend mode name
   */
  setBlendMode(mode) {
    if (!this.engine) return;
    this.engine.blendMode = mode;
    this.engine.canvas.style.mixBlendMode = CSS_BLEND_MODES[mode] ?? "normal";
  }

  /**
   * Sets the render resolution multiplier (1 = native, 2 = 2x sharper...).
   * @param {Number} quality Quality multiplier
   */
  setQuality(quality) {
    const engine = this.engine;
    if (!engine) return;

    engine.quality = Math.max(0.1, Number(quality) || 1);
    engine.renderWidth = Math.max(1, Math.round(engine.stageWidth * engine.quality));
    engine.renderHeight = Math.max(1, Math.round(engine.stageHeight * engine.quality));
    engine.canvas.width = engine.renderWidth;
    engine.canvas.height = engine.renderHeight;

    if (!engine.canvas.style.width) engine.canvas.style.width = `${engine.stageWidth}px`;
    if (!engine.canvas.style.height) engine.canvas.style.height = `${engine.stageHeight}px`;
  }

  /**
   * Resizes the simulation space.
   * @param {Scale} scale A scale object that sets the size of the engine.
   */
  resize(scale) {
    const width = scale.width;
    const height = scale.height;
    const engine = this.engine;
    if (!engine || width < 1 || height < 1) return;

    engine.stageWidth = width;
    engine.stageHeight = height;
    engine.projection = twgl.m4.ortho(0, width, height, 0, -1, 1);

    if (engine.canvas.style.width) engine.canvas.style.width = `${width}px`;
    if (engine.canvas.style.height) engine.canvas.style.height = `${height}px`;
    this.setQuality(engine.quality);
  }

  /**
   * Updates a single frame of the particle engine.
   * @param {Number} delta Numerical value used for delta frames
   */
  updateEngine(delta = 1) {
    if (!this.engine || this.engine.paused) return;

    const {
      canvas, gl,
      programInfo,
      noTrails,
      stageWidth: width, stageHeight: height,
      renderWidth, renderHeight,
      batchBuffer, aPosition, aTexcoord, aColor, uTexture,
    } = this.engine;

    const emitters = this.emitters;
    const invW2 = 2 / width;
    const invH2 = 2 / height;

    let glReady = false;
    let batchCount = 0;
    let drawn = 0;

    const startDraw = () => {
      if (glReady) return;
      glReady = true;

      // Clear canvas
      twgl.bindFramebufferInfo(gl, null);
      gl.viewport(0, 0, renderWidth, renderHeight);
      if (noTrails) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }

      gl.useProgram(programInfo.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, batchBuffer);
      gl.enableVertexAttribArray(aPosition);
      gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, STRIDE, 0);
      gl.enableVertexAttribArray(aTexcoord);
      gl.vertexAttribPointer(aTexcoord, 2, gl.FLOAT, false, STRIDE, 8);
      gl.enableVertexAttribArray(aColor);
      gl.vertexAttribPointer(aColor, 4, gl.FLOAT, false, STRIDE, 16);

      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(uTexture, 0);
    };

    const flush = () => {
      if (batchCount === 0) return;

      gl.bufferData(
        gl.ARRAY_BUFFER,
        batchData.subarray(0, batchCount * VERTS_PER_PARTICLE * FLOATS_PER_VERTEX),
        gl.DYNAMIC_DRAW
      );
      gl.drawArrays(gl.TRIANGLES, 0, batchCount * VERTS_PER_PARTICLE);
      batchCount = 0;
    };

    for (const [name, emitter] of emitters) {
      if (!emitter.textureData) {
        this._checkDrain(name, emitter);
        continue;
      }

      const { pos, opts, data, textureData } = emitter;
      const { tWidth, tHeight } = textureData;
      const quadWidth = tWidth * (textureData.padX ?? 1);
      const quadHeight = tHeight * (textureData.padY ?? 1);
      const posX = pos[0];
      const posY = pos[1];

      emitter.frameCnt++;

      // [CPU] emit new particles
      if (!emitter.draining) {
        const rate = rng(opts.emission.val, opts.emission.inf);
        emitter.acc += rate > 0 ? rate * delta : 0;
        const spawnCnt = Math.floor(emitter.acc);
        emitter.acc -= spawnCnt;
        const count = Math.min(spawnCnt, emitter.maxP - data.size);

        for (let i = 0; i < count; i++) {
          const p = spawnParticle(opts, posX, posY);
          if (p) data.add(p);
        }
      }

      // [GPU] draw particles
      let textureBinded = false;
      for (const p of data) {
        /* do not draw if dead */
        if (p.ind >= p.lifeFrames) {
          data.delete(p);
          continue;
        }

        const ind = p.ind;
        const life = p.lifeFrames;
        const t = Math.max(0, Math.min(ind / life, 1));
        const dir = p.dir0 + (p.eDir - p.dir0) * t;
        const spin = p.spin0 + (p.eSpin - p.spin0) * t;
        const size = p.size0 + (p.eSize - p.size0) * t;
        const streX = p.streX0 + (p.eStreX - p.streX0) * t;
        const streY = p.streY0 + (p.eStreY - p.streY0) * t;
        const dirRad = dir * TO_RADIAN;

        const dx = p.bx - p.ox;
        const dy = p.by - p.oy;
        const mag = Math.hypot(dx, dy);
        let normX;
        let normY;
        if (mag > EPSILON) {
          normX = dx / mag;
          normY = dy / mag;
        } else {
          normX = fastCos(dirRad);
          normY = fastSin(dirRad);
        }

        p.bx += (fastCos(dirRad) * p.speed + normX * p.accelRad * ind - normY * p.accelTan * ind) * delta;
        p.bx -= p.gravX * ind * delta;
        p.by += (fastSin(dirRad) * p.speed + normY * p.accelRad * ind + normX * p.accelTan * ind) * delta;
        p.by -= p.gravY * ind * delta;

        p.x = p.bx + fastSin(ind * p.sinS) * p.sinW;
        p.y = p.by + (fastCos(ind * p.cosS) - 1) * p.cosW;

        const fadeIn = p.fIn > 0 ? ind / p.fIn : 1;
        const fadeOut = p.fOut > 0 ? (life - ind) / p.fOut : 1;
        const opacity = Math.max(Math.min(fadeIn, fadeOut, 1), 0);

        p.ind += delta;

        const screenX = p.x + width * 0.5;
        const screenY = p.y + height * 0.5;
        const sizeX = quadWidth * size * streX;
        const sizeY = quadHeight * size * streY;

        /* do not draw if invisible or out-of-bounds */
        if (
          opacity <= 0 ||
          screenX + sizeX < 0 ||
          screenX - sizeX > width ||
          screenY + sizeY < 0 ||
          screenY - sizeY > height
        ) continue;

        if (!glReady) startDraw();
        if (!textureBinded) {
          gl.bindTexture(gl.TEXTURE_2D, textureData.texture);
          textureBinded = true;
        }

        const r = (p.eCol[0] * t + p.sCol[0] * (1 - t)) / 255;
        const g = (p.eCol[1] * t + p.sCol[1] * (1 - t)) / 255;
        const b = (p.eCol[2] * t + p.sCol[2] * (1 - t)) / 255;
        const spinRad = spin * TO_RADIAN;
        const c = fastCos(spinRad);
        const s = fastSin(spinRad);

        let o = batchCount * VERTS_PER_PARTICLE * FLOATS_PER_VERTEX;
        for (let v = 0; v < VERTS_PER_PARTICLE; v++) {
          const lx = VERTICES[v * 2] * sizeX;
          const ly = VERTICES[v * 2 + 1] * sizeY;
          const px = screenX + lx * c - ly * s;
          const py = screenY + lx * s + ly * c;
          batchData[o++] = px * invW2 - 1;
          batchData[o++] = 1 - py * invH2;
          batchData[o++] = TEX_COORDS[v * 2];
          batchData[o++] = TEX_COORDS[v * 2 + 1];
          batchData[o++] = r;
          batchData[o++] = g;
          batchData[o++] = b;
          batchData[o++] = opacity;
        }

        drawn++;
        if (++batchCount >= MAX_BATCH) flush();
      }

      flush();
      this._checkDrain(name, emitter);
    }

    if (!glReady && this.engine.dirtyCanvas && noTrails) startDraw();
    if (!glReady) return;

    if (noTrails) this.engine.dirtyCanvas = drawn > 0;
    else if (drawn > 0) this.engine.dirtyCanvas = true;
  }

  /**
   * Create an emitter for the engine.
   * @param {String} name Name used to identify the new emitter
   * @param {Array<Number>} position Emitter x and y coordinates ((0,0) is the center)
   * @param {String|Object} texturePath Emitter texture, can be a URL to the texture image,
   *                                    pre-build texture object, or preset name from 'PRESET_SHAPES'
   * @param {Object} [options] (optional) Behaviours of the emitter. Same structure as 'DEFAULT_EMITTER_SETTING'
   */
  createEmitter(name, position = [0, 0], texturePath, options) {
    if (this.emitters.has(name)) this.disposeEmitter(name);

    const ctx = {
      pos: position,
      opts: options ?? structuredClone(DEFAULT_EMITTER_SETTING),
      textureData: null,
      frameCnt: 0,
      data: new Set(),
      draining: false,
      waiters: [],
      maxP: 0,
      acc: 0, // emission accumulator
      _texToken: 0, // invalidates stale async texture loads
    };
    rollMaxParticles(ctx);

    if (texturePath && typeof texturePath === "object" && !Array.isArray(texturePath)) {
      if (!this._validateTexture(name, texturePath)) return;
      ctx.textureData = texturePath;
    } else {
      this._loadTexture(name, ctx, texturePath);
    }

    this.emitters.set(name, ctx);
  }

  /**
   * Remove an emitter by name from the engine.
   * @param {String} name Name of the emitter
   */
  disposeEmitter(name) {
    const emitter = this.emitters.get(name);
    if (!emitter) return;

    if (emitter.textureData?.texture) {
      this.engine.gl.deleteTexture(emitter.textureData.texture);
    }

    emitter.data.clear();
    emitter.waiters.forEach((resolve) => resolve());
    emitter.waiters.length = 0;
    this.emitters.delete(name);
  }

  /**
   * Stops an emitter from emitting, then removes it once all of its
   * particles have died. Resolves when the emitter is gone.
   * @param {String} name Name of the emitter
   * @returns {Promise<void>}
   */
  disposeEmitterWait(name) {
    const emitter = this.emitters?.get(name);
    if (!emitter) return Promise.resolve();

    emitter.opts.emission = { val: 0, inf: 0 };
    emitter.acc = 0; // Drop any partial particle that was about to spawn.
    emitter.draining = true;

    if (this.engine.paused || emitter.data.size === 0) {
      this.disposeEmitter(name);
      return Promise.resolve();
    }

    return new Promise((resolve) => emitter.waiters.push(resolve));
  }

  /**
   * Disposes all emitters.
   */
  disposeAllEmitters() {
    for (const name of [...this.emitters.keys()]) this.disposeEmitter(name);
  }

  /**
   * Sets the position of an emitter.
   * @param {String} name Name of emitter
   * @param {Number} x New x position
   * @param {Number} y New y position
   */
  setEmitterPosition(name, x, y) {
    const emitter = this.emitters.get(name);
    if (!emitter) return;

    emitter.pos = [Number(x) || 0, Number(y) || 0];
  }

  /**
   * Gets the position of an emitter.
   * @param {String} name Name of emitter
   * @returns {Number[]|null} The emitter's [x, y] position
   */
  getEmitterPosition(name) {
    const emitter = this.emitters.get(name);
    return emitter ? emitter.pos : null;
  }

  /**
   * Sets the texture of an emitter.
   * @param {String} name Name of emitter
   * @param {String|Object} texturePath URL to the texture or a pre-build texture object
   */
  setEmitterTexture(name, texturePath) {
    const emitter = this.emitters.get(name);
    if (!emitter) return;

    if (texturePath && typeof texturePath === "object" && !Array.isArray(texturePath)) {
      if (!this._validateTexture(name, texturePath)) return;
      if (emitter.textureData?.texture && emitter.textureData.texture !== texturePath.texture) {
        this.engine.gl.deleteTexture(emitter.textureData.texture);
      }

      emitter._texToken++;
      emitter.textureData = texturePath;
    } else {
      this._loadTexture(name, emitter, texturePath);
    }
  }

  /**
   * Sets a behaviour of an emitter.
   * @param {String} name Name of emitter
   * @param {String} key Behaviour to set
   * @param {Number|Color} val Value of the behaviour
   * @param {Number} inf Randomizer value
   */
  setEmitterOption(name, key, val, inf = 0) {
    const emitter = this.emitters.get(name);
    if (!emitter || !(key in DEFAULT_EMITTER_SETTING)) return;

    emitter.opts[key] = {
      val: ["sCol", "eCol"].includes(key) ? toRGB(val) : Number(val) || 0,
      inf: Number(inf) || 0,
    };
    if (key === "maxP") rollMaxParticles(emitter);
  }

  /**
   * Gets a behaviour of an emitter.
   * @param {String} name Name of emitter
   * @param {String} key Behaviour to read
   * @param {"value"|"inf"} type Flag to either read the value or randomizer
   * @returns {number|number[]|null}
   */
  getEmitterOption(name, key, type = "value") {
    const opt = this.emitters.get(name)?.opts[key];
    if (!opt) return null;
    return type === "value" ? opt.val : opt.inf;
  }

  /**
   * Gets all behaviours of an emitter.
   * @param {String} name Name of emitter
   * @returns {Object|null}
   */
  getEmitterOptions(name) {
    const emitter = this.emitters.get(name);
    if (!emitter) return null;
    return emitter.opts;
  }

  /**
   * Validates a pre-built texture object.
   * @param {String} name Name of emitter calling this validator
   * @param {Object} tex Texture object to validate.
   * @returns True if a valid texture.
   */
  _validateTexture(name, tex) {
    if (!(tex.texture instanceof WebGLTexture)) {
      console.error(`Texture Error: '${name}' missing WebGLTexture 'texture' property!`);
      return false;
    }

    if (typeof tex.tWidth !== "number" || typeof tex.tHeight !== "number") {
      console.error(`Texture Error: '${name}' missing 'tWidth', 'tHeight' number properties!`);
      return false;
    }

    return true;
  }

  /**
   * Loads a texture from a URL or preset name for an emitter.
   * @private
   * @param {String} name Emitter name
   * @param {Object} emitter Emitter object
   * @param {String} texturePath The shape preset name or URL to the texture
   */
  _loadTexture(name, emitter, texturePath) {
    const engine = this.engine;
    const url = PRESET_SHAPES[texturePath] || texturePath || BACKUP_URL;
    const token = ++emitter._texToken;

    image2Texture(url, engine.gl, (webTexture) => {
      if (
        this.engine !== engine ||
        this.emitters.get(name) !== emitter ||
        emitter._texToken !== token
      ) {
        engine.gl.deleteTexture(webTexture.texture);
        return;
      }
      if (emitter.textureData?.texture) {
        engine.gl.deleteTexture(emitter.textureData.texture);
      }

      emitter.textureData = webTexture;
    });
  }

  /**
   * Dispose of a draining emitter if all its particles are gone.
   * @private
   * @param {String} name Name of the emitter
   * @param {Object} emitter Emitter object
   */
  _checkDrain(name, emitter) {
    if (emitter.draining && emitter.data.size === 0) {
      this.disposeEmitter(name);
    }
  }

  /**
   * Immediately removes every emitter that is waiting to be removed (used when freezing).
   * @private
   */
  _flushDrainingEmitters() {
    for (const [name, emitter] of [...this.emitters]) {
      if (emitter.draining) this.disposeEmitter(name);
    }
  }

  /**
   * Automatic update loop callback. Updates the engine.
   * @private
   */
  _frameLoopCallback() {
    this.updateEngine(QuartzParticles.deltaTime);
  }
}

export default QuartzParticles;
