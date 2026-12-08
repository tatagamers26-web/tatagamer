import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { categorySlug, getCategories, getCategoryCounts } from "@/lib/games";
import { CATEGORY_PER_PAGE } from "@/lib/sitemap";
import { buildCategoryMetadata, CategoryPageView } from "@/components/CategoryPageView";

export const revalidate = 3600;

const PRE_RENDER_MAX_PAGE = 2;

export async function generateStaticParams() {
  try {
    const [cats, counts] = await Promise.all([getCategories(), getCategoryCounts()]);
    const params: { slug: string; page: string }[] = [];
    for (const c of cats) {
      const slug = categorySlug(c);
      const totalPages = Math.max(1, Math.ceil((counts[c] ?? 0) / CATEGORY_PER_PAGE));
      const maxPreRender = Math.min(totalPages, PRE_RENDER_MAX_PAGE);
      for (let p = 2; p <= maxPreRender; p++) {
        params.push({ slug, page: String(p) });
      }
    }
    return params;
  } catch {
    return [];
  }
}

interface CategoryPaginatedPageProps {
  params: Promise<{ slug: string; page: string }>;
}

export async function generateMetadata({
  params,
}: CategoryPaginatedPageProps): Promise<Metadata> {
  const { slug, page } = await params;
  if (!/^\d+$/.test(page)) return { title: "Page not found" };
  const pageNum = Number(page);
  if (pageNum === 1) return buildCategoryMetadata(slug, 1);
  return buildCategoryMetadata(slug, pageNum);
}

export default async function CategoryPaginatedPage({
  params,
}: CategoryPaginatedPageProps) {
  const { slug, page } = await params;
  if (!/^\d+$/.test(page)) notFound();
  const pageNum = Number(page);
  if (pageNum === 1) {
    permanentRedirect(`/category/${slug}`);
  }
  return <CategoryPageView slug={slug} page={pageNum} />;
}
