import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const modelUrl = "/assets/3d/push-up.v1.glb";

function AnimatedModel({ onLoaded, playbackRate, playing, replayKey }) {
  const gltf = useLoader(GLTFLoader, modelUrl);
  const frame = useRef(null);
  const invalidate = useThree((state) => state.invalidate);
  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf.scene]);
  const actions = useMemo(
    () => gltf.animations.map((clip) => mixer.clipAction(clip)),
    [gltf.animations, mixer],
  );
  useEffect(() => {
    actions.forEach((action) => {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.reset();
      action.play();
    });
    mixer.update(0);

    // Frame the opening exercise pose without transforming the cached GLTF scene.
    const group = frame.current;
    group.position.set(0, 0, 0);
    group.scale.setScalar(1);
    group.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(gltf.scene, true);
    const longestEdge = Math.max(...bounds.getSize(new THREE.Vector3()).toArray());
    if (!Number.isFinite(longestEdge) || longestEdge <= 0) {
      throw new Error("The 3D illustration has no usable bounds.");
    }
    const scale = 2.55 / longestEdge;
    group.scale.setScalar(scale);
    group.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-scale);

    actions.forEach((action) => {
      action.paused = true;
    });
    invalidate();
    onLoaded();
    return () => mixer.stopAllAction();
  }, [actions, gltf.scene, invalidate, mixer, onLoaded]);

  useEffect(() => {
    actions.forEach((action) => {
      action.paused = !playing;
      action.timeScale = playbackRate;
    });
  }, [actions, playbackRate, playing]);

  useEffect(() => {
    if (replayKey > 0) {
      actions.forEach((action) => action.reset());
      mixer.update(0);
      invalidate();
    }
  }, [actions, invalidate, mixer, replayKey]);

  useFrame((_, delta) => {
    if (playing) mixer.update(Math.min(delta, 0.05));
  });

  return <group ref={frame}><primitive object={gltf.scene} /></group>;
}

function WebGLStatus({ onUnavailable }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onUnavailable);
    return () => canvas.removeEventListener("webglcontextlost", onUnavailable);
  }, [canvas, onUnavailable]);
  return null;
}

export default function Exercise3DViewer({ exerciseName, onUnavailable }) {
  const [playing, setPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [replayKey, setReplayKey] = useState(0);
  const [viewerReady, setViewerReady] = useState(false);
  const speedId = useId();
  const markLoaded = useCallback(() => {
    setViewerReady(true);
  }, []);

  function replay() {
    setReplayKey((value) => value + 1);
    setPlaying(true);
  }

  return (
    <div className="exercise-3d-viewer">
      <div aria-label={`${exerciseName} illustrative 3D model`} className="exercise-3d-stage" role="img">
        <Canvas
          camera={{ position: [2.4, 1.1, 3.4], fov: 36, near: 0.1, far: 100 }}
          dpr={[1, 1.5]}
          frameloop={playing ? "always" : "demand"}
          gl={{ antialias: false, powerPreference: "low-power" }}
        >
          <WebGLStatus onUnavailable={onUnavailable} />
          <color attach="background" args={["#0b2931"]} />
          <ambientLight intensity={1.6} />
          <directionalLight position={[3, 5, 4]} intensity={2} />
          <directionalLight position={[-3, 2, -4]} intensity={0.8} />
          <Suspense fallback={null}>
            <AnimatedModel
              onLoaded={markLoaded}
              playbackRate={playbackRate}
              playing={playing}
              replayKey={replayKey}
            />
          </Suspense>
        </Canvas>
      </div>
      {viewerReady ? (
        <div aria-label="3D preview controls" className="exercise-3d-controls" role="group">
          <button
            className="button button-secondary"
            onClick={() => setPlaying((current) => !current)}
            type="button"
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button className="button button-secondary" onClick={replay} type="button">
            Replay
          </button>
          <div className="exercise-3d-speed">
            <label htmlFor={speedId}>Speed</label>
            <select
              id={speedId}
              onChange={(event) => setPlaybackRate(Number(event.target.value))}
              value={playbackRate}
            >
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
            </select>
          </div>
        </div>
      ) : null}
      <p className="exercise-3d-status" role="status">
        {viewerReady ? (playing ? "Playing" : "Paused") : "Loading 3D preview…"}
      </p>
    </div>
  );
}
