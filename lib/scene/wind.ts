/* Ветер. Берёт готовый снимок сцены и гнёт на нём всё, что растёт: у земли почти
   неподвижно, чем выше — тем сильнее. Порывы идут по полю волной, курсор
   раздвигает листья. Один шейдер на WebGL, без библиотек.
   Упаковка стоять должна неподвижно, поэтому для неё есть маска. */

const VERT = `attribute vec2 a;varying vec2 v;uniform float cut;void main(){v=vec2(a.x,a.y*cut);gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}`;

const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D img,still,mask;
uniform float t,ground,amp,ar,cover,stillCover,pinned;
uniform vec3 hand;
float r(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
void main(){
  float h=max(0.,(ground-v.y)/ground);
  vec2 p=vec2(v.x*ar,v.y);
  float gust=n(vec2(p.x*1.4-t*.5,t*.13));
  float sway=sin(t*1.25-p.x*3.)*.6+sin(t*2.1-p.x*7.+p.y*2.)*.28;
  float reach=.2*(1.-exp(-h*16.))+pow(h,1.5);
  vec2 q=p*13.;
  vec2 flutter=vec2(n(q+vec2(t*1.1,-t*.7)),n(q.yx+vec2(-t*.9,t*1.2)+7.))-.5;
  vec2 d=amp*(vec2(reach*(sway*(.3+gust)+(gust-.45)*1.2),0.)+.22*flutter*smoothstep(0.,.3,h)*(.4+gust));
  vec2 c=p-hand.xy;
  d.x+=hand.z*exp(-dot(c,c)*14.)*min(1.,h*3.);
  d.x/=ar;
  vec2 u=v-d;
  vec4 a=texture2D(img,vec2(u.x,u.y/cover));
  if(pinned>.5)a=mix(a,texture2D(still,vec2(v.x,v.y/stillCover)),texture2D(mask,vec2(v.x,v.y/cover)).r);
  gl_FragColor=a;
}`;

/** Нижняя граница холста: линия земли с небольшим запасом */
export const cutOf = (ground: number) => Math.min(1, ground + 0.012);

export interface WindOptions {
  /** Снимок, из которого берутся растения */
  image: string;
  /** Какую долю высоты сцены занимает этот снимок (сверху) */
  cover?: number;
  /** Линия земли, доля высоты сцены */
  ground: number;
  /** Ширина сцены к высоте */
  ratio: number;
  /** Размах в долях высоты сцены */
  amp?: number;
  /** Что не качается: исходный снимок и маска */
  pin?: { image: string; mask: string };
  onReady: () => void;
  onStop: () => void;
}

const pause = () => new Promise((done) => setTimeout(done));

async function bitmap(url: string) {
  const blob = await (await fetch(url)).blob();
  return createImageBitmap(blob, { premultiplyAlpha: "premultiply" });
}

/** Программная отрисовка: браузер без видеокарты не всегда честно отказывает сам */
function onProcessor(gl: WebGLRenderingContext) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** Возвращает функцию остановки. Если устройство не тянет, ветер выключается сам. */
export function createWind(canvas: HTMLCanvasElement, o: WindOptions): () => void {
  let raf = 0;
  let gone = false;
  let visible = false;
  let stop = () => {};
  const hand = { x: 0, y: 0, push: 0, want: 0 };
  const box = canvas.parentElement!;

  void (async () => {
    // без видеокарты ветер считал бы процессор — тогда остаёмся на снимке и ничего не качаем
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    if (onProcessor(gl)) return void gl.getExtension("WEBGL_lose_context")?.loseContext();
    const [img, still, mask] = await Promise.all([bitmap(o.image), o.pin && bitmap(o.pin.image), o.pin && bitmap(o.pin.mask)]);
    if (gone) return;
    const prog = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const texture = (unit: number, name: string, source: ImageBitmap | undefined) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.uniform1i(u(name), unit);
      source?.close();
    };
    // снимки грузим в видеопамять по одному, чтобы не занимать страницу надолго
    texture(0, "img", img);
    await pause();
    texture(1, "still", still);
    await pause();
    texture(2, "mask", mask);
    if (gone) return void gl.getExtension("WEBGL_lose_context")?.loseContext();
    const cut = cutOf(o.ground);
    gl.uniform1f(u("cut"), cut);
    gl.uniform1f(u("ground"), o.ground);
    gl.uniform1f(u("ar"), o.ratio);
    gl.uniform1f(u("cover"), o.cover ?? 1);
    gl.uniform1f(u("stillCover"), 1);
    gl.uniform1f(u("pinned"), o.pin ? 1 : 0);
    const uT = u("t"), uAmp = u("amp"), uHand = u("hand");

    let scale = 1.5;
    const fit = () => {
      const k = Math.min(window.devicePixelRatio || 1, scale);
      const w = Math.round(canvas.clientWidth * k);
      const h = Math.round(canvas.clientHeight * k);
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    const size = new ResizeObserver(fit);
    size.observe(canvas);
    fit();

    let clock = 0;
    let last = 0;
    let frames = 0;
    let spent = 0;
    const amp = o.amp ?? 0.013;
    const draw = (now: number) => {
      raf = 0;
      const dt = last ? now - last : 16;
      last = now;
      clock += Math.min(50, dt) / 1000;
      hand.push += (hand.want - hand.push) * 0.09;
      hand.want *= 0.93;
      gl.uniform1f(uT, clock);
      // ветер поднимается постепенно, без рывка от неподвижного кадра
      gl.uniform1f(uAmp, amp * Math.min(1, clock / 2.5) ** 2);
      gl.uniform3f(uHand, hand.x, hand.y, hand.push);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!frames) o.onReady();
      // следим за плавностью: сначала уменьшаем чёткость, потом выключаемся
      if (++frames > 5) spent += dt;
      if (spent > 700) {
        const mean = spent / (frames - 5);
        if (mean > 45 || (mean > 27 && scale === 1)) return stop();
        if (mean > 22 && scale > 1) {
          scale = 1;
          fit();
        }
        frames = 5;
        spent = 0;
      }
      if (visible) raf = requestAnimationFrame(draw);
    };
    const watch = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = 0;
        raf = requestAnimationFrame(draw);
      }
    });
    watch.observe(canvas);

    let px = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      hand.x = ((e.clientX - r.left) / r.width) * o.ratio;
      hand.y = ((e.clientY - r.top) / r.height) * cut;
      hand.want = Math.max(-0.03, Math.min(0.03, hand.want + (e.clientX - px) * 0.0009));
      px = e.clientX;
    };
    const area = box.closest("section") ?? box;
    area.addEventListener("pointermove", move, { passive: true });
    const lost = (e: Event) => (e.preventDefault(), stop());
    canvas.addEventListener("webglcontextlost", lost);
    stop = () => {
      cancelAnimationFrame(raf);
      visible = false;
      watch.disconnect();
      size.disconnect();
      area.removeEventListener("pointermove", move);
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      o.onStop();
    };
  })().catch(() => {});

  return () => {
    gone = true;
    stop();
  };
}
