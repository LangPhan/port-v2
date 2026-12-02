"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  PAGE_TURN_MS,
  PAPER_DEPTH_SCALE,
  PAPER_WIDTH,
  paperPose,
  paperShade,
  paperShadowMetrics,
} from "./page-turn-math.mjs";

type Props = {
  direction: "forward" | "backward";
  mobile: boolean;
  frontLeaf: number;
  backLeaf: number;
  onComplete: () => void;
};

function createFaceTemplate(source: HTMLElement | null): HTMLElement | null {
  const sourceContent = source?.querySelector<HTMLElement>(".paper-content");
  if (!sourceContent) return null;
  const template = sourceContent.cloneNode(true) as HTMLElement;
  Array.from(template.querySelectorAll("[id], [aria-labelledby]")).forEach((node) => {
    node.removeAttribute("id");
    node.removeAttribute("aria-labelledby");
  });
  const sourceDetails = Array.from(sourceContent.querySelectorAll("details"));
  Array.from(template.querySelectorAll("details")).forEach((item, index) => {
    item.open = sourceDetails[index]?.open ?? false;
  });
  Array.from(template.querySelectorAll("img")).forEach((img) => {
    img.loading = "eager";
    img.decoding = "sync";
  });
  return template;
}

export default function CurvedPageTurn({
  direction,
  mobile,
  frontLeaf,
  backLeaf,
  onComplete,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const count = mobile ? 10 : 14;
  const segmentWidth = PAPER_WIDTH / count;
  const anchor = mobile ? 0 : PAPER_WIDTH;

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.setAttribute("inert", "");
    const book = root.closest(".folio-book");

    // Single read pass before any DOM writes to avoid layout thrashing.
    const sourceFront =
      book?.querySelector<HTMLElement>(
        `[data-chapter="${Math.floor(frontLeaf / 2)}"][data-leaf="${frontLeaf % 2}"]`,
      ) ?? null;
    const sourceBack =
      book?.querySelector<HTMLElement>(
        `[data-chapter="${Math.floor(backLeaf / 2)}"][data-leaf="${backLeaf % 2}"]`,
      ) ?? null;
    const frontScrollTop =
      sourceFront?.querySelector<HTMLElement>(".paper-content")?.scrollTop ?? 0;
    const backScrollTop =
      sourceBack?.querySelector<HTMLElement>(".paper-content")?.scrollTop ?? 0;

    // Sanitize each face once, then clone light DOM nodes into the strips.
    const frontTemplate = createFaceTemplate(sourceFront);
    const backTemplate = createFaceTemplate(sourceBack);

    const frontTargets = Array.from(
      root.querySelectorAll<HTMLElement>(".curve-front .curve-content"),
    );
    const backTargets = Array.from(
      root.querySelectorAll<HTMLElement>(".curve-back .curve-content"),
    );

    const frontClones: HTMLElement[] = [];
    const backClones: HTMLElement[] = [];

    if (frontTemplate) {
      frontTargets.forEach((target) => {
        const clone = frontTemplate.cloneNode(true) as HTMLElement;
        target.replaceChildren(clone);
        frontClones.push(clone);
      });
    }
    if (backTemplate) {
      backTargets.forEach((target) => {
        const clone = backTemplate.cloneNode(true) as HTMLElement;
        target.replaceChildren(clone);
        backClones.push(clone);
      });
    }

    if (frontScrollTop > 0) {
      frontClones.forEach((clone) => {
        clone.scrollTop = frontScrollTop;
      });
    }
    if (backScrollTop > 0) {
      backClones.forEach((clone) => {
        clone.scrollTop = backScrollTop;
      });
    }

    const spine = root.querySelector<HTMLElement>(".paper-spine")!;
    const bones = Array.from(root.querySelectorAll<HTMLElement>(".paper-bone"));
    const frontTones = Array.from(
      root.querySelectorAll<HTMLElement>(".curve-front .paper-tone"),
    );
    const backTones = Array.from(
      root.querySelectorAll<HTMLElement>(".curve-back .paper-tone"),
    );
    const castShadow = root.querySelector<HTMLElement>(".turn-shadow-cast")!;
    const contact = root.querySelector<HTMLElement>(".turn-contact-shadow")!;

    const paint = (progress: number) => {
      const pose = paperPose(progress, direction, count);
      root.dataset.progress = pose.progress.toFixed(3);
      spine.style.transform = `scaleZ(${PAPER_DEPTH_SCALE}) rotateY(${pose.root.toFixed(5)}rad)`;
      for (let index = 0; index < bones.length; index++) {
        const node = pose.nodes[index];
        const next = pose.nodes[index + 1];
        bones[index].style.transform = `rotateY(${node.rotationY.toFixed(5)}rad)`;
        const cosYaw = Math.cos(node.yaw);
        if (cosYaw > -0.25) {
          const opacity =
            (paperShade(node.yaw, false) + paperShade(next.yaw, false)) * 0.5;
          frontTones[index].style.opacity = opacity.toFixed(3);
        }
        if (cosYaw < 0.25) {
          const opacity =
            (paperShade(node.yaw, true) + paperShade(next.yaw, true)) * 0.5;
          backTones[index].style.opacity = opacity.toFixed(3);
        }
      }
      const shadow = paperShadowMetrics(pose, anchor);
      castShadow.style.transform = `translate3d(${shadow.left.toFixed(2)}px, ${shadow.shiftY.toFixed(2)}px, -2px) scaleX(${(shadow.width / PAPER_WIDTH).toFixed(4)})`;
      castShadow.style.opacity = shadow.opacity.toFixed(3);
      contact.style.opacity = shadow.contactOpacity.toFixed(3);
    };

    paint(0);
    let started = 0;
    let frame = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(frame);
      paint(1);
      completeRef.current();
    };
    const tick = (now: number) => {
      if (started === 0) started = now;
      const progress = Math.min(1, (now - started) / PAGE_TURN_MS);
      paint(progress);
      if (progress >= 1) finish();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Background tabs may suspend animation frames; never leave navigation locked.
    const fallback = window.setTimeout(finish, PAGE_TURN_MS + 140);
    return () => {
      finished = true;
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
      frontTargets.forEach((target) => target.replaceChildren());
      backTargets.forEach((target) => target.replaceChildren());
    };
  }, [anchor, backLeaf, count, direction, frontLeaf, mobile]);

  let chain: ReactNode = null;
  for (let index = count - 1; index >= 0; index--) {
    chain = (
      <div
        className="paper-bone"
        data-bone={index}
        key={index}
        style={
          {
            left: index === 0 ? 0 : segmentWidth,
            width: segmentWidth,
          } as CSSProperties
        }
      >
        <div className="paper-strip curve-front">
          <div
            className="curve-content book-paper paper-right"
            style={{ left: -index * segmentWidth }}
          />
          <div className="paper-tone" />
        </div>
        <div className="paper-strip curve-back">
          <div
            className="curve-content book-paper paper-left"
            style={{ left: -(count - 1 - index) * segmentWidth }}
          />
          <div className="paper-tone" />
        </div>
        {chain}
      </div>
    );
  }

  return (
    <div
      className={`curved-turn turn-${direction}${mobile ? " turn-mobile" : ""}`}
      ref={rootRef}
      aria-hidden="true"
      style={
        {
          "--segment-width": `${segmentWidth}px`,
          "--turn-anchor": `${anchor}px`,
        } as CSSProperties
      }
      data-testid="curved-page-turn"
    >
      <div className="turn-shadow-cast" />
      <div className="turn-contact-shadow" />
      <div className="paper-spine">{chain}</div>
    </div>
  );
}
