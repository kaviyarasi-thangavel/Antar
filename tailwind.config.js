/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        "bg-base": "#0A1520",
        "bg-surface-1": "#112030",
        "bg-surface-2": "#1A2C3F",
        "bg-elevated": "#243A52",
        "accent-primary": "#4FD1C5",
        "accent-primary-hover": "#6BDDD3",
        "accent-primary-dim": "#2C8F86",
        "accent-warm": "#F4B860",
        "text-high": "#EDF4F2",
        "text-mid": "#9AB0B8",
        "text-low": "#5F7580",
        "mood-calm": "#6BB6C4",
        "mood-stressed": "#F08070",
        "mood-anxious": "#F4B860",
        "mood-happy": "#7ED4A8",
        "mood-angry": "#E06868",
        "mood-tired": "#8FA0C4",
        danger: "#F08070",
        success: "#7ED4A8",
      },
    },
  },
  plugins: [],
};
