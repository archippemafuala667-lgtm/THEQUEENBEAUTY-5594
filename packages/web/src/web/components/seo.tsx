import { useEffect } from "react";

interface SeoProps {
  title: string;
  description: string;
}

/** Minimal SEO helper: sets document title + meta description per page (no extra deps). */
export function Seo({ title, description }: SeoProps) {
  useEffect(() => {
    document.title = `${title} | The Queen`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", description);
  }, [title, description]);

  return null;
}
