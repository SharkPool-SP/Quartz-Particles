## Class Methods

`QuartzParticles` is a 2D WebGL particle engine. You create an engine, add named emitters to it, and either start the built-in loop or call `updateEngine(delta)` yourself.

```js
const engine = new QuartzParticles();
const canvas = engine.initialize({ width: 480, height: 360 });
document.body.append(canvas);

engine.createEmitter("sparks", [0, 0], "circle");
engine.startLoop();
```

Coordinates are in pixels with `(0, 0)` at the **center** of the engine and `y` increasing **downward**.

---

### Static Members

| Member                           | Description                                                                                          | Type            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------- |
| `QuartzParticles.DEFAULT_SCALE`  | Default engine size, `{ width: 480, height: 360 }`                                                   | object          |
| `QuartzParticles.PRESET_SHAPES`  | Built-in textures as data URIs, keyed by name: `square`, `circle`, `triangle`, `star`                | object          |
| `QuartzParticles.BLEND_MODES`    | Valid names for `setBlendMode`: `default`, `additive`, `additive with alpha`, `multiply`             | array of strings |
| `QuartzParticles.deltaTime`      | Normalized delta used by the built-in loop (`1` = one frame at 30 FPS). _Read-only use_ | number          |

---

### Instance Properties

| Property          | Description                                                                                                                    | Data Type          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| `engine.engine`   | Internal engine state (`canvas`, `gl`, size, quality, `paused`, `noTrails`, `blendMode`...).| object      |
| `engine.emitters` | All emitters, keyed by name. Each emitter has `pos`, `opts`, `textureData`, `data` (_the live particles_), `draining` and `maxP` | Map      |

---

### Engine Lifecycle

#### `initialize(scale)`

Creates a new canvas and initializes the engine on it. The canvas is **not** added to the page.

| Parameter | Type  | Description                                                        |
| --------- | ----- | ------------------------------------------------------------------ |
| `scale`   | Scale | (_optional_) `{ width, height }` in pixels. Defaults to `DEFAULT_SCALE` |

**Returns:** the new `<canvas>` element.

#### `initializeFromCanvas(canvas, optScale)`

Initializes the engine on a canvas that already exists. Uses `WebGL2` and falls back to `WebGL1`.

| Parameter  | Type   | Description                                                                |
| ---------- | ------ | -------------------------------------------------------------------------- |
| `canvas`   | canvas | The canvas element to render into                                          |
| `optScale` | Scale  | (optional) `{ width, height }` to resize the canvas to. Uses the canvas's current size by default |

#### `disposeEngine()`

Disposes every emitter, frees the GL resources, removes the canvas from the page, and stops the potential render loop.

---

### Update Loop

#### `startLoop()`

Starts updating the engine automatically every animation frame, using a normalized delta. All engines share a single underlying loop. Does nothing if the engine isn't initialized or is already looping.

#### `stopLoop()`

Stops the automatic updates for this engine. The last frame stays on the canvas. You can call `startLoop()` again afterwards.

#### `updateEngine(delta)`

Simulates and draws a single frame. You only need this if you're **not** using `startLoop()`. It does nothing while the engine is paused.

| Parameter | Type   | Description                                                                                                         |
| --------- | ------ | ------------------------------------------------------------------------------------------------------------------- |
| `delta`   | number | (_optional_) Time since the last update, where `1` is one frame at 30 FPS |

---

### Engine Settings

#### `setPaused(paused)`

Freezes or unfreezes the engine. Freezing also immediately removes any emitters that are waiting on `disposeEmitterWait`, since they could never finish draining.

| Parameter | Type    | Description                  |
| --------- | ------- | ---------------------------- |
| `paused`  | boolean | `true` to freeze             |

#### `setTrails(enabled)`

Turns particle trails on or off.

| Parameter | Type    | Description                  |
| --------- | ------- | ---------------------------- |
| `enabled` | boolean | `true` to enable trails      |

#### `setBlendMode(mode)`

Sets how the engine's canvas blends with the page behind it, using the canvas's CSS `mix-blend-mode`. Names that aren't in `BLEND_MODES` fall back to `default`.

`additive` uses `plus-lighter`, which may not be supported in every browser.

| Parameter | Type   | Description                                         |
| --------- | ------ | --------------------------------------------------- |
| `mode`    | string | A name from `QuartzParticles.BLEND_MODES`           |

#### `setQuality(quality)`

Sets the render resolution multiplier (_`1` is native, `2` is twice as sharp_). If the canvas has no CSS width/height yet, they're set so it keeps its on-screen size.

| Parameter | Type   | Description                                |
| --------- | ------ | ------------------------------------------ |
| `quality` | number | Multiplier, minimum `0.1`. Defaults to `1` |

#### `resize(scale)`

Resizes the simulation space, then re-applies the current quality.

