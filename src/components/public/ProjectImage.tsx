import Image from "next/image";
import { cn } from "@/lib/utils";

type ProjectImageProps = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** Only `/demo/*` files are bundled with the app, so only they can go through the Next image optimizer. */
export function isOptimizableDemoImage(src: string): boolean {
  return /^\/demo\/[a-zA-Z0-9._-]+$/.test(src);
}

/**
 * Fills a positioned, aspect-ratio wrapper. `/demo/*` covers are resized and served as WebP by next/image;
 * uploaded and external URLs keep rendering as plain `<img>` so their stored URLs never change.
 */
export function ProjectImage({ src, alt, sizes, className, priority = false }: ProjectImageProps) {
  const classes = cn("absolute inset-0 h-full w-full object-cover", className);
  if (isOptimizableDemoImage(src)) {
    return <Image src={src} alt={alt} fill sizes={sizes} className={classes} priority={priority} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" className={classes} />
  );
}
