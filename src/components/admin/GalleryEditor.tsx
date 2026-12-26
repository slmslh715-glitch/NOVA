"use client";

import { useRef, useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACCEPTED_TYPES, uploadImages, validateImageFiles } from "./upload";

export function GalleryEditor({
  value,
  onChange,
  max = 16,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remaining = max - value.length;

  async function handleFiles(list: FileList | File[] | null) {
    setError(null);
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    if (remaining <= 0) {
      setError(`Gallery is full — up to ${max} images. Remove one to add another.`);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    const accepted = files.slice(0, remaining);
    const problem = validateImageFiles(accepted);
    if (problem) {
      setError(problem);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setUploading(true);
    try {
      const urls = await uploadImages(accepted);
      onChange([...value, ...urls].slice(0, max));
      if (files.length > remaining) {
        setError(`Only ${remaining} more image${remaining === 1 ? "" : "s"} fit in the gallery, so the rest were skipped.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removeAt(index: number) {
    setError(null);
    onChange(value.filter((_, i) => i !== index));
  }

  function moveAt(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function onDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!uploading) setDragging(true);
  }
  function onDragLeave(e: DragEvent<HTMLDivElement>) {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  }
  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (!uploading) void handleFiles(e.dataTransfer.files);
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        multiple
        className="sr-only"
        aria-label="Add gallery images"
        tabIndex={-1}
        onChange={(e) => void handleFiles(e.target.files)}
      />

      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn("rounded-2xl transition-all", dragging && "bg-beam/[0.05] ring-2 ring-beam/30 ring-offset-4 ring-offset-bg")}
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {value.map((src, i) => (
            <li
              key={`${src}-${i}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-surface-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Gallery image ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[9.5px] tracking-[0.08em] text-white/85">
                {String(i + 1).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => removeAt(i)}
                aria-label={`Remove image ${i + 1}`}
                title="Remove"
                className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white transition-colors hover:border-danger/50 hover:bg-danger/80"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-linear-to-t from-black/80 to-transparent p-1.5 pt-8">
                <button
                  type="button"
                  onClick={() => moveAt(i, -1)}
                  disabled={i === 0}
                  aria-label={`Move image ${i + 1} earlier`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white transition-colors hover:bg-black/80 disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveAt(i, 1)}
                  disabled={i === value.length - 1}
                  aria-label={`Move image ${i + 1} later`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white transition-colors hover:bg-black/80 disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}

          {value.length < max && (
            <li className="aspect-[4/3]">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className={cn(
                  "flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-3 text-center transition-colors",
                  dragging
                    ? "border-beam bg-beam/[0.08]"
                    : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]",
                )}
              >
                {uploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-beam-soft" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-5 w-5 text-beam-soft" aria-hidden="true" />
                )}
                <span className="mt-1 text-[12.5px] font-medium text-white">
                  {uploading ? "Uploading…" : dragging ? "Drop to upload" : "Add images"}
                </span>
                <span className="text-[11.5px] text-mute">Click or drop files</span>
              </button>
            </li>
          )}
        </ul>
      </div>

      <p className="mt-2 text-[12px] leading-relaxed text-mute">
        {value.length} of {max} images used · the first image appears first in the gallery. You can drop several files at
        once.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] leading-relaxed text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
