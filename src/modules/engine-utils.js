const fastSin = (rads) => sinTable[Math.floor(rads * INV_TWO_PI) & 8191];
const fastCos = (rads) => cosTable[Math.floor(rads * INV_TWO_PI) & 8191];

const rng = (val, inf) => val + (Math.random() * 2 - 1) * inf;

const clamp = (min, max, value) => {
  return value > max ? max : min > value ? min : value;
};

const nextPowerOfTwo = (n) => 2 ** Math.ceil(Math.log2(Math.max(1, n)));

/* @InjectX particle-texture-maker.js */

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

/* @InjectX particle-spawner.js */