import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resolveQuestion } from "@/lib/questions";

export async function POST(request: Request) {
  const formData = await request.formData();
  const id = String(formData.get("id") ?? "");
  const answer = String(formData.get("answer") ?? "");

  try {
    await resolveQuestion(id, answer);
    revalidatePath("/");
    redirect("/?updated=1");
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not update question.";
    redirect(`/?error=${encodeURIComponent(message)}`);
  }
}
