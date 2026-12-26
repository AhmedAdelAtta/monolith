import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { PublicContentContext, loadPublicContent } from "./siteContent";
import type { PublicContent } from "./siteContent";

export default function PublicContentProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [content, setContent] = useState<PublicContent | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = AbortSignal.timeout(3500);
    const signal = AbortSignal.any([controller.signal, timeout]);

    void loadPublicContent(signal).then((result) => {
      if (!controller.signal.aborted) setContent(result);
    });

    return () => controller.abort();
  }, []);

  return (
    <PublicContentContext.Provider value={content}>
      {children}
    </PublicContentContext.Provider>
  );
}
