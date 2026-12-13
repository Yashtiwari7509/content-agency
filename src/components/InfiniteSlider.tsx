import { useRef, useState, useLayoutEffect, useCallback, Children } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { Draggable } from "gsap/Draggable";

interface review {
  name: string;
  username: string;
  img: string;
  body: string;
}

interface InfiniteSliderProps {
  direction?: "left" | "right";
  /** Width of each slide slot in px. Must match the width of children. Default: 350 */
  boxWidth?: number;
  /** Height of the slider track in px. Default: 120 */
  boxHeight?: number;
  /** Custom slide items. When provided, replaces the default review cards. */
  children?: React.ReactNode;
  reviews?: review[];
}

interface LayoutMetrics {
  effectiveBoxWidth: number;
  effectiveBoxHeight: number;
  repeatCount: number;
}

function computeLayout(
  containerWidth: number,
  baseCount: number,
  boxWidthProp?: number,
  boxHeightProp?: number,
): LayoutMetrics {
  const safeWidth = containerWidth > 0 ? containerWidth : typeof window !== "undefined" ? window.innerWidth : 1024;
  const defaultWidth = 350;
  const effectiveBoxWidth = boxWidthProp ?? (safeWidth < 400 ? Math.max(260, Math.min(defaultWidth, safeWidth - 24)) : defaultWidth);
  const effectiveBoxHeight = boxHeightProp ?? (effectiveBoxWidth < 310 ? 132 : 120);
  const baseWrapWidth = baseCount * effectiveBoxWidth;
  const minRequiredWidth = safeWidth + effectiveBoxWidth;
  const repeatCount = baseWrapWidth > 0 ? Math.max(1, Math.ceil(minRequiredWidth / baseWrapWidth)) : 1;

  return {
    effectiveBoxWidth,
    effectiveBoxHeight,
    repeatCount,
  };
}

