const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || "http://localhost:5000").replace(/\/+$/, "");

export function getImageUrl(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.trim()) return "";

  let path = imagePath.trim();
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) return path;

  path = path
    .replace(/^\/?src\/backend\/uploads(?=\/)/, "/uploads")
    .replace(/[ \t\r\n]+\/+/g, "/");

  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}
