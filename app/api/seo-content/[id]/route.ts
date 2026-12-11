import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { getServiceClient } from "@/lib/supabase"

type SeoContext = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: SeoContext) {
  try {
    const { id } = await context.params
    const supabase = getServiceClient()
    const { data, error } = await supabase.from("seo_content").select("*").eq("id", id).single()

    if (error) {
      console.error("Error fetching seo_content:", error)
      return NextResponse.json({ success: false, error: "Content not found" }, { status: 404 })
    }

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    )
  } catch (error) {
    console.error("[v0] Error in seo_content GET:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: Request, context: SeoContext) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await context.params
    const body = await request.json()
    const { title, content, meta_description, keywords } = body
    const supabase = getServiceClient()

    const { data, error } = await supabase
      .from("seo_content")
      .update({
        title,
        content,
        meta_description,
        keywords,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Error updating seo_content:", error)
      return NextResponse.json({ success: false, error: "Failed to update content" }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error in seo_content PUT:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: Request, context: SeoContext) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await context.params
    const supabase = getServiceClient()
    const { error } = await supabase.from("seo_content").delete().eq("id", id)

    if (error) {
      console.error("[v0] Error deleting seo_content:", error)
      return NextResponse.json({ success: false, error: "Failed to delete content" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Error in seo_content DELETE:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
