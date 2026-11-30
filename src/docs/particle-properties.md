## Customizing Your Particles

When creating an emitter, you can customize its behaviour in two ways:

1. Pass an **options object** as the **4th argument** to `engine.createEmitter(...)`. The object must contain **every** key listed below (see [Behaviour Keys](#behaviour-keys)).
2. Or change a behaviour after creation:

   ```js
   // Recommended:
   engine.setEmitterOption("name", "speed", 30, 0);

   // Or edit the emitter's options directly
   engine.getEmitterOptions("name").speed.val = 30;
   ```

> **Note:** `maxP` is rolled **once** (_on emitter creation, or when set with `setEmitterOption`_) rather than every frame. Editing `options.maxP` directly won't take effect, use `setEmitterOption("name", "maxP", ...)` instead.

---

### Option Format

Each option uses the same format:

```js
{ val: ..., inf: ... }
```

* **val** → The base (default) value. Every particle will use this as a starting point
* **inf** → The random variance. Each particle gets an extra offset chosen randomly between `-inf` and `+inf`.

Example:

```js
{ val: 3, inf: 2 }  
// possible results per particle: 1 → 5
```

Unless stated otherwise, both `val` and `inf` should be **numbers**.

---

### Behaviour Keys

| Key                | Description                                                                                   | Data Type       |
| ------------------ | --------------------------------------------------------------------------------------------- | --------------- |
| `maxP`             | Maximum number of particles alive at once (capped at `500,000`)                                 | number          |
| `emission`         | Particles spawned per frame. Fractions are accumulated (`0.5` = one every other frame)        | number          |
| `time`             | Particle lifetime (seconds)                                                                   | number          |
| `speed`            | Starting speed (pixels per frame) along the particle's direction                              | number          |
| `xPos`, `yPos`     | Spawn offset from the emitter's position. Positive `yPos` spawns above the emitter            | number          |
| `gravX`, `gravY`   | Gravity (X/Y). Grows with the particle's age, so particles accelerate. Positive `gravY` pulls up, negative pulls down | number          |
| `sDir`             | Starting direction (degrees). `0` is up and values increase clockwise                         | number          |
| `eDir`             | Ending direction (degrees). The direction blends from `sDir` to `eDir` over the lifetime      | number          |
| `sSpin`            | Starting particle rotation (degrees)                                                          | number          |
| `eSpin`            | Ending particle rotation (degrees). Rotation blends from `sSpin` to `eSpin` over the lifetime | number          |
| `sSize`            | Starting size (% of the texture's size)                                                       | number          |
| `eSize`            | Ending size (% of the texture's size)                                                         | number          |
| `sStreX`, `sStreY` | Starting stretch (X/Y)(%). `100` is no stretch                                                | number          |
| `eStreX`, `eStreY` | Ending stretch (X/Y)(%). `100` is no stretch                                                  | number          |
| `accelRad`         | Radial acceleration (away from/toward the particle's spawn point). Grows with age             | number          |
| `accelTan`         | Tangential acceleration (around the particle's spawn point). Grows with age                   | number          |
| `sinW`, `cosW`     | Wave strength (how many pixels the sin/cos oscillation moves the particle)                    | number          |
| `sinS`, `cosS`     | Wave speed (how fast the sin/cos oscillation cycles)                                          | number          |
| `fIn`              | Fade-in duration (frames). `0` disables the fade-in                                           | number          |
| `fOut`             | Fade-out duration (frames, at the end of the lifetime). `0` disables the fade-out             | number          |
| `sCol`             | Starting color (RGB array)                                                                    | array `[r,g,b]` |
| `eCol`             | Ending color (RGB array)                                                                      | array `[r,g,b]` |


> **Note:** `setEmitterOption` also accepts hex strings (`"#ff00ff"`, `"#f0f"`) and numbers (`0xff00ff`).

---

A "frame" is one normalized step of the engine, where `1` frame is `1/30` of a second. Because of this, particles behave the same at any refresh rate when you use `startLoop()`. `startLoop()` will make engines run at your screens refresh-rate.

---

### Default Emitter Values

Here are the built-in default behaviours of an Emitter:

```js
{
  maxP:    { val: 100, inf: 0 },
  emission:{ val: 1, inf: 0 },
  time:    { val: 0.8, inf: 0.4 },
  speed:   { val: 15, inf: 0 },

  xPos: { val: 0, inf: 0 },
  yPos: { val: 0, inf: 0 },

  gravX: { val: 0, inf: 0 },
  gravY: { val: -1.5, inf: 0 },

  sDir:  { val: 0, inf: 25 },
  eDir:  { val: 0, inf: 0 },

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

  fIn:  { val: 0, inf: 5 },
  fOut: { val: 15, inf: 2 },

  sCol: { val: [255, 0, 255], inf: 0 }, // #ff00ff
  eCol: { val: [0, 0, 255], inf: 0 },   // #0000ff
}
```