import { useState } from "react";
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
      name={exercise.name}
      referenceUrl={imageUrl}
      variant={variant}
    />
  );
}

function ExerciseArtFrame({ concept, conceptUrl, name, referenceUrl, variant }) {
  const [referenceFailed, setReferenceFailed] = useState(false);
  const [conceptFailed, setConceptFailed] = useState(false);
  const showReference = referenceUrl && !referenceFailed;
  const src = showReference ? referenceUrl : conceptFailed ? null : conceptUrl;
  const detail = variant === "detail";
  const image = src ? (
    <img
      alt={detail ? (showReference ? `${name} reference` : concept) : ""}
      decoding="async"
      key={src}
      loading={detail ? "eager" : "lazy"}
      onError={showReference ? () => setReferenceFailed(true) : () => setConceptFailed(true)}
      src={src}
    />
  ) : (
    <span aria-hidden="true" className="exercise-placeholder">FT</span>
  );

  if (detail) {
    return (
      <figure className="exercise-art-detail">
        <div className="exercise-art-frame">{image}</div>
        {showReference ? null : (
          <figcaption>{src ? "Unreviewed concept art. Use the written instructions for exercise details." : "Illustration unavailable."}</figcaption>
        )}
      </figure>
    );
  }

  if (variant === "thumbnail" && !src) return null;

  return <div aria-hidden="true" className={`exercise-art-frame exercise-art-${variant}`}>{image}</div>;
}
