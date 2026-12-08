import type { Metadata } from "next";
import { categorySlug, getCategories } from "@/lib/games";
import { buildCategoryMetadata, CategoryPageView } from "@/components/CategoryPageView";

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const cats = await getCategories();
    return cats.map((c) => ({ slug: categorySlug(c) }));
  } catch {
    return [];
  }
}

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildCategoryMetadata(slug, 1);
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  return <CategoryPageView slug={slug} page={1} />;
}
