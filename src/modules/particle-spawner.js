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