import { useEffect, useRef, useState } from "react";

// A remote image may already have failed by the time React attaches onError.
// Track the failed URL only, so changing subjects gives a new image a chance.
export function useFieldImage(src) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(null);
  useEffect(() => {
    const image = ref.current;
    if (image?.complete && !image.naturalWidth) setFailed(src);
  }, [src]);
  return { ref, unavailable: failed === src, onError: () => setFailed(src) };
}
