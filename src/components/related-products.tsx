"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Offer } from "@/lib/types";
import ProductCard from "./product-card";

const STAGGER = 4;

/** Reads the rendered track. Page anchors are each page's first item offset, but
    clamped to the reachable scroll range: the last page is often partial (8 items
    in 3 columns leaves two), so its first item sits beyond max scroll. Without the
    clamp that page is unreachable and the sync below snaps the dots back to the
    previous page every time it is selected. */
function readTrack(element: HTMLElement) {
  const children = [...element.children] as HTMLElement[];
  // Not laid out yet (streaming, display:none, zero width) or a single bottle:
  // report "nothing to page" so callers leave the controls alone instead of
  // writing a page count derived from a track that has no geometry.
  if (children.length < 2 || element.clientWidth === 0) return null;
  const step = children[1].offsetLeft - children[0].offsetLeft;
  const gap = step - children[0].offsetWidth;
  const visible = step > 0 ? Math.max(1, Math.round((element.clientWidth + gap) / step)) : 1;
  const pages = Math.max(1, Math.ceil(children.length / visible));
  const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
  const anchors = Array.from({ length: pages }, (_, page) =>
    Math.min(children[Math.min(page * visible, children.length - 1)].offsetLeft, maxScroll),
  );
  return { visible, pages, anchors, maxScroll };
}

/** Grouped carousel of sibling bottles. Rather than a one-at-a-time hero-style
    carousel, products page a few at a time over a scroll-snap track, so customers
    compare bottles side by side. Native scrolling does the swiping, and the arrows
    and dots drive that same track, so there is only ever one scroll position to
    reason about. ProductCard is a client component, so the ranked offers are
    already client data and this adds no new server-to-client surface. */
export default function RelatedProducts({
  offers,
  demo,
  typeLabel,
}: {
  offers: Offer[];
  demo: boolean;
  typeLabel: string;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [layout, setLayout] = useState({ perPage: 1, pages: 1 });
  const [page, setPage] = useState(0);
  const { perPage, pages } = layout;

  const measure = useCallback(() => {
    const element = track.current;
    if (!element) return;
    const geometry = readTrack(element);
    if (!geometry) return;
    setLayout({ perPage: geometry.visible, pages: geometry.pages });
    setPage(current => Math.min(current, geometry.pages - 1));
  }, []);

  useLayoutEffect(measure, [measure, offers.length]);

  // The first layout effect can run while the track is still zero-width during
  // streaming, and a size change is not guaranteed to follow, so remeasure on the
  // next frame as well. The observer below only catches later resizes.
  useEffect(() => {
    const frame = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(frame);
  }, [measure, offers.length]);

  useEffect(() => {
    const element = track.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measure]);

  const goTo = useCallback(
    (next: number) => {
      const element = track.current;
      if (!element) return;
      const geometry = readTrack(element);
      if (!geometry) return;
      const target = geometry.anchors[Math.max(0, Math.min(next, geometry.pages - 1))];
      if (target == null) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      element.scrollTo({ left: target, behavior: reduced ? "auto" : "smooth" });
      setPage(Math.max(0, Math.min(next, geometry.pages - 1)));
    },
    [],
  );

  // A swipe or trackpad scroll has to move the dots and arrows as well, so the
  // visible page is read back from the track instead of only set by our buttons.
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const geometry = readTrack(element);
      if (!geometry) return;
      // Nearest anchor, not nearest item: the last page's anchor is the clamped
      // end of the track, so a partial final page still resolves to itself.
      let best = 0;
      geometry.anchors.forEach((anchor, index) => {
        if (Math.abs(anchor - element.scrollLeft) < Math.abs(geometry.anchors[best] - element.scrollLeft)) best = index;
      });
      setPage(current => (best === current ? current : best));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };
    element.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      element.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (!offers.length) return null;
  const first = page * perPage;
  const shown = Math.min(offers.length, first + perPage);

  return (
    <section className="detail-related ui-detail-related" aria-labelledby="related-title">
      <div className="detail-related-head ui-detail-related-head">
        <div>
          <p className="eyebrow ui-eyebrow">You might also like</p>
          <h2 id="related-title">More {typeLabel.toLowerCase()}</h2>
        </div>
        <div className="detail-related-tools ui-detail-related-tools">
          {pages > 1 && (
            <div className="detail-related-arrows ui-detail-related-arrows">
              <button
                type="button"
                className="related-arrow ui-related-arrow"
                aria-label="Previous bottles"
                disabled={page === 0}
                onClick={() => goTo(page - 1)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m14 6-6 6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                className="related-arrow ui-related-arrow"
                aria-label="Next bottles"
                disabled={page >= pages - 1}
                onClick={() => goTo(page + 1)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m10 6 6 6-6 6" />
                </svg>
              </button>
            </div>
          )}
          <Link className="detail-related-all ui-detail-related-all" href="/shop">
            View all bottles <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
      <ul
        className="detail-related-track ui-detail-related-track"
        ref={track}
        tabIndex={0}
        aria-label={`Related ${typeLabel.toLowerCase()}, ${offers.length} bottles`}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            goTo(Math.min(page + 1, pages - 1));
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            goTo(Math.max(page - 1, 0));
          }
        }}
      >
        {offers.map((offer, index) => (
          <li
            key={offer.id}
            className="detail-related-item ui-detail-related-item"
            style={{ "--related-index": Math.min(index, STAGGER - 1) } as CSSProperties}
          >
            <ProductCard offer={offer} demo={demo} index={index} />
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="detail-related-dots ui-detail-related-dots" role="group" aria-label="Choose a page of related bottles">
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              className="related-dot ui-related-dot"
              aria-label={`Show bottles ${index * perPage + 1} to ${Math.min(offers.length, (index + 1) * perPage)}`}
              aria-pressed={page === index}
              onClick={() => goTo(index)}
            >
              <span />
            </button>
          ))}
        </div>
      )}
      <span className="sr-only ui-sr-only" aria-live="polite">
        Showing bottles {first + 1} to {shown} of {offers.length}
      </span>
    </section>
  );
}