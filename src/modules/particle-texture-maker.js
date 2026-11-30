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