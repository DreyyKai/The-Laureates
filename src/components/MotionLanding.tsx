"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import "@/styles/landing-motion.css";

interface MotionLandingProps {
  isAuthenticated?: boolean;
  memberName?: string;
}

const HERO_IMG = "/Fennec%20Fox%20Doctor%20Portrait%20(1).png";
const STORY_IMG = "/image_f5e862cc.jpg";
const CLIP_MP4 = "/laureates_kling_without_sound.mp4";

const MILESTONE_PHOTOS: {
  src: string;
  year: string;
  caption: string;
  alt: string;
}[] = [
  {
    src: "/class-photos/100l-matriculation-2.webp",
    year: "100L",
    caption: "Matriculation",
    alt: "The Laureates in matriculation gowns",
  },
  {
    src: "/class-photos/100l-matriculation-3.webp",
    year: "100L",
    caption: "Matriculation",
    alt: "The Laureates at the 100 level matriculation",
  },
  {
    src: "/class-photos/100l-matriculation-1.webp",
    year: "100L",
    caption: "Orientation",
    alt: "The Laureates at their 100 level orientation",
  },
  {
    src: "/class-photos/100l-dentistry-prof-suleiman.webp",
    year: "100L",
    caption: "After exams • Prof. Suleiman",
    alt: "The Laureates after 100 level exams with Professor Suleiman at the Faculty of Dentistry",
  },
  {
    src: "/class-photos/200l-class-get-together.webp",
    year: "200L",
    caption: "Class get-together",
    alt: "The Laureates at their 200 level class get-together",
  },
  {
    src: "/class-photos/300l-prof-anas-1.webp",
    year: "300L",
    caption: "Prof. Anas celebration",
    alt: "The Laureates at the Department of Anatomy celebrating Professor Anas",
  },
  {
    src: "/class-photos/300l-prof-anas-2.webp",
    year: "300L",
    caption: "Prof. Anas celebration",
    alt: "The Laureates at the Department of Anatomy celebrating Professor Anas",
  },
  {
    src: "/class-photos/300l-prof-anas-3.webp",
    year: "300L",
    caption: "Prof. Anas celebration",
    alt: "The Laureates at the Department of Anatomy celebrating Professor Anas",
  },
  {
    src: "/class-photos/300l-exams-1.webp",
    year: "300L",
    caption: "Exam period",
    alt: "The Laureates during the 300 level exam period",
  },
  {
    src: "/class-photos/300l-exams-2.webp",
    year: "300L",
    caption: "Exam period",
    alt: "The Laureates during the 300 level exam period",
  },
  {
    src: "/class-photos/300l-exams-3.webp",
    year: "300L",
    caption: "Exam period",
    alt: "The Laureates during the 300 level exam period",
  },
  {
    src: "/class-photos/300l-exams-4.webp",
    year: "300L",
    caption: "Exam period",
    alt: "The Laureates during the 300 level exam period",
  },
  {
    src: "/class-photos/500l-torrey-home.webp",
    year: "400L",
    caption: "Torrey Home visit",
    alt: "The Laureates visiting Torrey Home for Handicapped Children in Kano",
  },
  {
    src: "/class-photos/500l-prof-hadiza-acephap.webp",
    year: "500L",
    caption: "With Prof. Hadiza Galadanci • ACEPHAP",
    alt: "The Laureates with Professor Hadiza Galadanci at ACEPHAP",
  },
  {
    src: "/class-photos/500l-sickle-cell-day-1.webp",
    year: "500L",
    caption: "World Sickle Cell Day",
    alt: "The Laureates at World Sickle Cell Day in Kano",
  },
  {
    src: "/class-photos/500l-sickle-cell-day-2.webp",
    year: "500L",
    caption: "World Sickle Cell Day",
    alt: "The Laureates at World Sickle Cell Day in Kano",
  },
];

