"use client";

import { useRef, useState, type DragEvent } from "react";
import { ImagePlus, Loader2, RefreshCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACCEPTED_TYPES, uploadImages, validateImageFiles } from "./upload";

export function ImageUploader({
  value,
  onChange,
  label = "Cover image",
  hint = "JPG, PNG, WebP, GIF or AVIF — up to 12 MB. Shown at 16:10 on project cards.",
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(list: FileList | File[] | null) {
    setError(null);
    const files = Array.from(list ?? []).slice(0, 1);
    if (files.length === 0) return;
    const problem = validateImageFiles(files);
    if (problem) {
      setError(problem);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setUploading(true);
    try {
      const urls = await uploadImages(files);
      if (urls[0]) onChange(urls[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDragOver(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    if (!uploading) setDragging(true);
  }
  function onDragLeave() {
    setDragging(false);
  }
  function onDrop(e: DragEvent<HTMLElement>) {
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
        className="sr-only"
        aria-label={label}
        tabIndex={-1}
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {value ? (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={cn(
            "relative overflow-hidden rounded-2xl border bg-surface transition-colors",
            dragging ? "border-beam ring-2 ring-beam/30" : "border-white/10",
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Cover preview" className="aspect-[16/10] w-full object-cover" />
          {dragging && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg/70 text-[13px] font-medium text-beam-soft">
              Drop to replace the cover
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-linear-to-t from-black/85 via-black/55 to-transparent p-3 pt-12">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="btn btn-ghost !min-h-[36px] !px-3.5 !py-2 !text-[12.5px]"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {uploading ? "Uploading…" : "Replace"}
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setError(null);
              }}
              disabled={uploading}
              className="btn btn-danger !min-h-[36px] !px-3.5 !py-2 !text-[12.5px]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={cn(
            "flex aspect-[16/10] w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 text-center transition-colors",
            dragging
              ? "border-beam bg-beam/[0.08]"
              : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]",
          )}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-beam-soft">
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <span className="mt-3 text-[13.5px] font-medium text-white">
            {uploading ? "Uploading…" : "Upload cover image"}
          </span>
          <span className="mt-1 text-[12px] text-mute">Click to browse or drop a file here</span>
        </button>
      )}

      <p className="mt-2 text-[12px] leading-relaxed text-mute">{hint}</p>
      {error && (
        <p role="alert" className="mt-2 text-[12.5px] leading-relaxed text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
