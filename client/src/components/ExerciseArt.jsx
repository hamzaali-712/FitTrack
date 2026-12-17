import { useEffect, useRef, useState } from "react";
import illustrations from "../data/exerciseIllustrations.json";

export default function ExerciseArt({ exercise, variant }) {
  const { slug, imageUrl } = exercise;
  const concept = Object.hasOwn(illustrations, slug) ? illustrations[slug] : null;
  const conceptUrl = concept ? `/assets/exercise-illustrations/${slug}.svg` : null;
  return (
    <ExerciseArtFrame
      concept={concept}
      conceptUrl={conceptUrl}
      key={JSON.stringify([imageUrl, conceptUrl])}
      motionUrl={concept ? `/assets/exercise-motion/${slug}.svg` : null}
      name={exercise.name}
      referenceUrl={imageUrl}
      variant={variant}
    />
  );
}

function ExerciseArtFrame({ concept, conceptUrl, motionUrl, name, referenceUrl, variant }) {
  const detail = variant === "detail";
  const [referenceFailed, setReferenceFailed] = useState(false);
  const [conceptFailed, setConceptFailed] = useState(false);
  const [motionFailed, setMotionFailed] = useState(false);
  const [motionRequested, setMotionRequested] = useState(false);
  const [motionReady, setMotionReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [reducedMotion, setReducedMotion] = useState(() => detail && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const frame = useRef(null);
  const animation = useRef(null);

  useEffect(() => {
    if (!detail || !motionUrl) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) {
        setPlaying(false);
        setMotionRequested(false);
        setMotionReady(false);
      }
    };
    const syncVisibility = () => setPageVisible(!document.hidden);
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting)) : null;
    observer?.observe(frame.current);
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [detail, motionUrl]);

  const showingMotion = motionReady && !reducedMotion && !motionFailed;
  const shouldPlay = playing && visible && pageVisible && !reducedMotion;
  const showReference = referenceUrl && !referenceFailed;
  const src = showReference ? referenceUrl : conceptFailed ? null : conceptUrl;
  function handleImageError() {
    if (showReference) setReferenceFailed(true);
    else setConceptFailed(true);
  }

  useEffect(() => {
    if (!showingMotion || !animation.current) return;
    if (shouldPlay) animation.current.unpauseAnimations();
    else animation.current.pauseAnimations();
  }, [shouldPlay, showingMotion]);

  function loadMotion(event) {
    try {
      const svg = event.currentTarget.contentDocument?.documentElement;
      if (svg?.localName === "svg" && typeof svg.pauseAnimations === "function") {
        svg.pauseAnimations();
        animation.current = svg;
        setMotionReady(true);
        return;
      }
    } catch {
      // Keep the static image when the SVG frame cannot be read.
    }
    setPlaying(false);
    setMotionFailed(true);
  }

  const image = src ? (
    <img
      alt={detail && !showingMotion ? (showReference ? `${name} reference` : concept) : ""}
      decoding="async"
      key={src}
      loading={detail ? "eager" : "lazy"}
      onError={handleImageError}
      src={src}
    />
  ) : (
    <span aria-hidden="true" className="exercise-placeholder">FT</span>
  );

  if (detail) {
    return (
      <figure className="exercise-art-detail">
        <div className="exercise-art-frame exercise-motion-frame" ref={frame}>
          {image}
          {motionRequested && !reducedMotion && !motionFailed ? (
            <iframe aria-hidden={!showingMotion} className={showingMotion ? "motion-visible" : ""} onLoad={loadMotion} sandbox="allow-same-origin" src={motionUrl} tabIndex={-1} title={`${name} movement study`} />
          ) : null}
        </div>
        {motionUrl && !reducedMotion ? (
          <button
            aria-disabled={motionFailed || undefined}
            className="button button-secondary exercise-motion-control"
            onClick={() => {
              if (!motionFailed) {
                setMotionRequested(true);
                setPlaying((current) => !current);
              }
            }}
            type="button"
          >
            {playing ? "Pause movement" : motionReady ? "Resume movement" : "Play movement"}
          </button>
        ) : null}
        {motionFailed ? <p className="account-status" role="status">Movement preview unavailable.</p> : null}
        {showReference && !motionUrl ? null : (
          <figcaption>{src || showingMotion ? "Illustrative movement study. Awaiting qualified review." : "Illustration unavailable."}</figcaption>
        )}
      </figure>
    );
  }

  if (variant === "thumbnail" && !src) return null;

  return <div aria-hidden="true" className={`exercise-art-frame exercise-art-${variant}`}>{image}</div>;
}
