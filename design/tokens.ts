export const tokens = {
  colors: {
    primary: "#0D47A1", // deep blue for premium bold
    background: "#FFFFFF",
    surface: "#F5F5F5",
    text: "#212121",
    // The muted text is a text of the ordinary size, and it stands on the
    // surface and on the panel of the cards: it is dark enough to be read on
    // both of them. The grey of before, #757575, was 4.22 on the surface.
    mutedForeground: "#6B6B6B",
    // The accent is the colour of the site: the border of the cards, the
    // stripe of the featured work and the badge of the featured work.
    accent: "#FF6F00",
    // The accent is not a text: it is 2.67 on the panel of the cards, where a
    // text of the ordinary size needs 4.5. The accentText is the same orange
    // of the same family, dark enough to carry a text on every surface of the
    // light theme: 5.24 on the white, 5.02 on the panel and 4.81 on the
    // surface.
    accentText: "#B34E00",
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },
  typography: {
    fontFamily: "Inter, system-ui, sans-serif",
    fontSize: {
      xxs: "0.75rem",
      xs: "0.875rem",
      sm: "1rem",
      base: "1.125rem",
      lg: "1.25rem",
      xl: "1.5rem",
      "2xl": "1.875rem",
      "3xl": "2.25rem",
      "4xl": "3rem",
      "5xl": "3.75rem",
      "6xl": "4.5rem",
    },
    fontWeight: {
      regular: 400,
      medium: 500,
      semiBold: 600,
      bold: 700,
      extraBold: 800,
      black: 900,
    },
    lineHeight: {
      none: 1,
      tight: 1.25,
      snug: 1.375,
      normal: 1.5,
      relaxed: 1.625,
      loose: 2,
    },
    letterTracking: {
      tighter: "-0.05em",
      tight: "-0.025em",
      normal: "0",
      wide: "0.025em",
      wider: "0.05em",
      widest: "0.1em",
    },
  },
  radius: {
    none: "0",
    sm: "4px",
    md: "8px",
    lg: "16px",
    xl: "24px",
    pill: "9999px",
  },
  elevation: {
    none: "0 0 #0000",
    sm: "0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06)",
    md: "0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.08)",
    lg: "0 8px 10px rgba(0,0,0,0.14), 0 3px 14px rgba(0,0,0,0.12), 0 5px 5px -3px rgba(0,0,0,0.2)",
    xl: "0 10px 20px rgba(0,0,0,0.19), 0 6px 6px rgba(0,0,0,0.23)",
  },
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    xxl: '1536px',
  },
} as const;
