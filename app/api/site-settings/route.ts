import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { getServiceClient } from "@/lib/supabase"

// GET - public, used by the site header/footer
export async function GET() {
  try {
    const supabase = getServiceClient()
    const { data, error } = await supabase.from("site_settings").select("*").eq("id", "main").single()
    if (error) throw error
    return NextResponse.json({ success: true, data }, {
      headers: {
        // Site settings (header/footer) — shorter cache so changes appear within 10 minutes
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
      },
    })
  } catch (error) {
    console.error("Error fetching site_settings:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch settings" }, { status: 500 })
  }
}

// PUT - admin only, upserts site settings
export async function PUT(request: Request) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { site_title, site_description, footer_text, logo_url } = body

    const supabase = getServiceClient()
    const { data, error } = await supabase
      .from("site_settings")
      .upsert({
        id: "main",
        site_name: site_title,
        site_description,
        logo_url,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("Error saving site_settings:", error)
    return NextResponse.json({ success: false, error: "Failed to save settings" }, { status: 500 })
  }
}
