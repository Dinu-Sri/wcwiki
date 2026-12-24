import { Libre_Caslon_Display } from "next/font/google";

/** Used by the artist pages only, so other pages do not load it. */
export const display = Libre_Caslon_Display({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
