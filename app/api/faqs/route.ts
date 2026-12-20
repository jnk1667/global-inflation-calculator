import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/admin-auth"
import { submitFAQUpdate } from "@/lib/indexnow"
import { getServiceClient } from "@/lib/supabase"
import { readPublicDataJson } from "@/lib/read-public-data-json"

async function loadFallbackFaqs(category: string | null) {
  const json = await readPublicDataJson<{
    faqs?: Array<{ id?: string; question: string; answer: string; category?: string; tags?: string[] }>
  }>("faqs.json")

  return (json.faqs ?? []).map((faq, index) => ({
    id: faq.id || String(index + 1),
    question: faq.question,
    answer: faq.answer,
    category: faq.category || category || "general",
    tags: faq.tags || [],
  }))
}

function faqResponse(faqs: unknown) {
  return NextResponse.json(faqs, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")

  try {
    const supabase = getServiceClient()

    let query = supabase.from("faqs").select("*").eq("is_active", true).order("order_index")
    if (category) {
      query = query.eq("category", category)
    }

    const { data: faqs, error } = await query

    if (error) {
      console.error("Error fetching FAQs:", error)
      return faqResponse(await loadFallbackFaqs(category))
    }

    const transformedFaqs = (faqs ?? []).map((faq) => ({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category || "general",
      tags: faq.tags || [],
    }))

    if (transformedFaqs.length === 0) {
      return faqResponse(await loadFallbackFaqs(category))
    }

    return faqResponse(transformedFaqs)
  } catch (error) {
    console.error("Error in FAQs API:", error)
    try {
      return faqResponse(await loadFallbackFaqs(category))
    } catch (fallbackError) {
      console.error("FAQ fallback failed:", fallbackError)
      return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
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
