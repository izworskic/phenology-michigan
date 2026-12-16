import { createContext } from "react";

// Share only the current geography and dispatch lens. A replay owns its own
// selections, and spring history has a different set of reference areas.
export const FieldSelection = createContext(null);
