import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { getServiceClient } from "@/lib/supabase"

export async function GET() {
  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase.from("seo_content").select("*").order("updated_at", { ascending: false })

    if (error) {
      console.error("Error fetching seo_content:", error)
      return NextResponse.json({ success: false, error: "Failed to fetch content" }, { status: 500 })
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
    console.error("Error in seo_content GET:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { id, title, content, meta_description, keywords } = body

    if (!id || !title || !content) {
      return NextResponse.json({ success: false, error: "ID, title, and content are required" }, { status: 400 })
    }

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from("seo_content")
      .insert({
        id,
        title,
        content,
        meta_description: meta_description || null,
        keywords: keywords || null,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("[v0] Error creating seo_content:", error)
      return NextResponse.json({ success: false, error: "Failed to create content" }, { status: 500 })
    }

    return NextResponse.json({ success: true, data }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error in seo_content POST:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
