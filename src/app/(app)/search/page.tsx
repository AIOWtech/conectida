import { SearchView } from "./search-view";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const { q = "", type = "all" } = await searchParams;
  return <SearchView key={`${q}|${type}`} q={q.slice(0, 80)} type={type} />;
}
