import { Link, NavLink } from "react-router-dom";
import type { ComponentPropsWithRef } from "react";
import type { ContentLink as LinkData } from "./siteContent";

type Props = Omit<ComponentPropsWithRef<"a">, "href"> & {
  link: LinkData;
  nav?: boolean;
};

export default function ContentLink({ link, children, nav, ...props }: Props) {
  if (link.href.startsWith("/") && !link.external) {
    if (nav)
      return (
        <NavLink to={link.href} end={link.href === "/"} {...props}>
          {children ?? link.label}
        </NavLink>
      );
    return (
      <Link to={link.href} {...props}>
        {children ?? link.label}
      </Link>
    );
  }

  const newTab =
    link.external &&
    (link.href.startsWith("https:") || link.href.startsWith("/"));
  return (
    <a
      {...props}
      href={link.href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
    >
      {children ?? link.label}
    </a>
  );
}
