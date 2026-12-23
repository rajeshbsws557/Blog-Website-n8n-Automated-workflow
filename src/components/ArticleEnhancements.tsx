"use client";

import { useEffect, useState } from "react";

interface TocItem {
  id: string;
  text: string;
  level: number;
}

/**
 * Lightweight reading aids for article pages: progress bar, sticky table of
 * contents (xl screens), copy buttons on code blocks, and subtle reveal
 * animations. Pure DOM + CSS, no extra dependencies. All motion respects
 * prefers-reduced-motion (handled in globals.css).
 */
export function ArticleEnhancements() {
  const [progress, setProgress] = useState(0);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const article = document.querySelector(".prose-blog");
    if (!article) return;

    // Build TOC from rendered headings (ids assigned by MarkdownRenderer,
    // with a fallback here for any heading that lacks one).
    const headings = Array.from(
      article.querySelectorAll<HTMLHeadingElement>("h2, h3")
    );
    const items: TocItem[] = headings.map((h, i) => {
      if (!h.id) h.id = `section-${i + 1}`;
      return { id: h.id, text: h.textContent?.trim() || "", level: h.tagName === "H2" ? 2 : 3 };
    }).filter((item) => item.text.length > 0);
    setToc(items);

    // Copy buttons on code blocks.
    const pres = Array.from(article.querySelectorAll<HTMLPreElement>("pre"));
    const cleanups: Array<() => void> = [];
    pres.forEach((pre) => {
      if (pre.querySelector(".code-copy-btn")) return;
      pre.classList.add("code-block");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy-btn";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy code to clipboard");
      const onClick = async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText.replace(/\nCopy$/, ""));
          btn.textContent = "Copied";
        } catch {
          btn.textContent = "Failed";
        }
        window.setTimeout(() => { btn.textContent = "Copy"; }, 1600);
      };
      btn.addEventListener("click", onClick);
      pre.appendChild(btn);
      cleanups.push(() => { btn.removeEventListener("click", onClick); btn.remove(); });
    });

    // Subtle reveal for top-level prose blocks (JS-added class only, so
    // content is never hidden when JS is unavailable).
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let observer: IntersectionObserver | null = null;
    if (!reduceMotion && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("reveal-visible");
              observer?.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
      );
      Array.from(article.children).forEach((child) => {
        child.classList.add("reveal");
        observer?.observe(child);
      });
    }

    // Reading progress + active TOC heading.
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const rect = article.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        const read = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
        setProgress(total > 0 ? read / total : 0);
        let current = "";
        headings.forEach((h) => {
          if (h.getBoundingClientRect().top <= 140) current = h.id;
        });
        setActiveId(current);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer?.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <>
      <div className="reading-progress" aria-hidden="true">
        <div
          className="reading-progress-bar"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
      {toc.length >= 3 && (
        <nav className="article-toc" aria-label="Table of contents">
          <p className="article-toc-title">On this page</p>
          <ul>
            {toc.map((item) => (
              <li key={item.id} className={item.level === 3 ? "toc-sub" : undefined}>
                <a
                  href={`#${item.id}`}
                  className={activeId === item.id ? "toc-active" : undefined}
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
