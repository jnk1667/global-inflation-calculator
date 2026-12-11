import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { submitFAQUpdate } from "@/lib/indexnow"
import { getServiceClient } from "@/lib/supabase"

type FaqContext = { params: Promise<{ id: string }> }

export async function PUT(request: Request, context: FaqContext) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await context.params
    const supabase = getServiceClient()
    const body = await request.json()
    const { question, answer, category } = body

    if (!question || !answer) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("faqs")
      .update({
        question,
        answer,
        category: category || "general",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating FAQ:", error)
      return NextResponse.json({ error: "Failed to update FAQ" }, { status: 500 })
    }

    await submitFAQUpdate()

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("Error in FAQ PUT:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: Request, context: FaqContext) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await context.params
    const supabase = getServiceClient()
    const { error } = await supabase.from("faqs").delete().eq("id", id)

    if (error) {
      console.error("Error deleting FAQ:", error)
      return NextResponse.json({ error: "Failed to delete FAQ" }, { status: 500 })
    }

    await submitFAQUpdate()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in FAQ DELETE:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
