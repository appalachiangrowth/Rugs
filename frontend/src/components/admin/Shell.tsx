"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./api";
import type { Message } from "./types";

const LINKS = [
  ["/admin/rugs", "Rugs"],
  ["/admin/pictures", "Hero pictures"],
  ["/admin/contact-details", "Contact details"],
  ["/admin/messages", "Messages"],
  ["/admin/account", "Email and password"],
] as const;

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [email, setEmail] = useState("");
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    const load = () =>
      api<{ email: string }>("/auth/me").then(
        (u) => setEmail(u.email),
        () => {},
      );
    load();
    window.addEventListener("email-changed", load);
    return () => window.removeEventListener("email-changed", load);
  }, []);

  useEffect(() => {
    const count = () =>
      api<Message[]>("/admin/messages").then(
        (m) => setWaiting(m.filter((x) => !x.done).length),
        () => {},
      );
    count();
    window.addEventListener("messages-changed", count);
    return () => window.removeEventListener("messages-changed", count);
  }, [path]);

  async function signOut() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    location.href = "/admin/login";
  }

  if (!email) return <p className="loading">Loading…</p>;
  return (
    <div className="shell">
      <aside>
        <a className="brand" href="/" target="_blank">
          <img src="/images/logo.webp" width="90" height="60" alt="" />
          <span>
            Tribal Rugs Gallery
            <small>Open the website ↗</small>
          </span>
        </a>
        <nav>
          {LINKS.map(([href, name]) => (
            <Link key={href} href={href} className={path.startsWith(href) ? "on" : ""}>
              {name}
              {href === "/admin/messages" && waiting > 0 && <b>{waiting}</b>}
            </Link>
          ))}
        </nav>
        <div className="who">
          <span title={email}>{email}</span>
          <button className="plain" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
