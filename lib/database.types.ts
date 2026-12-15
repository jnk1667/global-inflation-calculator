export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<Row extends Record<string, unknown>> = {
  Row: Row
  Insert: Partial<Row>
  Update: Partial<Row>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      faqs: Table<{
        id: string
        question: string
        answer: string
        category: string
        order_index: number
        is_active: boolean
        tags: string[] | null
        created_at: string
        updated_at: string
      }>
      seo_content: Table<{
        id: string
        title: string
        content: string
        meta_description: string | null
        keywords: string[] | null
        created_at: string
        updated_at: string
      }>
      site_settings: Table<{
        id: string
        site_name: string
        site_description: string
        footer_text: string | null
        logo_url: string | null
        contact_email: string | null
        social_links: Json | null
        created_at: string
        updated_at: string
      }>
      usage_statistics: Table<{
        id: string
        total_calculations: number
        monthly_calculations: number
        popular_currencies: Json | null
        last_updated: string
      }>
      about_content: Table<{
        id: string
        section: string
        title: string
        content: string
        social_links: Json | null
        created_at: string
        updated_at: string
      }>
      legacy_planner_content: Table<{
        id: string
        title: string
        content: string
        created_at: string
        updated_at: string
      }>
      blog_posts: Table<{
        id: string
        title: string
        slug: string
        content: string
        excerpt: string
        meta_description: string
        keywords: string[]
        author: string
        featured_image_url: string
        category: string
        tags: string[]
        is_published: boolean
        published_at: string | null
        created_at: string
        updated_at: string
        view_count: number
        reading_time_minutes: number
      }>
      student_loan_blog: Table<{
        id: string
        title: string
        content: string
        methodology: string | null
        updated_at: string
      }>
      site_content: Table<{
        id: string
        page: string
        section: string
        content: string
        updated_at: string
      }>
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
