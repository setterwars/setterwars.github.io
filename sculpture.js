// Parametric light sculpture. Project filaments of a moving tube into a
// floating-point exposure buffer, then tone-map the light for the display.
class Sculpture {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d', {alpha: false});
    this.time = 0;
    this.shape = 0;
    this.pitch = 0;
    this.yaw = 0;
    this.burst = 0;

    let seed = 42;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const tau = 2 * Math.PI;
    this.strands = Array.from({length: 184}, (_, i) => {
      const angle = tau * random();
      const radius = 0.76 + 0.24 * random();
      const dust = i > 140;
      return {
        x: radius * Math.cos(angle), y: radius * Math.sin(angle),
        gain: (0.18 + random() ** 3 * 1.8) * (dust ? 0.5 : 1),
        spread: dust ? 0.08 + random() ** 3 * 1.7 : 0.0007 + 0.009 * random() ** 3
      };
    });
    this.noise = Float32Array.from({length: 65536}, () => random() - 0.5);
    this.palette = new Uint32Array(4096);
    for (let i = 0; i < this.palette.length; i++) {
      const t = i / 240;
      const r = 255 * (1 - Math.exp(-t * 0.52));
      const g = 255 * (1 - Math.exp(-t * 0.32));
      const b = 255 * (1 - Math.exp(-t * 1.85));
      this.palette[i] = 0xff000000 | b << 16 | g << 8 | r;
    }
  }

  resize(size) {
    this.size = size;
    this.ctx.canvas.width = this.ctx.canvas.height = size;
    this.image = this.ctx.createImageData(size, size);
    this.pixels = new Uint32Array(this.image.data.buffer);
    this.light = new Float32Array(size * size);
    this.steps = Math.round(size * 2.3);
    this.path = new Float32Array((this.steps + 1) * 3);
  }

  // Interpolate the spines before constructing each cross-section.
  trace() {
    const {time, pitch, yaw, shape, steps, path} = this;
    const {cos, sin, PI} = Math;
    const a = yaw + 0.24 * sin(time * 0.42) + 0.15;
    const b = pitch - 0.32 + 0.22 * sin(time * 0.6);
    const c = -0.8 + 0.31 * sin(time * 0.3);
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c);
    const weight = n => Math.max(0, 1 - Math.abs(((shape - n) % 3 + 4.5) % 3 - 1.5));
    const knot = weight(0), loop = weight(1), coil = weight(2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * 2 * PI;
      const r = 0.91 + 0.48 * cos(3 * t + time * 0.22);
      const s = 1.1 + 0.2 * sin(4 * t + time * 0.4);
      const x = knot * r * cos(2 * t) + loop * 1.36 * cos(t) + coil * s * cos(t);
      const y = knot * r * sin(2 * t) + loop * 0.68 * sin(2 * t) + coil * s * sin(t);
      const z = knot * 0.62 * sin(3 * t + time * 0.22) + loop * 0.68 * sin(t) + coil * 0.5 * cos(4 * t + time * 0.4);
      const u = x * ca - z * sa;
      const v = x * sa + z * ca;
      const w = y * cb - v * sb;
      path[3*i] = cc * u - sc * w;
      path[3*i+1] = sc * u + cc * w;
      path[3*i+2] = y * sb + v * cb;
    }
  }

  draw() {
    const {size, light, path, steps, time, strands, noise, pixels, palette} = this;
    const {sin, cos, sqrt, PI} = Math;
    this.trace();
    light.fill(0);
    const scale = size * 0.25;
    let n = 0;
    for (let i = 0; i < steps; i++) {
      const t = i / steps * 2 * PI;
      const p = i * 3;
      const x = path[p], y = path[p+1], z = path[p+2];
      const dx = path[p+3]-x, dy = path[p+4]-y, dz = path[p+5]-z;
      const xy = sqrt(dx*dx + dy*dy) || 0.00001;
      const len = sqrt(xy*xy + dz*dz);
      const twist = 3*t + 1.1*sin(3*t + time*0.56) + time*0.62;
      const radius = (0.38 + 0.135*cos(3*t - time*0.58)) * scale;
      const width = 0.61 + 0.34*sin(4*t + time*0.4);
      const gain = ((0.9 + 0.62*sin(6*t - time*1.9)) * (1.25 + 1.05*z)**2) * size/1000;
      const ct = cos(twist), st = sin(twist);
      const nx = -dy / xy, ny = dx / xy;
      const bx = -ny * dz / len, by = nx * dz / len;
      const cx = size/2 + x*scale, cy = size/2 + y*scale;
      for (let j = 0; j < strands.length; j++) {
        const strand = strands[j];
        const u = (ct*strand.x - st*strand.y) * radius;
        const v = (st*strand.x + ct*strand.y) * radius * width;
        const scatter = (strand.spread + this.burst) * scale;
        const sx = cx + u*nx + v*bx + scatter*noise[n++ & 65535];
        const sy = cy + u*ny + v*by + scatter*noise[n++ & 65535];
        if (sx < 0 || sx >= size-1 || sy < 0 || sy >= size-1) continue;
        const ix = sx | 0, iy = sy | 0;
        const fx = sx - ix, fy = sy - iy;
        const l = gain * strand.gain * (1 + v/radius * 0.58);
        const k = ix + iy * size;
        light[k] += l*(1-fx)*(1-fy);
        light[k+1] += l*fx*(1-fy);
        light[k+size] += l*(1-fx)*fy;
        light[k+size+1] += l*fx*fy;
      }
    }
    for (let i = 0; i < pixels.length; i++) {
      pixels[i] = palette[Math.min(4095, light[i] * 380 | 0)];
    }
    this.ctx.putImageData(this.image, 0, 0);
  }
}
