import type { Metadata } from "next";
import type { ReactElement } from "react";
import Link from "next/link";
import { HOME_STATS } from "./home-snapshot";

export const metadata: Metadata = {
  title: "Administración",
};

export default function AdminPage(): ReactElement {
  return (
    <div className="dashboard-page">
      <h1 className="dashboard-title">Inicio</h1>
      <p className="hint">Cifras de ejemplo. Todavía no salen del catálogo real.</p>
      <div className="dashboard-stats">
        {HOME_STATS.map((stat) => (
          <section className="panel dashboard-stat" key={stat.label}>
            <strong>{stat.value}</strong>
            <span className="hint">{stat.label}</span>
            <Link href={stat.href} aria-label={`Ver detalles de ${stat.label}`}>
              Ver detalles
            </Link>
          </section>
        ))}
      </div>
    </div>
  );
}
