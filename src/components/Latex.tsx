import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    katex?: {
      render: (tex: string, element: HTMLElement, options?: any) => void;
      renderToString: (tex: string, options?: any) => string;
    };
  }
}

interface LatexProps {
  math: string;
  block?: boolean;
}

export function Latex({ math, block = false }: LatexProps) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      if (window.katex) {
        try {
          window.katex.render(math, containerRef.current, {
            throwOnError: false,
            displayMode: block,
          });
        } catch (err) {
          console.error("KaTeX rendering error:", err);
          containerRef.current.textContent = math;
        }
      } else {
        // Fallback: If CDN failed or is slow, replace basic LaTeX markers or show raw text.
        containerRef.current.textContent = math;
      }
    }
  }, [math, block]);

  return <span ref={containerRef} className={`${block ? 'block my-3 text-center overflow-x-auto overflow-y-hidden py-1 max-w-full' : 'inline'}`} />;
}
