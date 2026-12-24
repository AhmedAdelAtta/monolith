import { useEffect, useRef } from "react";
import * as THREE from "three";
import styles from "./DistortionImage.module.css";

interface DistortionImageProps {
  src: string;
  alt: string;
}

const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;

    gl_Position =
      projectionMatrix *
      modelViewMatrix *
      vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uPointer;
  uniform vec2 uCover;
  uniform float uStrength;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec2 delta = vUv - uPointer;
    float distanceFromPointer = length(delta);

    float influence =
      exp(-distanceFromPointer * 5.0);

    float ripple =
      sin(distanceFromPointer * 24.0 - uTime * 3.0);

    vec2 direction =
      delta / max(distanceFromPointer, 0.001);

    vec2 distortion =
      direction *
      ripple *
      influence *
      uStrength *
      0.045;

    vec2 uv =
      (vUv - 0.5 + distortion) * uCover + 0.5;

    uv = clamp(uv, 0.001, 0.999);

    gl_FragColor = texture2D(uTexture, uv);

    #include <colorspace_fragment>
  }
`;

export default function DistortionImage({ src, alt }: DistortionImageProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = root.current;
    const canvasElement = canvas.current;

    if (!container || !canvasElement) return;

    const media = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );

    let dispose: (() => void) | undefined;

    function initialize() {
      dispose?.();
      dispose = undefined;

      if (!media.matches || !container || !canvasElement) {
        return;
      }

      let renderer: THREE.WebGLRenderer;

      try {
        renderer = new THREE.WebGLRenderer({
          canvas: canvasElement,
          alpha: false,
          antialias: false,
          powerPreference: "low-power",
        });
      } catch {
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

      const scene = new THREE.Scene();

      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);

      camera.position.z = 1;

      const geometry = new THREE.PlaneGeometry(2, 2);

      const uniforms = {
        uTexture: { value: null as THREE.Texture | null },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uCover: { value: new THREE.Vector2(1, 1) },
        uStrength: { value: 0 },
        uTime: { value: 0 },
      };

      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      });

      scene.add(new THREE.Mesh(geometry, material));

      const pointer = new THREE.Vector2(0.5, 0.5);

      let texture: THREE.Texture | undefined;
      let disposed = false;
      let loaded = false;
      let visible = true;
      let hovering = false;
      let frame = 0;

      function render(time: number) {
        frame = 0;

        if (disposed || !loaded || !visible) return;

        uniforms.uPointer.value.lerp(pointer, 0.12);

        uniforms.uStrength.value = THREE.MathUtils.lerp(
          uniforms.uStrength.value,
          hovering ? 1 : 0,
          0.09,
        );

        uniforms.uTime.value = time * 0.001;

        renderer.render(scene, camera);

        if (hovering || uniforms.uStrength.value > 0.002) {
          frame = requestAnimationFrame(render);
        }
      }

      function requestRender() {
        if (!frame && loaded && visible && !disposed) {
          frame = requestAnimationFrame(render);
        }
      }

      function resize() {
        if (!container) return;

        const width = Math.max(container.clientWidth, 1);
        const height = Math.max(container.clientHeight, 1);

        renderer.setSize(width, height, false);

        const image = texture?.image;

        if (
          image instanceof HTMLImageElement &&
          image.naturalWidth > 0 &&
          image.naturalHeight > 0
        ) {
          const imageAspect = image.naturalWidth / image.naturalHeight;

          const containerAspect = width / height;

          uniforms.uCover.value.set(
            Math.min(containerAspect / imageAspect, 1),
            Math.min(imageAspect / containerAspect, 1),
          );
        }

        requestRender();
      }

      function handleMove(event: PointerEvent) {
        if (!container) return;

        const bounds = container.getBoundingClientRect();

        pointer.set(
          (event.clientX - bounds.left) / bounds.width,
          1 - (event.clientY - bounds.top) / bounds.height,
        );

        requestRender();
      }

      function handleEnter() {
        hovering = true;
        requestRender();
      }

      function handleLeave() {
        hovering = false;
        requestRender();
      }

      function handleContextLost(event: Event) {
        event.preventDefault();

        loaded = false;
        canvasElement?.classList.remove(styles.ready);
      }

      const loader = new THREE.TextureLoader();

      loader.load(
        src,
        (result) => {
          if (disposed) {
            result.dispose();
            return;
          }

          texture = result;
          texture.colorSpace = THREE.SRGBColorSpace;

          uniforms.uTexture.value = texture;

          loaded = true;

          resize();

          renderer.render(scene, camera);

          canvasElement?.classList.add(styles.ready);
        },
        undefined,
        () => {
          canvasElement?.classList.remove(styles.ready);
        },
      );

      const resizeObserver = new ResizeObserver(resize);

      resizeObserver.observe(container);

      const intersectionObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;

        if (visible) {
          requestRender();
        } else {
          cancelAnimationFrame(frame);
          frame = 0;
          hovering = false;
        }
      });

      intersectionObserver.observe(container);

      container.addEventListener("pointermove", handleMove);
      container.addEventListener("pointerenter", handleEnter);
      container.addEventListener("pointerleave", handleLeave);

      canvasElement.addEventListener("webglcontextlost", handleContextLost);

      dispose = () => {
        disposed = true;

        cancelAnimationFrame(frame);

        resizeObserver.disconnect();
        intersectionObserver.disconnect();

        container.removeEventListener("pointermove", handleMove);

        container.removeEventListener("pointerenter", handleEnter);

        container.removeEventListener("pointerleave", handleLeave);

        canvasElement.removeEventListener(
          "webglcontextlost",
          handleContextLost,
        );

        canvasElement.classList.remove(styles.ready);

        texture?.dispose();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    }

    initialize();

    media.addEventListener("change", initialize);

    return () => {
      media.removeEventListener("change", initialize);
      dispose?.();
    };
  }, [src]);

  return (
    <div ref={root} className={styles.image}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={(event) => {
          event.currentTarget.hidden = true;
        }}
      />

      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
    </div>
  );
}
