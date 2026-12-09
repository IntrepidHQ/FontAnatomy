import React, { useEffect, useRef, useState } from 'react'

const VERT = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`
const FRAG = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_intensity;

float noise(vec2 p) {
  return sin(p.x * 1.7 + u_time * .7) * sin(p.y * 2.1 - u_time * .5) + sin((p.x + p.y) * 1.3 + u_time * .4);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 p = uv - .5;
  float n = noise(uv * 2.8);
  vec3 red = vec3(.86, .26, .21);
  vec3 yellow = vec3(.93, .73, .25);
  vec3 blue = vec3(.23, .4, .86);
  vec3 col = mix(red, yellow, smoothstep(-.8, .95, n));
  col = mix(col, blue, smoothstep(.2, 1.0, sin(uv.y * 3.2 + u_time * .18) * .5 + .5));
  float glow = smoothstep(.75, .15, length(p + vec2(sin(u_time*.23)*.18, cos(u_time*.19)*.12)));
  col += vec3(glow * .12);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (grain - .5) * .035;
  col = mix(vec3(.92, .89, .81), col, clamp(u_intensity, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
`

export function ShaderCanvas({ time = 0, visible = true, intensity = 0.9, className = '' }) {
  const ref = useRef(null)
  const glRef = useRef(null)
  const programRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return undefined
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false })
    if (!gl) { setFailed(true); return undefined }
    const compile = (type, source) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null
      return shader
    }
    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) { setFailed(true); return undefined }
    const program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    glRef.current = gl
    programRef.current = program
    return () => {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  useEffect(() => {
    const canvas = ref.current
    const gl = glRef.current
    const program = programRef.current
    if (!canvas || !gl || !program) return
    const width = 900
    const height = 600
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    gl.viewport(0, 0, width, height)
    gl.useProgram(program)
    const location = (name) => gl.getUniformLocation(program, name)
    gl.uniform2f(location('u_resolution'), width, height)
    gl.uniform1f(location('u_time'), time)
    gl.uniform1f(location('u_intensity'), intensity)
    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }, [time, intensity])

  return (
    <canvas
      ref={ref}
      className={`editor-shader ${failed ? 'is-fallback' : ''} ${className}`.trim()}
      aria-label="WebGL color background"
      style={{ display: visible ? 'block' : 'none' }}
    />
  )
}
