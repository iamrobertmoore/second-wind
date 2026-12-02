import type { PhotoSource } from "../lib/data";

/**
 * A photo with alt text. A placeholder says so on screen.
 * To swap in a real photo: put the file in public/ and change the entry in lib/data.ts.
 */
export function Photo({ photo, caption }: { photo: PhotoSource; caption: string }) {
  return (
    <figure className={photo.placeholder ? "photo placeholder" : "photo"}>
      <picture>
        {photo.narrow ? (
          <source
            media="(max-width: 39.99rem)"
            srcSet={photo.narrow.src}
            width={photo.narrow.width}
            height={photo.narrow.height}
          />
        ) : null}
        <img src={photo.src} alt={photo.alt} width={photo.width ?? 640} height={photo.height ?? 400} />
      </picture>
      <figcaption>
        {caption}
        {photo.placeholder ? " (placeholder photo, to be replaced)" : ""}
      </figcaption>
    </figure>
  );
}
