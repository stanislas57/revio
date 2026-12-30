import type { MetadataRoute } from "next";

/**
 * Revio on the home screen (D-137): it opens full screen on « Aujourd'hui », in the colours of the app. On iPhone,
 * this is also what lets the daily reminder (D-131) reach the phone: iOS only sends web notifications to an app added
 * to the home screen.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/accueil",
    name: "Revio",
    short_name: "Revio",
    description: "Tes notes, tes révisions et ta forêt, avec tes amis.",
    lang: "fr",
    start_url: "/accueil",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f1f8f5",
    theme_color: "#0b4c46",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
