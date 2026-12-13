import { Lancelot, Aref_Ruqaa, Zain } from "next/font/google";

/** English display: Lancelot, chosen to match the bottle-label lettering. */
export const lancelot = Lancelot({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-lancelot", display: "swap" });
/** Arabic display. */
export const aref = Aref_Ruqaa({ weight: ["400", "700"], subsets: ["arabic", "latin"], variable: "--font-aref", display: "swap" });
/** Interface and body text in both scripts (from the brand's website guide). */
export const zain = Zain({ weight: ["300", "400", "700"], subsets: ["arabic", "latin"], variable: "--font-zain", display: "swap" });

export const fontVars = `${lancelot.variable} ${aref.variable} ${zain.variable}`;
