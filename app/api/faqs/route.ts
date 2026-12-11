import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { submitFAQUpdate } from "@/lib/indexnow"
import { getServiceClient } from "@/lib/supabase"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const supabase = getServiceClient()

    let query = supabase.from("faqs").select("*").eq("is_active", true).order("order_index")
    if (category) {
      query = query.eq("category", category)
    }

    const { data: faqs, error } = await query

    if (error) {
      console.error("Error fetching FAQs:", error)
      return NextResponse.json({ error: "Failed to fetch FAQs" }, { status: 500 })
    }

    const transformedFaqs = (faqs ?? []).map((faq) => ({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category || "general",
      tags: faq.tags || [],
    }))

    return NextResponse.json(transformedFaqs, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    })
  } catch (error) {
    console.error("Error in FAQs API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const supabase = getServiceClient()
    const body = await request.json()
    const { question, answer, category = "general" } = body

    if (!question || !answer) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 })
    }

    const faqId = `faq_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`

    const { data: existingFaqs } = await supabase
      .from("faqs")
      .select("order_index")
      .order("order_index", { ascending: false })
      .limit(1)

    const nextOrderIndex = existingFaqs && existingFaqs.length > 0 ? (existingFaqs[0].order_index || 0) + 1 : 1

    const { data, error } = await supabase
      .from("faqs")
      .insert({
        id: faqId,
        question,
        answer,
        category,
        is_active: true,
        order_index: nextOrderIndex,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating FAQ:", error)
      return NextResponse.json({ error: "Failed to create FAQ" }, { status: 500 })
    }

    await submitFAQUpdate()

    return NextResponse.json({ success: true, data }, { status: 201 })
  } catch (error) {
    console.error("Error in FAQ POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
