import { useState } from "react";
import { FiImage } from "react-icons/fi";
import { pebbleShape } from "../../../utils/pebbleShape";

type TProductImageProps = {
  src: string | null;
  // keeps the same pebble outline as elsewhere for the same product or shop
  shapeKey: string;
  className?: string;
};

// Decorative: the name always stands next to it. Without a picture a stone stays in its place.
const ProductImage = ({ src, shapeKey, className = "h-14 w-14" }: TProductImageProps) => {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-secondary text-muted ${className} ${pebbleShape(shapeKey)}`}
    >
      {src && !failed ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <FiImage aria-hidden="true" data-testid="image-placeholder" size={20} />
      )}
    </span>
  );
};

export default ProductImage;
