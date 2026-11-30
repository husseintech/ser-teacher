"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// عرض 297mm ≈ 1122.5px على الشاشة؛ نحسب نسبة التصغير حسب عرض البطاقة.
const PAGE_WIDTH_PX = (297 / 25.4) * 96;

export function CertificateThumb({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setScale(element.clientWidth / PAGE_WIDTH_PX);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="cert-thumb" ref={ref} style={{ ["--thumb-scale" as string]: scale }}>
      <div className="cert-thumb-inner">{children}</div>
    </div>
  );
}
