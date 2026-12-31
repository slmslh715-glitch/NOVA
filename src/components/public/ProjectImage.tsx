import Image from "next/image";
import { isOwnBlobUrl } from "@/lib/blobUpload";
import { cn } from "@/lib/utils";

// Inlined at build time from next.config.ts so the server and client bundles agree.
const BLOB_HOST = process.env.NEXT_PUBLIC_BLOB_HOST ?? "";

type ProjectImageProps = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** Only `/demo/*` files are bundled with the app, so only they and this site's own Blob uploads can go through the Next image optimizer. */
export function isOptimizableDemoImage(src: string): boolean {
  return /^\/demo\/[a-zA-Z0-9._-]+$/.test(src);
}

/** True for uploads served from this project's own public Blob store. */
export function isOptimizableBlobImage(src: string): boolean {
  return BLOB_HOST !== "" && isOwnBlobUrl(src, BLOB_HOST);
}

/**
 * Fills a positioned, aspect-ratio wrapper. `/demo/*` covers and uploads on this site's own
 * Blob store are resized and served as WebP by next/image; other external URLs keep rendering
 * as plain `<img>` so their stored URLs never change.
 */
export function ProjectImage({ src, alt, sizes, className, priority = false }: ProjectImageProps) {
  const classes = cn("absolute inset-0 h-full w-full object-cover", className);
  if (isOptimizableDemoImage(src) || isOptimizableBlobImage(src)) {
    return <Image src={src} alt={alt} fill sizes={sizes} className={classes} priority={priority} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" className={classes} />
  );
}
