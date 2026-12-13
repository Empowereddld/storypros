// Use the owner's existing hosted artwork in a clean checkout. The offline
// reviewer can supply its six synthetic captures outside version control.
import ask from "@/assets/preview-check-understanding.png.asset.json";
import connect from "@/assets/preview-connect-to-you.png.asset.json";
import dashboard from "@/assets/family-dashboard.png.asset.json";
import order from "@/assets/preview-order-retell-v3.png.asset.json";
import read from "@/assets/preview-read-listen.png.asset.json";
import words from "@/assets/preview-story-words.png.asset.json";
import reading from "@/assets/dan-daria-reading.webp";
import buddies from "@/assets/dan-daria-highfive.webp";

const captures: Record<string, string> =
  import.meta.env.MODE === "private-review"
    ? import.meta.glob<string>("./previews/{ask,read,words,order,connect,dashboard}.jpg", {
        eager: true,
        query: "?url",
        import: "default",
      })
    : {};

function artwork(id: string, source: string, fallback: string) {
  const local = captures["./previews/" + id + ".jpg"];
  if (local) return local;
  return source && source !== "data:," ? source : fallback;
}

export const previews = {
  read: artwork("read", read.url, reading),
  ask: artwork("ask", ask.url, reading),
  words: artwork("words", words.url, reading),
  order: artwork("order", order.url, buddies),
  connect: artwork("connect", connect.url, buddies),
  dashboard: artwork("dashboard", dashboard.url, reading),
};
