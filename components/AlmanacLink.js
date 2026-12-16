import { useState, useEffect } from "react";
import { backToGuide } from "../lib/almanac-route.mjs";

// A chapter can replace its own query while the reader explores the map.
// Retain the original bookmark in memory for this visit only.
export default function AlmanacLink({ children, ...props }) {
  const [href, setHref] = useState("/");
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("guide");
    setHref(backToGuide(value));
  }, []);
  return (
    <a {...props} href={href}>
      {children}
    </a>
  );
}
