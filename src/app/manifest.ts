import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "レジ現金・釣銭の点検ノート",
    short_name: "レジ点検ノート",
    description: "開店前と閉店後のレジ点検と釣銭の確認。",
    lang: "ja",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f3ee",
    theme_color: "#432b43",
    icons: [
      { src: "/cash-check-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/cash-check-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
