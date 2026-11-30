import * as twgl from "https://cdn.jsdelivr.net/npm/twgl.js@4/dist/4.x/twgl-full.module.min.js";
import {FrameLoop} from "https://cdn.jsdelivr.net/gh/SharkPool-SP/js-utils/Frameloop.js";

/**
 * @author Vicente G. (@SharkPool-SP)
 *
 * @version 2026.1.3.0
 */

/* Engine Constants */
/* @InjectX constants.js */

/* @InjectX shaders.js */

/* Engine Utility */
/* @InjectX engine-utils.js */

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
    /* @InjectX engine-updater.js */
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
