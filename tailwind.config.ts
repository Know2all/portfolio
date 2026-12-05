import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: {
      background: "#07090D", surface: "#0B0E13", "surface-dim": "#07090D",
      "surface-low": "#11151C", "surface-container": "#11151C", "surface-high": "#181E27",
      primary: "#C8FF4D", "primary-container": "#C8FF4D", "on-primary-container": "#07090D",
      ink: "#F4F7FB", sand: "#A8B1BF", outline: "#6F7B8C", line: "#2A3340",
      secondary: "#6EA8FF",
    },
    fontFamily: { headline: ["var(--font-space)", "sans-serif"], body: ["var(--font-inter)", "sans-serif"] },
    borderRadius: { sm: "6px", DEFAULT: "8px", md: "12px", lg: "16px" },
    transitionTimingFunction: { reveal: "cubic-bezier(0.16,1,0.3,1)", state: "cubic-bezier(0.2,0,0,1)" },
  } },
} satisfies Config;
