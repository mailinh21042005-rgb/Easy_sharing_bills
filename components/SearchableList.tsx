"use client";

import { Suspense, useEffect, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import {
  filterList,
  paginateList,
  readListQuery,
  writeListQuery,
  SEARCH_MAX_LENGTH,
  type ListKind,
  type ListQuery,
  type SearchItem,
} from "@/lib/list-search";

interface SearchableListProps<T extends SearchItem> {
  kind: ListKind;
  items: T[];
  isLoading: boolean;
  children: (visibleItems: T[]) => ReactNode;
}

const fieldClass = "w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--primary)]";
const buttonClass = "rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--primary)] disabled:opacity-50";

function navigateList(query: ListQuery, replace = false) {
  const search = writeListQuery(window.location.search, query);
  const nextUrl = window.location.pathname + (search ? "?" + search : "") + window.location.hash;
  if (nextUrl === window.location.pathname + window.location.search + window.location.hash) return;
  // Native history integrates with Next.js useSearchParams without reloading the list.
  if (replace) window.history.replaceState(null, "", nextUrl);
  else window.history.pushState(null, "", nextUrl);
}

function SearchableListContent<T extends SearchItem>({
  kind, items, isLoading, children,
}: SearchableListProps<T>) {
  const searchParams = useSearchParams();
  const query = readListQuery(searchParams, kind);
  const filtered = filterList(items, kind, query);
  const { page, totalPages, items: visibleItems } = paginateList(filtered, query.page);
  const friends = kind === "friends";

  // Clamp out-of-range pages after a deletion or when opening an old URL.
  useEffect(() => {
    if (isLoading || page === query.page) return;
    const current = readListQuery(new URLSearchParams(window.location.search), kind);
    if (current.page === query.page) navigateList({ ...current, page }, true);
  }, [isLoading, kind, page, query.page]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = readListQuery(new URLSearchParams({
      q: String(form.get("q") ?? ""),
      scope: String(form.get("scope") ?? ""),
      sort: String(form.get("sort") ?? ""),
    }), kind);
    navigateList(next);
  }

  return (
    <>
      <form
        key={JSON.stringify(query)}
        role="search"
        aria-label={friends ? "Tìm kiếm bạn bè" : "Tìm kiếm nhóm"}
        onSubmit={handleSubmit}
        className="hud-card mb-6 flex flex-wrap items-end gap-3 rounded-2xl p-4"
      >
        <label className="min-w-0 flex-[2_1_220px] text-sm font-medium text-[var(--text)]">
          Tìm kiếm
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            maxLength={SEARCH_MAX_LENGTH}
            placeholder={friends ? "Họ tên hoặc username..." : "Tên nhóm hoặc thành viên..."}
            className={fieldClass + " mt-1"}
          />
        </label>
        <label className="min-w-0 flex-[1_1_150px] text-sm font-medium text-[var(--text)]">
          Lọc theo
          <select name="scope" defaultValue={query.scope} className={fieldClass + " mt-1"}>
            <option value="all">Tất cả</option>
            <option value="name">{friends ? "Họ tên" : "Tên nhóm"}</option>
            <option value={friends ? "username" : "member"}>{friends ? "Username" : "Thành viên"}</option>
          </select>
        </label>
        <label className="min-w-0 flex-[1_1_145px] text-sm font-medium text-[var(--text)]">
          Sắp xếp
          <select name="sort" defaultValue={query.sort} className={fieldClass + " mt-1"}>
            <option value="recent">Mới nhất</option>
            <option value="az">A – Z</option>
            <option value="za">Z – A</option>
          </select>
        </label>
        <button
          type="submit"
          className="rounded-xl [background:var(--button-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--button-primary-text)] focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
        >
          Tìm kiếm
        </button>
        <button
          type="reset"
          className={buttonClass}
          onClick={() => navigateList({ q: "", scope: "all", sort: "recent", page: 1 })}
        >
          Xóa bộ lọc
        </button>
      </form>
      {!isLoading && (
        <p aria-live="polite" className="mb-4 text-sm text-[var(--text-muted)]">
          {filtered.length} / {items.length} {friends ? "bạn bè" : "nhóm"}
        </p>
      )}
      {!isLoading && items.length > 0 && filtered.length === 0 ? (
        <div className="hud-card rounded-3xl p-10 text-center">
          <h2 className="font-semibold text-[var(--text)]">Không tìm thấy kết quả phù hợp</h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Hãy thử từ khóa hoặc trường tìm kiếm khác.</p>
        </div>
      ) : children(visibleItems)}
      {!isLoading && totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button type="button" className={buttonClass} disabled={page <= 1}
            onClick={() => navigateList({ ...query, page: page - 1 })}>Trang trước</button>
          <span aria-live="polite" className="text-sm text-[var(--text-muted)]">
            Trang {page} / {totalPages}
          </span>
          <button type="button" className={buttonClass} disabled={page >= totalPages}
            onClick={() => navigateList({ ...query, page: page + 1 })}>Trang sau</button>
        </nav>
      )}
    </>
  );
}

export default function SearchableList<T extends SearchItem>(props: SearchableListProps<T>) {
  return (
    <Suspense fallback={<p className="py-20 text-center text-sm text-[var(--text-muted)]">Đang tải danh sách...</p>}>
      <SearchableListContent {...props} />
    </Suspense>
  );
}
