import { useState } from "react";

import {
  ArrowUpRight,
  Building2,
  ChevronRight,
  FileText,
  Globe2,
  House,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelBottom,
  PanelTop,
  Palette,
  Search,
  Tags,
  X,
} from "lucide-react";

import { NavLink, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";

const navigationGroups = [
  {
    title: "Workspace",

    links: [
      {
        label: "Overview",
        path: "/",
        icon: LayoutDashboard,
      },
      {
        label: "Projects",
        path: "/projects",
        icon: Building2,
      },
      {
        label: "Categories",
        path: "/categories",
        icon: Tags,
      },
      {
        label: "Media library",
        path: "/media",
        icon: Images,
      },
    ],
  },
  {
    title: "Website content",

    links: [
      {
        label: "Homepage",
        path: "/content/homepage",
        icon: House,
      },
      {
        label: "Studio",
        path: "/content/studio",
        icon: FileText,
      },
      {
        label: "Contact",
        path: "/content/contact",
        icon: Mail,
      },
    ],
  },
  {
    title: "Settings",

    links: [
      {
        label: "Navigation",
        path: "/settings/navigation",
        icon: PanelTop,
      },
      {
        label: "Branding",
        path: "/settings/branding",
        icon: Palette,
      },
      {
        label: "Footer",
        path: "/settings/footer",
        icon: PanelBottom,
      },
      {
        label: "SEO settings",
        path: "/settings/seo",
        icon: Search,
      },
    ],
  },
];

export default function AdminLayout() {
  const auth = useAuth();

  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);

  const currentPage =
    navigationGroups
      .flatMap((group) => group.links)
      .find((link) => link.path === location.pathname)?.label ?? "Workspace";

  const administrator = auth.administrator;

  const initials =
    administrator?.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "M";

  return (
    <div className="admin-shell">
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar ${mobileOpen ? "is-open" : ""}`}
      >
        <div className="sidebar-brand">
          <div className="brand-symbol" aria-hidden="true">
            <span />
            <span />
          </div>

          <div>
            <div className="brand-wordmark">
              MONOLITH<span>.</span>
            </div>

            <div className="sidebar-subtitle">CONTENT STUDIO</div>
          </div>

          <button
            type="button"
            className="mobile-close icon-button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav
          className="sidebar-navigation"
          aria-label="Administration navigation"
        >
          {navigationGroups.map((group) => (
            <div className="navigation-group" key={group.title}>
              <div className="navigation-group-label">{group.title}</div>

              {group.links.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === "/"}
                  className={({ isActive }) =>
                    `navigation-link ${isActive ? "is-active" : ""}`
                  }
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon size={17} />

                  <span>{label}</span>

                  <ChevronRight size={14} className="navigation-chevron" />
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-account">
          <div className="account-details">
            <div className="account-avatar">{initials}</div>

            <div className="account-text">
              <strong>{administrator?.name ?? "Administrator"}</strong>

              <span>{administrator?.email}</span>
            </div>
          </div>

          {auth.logout.isError && (
            <p className="sidebar-error" role="alert">
              {auth.logout.error.message}
            </p>
          )}

          <button
            type="button"
            className="logout-button"
            disabled={auth.logout.isPending}
            onClick={() => auth.logout.mutate()}
          >
            <LogOut size={16} />

            {auth.logout.isPending ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="header-left">
            <button
              type="button"
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="admin-sidebar"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              <span>Workspace</span>

              <ChevronRight size={13} />

              <strong>{currentPage}</strong>
            </div>
          </div>

          <a
            className="button button-outline website-link"
            href={import.meta.env.VITE_WEBSITE_URL || "http://localhost:5173"}
            target="_blank"
            rel="noreferrer"
          >
            <Globe2 size={16} />

            <span>View website</span>

            <ArrowUpRight size={15} />
          </a>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>

        <footer className="admin-footer">
          <span>MONOLITH / CONTENT STUDIO</span>

          <span>VERSION 1.0</span>
        </footer>
      </div>
    </div>
  );
}
