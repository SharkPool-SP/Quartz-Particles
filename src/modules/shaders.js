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