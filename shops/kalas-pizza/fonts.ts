// Their wordmark is a heavy, high-contrast display serif: a display serif for the titles, a clean sans for the rest.
import { Chonburi, DM_Sans } from "next/font/google";

export const display = Chonburi({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
});

export const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
