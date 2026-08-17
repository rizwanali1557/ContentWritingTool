"use client";

import { PageLoader } from "./PageLoader";

interface LoaderProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  fullScreen?: boolean;
}

export function Loader({
  size = "md",
  text,
  fullScreen = false,
}: LoaderProps) {
  return (
    <PageLoader
      text={text}
      size={size}
      fullScreen={fullScreen}
    />
  );
}
