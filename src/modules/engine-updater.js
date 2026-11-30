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