export function MotionLanding({
  isAuthenticated = false,
  memberName,
}: MotionLandingProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLHeadingElement>(null);
  const heroPlateRef = useRef<HTMLImageElement>(null);
  const storyPlateRef = useRef<HTMLImageElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneCanvasRef = useRef<HTMLCanvasElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const partnersRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progBarRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const keyBtnRef = useRef<HTMLButtonElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const word = wordRef.current;
    const heroPlate = heroPlateRef.current;
    const storyPlate = storyPlateRef.current;
    const stick = stickRef.current;
    const stage = stageRef.current;
    const sceneCanvas = sceneCanvasRef.current;
    const story = storyRef.current;
    const partners = partnersRef.current;
    const track = trackRef.current;
    const progBar = progBarRef.current;
    const menuBtn = menuBtnRef.current;
    const keyBtn = keyBtnRef.current;

    if (
      !root ||
      !word ||
      !heroPlate ||
      !storyPlate ||
      !stick ||
      !stage ||
      !sceneCanvas ||
      !story ||
      !partners ||
      !track ||
      !progBar ||
      !menuBtn ||
      !keyBtn
    ) {
      return;
    }

    let disposed = false;
    const sctx = sceneCanvas.getContext("2d");
    if (!sctx) return;

    const setVW = () => {
      document.documentElement.style.setProperty(
        "--vw",
        `${document.documentElement.clientWidth}px`
      );
    };
    setVW();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = () => window.matchMedia("(max-width:820px)").matches;
    const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const ease = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    let platesSet = false;
    const usePlates = () => {
      const wantVideo = !reduce && !mobile();
      root.classList.toggle("video-bg", wantVideo);
      if (platesSet || wantVideo) return;
      platesSet = true;
      heroPlate.src = HERO_IMG;
      storyPlate.src = STORY_IMG;
      stick.style.setProperty("--plate", `url("${STORY_IMG}")`);
    };
    usePlates();

    // Fit LAUREATES wordmark across the 1440 design frame
    const fitWord = () => {
      const w1 = word.querySelector(".w1") as HTMLElement | null;
      if (!w1) return;
      w1.style.letterSpacing = "0px";
      if (mobile()) return;
      const u = word.clientWidth / 1440;
      const n = w1.children.length;
      if (n <= 1 || !w1.lastElementChild) return;
      const nat =
        w1.lastElementChild.getBoundingClientRect().right -
        w1.getBoundingClientRect().left;
      w1.style.letterSpacing = `${(1340 * u - nat) / (n - 1)}px`;
    };

    // Track drag & progress bar
    const prog = () => {
      const max = track.scrollWidth - track.clientWidth;
      const vis = track.clientWidth / (track.scrollWidth || 1);
      progBar.style.width = `${
        (vis + (1 - vis) * (max ? track.scrollLeft / max : 0)) * 100
      }%`;
    };
    track.addEventListener("scroll", prog, { passive: true });

    let down = false;
    let sx = 0;
    let sl = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      down = true;
      sx = e.clientX;
      sl = track.scrollLeft;
      track.classList.add("drag");
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!down) return;
      track.scrollLeft = sl - (e.clientX - sx);
    };
    const onPointerUp = () => {
      down = false;
      track.classList.remove("drag");
    };
    track.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let drift = !reduce;
    let lastDriftTs = 0;
    let driftRaf = 0;
    const stopDrift = () => {
      drift = false;
    };
    track.addEventListener("pointerdown", stopDrift, { passive: true });
    track.addEventListener("wheel", stopDrift, { passive: true });
    track.addEventListener("touchstart", stopDrift, { passive: true });

    const tickDrift = (t: number) => {
      if (disposed) return;
      if (drift && lastDriftTs) {
        const max = track.scrollWidth - track.clientWidth;
        if (max > 0) {
          track.scrollLeft = (track.scrollLeft + (t - lastDriftTs) * 0.03) % max;
        }
      }
      lastDriftTs = t;
      driftRaf = requestAnimationFrame(tickDrift);
    };
    driftRaf = requestAnimationFrame(tickDrift);

    // Menu overlay state
    const setMenu = (open: boolean) => {
      root.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    const onMenuClick = () => setMenu(!root.classList.contains("open"));
    menuBtn.addEventListener("click", onMenuClick);

    const overlayLinks = Array.from(root.querySelectorAll(".overlay a"));
    const onOverlayLinkClick = () => setMenu(false);
    overlayLinks.forEach((a) =>
      a.addEventListener("click", onOverlayLinkClick)
    );

    // Smooth scroll (Lenis)
    interface LenisLike {
      raf: (t: number) => void;
      scrollTo: (target: number | string, opts?: { duration?: number }) => void;
      destroy?: () => void;
    }
    let lenis: LenisLike | null = null;
    let lenisRaf = 0;

    const loadScript = (src: string, globalKey: "Lenis" | "MP4Box") =>
      new Promise<void>((res, rej) => {
        if ((window as unknown as Record<string, unknown>)[globalKey]) {
          res();
          return;
        }
        const existing = document.querySelector(
          `script[src="${src}"]`
        ) as HTMLScriptElement | null;
        if (existing) {
          existing.addEventListener("load", () => res(), { once: true });
          existing.addEventListener(
            "error",
            () => rej(new Error(`Failed to load ${src}`)),
            { once: true }
          );
          return;
        }
        const s = document.createElement("script");
        s.src = src;
        const timer = window.setTimeout(
          () => rej(new Error(`Timeout loading ${src}`)),
          5000
        );
        s.onload = () => {
          window.clearTimeout(timer);
          res();
        };
        s.onerror = () => {
          window.clearTimeout(timer);
          rej(new Error(`Failed to load ${src}`));
        };
        document.head.appendChild(s);
      });

    if (!reduce) {
      loadScript("/vendor/lenis.min.js", "Lenis")
        .then(() => {
          if (disposed) return;
          const LenisCtor = (
            window as unknown as { Lenis?: new (opts: object) => LenisLike }
          ).Lenis;
          if (!LenisCtor) return;
          lenis = new LenisCtor({
            lerp: 0.085,
            smoothWheel: true,
            wheelMultiplier: 1,
            anchors: true,
          });
          const loop = (t: number) => {
            if (disposed || !lenis) return;
            lenis.raf(t);
            lenisRaf = requestAnimationFrame(loop);
          };
          lenisRaf = requestAnimationFrame(loop);
        })
        .catch(() => {});
    }

    // Section jump (Space / Next button)
    const jump = () => {
      const stops = [
        0,
        story.offsetTop + window.innerHeight * 0.02,
        story.offsetTop + window.innerHeight * 1.35,
        partners.offsetTop,
      ];
      const y = window.scrollY + 4;
      const next = stops.find((s) => s > y);
      const top = next === undefined ? 0 : next;
      if (lenis) lenis.scrollTo(top, { duration: 1.6 });
      else window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
      keyBtn.classList.add("hit");
      window.setTimeout(() => keyBtn.classList.remove("hit"), 140);
    };
    keyBtn.addEventListener("click", jump);

    const trailerBtn = root.querySelector(".trailer");
    const onTrailerClick = () => {
      const top = story.offsetTop;
      if (lenis) lenis.scrollTo(top, { duration: 1.4 });
      else window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    };
    trailerBtn?.addEventListener("click", onTrailerClick);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
      const tagName = document.activeElement?.tagName ?? "";
      if (
        e.code === "Space" &&
        !/INPUT|TEXTAREA|BUTTON|A|SELECT/.test(tagName)
      ) {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // Scroll-scrubbed video scene
    const VIDEO_END = 0.85;
    const scene: {
      frames: Blob[];
      times: number[];
      edges: [number[], number[]][];
      total: number;
      on: boolean;
      first: boolean;
      started: boolean;
      drawn: string;
      cur: number | null;
      raf: number;
      bmp: Map<number, ImageBitmap>;
      pending: Set<number>;
    } = {
      frames: [],
      times: [],
      edges: [],
      total: 0,
      on: false,
      first: false,
      started: false,
      drawn: "",
      cur: null,
      raf: 0,
      bmp: new Map(),
      pending: new Set(),
    };

    const sceneWanted = () => !reduce && !mobile();
    const activeWorkers: Worker[] = [];
    const activeUrls: string[] = [];

    const sizeCanvas = () => {
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      sceneCanvas.width = Math.round(sceneCanvas.clientWidth * d);
      sceneCanvas.height = Math.round(sceneCanvas.clientHeight * d);
      scene.drawn = "";
    };

    const stageProgress = () => {
      const r = stage.getBoundingClientRect();
      return clamp(-r.top / (r.height - window.innerHeight));
    };

    const count = () => scene.total || 145;
    const pick = (i: number) => {
      if (scene.frames[i]) return i;
      const limit = count();
      for (let d = 1; d <= limit; d++) {
        if (i - d >= 0 && scene.frames[i - d]) return i - d;
        if (i + d < limit && scene.frames[i + d]) return i + d;
      }
      return -1;
    };

    const draw = (
      bmp: ImageBitmap,
      i: number,
      t: number,
      next: ImageBitmap | null,
      mix: number
    ) => {
      const W = sceneCanvas.width;
      const H = sceneCanvas.height;
      const vw = bmp.width;
      const vh = bmp.height;
      const boxH = Math.max((W * 900) / 1440, H);
      const s0 = Math.max(W / vw, boxH / vh);
      const r0 = [
        (W - vw * s0) / 2,
        (boxH - vh * s0) / 2,
        vw * s0,
        vh * s0,
      ];
      const s1 = H / vh;
      const r1 = [(W - vw * s1) / 2, 0, vw * s1, vh * s1];
      const e = ease(clamp(t));
      const r = r0.map((a, j) => a + (r1[j] - a) * e);
      const [L, R] = scene.edges[i] || [
        [219, 211, 200],
        [219, 211, 200],
      ];
      sctx.fillStyle = `rgb(${L[0]},${L[1]},${L[2]})`;
      sctx.fillRect(0, 0, W / 2, H);
      sctx.fillStyle = `rgb(${R[0]},${R[1]},${R[2]})`;
      sctx.fillRect(W / 2, 0, W - W / 2, H);
      sctx.drawImage(bmp, r[0], r[1], r[2], r[3]);
      if (next && mix > 0.01) {
        sctx.globalAlpha = mix;
        sctx.drawImage(next, r[0], r[1], r[2], r[3]);
        sctx.globalAlpha = 1;
      }
      const fw = r[2] * 0.06;
      if (r[0] > 0.5) {
        const g = sctx.createLinearGradient(r[0], 0, r[0] + fw, 0);
        g.addColorStop(0, `rgb(${L[0]},${L[1]},${L[2]})`);
        g.addColorStop(1, `rgba(${L[0]},${L[1]},${L[2]},0)`);
        sctx.fillStyle = g;
        sctx.fillRect(r[0] - 1, 0, fw + 1, H);
      }
      const re = r[0] + r[2];
      if (re < W - 0.5) {
        const g = sctx.createLinearGradient(re - fw, 0, re, 0);
        g.addColorStop(0, `rgba(${R[0]},${R[1]},${R[2]},0)`);
        g.addColorStop(1, `rgb(${R[0]},${R[1]},${R[2]})`);
        sctx.fillStyle = g;
        sctx.fillRect(re - fw, 0, fw + 1, H);
      }
    };

    const BMP_MAX = 56;
    const getBmp = (i: number) => {
      if (i < 0) return null;
      const b = scene.bmp.get(i);
      if (b) {
        scene.bmp.delete(i);
        scene.bmp.set(i, b);
      }
      return b || null;
    };

    const decode = (i: number) => {
      if (
        disposed ||
        i < 0 ||
        scene.bmp.has(i) ||
        scene.pending.has(i) ||
        scene.pending.size >= 8 ||
        !scene.frames[i]
      ) {
        return;
      }
      scene.pending.add(i);
      createImageBitmap(scene.frames[i])
        .then((bmp) => {
          if (disposed) {
            bmp.close?.();
            return;
          }
          scene.bmp.set(i, bmp);
          while (scene.bmp.size > BMP_MAX) {
            const firstKey = scene.bmp.keys().next().value;
            if (firstKey === undefined) break;
            const o = scene.bmp.get(firstKey);
            o?.close?.();
            scene.bmp.delete(firstKey);
          }
        })
        .catch(() => {})
        .finally(() => {
          scene.pending.delete(i);
          requestRender();
        });
    };

    let lastRenderTs = 0;
    const render = (ts: number) => {
      scene.raf = 0;
      if (disposed || !sceneWanted()) return;
      const LAST = count() - 1;
      const target = clamp(stageProgress() / VIDEO_END) * LAST;
      if (scene.cur == null) scene.cur = target;
      const dt = Math.min(64, lastRenderTs ? ts - lastRenderTs : 16.7);
      lastRenderTs = ts;
      const k = lenis ? 0.6 : 0.25;
      scene.cur += (target - scene.cur) * (1 - Math.pow(1 - k, dt / 16.7));
      if (Math.abs(target - scene.cur) < 0.02) scene.cur = target;
      const gf = clamp(scene.cur, 0, LAST);
      const g0 = Math.floor(gf);
      const g1 = Math.min(LAST, g0 + 1);
      const mix = gf - g0;

      const dir = target >= scene.cur ? 1 : -1;
      const span = Math.ceil(Math.abs(target - gf)) + 14;
      for (let d = 0; d <= span; d++)
        decode(pick(clamp(g0 + d * dir, 0, LAST)));
      for (let d = 1; d <= 4; d++) decode(pick(clamp(g0 - d * dir, 0, LAST)));

      let i0 = pick(g0);
      const i1 = pick(g1);
      let b0 = getBmp(i0);
      let b1 = getBmp(i1);
      if (!b0) {
        for (let d = 1; d <= 12 && !b0; d++) {
          for (const s of [-dir, dir]) {
            const j = pick(clamp(g0 + s * d, 0, LAST));
            const b = getBmp(j);
            if (b) {
              b0 = b;
              i0 = j;
              break;
            }
          }
        }
        b1 = null;
      }
      const t = clamp((gf / LAST - 0.35) / 0.55);
      if (b0) {
        const blend = b1 && i1 !== i0 ? b1 : null;
        const key = `${i0}|${blend ? `${i1}:${mix.toFixed(2)}` : ""}|${t.toFixed(
          3
        )}`;
        if (key !== scene.drawn) {
          draw(b0, i0, t, blend, mix);
          scene.drawn = key;
        }
      }
      if (scene.cur !== target || !b0 || (mix > 0.01 && !b1)) requestRender();
    };

    const requestRender = () => {
      if (!disposed && !scene.raf) scene.raf = requestAnimationFrame(render);
    };

    const maybeSceneOn = () => {
      if (disposed || !scene.first || scene.on || !sceneWanted()) return;
      sizeCanvas();
      requestRender();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (disposed) return;
          scene.on = true;
          root.classList.add("scene-on", "video-bg");
        })
      );
    };

    const gotFrame = (
      idx: number,
      blob: Blob,
      t: number,
      edges: [number[], number[]]
    ) => {
      if (disposed) return;
      scene.frames[idx] = blob;
      scene.times[idx] = t;
      scene.edges[idx] = edges;
      if (idx === 0 || (!scene.first && scene.frames.filter(Boolean).length >= 1)) {
        scene.first = true;
        maybeSceneOn();
      }
      requestRender();
    };

    const ENC_SRC = `
      let oc, octx, chain = Promise.resolve();
      const avg = d => { let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const c = d.length / 4; return [r / c | 0, g / c | 0, b / c | 0]; };
      const handle = async ({ idx, t, frame }) => {
        try {
          if (!oc) { oc = new OffscreenCanvas(frame.displayWidth, frame.displayHeight); octx = oc.getContext('2d', { willReadFrequently: true }); }
          octx.drawImage(frame, 0, 0, oc.width, oc.height); frame.close();
          const L = avg(octx.getImageData(0, 0, 4, oc.height).data), R = avg(octx.getImageData(oc.width - 4, 0, 4, oc.height).data);
          const blob = await oc.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
          postMessage({ idx, t, blob, edges: [L, R] });
        } catch (e) { try { frame.close(); } catch (_) {} postMessage({ idx, error: String(e) }); }
      };
      onmessage = e => { chain = chain.then(() => handle(e.data)); };
    `;

    const workerLoad = async () => {
      await loadScript("/vendor/mp4box.all.min.js", "MP4Box");
      if (disposed) return;
      const res = await fetch(CLIP_MP4);
      if (!res.ok || !res.body) throw new Error("fetch");
      const N = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
      const encUrl = URL.createObjectURL(
        new Blob([ENC_SRC], { type: "text/javascript" })
      );
      activeUrls.push(encUrl);
      const pool = Array.from({ length: N }, () => new Worker(encUrl));
      activeWorkers.push(...pool);

      const chunks: EncodedVideoChunk[] = [];
      let dec: VideoDecoder | null = null;
      let fed = 0;
      let out = 0;
      let inFlight = 0;
      let received = 0;
      let streamDone = false;
      let flushing = false;
      let failed: unknown = null;
      let finishAll: () => void = () => {};
      const all = new Promise<void>((r) => {
        finishAll = r;
      });
      const fail = (e?: unknown) => {
        failed = failed || e || new Error("decode");
        finishAll();
      };
      const pump = () => {
        if (!dec || dec.state !== "configured" || disposed) return;
        while (
          fed < chunks.length &&
          dec.decodeQueueSize < 4 &&
          inFlight < N * 3
        ) {
          dec.decode(chunks[fed++]);
        }
        if (streamDone && fed === chunks.length && !flushing) {
          flushing = true;
          dec.flush().catch(fail);
        }
      };

      pool.forEach((w) => {
        w.onmessage = ({
          data: m,
        }: MessageEvent<{
          idx: number;
          blob: Blob;
          t: number;
          edges: [number[], number[]];
          error?: string;
        }>) => {
          inFlight--;
          received++;
          if (m.error) fail(m.error);
          else gotFrame(m.idx, m.blob, m.t, m.edges);
          if (scene.total && received >= scene.total) finishAll();
          pump();
        };
        w.onerror = fail;
      });

      const MP4BoxLib = (
        window as unknown as {
          MP4Box: { createFile: () => Record<string, unknown> };
          DataStream: new (
            a: undefined,
            b: number,
            c: unknown
          ) => { buffer: ArrayBuffer };
        }
      );
      const file = MP4BoxLib.MP4Box.createFile() as Record<string, unknown> & {
        onError: (e: unknown) => void;
        onReady: (info: {
          videoTracks: {
            id: number;
            nb_samples: number;
            codec: string;
            video: { width: number; height: number };
          }[];
        }) => void;
        onSamples: (
          id: number,
          u: unknown,
          samples: {
            is_sync: boolean;
            cts: number;
            timescale: number;
            duration: number;
            data: Uint8Array;
          }[]
        ) => void;
        getTrackById: (id: number) => {
          mdia: {
            minf: {
              stbl: {
                stsd: {
                  entries: {
                    avcC?: { write: (ds: unknown) => void };
                    hvcC?: { write: (ds: unknown) => void };
                    vpcC?: { write: (ds: unknown) => void };
                    av1C?: { write: (ds: unknown) => void };
                  }[];
                };
              };
            };
          };
        };
        setExtractionOptions: (
          id: number,
          u: null,
          opts: { nbSamples: number }
        ) => void;
        start: () => void;
        appendBuffer: (ab: ArrayBuffer & { fileStart?: number }) => void;
        flush: () => void;
      };

      file.onError = fail;
      file.onReady = (info) => {
        const tr = info.videoTracks[0];
        scene.total = tr.nb_samples;
        const entry = file.getTrackById(tr.id).mdia.minf.stbl.stsd.entries[0];
        const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
        const DS = (
          window as unknown as {
            DataStream: {
              new (a: undefined, b: number, c: number): { buffer: ArrayBuffer };
              BIG_ENDIAN: number;
            };
          }
        ).DataStream;
        const ds = new DS(undefined, 0, DS.BIG_ENDIAN);
        box?.write(ds);
        dec = new VideoDecoder({
          output: (frame) => {
            const idx = out++;
            inFlight++;
            pool[idx % N].postMessage(
              { idx, t: frame.timestamp / 1e6, frame },
              [frame]
            );
          },
          error: fail,
        });
        dec.addEventListener("dequeue", pump);
        dec.configure({
          codec: tr.codec,
          codedWidth: tr.video.width,
          codedHeight: tr.video.height,
          description: new Uint8Array(ds.buffer, 8),
          hardwareAcceleration: "prefer-software",
        });
        file.onSamples = (_id, _u, samples) => {
          for (const s of samples) {
            chunks.push(
              new EncodedVideoChunk({
                type: s.is_sync ? "key" : "delta",
                timestamp: (1e6 * s.cts) / s.timescale,
                duration: (1e6 * s.duration) / s.timescale,
                data: s.data,
              })
            );
          }
          pump();
        };
        file.setExtractionOptions(tr.id, null, { nbSamples: 12 });
        file.start();
      };

      const reader = res.body.getReader();
      let offset = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done || disposed) break;
        const ab = value.buffer.slice(
          value.byteOffset,
          value.byteOffset + value.byteLength
        ) as ArrayBuffer & { fileStart?: number };
        ab.fileStart = offset;
        offset += ab.byteLength;
        file.appendBuffer(ab);
        if (failed) break;
      }
      file.flush();
      streamDone = true;
      pump();
      if (!dec && !failed) fail(new Error("no video track"));
      await all;
      pool.forEach((w) => w.terminate());
      URL.revokeObjectURL(encUrl);
      const activeDec = dec as VideoDecoder | null;
      if (activeDec && activeDec.state !== "closed") activeDec.close();
      if (failed && !scene.frames[0]) throw failed;
    };

    const playbackLoad = () =>
      new Promise<void>((resolve) => {
        const v = document.createElement("video");
        v.defaultMuted = true;
        v.muted = true;
        v.setAttribute("muted", "");
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        v.preload = "auto";
        v.style.cssText =
          "position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1";
        v.setAttribute("aria-hidden", "true");
        document.body.appendChild(v);
        const oc = document.createElement("canvas");
        const octx = oc.getContext("2d", { willReadFrequently: true });
        const avg = (d: Uint8ClampedArray) => {
          let r = 0,
            g = 0,
            b = 0;
          for (let i = 0; i < d.length; i += 4) {
            r += d[i];
            g += d[i + 1];
            b += d[i + 2];
          }
          const c = d.length / 4 || 1;
          return [(r / c) | 0, (g / c) | 0, (b / c) | 0];
        };
        let pending = 0,
          done = false,
          lastT = -1,
          n = 0;
        const finish = () => {
          if (done && !pending) {
            v.remove();
            resolve();
          }
        };
        const grab = (_now?: number, meta?: { mediaTime?: number }) => {
          if (disposed || !octx) return;
          const t =
            meta && meta.mediaTime != null ? meta.mediaTime : v.currentTime;
          if (t <= lastT) return;
          lastT = t;
          if (!n && v.videoWidth > 0) {
            oc.width = v.videoWidth;
            oc.height = v.videoHeight;
            scene.total = Math.round((v.duration || 6) * 24) + 1;
          }
          if (!oc.width || !oc.height) return;
          const idx = Math.round(t * 24);
          octx.drawImage(v, 0, 0, oc.width, oc.height);
          n++;
          const edges: [number[], number[]] = [
            avg(octx.getImageData(0, 0, 4, oc.height).data),
            avg(octx.getImageData(oc.width - 4, 0, 4, oc.height).data),
          ];
          pending++;
          oc.toBlob(
            (b) => {
              if (b) gotFrame(idx, b, t, edges);
              pending--;
              finish();
            },
            "image/jpeg",
            0.88
          );
        };
        const loop = (now?: number, meta?: { mediaTime?: number }) => {
          if (done || disposed) return;
          grab(now, meta);
          if ("requestVideoFrameCallback" in v) {
            (
              v as HTMLVideoElement & {
                requestVideoFrameCallback: (
                  cb: (now: number, meta: { mediaTime?: number }) => void
                ) => void;
              }
            ).requestVideoFrameCallback(loop);
          } else {
            requestAnimationFrame(() => loop());
          }
        };
        v.addEventListener("ended", () => {
          grab();
          done = true;
          finish();
        });
        v.addEventListener("loadedmetadata", () => {
          v.playbackRate = 0.75;
        });
        v.addEventListener("error", () => {
          done = true;
          finish();
        });
        v.src = CLIP_MP4;
        v.play()
          .then(() => loop())
          .catch(() => {
            done = true;
            finish();
          });
      });

    const startScene = () => {
      if (!sceneWanted() || scene.started || disposed) return;
      scene.started = true;
      const canWorker =
        typeof window.Worker !== "undefined" &&
        typeof window.OffscreenCanvas !== "undefined" &&
        typeof window.VideoDecoder !== "undefined" &&
        typeof window.EncodedVideoChunk !== "undefined" &&
        typeof window.ReadableStream !== "undefined";
      (canWorker ? workerLoad() : Promise.reject())
        .catch(() => {
          scene.frames = [];
          scene.times = [];
          scene.edges = [];
          scene.total = 0;
          return playbackLoad();
        })
        .then(() => {
          if (!disposed && !scene.first) {
            root.classList.remove("video-bg");
            if (!platesSet) {
              platesSet = true;
              heroPlate.src = HERO_IMG;
              storyPlate.src = STORY_IMG;
              stick.style.setProperty("--plate", `url("${STORY_IMG}")`);
            }
          }
        });
    };

    // Scroll handler: nav state, hero parallax, story panels
    const panels = Array.from(root.querySelectorAll(".panel")) as HTMLElement[];
    const fills = Array.from(root.querySelectorAll(".steps b")) as HTMLElement[];
    let ready = false;

    const onScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      root.classList.toggle("scrolled", y > vh * 0.35);
      root.classList.toggle(
        "at-end",
        partners.getBoundingClientRect().top < vh * 0.55
      );
      if (mobile()) {
        panels.forEach((p) => {
          p.style.opacity = "";
        });
        return;
      }
      if (reduce) {
        const r = story.getBoundingClientRect();
        const p = clamp(-r.top / (r.height - vh));
        panels.forEach((el, i) => {
          const on = i === (p < 0.5 ? 0 : 1);
          el.style.opacity = on ? "1" : "0";
          el.style.pointerEvents = on ? "auto" : "none";
        });
        fills.forEach((f, i) => {
          f.style.transform = `scaleX(${clamp((p - i * 0.5) / 0.5)})`;
        });
        return;
      }

      const h = clamp(y / vh);
      if (ready) {
        heroPlate.style.transform = scene.on
          ? ""
          : `translateY(${h * 8}%) scale(${1 + h * 0.08})`;
        word.style.transform = `translateY(${-h * 40}%)`;
      }
      requestRender();

      const r = story.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      storyPlate.style.transform = scene.on
        ? ""
        : `scale(${1.1 - p * 0.1}) translateX(${(0.5 - p) * 3}%)`;

      const a0 = scene.on
        ? clamp((p - 0.2) / 0.06) * (1 - clamp((p - 0.43) / 0.06))
        : 1 - clamp((p - 0.38) / 0.12);
      const a1 = scene.on
        ? clamp((p - 0.64) / 0.08)
        : clamp((p - 0.5) / 0.12);

      root.classList.toggle("p0-right", scene.on);
      root.classList.toggle("steps-right", scene.on && p < 0.55);
      if (stepsRef.current) {
        stepsRef.current.style.opacity = scene.on
          ? String(Math.max(a0, a1))
          : "";
      }

      const panelMeta: [HTMLElement, number, number][] = [
        [panels[0], a0, -1],
        [panels[1], a1, 1],
      ];
      panelMeta.forEach(([el, a, dir]) => {
        if (!el) return;
        el.style.opacity = String(a);
        el.style.pointerEvents = a > 0.5 ? "auto" : "none";
        el.querySelectorAll("h2 em").forEach((em, i) => {
          (em as HTMLElement).style.transform = `translateY(${
            (1 - ease(a)) * (105 + i * 20)
          }%)`;
        });
        const para = el.querySelector("p") as HTMLElement | null;
        if (para)
          para.style.transform = `translateY(${(1 - ease(a)) * 24}px)`;
        const noEl = el.querySelector(".no") as HTMLElement | null;
        if (noEl)
          noEl.style.transform = `translateX(${
            (1 - ease(a)) * dir * -16
          }px)`;
      });

      const split = scene.on ? 0.55 : 0.5;
      const from = scene.on ? 0.2 : 0;
      if (fills[0])
        fills[0].style.transform = `scaleX(${clamp(
          (p - from) / (split - from)
        )})`;
      if (fills[1])
        fills[1].style.transform = `scaleX(${clamp(
          (p - split) / (1 - split)
        )})`;
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    const onResize = () => {
      setVW();
      fitWord();
      prog();
      usePlates();
      if (sceneWanted()) {
        startScene();
        if (scene.on) sizeCanvas();
        else maybeSceneOn();
      }
      onScroll();
    };
    window.addEventListener("resize", onResize);

    // Entrance Web Animations
    const reveal = () => {
      if (ready || disposed) return;
      root.classList.remove("pre");
      ready = true;
      onScroll();
      maybeSceneOn();
    };

    const runEntrance = () => {
      if (disposed) return;
      fitWord();
      prog();
      if (reduce || !root.animate) {
        reveal();
        return;
      }
      const E = "cubic-bezier(.16,1,.3,1)";
      const anims: Animation[] = [];
      const A = (
        el: Element | null,
        kf: Keyframe[],
        o: KeyframeAnimationOptions
      ) => {
        if (!el) return;
        anims.push(el.animate(kf, { fill: "backwards", easing: E, ...o }));
      };
      root.classList.remove("pre");
      A(
        heroPlate,
        [
          { opacity: 0, transform: "scale(1.08)", filter: "blur(10px)" },
          { opacity: 1, transform: "scale(1)", filter: "blur(0)" },
        ],
        { duration: 1400 }
      );
      A(
        word.querySelector(".the"),
        [
          { opacity: 0, transform: "translateY(40%)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 900, delay: 160 }
      );
      word.querySelectorAll(".ch").forEach((c, i) =>
        A(
          c,
          [
            { opacity: 0, transform: "translateY(60%) rotate(4deg)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 1000, delay: 200 + i * 50 }
        )
      );
      root.querySelectorAll(".copy em").forEach((e, i) =>
        A(
          e,
          [
            { opacity: 0, transform: "translateY(100%)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 850, delay: 650 + i * 65 }
        )
      );
      A(
        tagRef.current,
        [
          { opacity: 0, transform: "translateX(-20px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 850, delay: 1050 }
      );
      root.querySelectorAll(".nav > *:not(.mini)").forEach((e, i) =>
        A(
          e,
          [
            { opacity: 0, transform: "translateY(-24px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 850, delay: 400 + i * 70 }
        )
      );
      root.querySelectorAll(".bar > *").forEach((e, i) =>
        A(
          e,
          [
            {
              opacity: 0,
              transform: `${
                e.classList.contains("switch") ? "translateX(-50%) " : ""
              }translateY(24px)`,
            },
            {
              opacity: 1,
              transform: e.classList.contains("switch")
                ? "translateX(-50%)"
                : "none",
            },
          ],
          { duration: 850, delay: 550 + i * 70 }
        )
      );
      Promise.all(anims.map((a) => a.finished))
        .then(() => anims.forEach((a) => a.cancel()))
        .catch(() => {})
        .finally(reveal);
      window.setTimeout(reveal, 3000);
    };

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady
      .then(() =>
        heroPlate.decode ? heroPlate.decode().catch(() => {}) : Promise.resolve()
      )
      .then(runEntrance);

    startScene();
    const hardFailsafe = window.setTimeout(() => {
      if (!ready) reveal();
    }, 4500);

    return () => {
      disposed = true;
      window.clearTimeout(hardFailsafe);
      cancelAnimationFrame(driftRaf);
      cancelAnimationFrame(lenisRaf);
      cancelAnimationFrame(scene.raf);
      track.removeEventListener("scroll", prog);
      track.removeEventListener("pointerdown", onPointerDown);
      track.removeEventListener("pointerdown", stopDrift);
      track.removeEventListener("wheel", stopDrift);
      track.removeEventListener("touchstart", stopDrift);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      menuBtn.removeEventListener("click", onMenuClick);
      keyBtn.removeEventListener("click", jump);
      trailerBtn?.removeEventListener("click", onTrailerClick);
      overlayLinks.forEach((a) =>
        a.removeEventListener("click", onOverlayLinkClick)
      );
      lenis?.destroy?.();
      activeWorkers.forEach((w) => w.terminate());
      activeUrls.forEach((u) => URL.revokeObjectURL(u));
      scene.bmp.forEach((bmp) => bmp.close?.());
      scene.bmp.clear();
    };
  }, []);

  const wordChars = Array.from("LAUREATES");

  return (
    <div ref={rootRef} className="landing-root pre">
      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <header className="nav" id="nav">
        <a className="mini" href="#top" aria-label="The Laureates home">
          Laureates
        </a>
        <button className="pill trailer lbl" type="button">
          <span>Our Story</span>
          <span className="dot">
            <svg viewBox="0 0 10 10">
              <path d="M2.5 1.2 9 5l-6.5 3.8z" fill="currentColor" />
            </svg>
          </span>
        </button>

        <div className="center lbl">Bayero University Kano · Class of 2025</div>

        <Link
          className="pill market lbl"
          href={isAuthenticated ? "/dashboard" : "/login"}
        >
          <span>{isAuthenticated ? "Class Portal" : "Member Sign In"}</span>
          <span className="dot">
            <svg
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M2 8 8 2M3.5 2H8v4.5" />
            </svg>
          </span>
        </Link>

        <button
          ref={menuBtnRef}
          className="menu"
          type="button"
          aria-label="Open menu"
          aria-expanded="false"
          id="menuBtn"
        >
          <i />
          <i />
          <i />
        </button>
      </header>

      <nav className="overlay" id="overlay" aria-label="Sections">
        <a href="#top">
          <span>01</span>Welcome
        </a>
        <a href="#walk">
          <span>02</span>Our Journey
        </a>
        <a href="#partners">
          <span>03</span>Milestones
        </a>
        <Link href={isAuthenticated ? "/dashboard" : "/login"}>
          <span>04</span>
          {isAuthenticated ? "Class Dashboard" : "Member Login"}
        </Link>
        {isAuthenticated ? (
          <a
            href="#logout"
            onClick={async (e) => {
              e.preventDefault();
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.reload();
            }}
          >
            <span>05</span>Sign Out
            {memberName ? ` (${memberName.split(" ")[0]})` : ""}
          </a>
        ) : (
          <Link href="/signup">
            <span>05</span>Sign Up
          </Link>
        )}
      </nav>

      <div className="bar" id="bar">
        <a className="pill roadmap lbl" href="#walk">
          <span>Our Journey</span>
          <span className="dot">
            <svg
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            >
              <circle cx="3.2" cy="3.2" r="1.6" />
              <circle cx="8.8" cy="8.8" r="1.6" />
              <path d="M4.8 3.2h3.4a1.8 1.8 0 0 1 0 3.6H3.8a1.8 1.8 0 0 0 0 3.6h3.4" />
            </svg>
          </span>
        </a>

        <button
          className="ibtn"
          type="button"
          aria-label="Back to the top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <img src="/laureates-logo-teal.svg" alt="The Laureates crest" />
        </button>

        <div className="switch lbl">
          <span className="hint">Press</span>
          <button ref={keyBtnRef} className="key lbl" type="button" id="key">
            Next
          </button>
          <span className="hint">To Scroll</span>
        </div>

        <Link
          className="fidx lbl"
          href={isAuthenticated ? "/dashboard" : "/login"}
        >
          <span>{isAuthenticated ? "Class Dashboard" : "Class Portal"}</span>
          <svg
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M2 8 8 2M3.5 2H8v4.5" />
          </svg>
        </Link>

        <div className="dots" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>

      <main id="top">
        <div ref={stageRef} className="stage" id="stage">
          <div className="scene" aria-hidden="true">
            <canvas ref={sceneCanvasRef} id="scene" />
          </div>

          {/* 01 HERO */}
          <section className="hero" aria-label="The Laureates, class of 2025">
            <div className="frame">
              <div className="heroimg">
                <img
                  ref={heroPlateRef}
                  className="plate"
                  id="heroPlate"
                  alt="The Laureates Fennec fox mascot dressed in a white doctor's coat, stethoscope, and clinical attire"
                  fetchPriority="high"
                />
              </div>

              <h1
                ref={wordRef}
                className="word"
                id="word"
                aria-label="The Laureates"
              >
                <span className="the lbl">THE</span>
                <span className="w1">
                  {wordChars.map((ch, idx) => (
                    <span key={idx} className="ch">
                      {ch}
                    </span>
                  ))}
                </span>
              </h1>

              <p className="copy c1">
                <span>
                  <em>
                    <b>Built for healers,</b>
                  </em>
                </span>
                <span>
                  <em>earned in</em>
                </span>
                <span>
                  <em>long nights</em>
                </span>
              </p>

              <p className="copy c2">
                <span>
                  <em>Meet the</em>
                </span>
                <span>
                  <em>
                    <b>2025 Laureates</b>
                  </em>
                </span>
                <span>
                  <em>Bayero University Kano</em>
                </span>
              </p>

              <div ref={tagRef} className="tag lbl">
                <span>Class of 2025.</span>
                <svg viewBox="0 0 46 8">
                  <path
                    className="ln"
                    d="M0 4h44"
                    stroke="#1E5768"
                    strokeWidth="1.3"
                  />
                  <path
                    d="M40 1l4 3-4 3"
                    stroke="#1E5768"
                    strokeWidth="1.3"
                    fill="none"
                  />
                </svg>
              </div>
            </div>
          </section>

          {/* 02 STORY */}
          <section
            ref={storyRef}
            className="story"
            id="walk"
            aria-label="The walk"
          >
            <div ref={stickRef} className="stick">
              <div className="frame" id="storyFrame">
                <div className="storyimg">
                  <img
                    ref={storyPlateRef}
                    className="plate"
                    id="storyPlate"
                    alt="The Laureates fox mascot walking toward the camera in medical attire"
                    loading="lazy"
                  />
                </div>

                <article className="panel" data-i="0">
                  <div className="no">01 /</div>
                  <h2>
                    <span>
                      <em>Your white coat,</em>
                    </span>
                    <span>
                      <em>earned</em>
                    </span>
                  </h2>
                  <p>
                    Every late shift, every midnight candle burned and every
                    patient clerked led here. Welcome to{" "}
                    <span className="hl">The Laureates</span>, Bayero University
                    Kano Class of 2025.
                  </p>
                </article>

                <article className="panel" data-i="1">
                  <div className="no">02 /</div>
                  <h2>
                    <span>
                      <em>Cross the</em>
                    </span>
                    <span>
                      <em>stage</em>
                    </span>
                  </h2>
                  <p>
                    Walk across with your classmates, then step into practice
                    ready to care for the people who need you most. Your{" "}
                    <span className="hl">graduation</span> is the start of it.
                  </p>
                </article>

                <div ref={stepsRef} className="steps" aria-hidden="true">
                  <i>
                    <b />
                  </i>
                  <i>
                    <b />
                  </i>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* 03 PARTNERS + FOOTER */}
        <section
          ref={partnersRef}
          className="partners"
          id="partners"
          aria-label="Milestones"
        >
          <div className="no">03 /</div>
          <h2>
            Our
            <br />
            Milestones
          </h2>

          <div ref={trackRef} className="track" id="track">
            {MILESTONE_PHOTOS.concat(MILESTONE_PHOTOS).map((photo, i) => (
              <figure key={`${photo.src}-${i}`} className="card">
                <div className="art">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <figcaption className="lbl">
                  <span>{photo.year}</span>
                  <small>
                    {String((i % MILESTONE_PHOTOS.length) + 1).padStart(2, "0")}{" "}
                    · {photo.caption}
                  </small>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="prog">
            <b ref={progBarRef} id="progBar" />
          </div>

          <footer className="foot">
            <div className="quote">
              Learn, heal, lead.
              <br />
              Together we graduate.
              <small>The Laureates class creed</small>
            </div>

            <div className="connect">
              Stay <br />
              in <br />
              touch
            </div>

            <div className="links">
              <a href="#top">
                Welcome{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
              <a href="#walk">
                Our journey{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
              <a href="#partners">
                Class milestones{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
              <Link href={isAuthenticated ? "/dashboard" : "/login"}>
                Class portal{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </Link>
            </div>

            <div className="links">
              <a
                href="https://www.instagram.com/the_laureates25?utm_source=qr&evlk=MW80eTNkYzc0ZnBxMQ=="
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
              <a
                href="https://x.com/thelaureates25?s=11"
                target="_blank"
                rel="noopener noreferrer"
              >
                X (Twitter){" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61597163967552"
                target="_blank"
                rel="noopener noreferrer"
              >
                Facebook{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
              <Link href="/login">
                Member sign in{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </Link>
              <Link href="/signup">
                Activate account{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </Link>
              <a href="#top">
                Back to top{" "}
                <svg
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 8 8 2M3.5 2H8v4.5" />
                </svg>
              </a>
            </div>
          </footer>

          <div className="legal">
            <span className="m">© 2025 • The Laureates</span>
            <span className="m">
              Bayero University Kano{" "}
              <b style={{ color: "var(--ink)" }}>Class of 2025</b>
            </span>
            <span className="sp" />
            <a
              href="https://x.com/0lanrewajuAbbas"
              target="_blank"
              rel="noopener noreferrer"
              className="m"
            >
              Built by <b style={{ color: "var(--ink)" }}>Sabb</b> ↗
            </a>
            <Link href="/login">Member Login</Link>
            <Link href="/dashboard">Dashboard</Link>
            <div className="dots" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
