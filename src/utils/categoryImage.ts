import type { SyntheticEvent } from "react";

/** Shown when a category has no image, or its image fails to load. */
export const DEFAULT_CATEGORY_IMAGE = "/category/default.svg";

/** onError handler: swap a broken image for the default, once (no loop if that fails too). */
export const showDefaultCategoryImage = (e: SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (!img.src.endsWith(DEFAULT_CATEGORY_IMAGE)) img.src = DEFAULT_CATEGORY_IMAGE;
};
