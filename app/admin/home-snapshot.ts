export interface HomeStat {
  readonly label: string;
  readonly value: string;
  readonly href: string;
}

export const HOME_STATS: readonly HomeStat[] = [
  { label: "Disponibles", value: "18", href: "/admin/products" },
  { label: "Sin stock", value: "4", href: "/admin/products" },
  { label: "Ocultos", value: "3", href: "/admin/products" },
  { label: "Categorías", value: "5", href: "/admin/categories" },
];
