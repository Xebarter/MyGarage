"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const DEFAULT_PRODUCT_IMAGE = "/products/default.jpg";

function needsUnoptimized(src: string): boolean {
  const s = src.trim().toLowerCase();
  return s.startsWith("blob:") || s.startsWith("data:");
}

type ProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  /** Parent must be `relative` with defined size */
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
};

export function ProductImage({
  src,
  alt,
  className,
  fill,
  width,
  height,
  sizes,
  priority,
}: ProductImageProps) {
  const safe = src?.trim() || DEFAULT_PRODUCT_IMAGE;
  const [current, setCurrent] = useState(safe);

  useEffect(() => {
    setCurrent(safe);
  }, [safe]);

  const unoptimized = needsUnoptimized(current);

  const imageProps = {
    src: current,
    alt,
    className,
    priority,
    unoptimized,
    onError: () => {
      if (current !== DEFAULT_PRODUCT_IMAGE) setCurrent(DEFAULT_PRODUCT_IMAGE);
    },
  };

  if (fill) {
    return <Image {...imageProps} fill sizes={sizes ?? "100vw"} />;
  }

  return (
    <Image
      {...imageProps}
      width={width ?? 640}
      height={height ?? 640}
      sizes={sizes}
    />
  );
}