const InfiniteSlider = ({
  direction = "left",
  boxWidth: boxWidthProp,
  boxHeight: boxHeightProp,
  children,
  reviews,
}: InfiniteSliderProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const boxesRef = useRef<HTMLDivElement>(null);
  const proxyRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<gsap.core.Tween | null>(null);
  const progressRef = useRef(0);
  const viewWidthRef = useRef(typeof window !== "undefined" ? window.innerWidth : 1024);

  const childArray = Children.toArray(children);
  const hasChildren = childArray.length > 0;
  const reviewList: review[] = Array.isArray(reviews) ? reviews : [];
  const baseCount = hasChildren ? childArray.length : reviewList.length;

  const [layout, setLayout] = useState<LayoutMetrics>(() =>
    computeLayout(viewWidthRef.current, baseCount, boxWidthProp, boxHeightProp),
  );

  const { effectiveBoxWidth, effectiveBoxHeight, repeatCount } = layout;
  const totalBoxes = baseCount * repeatCount;

  const syncDimensions = useCallback(() => {
    const root = rootRef.current;
    if (!root || baseCount === 0) return;

    const measuredWidth = root.clientWidth;
    if (measuredWidth <= 0) return;

    viewWidthRef.current = measuredWidth;
    const next = computeLayout(measuredWidth, baseCount, boxWidthProp, boxHeightProp);

    setLayout((prev) => {
      if (
        prev.effectiveBoxWidth === next.effectiveBoxWidth &&
        prev.effectiveBoxHeight === next.effectiveBoxHeight &&
        prev.repeatCount === next.repeatCount
      ) {
        animationRef.current?.render(animationRef.current.time(), false, true);
        return prev;
      }
      return next;
    });
  }, [baseCount, boxWidthProp, boxHeightProp]);

  useLayoutEffect(() => {
    syncDimensions();

    const root = rootRef.current;
    if (!root) return;

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncDimensions();
          })
        : null;

    observer?.observe(root);
    window.addEventListener("resize", syncDimensions);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncDimensions);
    };
  }, [syncDimensions]);

  useGSAP(
    () => {
      const wrapper = wrapperRef.current;
      const boxes = boxesRef.current;
      const proxy = proxyRef.current;
      if (!wrapper || !boxes || !proxy || totalBoxes === 0) return;

      const directionVal = direction === "left" ? -1 : 1;
      const wrapWidth = totalBoxes * effectiveBoxWidth;
      const wrapVal = gsap.utils.wrap(0, wrapWidth);
      const wrapProgress = gsap.utils.wrap(0, 1);
      const duration = 20 * repeatCount;

      gsap.set(boxes, { left: -effectiveBoxWidth });
      gsap.set(boxes.children, {
        x: (i: number) => i * effectiveBoxWidth,
        force3D: true,
      });

      const stringX = directionVal === -1 ? `-=${wrapWidth}` : `+=${wrapWidth}`;

      const animation = gsap.to(boxes.children, {
        repeat: -1,
        duration,
        x: stringX,
        ease: "none",
        paused: false,
        modifiers: {
          x: function (x: string, target: Element) {
            const xVal = wrapVal(parseFloat(x));
            (target as HTMLElement).style.visibility =
              xVal - effectiveBoxWidth > viewWidthRef.current ? "hidden" : "visible";
            return `${xVal}px`;
          },
        },
        onUpdate: () => {
          progressRef.current = animation.progress();
        },
      });

      animationRef.current = animation;
      if (progressRef.current > 0) {
        animation.progress(progressRef.current);
      }

      // Draggable implementation to follow pointer; resume after drag/inertia
      const draggableInstance = Draggable.create(proxy, {
        type: "x",
        trigger: wrapper,
        inertia: true,
        onDrag: function () {
          const dragValue = (-directionVal * this.deltaX) / wrapWidth;
          const endProgress = wrapProgress(animation.progress() - dragValue);
          animation.progress(endProgress);
        },
        onThrowUpdate: function () {
          const dragValue = (-directionVal * this.deltaX) / wrapWidth;
          const endProgress = wrapProgress(animation.progress() - dragValue);
          animation.progress(endProgress);
        },
        onDragEnd: function () {
          if (!this.isThrowing) {
            animation.timeScale(1);
            animation.play();
          }
        },
        onThrowComplete: function () {
          animation.timeScale(1);
          animation.play();
        },
      });

      const handlePointerEnter = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        gsap.to(animation, {
          timeScale: 0,
          duration: 2,
          ease: "power4.out",
          overwrite: "auto",
        });
      };

      const handlePointerLeave = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        gsap.to(animation, {
          timeScale: 1,
          duration: 2,
          ease: "power4.out",
          overwrite: "auto",
        });
      };

      wrapper.addEventListener("pointerenter", handlePointerEnter);
      wrapper.addEventListener("pointerleave", handlePointerLeave);

      animation.play();

      return () => {
        wrapper.removeEventListener("pointerenter", handlePointerEnter);
        wrapper.removeEventListener("pointerleave", handlePointerLeave);
        if (draggableInstance && draggableInstance[0]) {
          draggableInstance[0].kill();
        }
        animation.kill();
        animationRef.current = null;
      };
    },
    {
      scope: rootRef,
      dependencies: [direction, effectiveBoxWidth, effectiveBoxHeight, repeatCount, totalBoxes],
      revertOnUpdate: true,
    },
  );

  if (baseCount === 0) {
    return null;
  }

  return (
    <div ref={rootRef} className="h-fit w-full min-w-0 overflow-x-clip flex flex-col items-center justify-center py-8">
      <div className="relative w-full" style={{ height: `${effectiveBoxHeight}px` }}>
        <div data-cursor="drag" ref={wrapperRef} className="absolute inset-0 cursor-grab active:cursor-grabbing">
          <div ref={boxesRef} style={{ willChange: "transform" }} className="relative h-full w-full">
            {Array.from({ length: repeatCount }).flatMap((_, repeatIdx) =>
              hasChildren
                ? childArray.map((child, i) => (
                    <div
                      key={`${repeatIdx}-${i}`}
                      style={{ willChange: "transform", width: `${effectiveBoxWidth}px` }}
                      className="absolute top-0 left-0 flex h-full items-center justify-center"
                    >
                      <div className="absolute -z-10 h-full w-full blur-xs radial-blur-b" />
                      {child}
                    </div>
                  ))
                : reviewList.map((reviewItem: review, i: number) => (
                    <figure
                      key={`${repeatIdx}-${reviewItem.username}-${i}`}
                      style={{
                        willChange: "transform",
                        width: `${effectiveBoxWidth}px`,
                        height: `${effectiveBoxHeight}px`,
                      }}
                      className="absolute top-0 left-0 px-3 sm:px-4"
                    >
                      <div className="absolute -z-10 w-full h-full radial-blur-b"></div>
                      <div className="cursor-pointer h-full inside-card overflow-hidden rounded-xl bg-white border p-4">
                        <div className="flex flex-row items-center gap-2">
                          <img
                            className="rounded-full"
                            width="32"
                            height="32"
                            alt={reviewItem.name}
                            src={reviewItem.img}
                            loading="lazy"
                          />
                          <div className="flex flex-col">
                            <figcaption className="text-sm font-medium dark:text-white">{reviewItem.name}</figcaption>
                            <p className="text-xs font-light dark:text-white/40">{reviewItem.username}</p>
                          </div>
                        </div>
                        <blockquote className="mt-3 text-xs sm:text-sm">{reviewItem.body}</blockquote>
                      </div>
                    </figure>
                  )),
            )}
          </div>
        </div>

        <div ref={proxyRef} className="pointer-events-none absolute top-0 left-0 h-0 w-0 opacity-0" aria-hidden="true" />
      </div>
    </div>
  );
};

export default InfiniteSlider;
