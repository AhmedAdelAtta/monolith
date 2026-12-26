import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { usePublicContent, useSection } from "./siteContent";
import type { SiteContent } from "./siteContent";

function setHeadAttribute(
  selector: string,
  create: () => HTMLElement,
  name: string,
  value?: string,
) {
  const existing = document.head.querySelector<HTMLElement>(selector);
  if (!existing && !value) return () => {};

  const element = existing ?? create();
  const original = element.getAttribute(name);
  if (value) {
    element.setAttribute(name, value);
    if (!existing) document.head.append(element);
  } else {
    element.remove();
  }

  return () => {
    if (!existing) {
      element.remove();
    } else {
      if (original === null) element.removeAttribute(name);
      else element.setAttribute(name, original);
      if (!element.isConnected) document.head.append(element);
    }
  };
}

function setMeta(
  attribute: "name" | "property",
  key: string,
  content?: string,
) {
  return setHeadAttribute(
    `meta[${attribute}="${key}"]`,
    () => {
      const element = document.createElement("meta");
      element.setAttribute(attribute, key);
      return element;
    },
    "content",
    content,
  );
}

const routes: Partial<Record<string, keyof SiteContent["seo"]>> = {
  "/": "home",
  "/projects": "projects",
  "/studio": "studio",
  "/contact": "contact",
};

export default function SiteMetadata() {
  const { pathname } = useLocation();
  const publicContent = usePublicContent();
  const seo = useSection("seo");
  const branding = useSection("branding");
  const path = pathname.replace(/\/+$/, "") || "/";
  const project = path.startsWith("/projects/")
    ? publicContent?.projects.find(
        (item) => path === `/projects/${encodeURIComponent(item.slug)}`,
      )
    : undefined;
  const page =
    seo.content[routes[path] ?? (project ? "projectDetails" : "default")];
  const title = project ? `${project.title} — ${page.title}` : page.title;
  const socialImage =
    seo.image(page.socialImageMediaId) ??
    project?.cover ??
    seo.image(seo.content.default.socialImageMediaId) ??
    branding.image(branding.content.defaultSocialImageMediaId);
  const favicon = branding.image(branding.content.faviconMediaId)?.src;
  const description = page.description || seo.content.default.description;
  const robots =
    page.noIndex || seo.content.default.noIndex ? "noindex" : undefined;

  useEffect(() => {
    if (!publicContent) return;

    const previousTitle = document.title;
    document.title = title;
    const restore = [
      setMeta("name", "description", description),
      setMeta("property", "og:title", title),
      setMeta("property", "og:description", description),
      setMeta(
        "property",
        "og:image",
        socialImage
          ? new URL(socialImage.src, window.location.origin).href
          : undefined,
      ),
      setMeta("name", "robots", robots),
    ];

    if (favicon) {
      restore.push(
        setHeadAttribute(
          'link[rel="icon"]',
          () => {
            const link = document.createElement("link");
            link.rel = "icon";
            return link;
          },
          "href",
          favicon,
        ),
      );
    }

    return () => {
      document.title = previousTitle;
      restore.reverse().forEach((reset) => reset());
    };
  }, [description, favicon, publicContent, robots, socialImage, title]);

  return null;
}
