/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx}", "./src/**/*.{js,jsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#1e824c",
        "primary-foreground": "#f0fdf4",
        background: "#ffffff",
        foreground: "#111111",
        card: "#ffffff",
        border: "#e8e8e8",
        input: "#e8e8e8",
        muted: "#f5f5f5",
        "muted-foreground": "#737373",
        destructive: "#dc2626",
        secondary: "#f5f5f5",
      },
      fontFamily: {
      sans: ["Inter-Regular"],
      medium: ["Inter-Medium"],
      semibold: ["Inter-SemiBold"],
      bold: ["Inter-Bold"],
    },
    },
  },
  plugins: [],
};