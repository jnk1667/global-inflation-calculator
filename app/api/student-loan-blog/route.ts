import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { getServiceClient } from "@/lib/supabase"

export async function GET() {
  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase.from("student_loan_blog").select("*").eq("id", "main").single()

    if (error) throw error

    return NextResponse.json({ success: true, data }, {
      headers: {
        // Blog essay content rarely changes — cache at edge for 24h, stale up to 7 days
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    })
  } catch (error) {
    console.error("Error fetching student loan blog:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch blog content" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { title, content, methodology } = body

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from("student_loan_blog")
      .upsert({
        id: "main",
        title,
        content,
        methodology,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("Error updating student loan blog:", error)
    return NextResponse.json({ success: false, error: "Failed to update blog content" }, { status: 500 })
  }
}
