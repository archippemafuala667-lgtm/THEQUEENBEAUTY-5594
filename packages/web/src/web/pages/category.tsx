import { useMemo, useState } from "react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { CategoryNav } from "../components/category-nav";
import { FilterBar } from "../components/filter-bar";
import { ProductGrid } from "../components/product-grid";
import { ImagePlaceholder } from "../components/image-placeholder";
import { useProducts } from "../queries/products";
import { getCategory } from "../lib/categories";

export function CategoryPage({ slug }: { slug: string }) {
  const category = getCategory(slug)!;
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<"price_asc" | "price_desc" | "newest" | undefined>(undefined);
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);

  const { data: products, isLoading } = useProducts({ category: slug, search: search || undefined, tag: tag || undefined, sort, maxPrice });

  const priceCeiling = useMemo(() => {
    const max = Math.max(30, ...(products ?? []).map((p) => Math.ceil(p.price)));
    return max;
  }, [products]);

  return (
    <Layout>
      <Seo title={category.label} description={`${category.label} — ${category.description} Boutique en ligne The Queen.`} />

      <section
        className="relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, var(--season-primary-light) 0%, var(--season-bg) 70%)` }}
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-10 md:py-14 flex items-center gap-6">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden shrink-0 border border-[var(--season-primary)]/30">
            <ImagePlaceholder category={slug} name={category.label} iconClassName="w-8 h-8" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-4xl" style={{ color: "var(--season-ink)" }}>
              {category.label}
            </h1>
            <p className="text-sm text-[var(--season-ink)]/60 mt-1 max-w-xl">{category.description}</p>
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        <div className="mb-6">
          <CategoryNav />
        </div>

        <FilterBar
          tags={category.tags}
          activeTag={tag}
          onTagChange={setTag}
          search={search}
          onSearchChange={setSearch}
          sort={sort}
          onSortChange={setSort}
          maxPrice={maxPrice}
          onMaxPriceChange={setMaxPrice}
          priceCeiling={priceCeiling}
        />

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-xl bg-white/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <ProductGrid products={products ?? []} />
        )}
      </section>
    </Layout>
  );
}
