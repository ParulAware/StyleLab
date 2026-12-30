import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  const icon = (size: number, purpose: "any" | "maskable") => ({ src: `/icons/${purpose}-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose });
  return {
    id: "/",
    name: "StyleLab",
    short_name: "StyleLab",
    description: "Your closet, a fitting room and a stylist that learns your taste.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf5f4",
    theme_color: "#faf5f4",
    categories: ["lifestyle", "fashion"],
    icons: [icon(192, "any"), icon(512, "any"), icon(192, "maskable"), icon(512, "maskable")],
    shortcuts: [
      { name: "Try on", url: "/try-on" },
      { name: "Plan your week", url: "/planner" },
      { name: "Add clothes", url: "/closet?add=1" },
    ],
  };
}
