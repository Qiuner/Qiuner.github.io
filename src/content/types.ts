export interface PortfolioLink {
  id: string;
  label: string;
  href: string;
}

export interface PortfolioMetric {
  label: string;
  value: string;
  capturedAt?: string;
}

export interface PortfolioMedia {
  id: string;
  role: "cover" | "gallery";
  src: string;
  alt: string;
  caption?: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  summary: string;
  description: string;
  metrics: readonly PortfolioMetric[];
  links: readonly PortfolioLink[];
  media: readonly PortfolioMedia[];
  tags: readonly string[];
}

export interface PortfolioCollection {
  id: string;
  title: string;
  summary: string;
  description: string;
  entryIds: readonly string[];
}
