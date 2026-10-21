import { BookLibrary } from "@/components/books/book-library";
import type { Book } from "@/features/books/validation";
import { currentMember } from "@/lib/auth/member";
import { redirect } from "next/navigation";
import { WorkspacePage } from "@/components/workspace/page";
import { departments } from "@/features/departments/data";

export const metadata = { title: "サークルの蔵書" };
export const dynamic = "force-dynamic";

export default function BooksPage({ searchParams }: { searchParams: Promise<{ q?: string; department?: string }> }) {
  return <WorkspacePage path="/app/books">{() => <BooksContent searchParams={searchParams} />}</WorkspacePage>;
}

async function BooksContent({ searchParams }: { searchParams: Promise<{ q?: string; department?: string }> }) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 100);
  const requestedDepartment = params.department ?? "";
  const department = requestedDepartment === "common" || departments.some(({ id }) => id === requestedDepartment) ? requestedDepartment : "";
  const auth = await currentMember();
  if (!auth.ok) {
    if (auth.status === 503) throw new Error("会員情報を取得できませんでした。");
    redirect(auth.status === 401 ? "/login" : "/login?message=denied");
  }
  let request = auth.client.from("books")
    .select("id,title,author,summary,department_id,created_at,updated_at")
    .order("title", { ascending: true }).order("id", { ascending: true });
  if (query) {
    const escaped = query.replace(/[%_\\]/g, "\\$&");
    request = request.or(`title.ilike.%${escaped}%,author.ilike.%${escaped}%,summary.ilike.%${escaped}%`);
  }
  if (department === "common") request = request.is("department_id", null);
  else if (department) request = request.eq("department_id", department);
  const { data, error } = await request;
  if (error) throw new Error("書籍一覧を取得できませんでした。");
  return <BookLibrary initialBooks={(data ?? []) as Book[]} query={query} department={department} />;
}
