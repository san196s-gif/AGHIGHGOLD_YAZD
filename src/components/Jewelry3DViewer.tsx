import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Camera, ChevronDown, ChevronUp, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import type {
  GemstoneType,
  GoldColor,
  LightingPreset,
  ProductModelType,
  SurfaceFinish,
} from '../types/jewelry';
import {
  applyGemstoneMaterial,
  applyMetalFinish,
  buildProceduralJewelry,
  createProceduralJewelryTextures,
  type BuiltJewelryModel,
  type ProceduralTextureSet,
} from '../lib/jewelryGeometry';

interface Jewelry3DViewerProps {
  modelType: ProductModelType;
  modelUrl?: string;
  goldColor: GoldColor;
  finish: SurfaceFinish;
  gemstone: GemstoneType;
  lighting: LightingPreset;
  onLightingChange?: (preset: LightingPreset) => void;
  heightClass?: string;
  minimal?: boolean;
  onSnapshot?: (dataUrl: string) => void;
}

type CamPreset = 'hero' | 'top' | 'side' | 'macro';

const CAMERA_PRESETS: Record<CamPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [2.8, 1.85, 4.4], target: [0, 0.25, 0] },
  top: { pos: [0, 5.2, 0.3], target: [0, 0.2, 0] },
  side: { pos: [4.8, 0.65, 0.2], target: [0, 0.25, 0] },
  macro: { pos: [1.3, 1.0, 2.15], target: [0, 0.45, 0] },
};

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  { bg: number; key: number; keyColor: number; fill: number; hemiSky: number; hemiGround: number; rim: number; exposure: number }
> = {
  obsidian: { bg: 0x0b0b0f, key: 2.8, keyColor: 0xffe4b8, fill: 0.9, hemiSky: 0x9aa9c9, hemiGround: 0x261d14, rim: 2.1, exposure: 1.08 },
  champagne: { bg: 0x171412, key: 3.1, keyColor: 0xffd79e, fill: 1.1, hemiSky: 0xfff0d4, hemiGround: 0x3b2c1d, rim: 1.6, exposure: 1.16 },
  gallery: { bg: 0x1f2026, key: 2.6, keyColor: 0xffffff, fill: 1.35, hemiSky: 0xdbe4f0, hemiGround: 0x2c2c34, rim: 1.4, exposure: 1.12 },
  rim: { bg: 0x060608, key: 1.5, keyColor: 0xffdfa8, fill: 0.45, hemiSky: 0x4c5a78, hemiGround: 0x140e0a, rim: 3.6, exposure: 1.05 },
};

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Jewelry3DViewer({
  modelType,
  modelUrl,
  goldColor,
  finish,
  gemstone,
  lighting,
  onLightingChange,
  heightClass = 'h-[520px] md:h-[600px]',
  minimal = false,
}: Jewelry3DViewerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextError, setContextError] = useState<string | null>(null);
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('ready');
  const [loadMessage, setLoadMessage] = useState<string>('');
  const [activePreset, setActivePreset] = useState<CamPreset>('hero');
  const [dockOpen, setDockOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const apiRef = useRef<{
    applyProps: (c: GoldColor, f: SurfaceFinish, g: GemstoneType, l: LightingPreset) => void;
    loadAsset: (mt: ProductModelType, url?: string) => void;
    setCameraPreset: (preset: CamPreset) => void;
    snapshot: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextError('WebGL is unavailable in this browser. Showing fallback preview.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 560);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextError('WebGL context lost. Reload or reset viewer.');
    };
    const onContextRestored = () => setContextError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0f);
    scene.fog = new THREE.FogExp2(0x0b0b0f, 0.048);

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 800) / Math.max(container.clientHeight || 560, 1),
      0.1,
      80
    );
    camera.position.set(2.8, 1.85, 4.4);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0x9aa9c9, 0x261d14, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe4b8, 2.8);
    keyLight.position.set(4.5, 6.0, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef4ff, 2.1);
    rimLight.position.set(-4.5, 3.2, -5.0);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxL = new THREE.RectAreaLight(0xfff1d6, 3.2, 4, 2.5);
      softboxL.position.set(-3.2, 2.6, 2.8);
      softboxL.lookAt(0, 0.2, 0);
      scene.add(softboxL);

      const softboxR = new THREE.RectAreaLight(0xd9e6ff, 2.4, 3.5, 2.2);
      softboxR.position.set(3.4, 1.8, -2.5);
      softboxR.lookAt(0, 0.2, 0);
      scene.add(softboxR);
    }

    const textures: ProceduralTextureSet = createProceduralJewelryTextures(
      renderer.capabilities.getMaxAnisotropy()
    );

    const plinthGeo = new THREE.CylinderGeometry(2.3, 2.55, 0.22, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x111116,
      roughness: 0.72,
      metalness: 0.18,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -1.35;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.23;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.65;
    controls.maxDistance = 9.5;
    controls.target.set(0, 0.25, 0);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let transitionActive = false;
    const goalPos = new THREE.Vector3(2.8, 1.85, 4.4);
    const goalTarget = new THREE.Vector3(0, 0.25, 0);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        if (transitionActive) {
          const dt = 0.04;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.z, 7, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTarget.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTarget.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTarget.z, 7, dt);
          if (
            camera.position.distanceTo(goalPos) < 0.015 &&
            controls.target.distanceTo(goalTarget) < 0.015
          ) {
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('start', () => {
      transitionActive = false;
    });
    controls.addEventListener('change', requestRender);

    let activeModel: BuiltJewelryModel | null = null;
    let gltfGroup: THREE.Group | null = null;
    const gltfLoader = new GLTFLoader();

    const clearCurrentModel = () => {
      if (activeModel) {
        scene.remove(activeModel.group);
        activeModel.dispose();
        activeModel = null;
      }
      if (gltfGroup) {
        scene.remove(gltfGroup);
        gltfGroup.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
          }
        });
        gltfGroup = null;
      }
    };

    const currentState = { color: goldColor, finish, gemstone, lighting };

    const applyMaterialsAndLights = (
      c: GoldColor,
      f: SurfaceFinish,
      g: GemstoneType,
      l: LightingPreset
    ) => {
      currentState.color = c;
      currentState.finish = f;
      currentState.gemstone = g;
      currentState.lighting = l;

      const lc = LIGHTING_CONFIGS[l];
      scene.background = new THREE.Color(lc.bg);
      scene.fog = new THREE.FogExp2(lc.bg, 0.048);
      keyLight.intensity = lc.key;
      keyLight.color.setHex(lc.keyColor);
      hemi.intensity = lc.fill;
      hemi.color.setHex(lc.hemiSky);
      hemi.groundColor.setHex(lc.hemiGround);
      rimLight.intensity = lc.rim;
      renderer.toneMappingExposure = lc.exposure;

      if (activeModel) {
        activeModel.primaryMetals.forEach((m) => applyMetalFinish(m, c, f, textures, false));
        activeModel.accentRails.forEach((m) => applyMetalFinish(m, c, f, textures, true));
        activeModel.gemMaterials.forEach((m) => applyGemstoneMaterial(m, g, isSoftwareGl));
      }
      if (gltfGroup) {
        gltfGroup.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
            if (child.material instanceof THREE.MeshPhysicalMaterial) {
              applyMetalFinish(child.material, c, f, textures, false);
            } else {
              child.material.color.setHex(
                c === 'rose' ? 0xd79b84 : c === 'white' ? 0xe3e5e8 : c === 'platinum' ? 0xcbd0d6 : 0xd9b56c
              );
              child.material.metalness = 0.95;
              child.material.roughness = f === 'mirror' ? 0.08 : f === 'matte' ? 0.52 : 0.28;
            }
          }
        });
      }
      requestRender();
    };

    const loadAsset = (mt: ProductModelType, url?: string) => {
      clearCurrentModel();
      if (url && (url.endsWith('.glb') || url.endsWith('.gltf') || url.includes('/api/media/file/'))) {
        setLoadStatus('loading');
        setLoadMessage('Loading external GLB/GLTF geometry...');
        gltfLoader.load(
          url,
          (gltf) => {
            if (disposed) return;
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z, 0.01);
            root.position.sub(center);
            root.scale.setScalar(2.6 / maxDim);
            gltfGroup = root;
            scene.add(root);
            setLoadStatus('ready');
            setLoadMessage('');
            applyMaterialsAndLights(
              currentState.color,
              currentState.finish,
              currentState.gemstone,
              currentState.lighting
            );
          },
          undefined,
          () => {
            if (disposed) return;
            setLoadStatus('error');
            setLoadMessage('Failed to load external 3D asset — displaying procedural fallback assembly.');
            activeModel = buildProceduralJewelry(mt, isSoftwareGl);
            scene.add(activeModel.group);
            applyMaterialsAndLights(
              currentState.color,
              currentState.finish,
              currentState.gemstone,
              currentState.lighting
            );
          }
        );
        return;
      }

      activeModel = buildProceduralJewelry(mt, isSoftwareGl);
      scene.add(activeModel.group);
      setLoadStatus('ready');
      setLoadMessage('');
      applyMaterialsAndLights(
        currentState.color,
        currentState.finish,
        currentState.gemstone,
        currentState.lighting
      );
    };

    loadAsset(modelType, modelUrl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = Math.max(container.clientHeight || 560, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    apiRef.current = {
      applyProps: applyMaterialsAndLights,
      loadAsset,
      setCameraPreset: (preset: CamPreset) => {
        const p = CAMERA_PRESETS[preset];
        goalPos.set(...p.pos);
        goalTarget.set(...p.target);
        transitionActive = true;
        requestRender();
      },
      snapshot: () => {
        renderer.render(scene, camera);
        const url = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = url;
        link.download = `aghigh-${modelType}-${currentState.color}-${currentState.finish}.png`;
        link.click();
      },
    };

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      clearCurrentModel();
      textures.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      envTarget.dispose();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      renderer.dispose();
      apiRef.current = null;
    };
    // Initialize WebGL scene once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.loadAsset(modelType, modelUrl);
  }, [modelType, modelUrl]);

  useEffect(() => {
    apiRef.current?.applyProps(goldColor, finish, gemstone, lighting);
  }, [goldColor, finish, gemstone, lighting]);

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full ${heightClass} bg-[#0B0B0F] overflow-hidden border border-[#F5EFE6]/10 rounded-lg select-none`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0B0F] text-[#F5EFE6] p-6 text-center">
          <div>
            <p className="font-serif-display text-2xl mb-2">3D Viewport Unavailable</p>
            <p className="text-sm text-[#A69F95] max-w-md">{contextError}</p>
          </div>
        </div>
      )}

      {loadStatus === 'loading' && (
        <div className="absolute top-4 left-4 bg-[#131317] border border-[#F5EFE6]/12 px-3 py-1.5 rounded text-xs text-[#F5EFE6]">
          {loadMessage}
        </div>
      )}
      {loadStatus === 'error' && loadMessage && (
        <div className="absolute top-4 left-4 bg-[#261414] border border-[#9E2A2B]/60 px-3 py-1.5 rounded text-xs text-[#F5EFE6]">
          {loadMessage}
        </div>
      )}

      {!minimal && (
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => apiRef.current?.snapshot()}
            title="Export PNG Snapshot"
            className="flex items-center gap-1.5 px-3 py-2 text-xs bg-[#131317]/95 text-[#F5EFE6] border border-[#F5EFE6]/15 rounded hover:border-[#C9A96E] transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Snapshot</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="p-2 bg-[#131317]/95 text-[#F5EFE6] border border-[#F5EFE6]/15 rounded hover:border-[#C9A96E] transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {!minimal && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[94%] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#A69F95] bg-[#131317] border border-[#F5EFE6]/12 border-b-0 rounded-t hover:text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0"
          >
            {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
          </button>
          {dockOpen && (
            <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 bg-[#131317] border border-[#F5EFE6]/14 rounded-lg">
              <div className="flex items-center gap-1">
                {(['hero', 'top', 'side', 'macro'] as CamPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setActivePreset(preset);
                      apiRef.current?.setCameraPreset(preset);
                    }}
                    className={`px-2.5 py-1 text-xs rounded capitalize transition-colors whitespace-nowrap shrink-0 ${
                      activePreset === preset
                        ? 'bg-[#C9A96E] text-[#0A0A0C] font-medium'
                        : 'text-[#A69F95] hover:text-[#F5EFE6]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset('hero');
                    apiRef.current?.setCameraPreset('hero');
                  }}
                  title="Reset camera"
                  className="p-1.5 text-[#A69F95] hover:text-[#F5EFE6] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
              {onLightingChange && (
                <>
                  <span className="h-4 w-px bg-[#F5EFE6]/15 hidden sm:inline-block" aria-hidden="true" />
                  <div className="flex items-center gap-1">
                    {(['obsidian', 'champagne', 'gallery', 'rim'] as LightingPreset[]).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onLightingChange(preset)}
                        className={`px-2.5 py-1 text-xs rounded capitalize transition-colors whitespace-nowrap shrink-0 ${
                          lighting === preset
                            ? 'bg-[#F5EFE6]/15 text-[#F5EFE6] font-medium'
                            : 'text-[#A69F95] hover:text-[#F5EFE6]'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
