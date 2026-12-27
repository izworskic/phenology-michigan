import { useFieldImage } from "./useFieldImage";
import { wisconsinPhotoFor } from "../lib/bloom/wisconsin-visuals.mjs";

/** File photograph and complete reuse credit. Never described as a live image. */
export default function WisconsinPhoto({
  id,
  variant = "card",
  priority = false,
}) {
  const photo = wisconsinPhotoFor(id);
  const { ref, unavailable, onError } = useFieldImage(photo?.imageUrl);
  if (!photo) return null;
  if (unavailable)
    return (
      <p className="wi-photo-link">
        <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
          See the {photo.date} photograph · {photo.location} ↗
        </a>
      </p>
    );
  return (
    <figure className={"wi-photo wi-photo-" + variant}>
      <div className="wi-photo-frame">
        <img
          src={photo.imageUrl}
          width={photo.width}
          height={photo.height}
          alt={photo.alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          ref={ref}
          onError={onError}
        />
        <span className="wi-photo-not-live">Reference photo · not live</span>
      </div>
      <figcaption>
        <span>
          {photo.location} · {photo.date}
        </span>
        <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
          {photo.creator} · {photo.license}
        </a>
      </figcaption>
    </figure>
  );
}
