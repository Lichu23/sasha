// Rounded, friendly titles for an ice cream shop, over a clean sans.
import { DM_Sans, Fredoka } from "next/font/google";

export const display = Fredoka({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