| Parameter | Type  | Description                                  |
| --------- | ----- | -------------------------------------------- |
| `scale`   | Scale | `{ width, height }` in pixels (each at least `1`) |

---

### Emitters

#### `createEmitter(name, position, texturePath, options)`

Creates an emitter. Textures load asynchronously, and the emitter doesn't emit until its texture is ready. Creating an emitter with an existing name replaces (_and disposes_) the old one.

| Parameter     | Type                 | Description                                                                                                                                                  |
| ------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`        | string               | Name used to identify the emitter                                                                                                                            |
| `position`    | array `[x, y]`       | (_optional_) Emitter position. Defaults to `[0, 0]`                                                                                                            |
| `texturePath` | string \| object     | (_optional_) An image URL, a preset name from `PRESET_SHAPES`, or a pre-built texture object (see below). Defaults to the square preset                         |
| `options`     | object               | (_optional_) Behaviours of the emitter. Must contain **every** key. See [Customizing Your Particles](./particle-properties.md). Defaults to the default values |

A pre-built texture object looks like this. If an invalid object is passed, an error is logged and the emitter isn't created.

```js
{
  texture: WebGLTexture, // required, created on the engine's WebGL context
  tWidth: 50,            // required, width in pixels
  tHeight: 50,           // required, height in pixels
  padX: 1,               // optional, defaults to 1
  padY: 1,               // optional, defaults to 1
}
```

> Textures made by the engine are premultiplied. If you build one yourself, upload it with `premultiplyAlpha: true`, otherwise its edges will look wrong.

#### `disposeEmitter(name)`

Removes an emitter immediately. Its particles disappear, its texture is freed, and anything waiting on `disposeEmitterWait` resolves.

| Parameter | Type   | Description             |
| --------- | ------ | ----------------------- |
| `name`    | string | Name of the emitter     |

#### `disposeEmitterWait(name)`

Stops an emitter from emitting, then removes it once all of its particles have died. If the engine is paused or the emitter has no particles, it's removed immediately.

| Parameter | Type   | Description             |
| --------- | ------ | ----------------------- |
| `name`    | string | Name of the emitter     |

**Returns:** a `Promise<void>` that resolves when the emitter is gone. The engine has to keep updating for it to finish.

```js
await engine.disposeEmitterWait("sparks");
```

#### `disposeAllEmitters()`

Removes every emitter from the engine.

---

### Emitter Properties

#### `setEmitterPosition(name, x, y)`

Moves an emitter.

| Parameter | Type   | Description         |
| --------- | ------ | ------------------- |
| `name`    | string | Name of the emitter |
| `x`       | number | New x position      |
| `y`       | number | New y position      |

#### `getEmitterPosition(name)`

**Returns:** the emitter's `[x, y]` position, or `null` if the emitter doesn't exist.

#### `setEmitterTexture(name, texturePath)`

Changes an emitter's texture. The old texture is freed once the new one is in place.

| Parameter     | Type             | Description                                                                   |
| ------------- | ---------------- | ----------------------------------------------------------------------------- |
| `name`        | string           | Name of the emitter                                                           |
| `texturePath` | string \| object | An image URL, a preset name from `PRESET_SHAPES`, or a pre-built texture object |

#### `setEmitterOption(name, key, val, inf)`

Sets one behaviour of an emitter. Unknown keys are ignored. Changing `maxP` re-rolls the emitter's particle limit.

| Parameter | Type                      | Description                                                                                              |
| --------- | ------------------------- | -------------------------------------------------------------------------------------------------------- |
| `name`    | string                    | Name of the emitter                                                                                      |
| `key`     | string                    | A behaviour key, such as `speed` or `sCol`                                                               |
| `val`     | number \| color           | The base value. For `sCol`/`eCol`, an `[r,g,b]` array, a hex string, or a number like `0xff00ff`. Invalid colors become black |
| `inf`     | number                    | (optional) The random variance. Defaults to `0`                                                          |

```js
engine.setEmitterOption("sparks", "speed", 20, 5);
engine.setEmitterOption("sparks", "sCol", "#ffcc00");
```

#### `getEmitterOption(name, key, type)`

Reads one behaviour of an emitter.

| Parameter | Type   | Description                                                                 |
| --------- | ------ | --------------------------------------------------------------------------- |
| `name`    | string | Name of the emitter                                                         |
| `key`     | string | A behaviour key                                                             |
| `type`    | string | (optional) `"value"` for `val` (default), anything else returns `inf`        |

**Returns:** the number (or `[r,g,b]` array for colors), or `null` if the emitter or key doesn't exist.

#### `getEmitterOptions(name)`

**Returns:** the emitter's full behaviour object, or `null` if the emitter doesn't exist. This is the live object, not a copy. See the note about `maxP` in [Customizing Your Particles](./particle-properties.md).
