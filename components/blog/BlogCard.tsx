import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog";
import { TranslateStaticRegion } from "@/components/i18n/Trans";

interface BlogCardProps {
  post: BlogPost;
  featured?: boolean;
  priority?: boolean;
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function BlogCard({ post, featured = false, priority = false }: BlogCardProps) {
  if (featured) {
    return (
      <article className="group overflow-hidden rounded-[28px] bg-white shadow-[0_8px_24px_rgba(6,55,59,0.14)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(6,55,59,0.18)]">
        <Link href={`/blog/${post.slug}`} className="block">
          <div className="relative w-full aspect-1420/600 overflow-hidden bg-slate-900">
            <Image
              src={post.mainBanner}
              alt={post.mainBannerAlt}
              width={1420}
              height={600}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : undefined}
              sizes="(max-width: 768px) 100vw, 1420px"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
            <span className="absolute top-4 left-4 rounded-full bg-[#06373b]/90 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#4fdfe8] backdrop-blur-sm">
              Featured &bull; {post.category}
            </span>
          </div>

          <div className="p-6 sm:p-8 lg:p-10">
            <TranslateStaticRegion>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-teal-700 mb-2.5">
                <span>{formatDate(post.publishedAt)}</span>
                <span aria-hidden="true">&bull;</span>
                <span>{post.readingMinutes} min read</span>
                <span aria-hidden="true">&bull;</span>
                <span>By {post.author}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-[#06373b] tracking-tight group-hover:text-[#009cff] transition-colors">
                {post.title}
              </h2>

              <p className="mt-3 text-sm sm:text-base leading-relaxed text-zinc-600 max-w-3xl">
                {post.description}
              </p>

              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#009cff]">
                <span>Read Full Guide</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">&rarr;</span>
              </span>
            </TranslateStaticRegion>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_6px_14px_rgba(6,55,59,0.12)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_24px_rgba(6,55,59,0.18)]">
      <Link href={`/blog/${post.slug}`} className="flex flex-1 flex-col">
        <div className="relative w-full aspect-1420/600 overflow-hidden bg-slate-900">
          <Image
            src={post.mainBanner}
            alt={post.mainBannerAlt}
            width={1420}
            height={600}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 460px"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#06373b] shadow-xs">
            {post.category}
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <TranslateStaticRegion>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-zinc-500 mb-2">
                <span>{formatDate(post.publishedAt)}</span>
                <span aria-hidden="true">&bull;</span>
                <span>{post.readingMinutes} min read</span>
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-[#06373b] leading-snug group-hover:text-[#009cff] transition-colors">
                {post.title}
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 line-clamp-3">
                {post.description}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs font-extrabold">
              <span className="text-teal-700">{post.author}</span>
              <span className="text-[#009cff] inline-flex items-center gap-1">
                <span>Read</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">&rarr;</span>
              </span>
            </div>
          </TranslateStaticRegion>
        </div>
      </Link>
    </article>
  );
}
