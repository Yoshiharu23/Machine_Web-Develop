import { BookForm } from "@/components/books/book-form";
import { WorkspacePage } from "@/components/workspace/page";

export const metadata = { title: "書籍を追加" };

export default function NewBookPage() {
  return <WorkspacePage path="/app/books/new">{() => <BookForm />}</WorkspacePage>;
}
