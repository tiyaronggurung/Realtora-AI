export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      active_sessions: {
        Row: {
          created_at: string
          device_info: string | null
          session_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          device_info?: string | null
          session_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_info?: string | null
          session_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_reels_quota_overrides: {
        Row: {
          created_at: string
          created_by: string
          delta: number
          expires_at: string | null
          id: string
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          delta?: number
          expires_at?: string | null
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          delta?: number
          expires_at?: string | null
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_reels_usage: {
        Row: {
          created_at: string
          duration_seconds: number | null
          error: string | null
          export_preset: string | null
          hook_id: string | null
          id: string
          input_image_url: string | null
          last_retry_at: string | null
          lead_page_slug: string | null
          library_media_id: string | null
          luma_generation_id: string | null
          mp4_media_id: string | null
          output_video_url: string | null
          parent_reel_id: string | null
          posted_at: string | null
          preferred_cover_position: string | null
          preset_id: string | null
          prompt: string | null
          publish_kit_media_id: string | null
          quality_issues: string[] | null
          quality_score: number | null
          retry_count: number | null
          status: string
          status_updated_at: string | null
          title: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          error?: string | null
          export_preset?: string | null
          hook_id?: string | null
          id?: string
          input_image_url?: string | null
          last_retry_at?: string | null
          lead_page_slug?: string | null
          library_media_id?: string | null
          luma_generation_id?: string | null
          mp4_media_id?: string | null
          output_video_url?: string | null
          parent_reel_id?: string | null
          posted_at?: string | null
          preferred_cover_position?: string | null
          preset_id?: string | null
          prompt?: string | null
          publish_kit_media_id?: string | null
          quality_issues?: string[] | null
          quality_score?: number | null
          retry_count?: number | null
          status?: string
          status_updated_at?: string | null
          title?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          error?: string | null
          export_preset?: string | null
          hook_id?: string | null
          id?: string
          input_image_url?: string | null
          last_retry_at?: string | null
          lead_page_slug?: string | null
          library_media_id?: string | null
          luma_generation_id?: string | null
          mp4_media_id?: string | null
          output_video_url?: string | null
          parent_reel_id?: string | null
          posted_at?: string | null
          preferred_cover_position?: string | null
          preset_id?: string | null
          prompt?: string | null
          publish_kit_media_id?: string | null
          quality_issues?: string[] | null
          quality_score?: number | null
          retry_count?: number | null
          status?: string
          status_updated_at?: string | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_reels_usage_parent_reel_id_fkey"
            columns: ["parent_reel_id"]
            isOneToOne: false
            referencedRelation: "ai_reels_usage"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          created_at: string
          event_name: string
          event_props: Json | null
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_name: string
          event_props?: Json | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_name?: string
          event_props?: Json | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      app_ratings: {
        Row: {
          created_at: string
          feedback: string | null
          id: string
          rating: number
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback?: string | null
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: string | null
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      area_benchmarks: {
        Row: {
          agent_count: number
          area_type: string
          area_value: string
          avg_engagement: number
          avg_posts_per_week: number
          avg_views: number
          calculated_at: string
          id: string
          period_days: number
          sample_size: number
          top_content_type: string | null
        }
        Insert: {
          agent_count?: number
          area_type: string
          area_value: string
          avg_engagement?: number
          avg_posts_per_week?: number
          avg_views?: number
          calculated_at?: string
          id?: string
          period_days?: number
          sample_size?: number
          top_content_type?: string | null
        }
        Update: {
          agent_count?: number
          area_type?: string
          area_value?: string
          avg_engagement?: number
          avg_posts_per_week?: number
          avg_views?: number
          calculated_at?: string
          id?: string
          period_days?: number
          sample_size?: number
          top_content_type?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          target_role: string | null
          target_user_id: string | null
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_role?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_role?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      banner_config: {
        Row: {
          custom_gradient_from: string
          custom_gradient_to: string
          custom_gradient_via: string
          emoji: string
          enabled: boolean
          gradient_preset: string
          highlight: string
          id: string
          initial_spots: number
          message: string
          min_spots: number
          show_spots: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          custom_gradient_from?: string
          custom_gradient_to?: string
          custom_gradient_via?: string
          emoji?: string
          enabled?: boolean
          gradient_preset?: string
          highlight?: string
          id?: string
          initial_spots?: number
          message?: string
          min_spots?: number
          show_spots?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          custom_gradient_from?: string
          custom_gradient_to?: string
          custom_gradient_via?: string
          emoji?: string
          enabled?: boolean
          gradient_preset?: string
          highlight?: string
          id?: string
          initial_spots?: number
          message?: string
          min_spots?: number
          show_spots?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      beta_requests: {
        Row: {
          feature_name: string
          id: string
          notes: string | null
          requested_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        Insert: {
          feature_name: string
          id?: string
          notes?: string | null
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          feature_name?: string
          id?: string
          notes?: string | null
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      billing_events: {
        Row: {
          amount: number | null
          created_at: string
          currency: string | null
          description: string
          event_type: string
          id: string
          invoice_id: string | null
          metadata: Json | null
          payment_method: string | null
          status: string | null
          tier: string | null
          user_id: string
        }
        Insert: {
          amount?: number | null
          created_at?: string
          currency?: string | null
          description: string
          event_type: string
          id?: string
          invoice_id?: string | null
          metadata?: Json | null
          payment_method?: string | null
          status?: string | null
          tier?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          currency?: string | null
          description?: string
          event_type?: string
          id?: string
          invoice_id?: string | null
          metadata?: Json | null
          payment_method?: string | null
          status?: string | null
          tier?: string | null
          user_id?: string
        }
        Relationships: []
      }
      brain_events: {
        Row: {
          created_at: string | null
          event_type: string
          id: string
          metadata: Json | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      brain_local_context: {
        Row: {
          city: string | null
          topics: Json | null
          updated_at: string | null
          user_id: string
          zip_codes: string[] | null
        }
        Insert: {
          city?: string | null
          topics?: Json | null
          updated_at?: string | null
          user_id: string
          zip_codes?: string[] | null
        }
        Update: {
          city?: string | null
          topics?: Json | null
          updated_at?: string | null
          user_id?: string
          zip_codes?: string[] | null
        }
        Relationships: []
      }
      brain_performance: {
        Row: {
          engagement_score: number | null
          id: string
          metrics: Json | null
          platform: string
          post_id: string | null
          posted_at: string | null
          user_id: string
        }
        Insert: {
          engagement_score?: number | null
          id?: string
          metrics?: Json | null
          platform: string
          post_id?: string | null
          posted_at?: string | null
          user_id: string
        }
        Update: {
          engagement_score?: number | null
          id?: string
          metrics?: Json | null
          platform?: string
          post_id?: string | null
          posted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brain_performance_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "content_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      brain_preferences: {
        Row: {
          count: number | null
          id: string
          key: string
          last_used_at: string | null
          user_id: string
          weight: number | null
        }
        Insert: {
          count?: number | null
          id?: string
          key: string
          last_used_at?: string | null
          user_id: string
          weight?: number | null
        }
        Update: {
          count?: number | null
          id?: string
          key?: string
          last_used_at?: string | null
          user_id?: string
          weight?: number | null
        }
        Relationships: []
      }
      brain_profile: {
        Row: {
          brand_tone: string | null
          caption_format: string | null
          caption_length: string | null
          cta_style: string | null
          emoji_level: number | null
          hashtag_count: number | null
          include_cta: boolean | null
          include_emojis_in_text: boolean | null
          include_hook: boolean | null
          line_breaks: number | null
          platform_style: string | null
          preferred_formats: Json | null
          sentence_length: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          brand_tone?: string | null
          caption_format?: string | null
          caption_length?: string | null
          cta_style?: string | null
          emoji_level?: number | null
          hashtag_count?: number | null
          include_cta?: boolean | null
          include_emojis_in_text?: boolean | null
          include_hook?: boolean | null
          line_breaks?: number | null
          platform_style?: string | null
          preferred_formats?: Json | null
          sentence_length?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          brand_tone?: string | null
          caption_format?: string | null
          caption_length?: string | null
          cta_style?: string | null
          emoji_level?: number | null
          hashtag_count?: number | null
          include_cta?: boolean | null
          include_emojis_in_text?: boolean | null
          include_hook?: boolean | null
          line_breaks?: number | null
          platform_style?: string | null
          preferred_formats?: Json | null
          sentence_length?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      brain_prompt_suggestions: {
        Row: {
          category: string
          created_at: string
          emoji: string
          id: string
          is_active: boolean | null
          is_seasonal: boolean | null
          keywords: string[] | null
          label: string
          prompt: string
          season_months: number[] | null
          sort_order: number | null
          specialties: string[] | null
          trending_score: number | null
        }
        Insert: {
          category: string
          created_at?: string
          emoji: string
          id?: string
          is_active?: boolean | null
          is_seasonal?: boolean | null
          keywords?: string[] | null
          label: string
          prompt: string
          season_months?: number[] | null
          sort_order?: number | null
          specialties?: string[] | null
          trending_score?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          is_active?: boolean | null
          is_seasonal?: boolean | null
          keywords?: string[] | null
          label?: string
          prompt?: string
          season_months?: number[] | null
          sort_order?: number | null
          specialties?: string[] | null
          trending_score?: number | null
        }
        Relationships: []
      }
      canva_connections: {
        Row: {
          access_token: string
          brand_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          refresh_token: string | null
          updated_at: string
          user_display_name: string | null
          user_id: string
        }
        Insert: {
          access_token: string
          brand_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          refresh_token?: string | null
          updated_at?: string
          user_display_name?: string | null
          user_id: string
        }
        Update: {
          access_token?: string
          brand_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          refresh_token?: string | null
          updated_at?: string
          user_display_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
        }
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
        }
        Relationships: []
      }
      content_posts: {
        Row: {
          caption: string | null
          created_at: string
          hashtags: string[] | null
          hook: string | null
          id: string
          impact_score: number | null
          listing_url: string | null
          platforms: string[] | null
          script: string | null
          template_id: string | null
          topic: string | null
          type: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          hashtags?: string[] | null
          hook?: string | null
          id?: string
          impact_score?: number | null
          listing_url?: string | null
          platforms?: string[] | null
          script?: string | null
          template_id?: string | null
          topic?: string | null
          type: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          hashtags?: string[] | null
          hook?: string | null
          id?: string
          impact_score?: number | null
          listing_url?: string | null
          platforms?: string[] | null
          script?: string | null
          template_id?: string | null
          topic?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_posts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "content_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      content_templates: {
        Row: {
          category: string
          color_palette: string[] | null
          created_at: string
          description: string | null
          example_caption: string | null
          example_hashtags: string[] | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_premium: boolean | null
          layout_hints: Json | null
          name: string
          sort_order: number | null
          style_keywords: string[] | null
          subcategory: string | null
          template_type: string
          thumbnail_url: string | null
          updated_at: string
        }
        Insert: {
          category: string
          color_palette?: string[] | null
          created_at?: string
          description?: string | null
          example_caption?: string | null
          example_hashtags?: string[] | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_premium?: boolean | null
          layout_hints?: Json | null
          name: string
          sort_order?: number | null
          style_keywords?: string[] | null
          subcategory?: string | null
          template_type?: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          color_palette?: string[] | null
          created_at?: string
          description?: string | null
          example_caption?: string | null
          example_hashtags?: string[] | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_premium?: boolean | null
          layout_hints?: Json | null
          name?: string
          sort_order?: number | null
          style_keywords?: string[] | null
          subcategory?: string | null
          template_type?: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          ai_video_lite_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_video_lite_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_video_lite_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      listing_ideas: {
        Row: {
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          idea_type: string
          is_used: boolean | null
          listing_id: string | null
          priority: number | null
          suggested_cta: string | null
          suggested_video_type: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          idea_type: string
          is_used?: boolean | null
          listing_id?: string | null
          priority?: number | null
          suggested_cta?: string | null
          suggested_video_type?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          idea_type?: string
          is_used?: boolean | null
          listing_id?: string | null
          priority?: number | null
          suggested_cta?: string | null
          suggested_video_type?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_ideas_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          address: string
          bathrooms: number | null
          bedrooms: number | null
          city: string | null
          created_at: string
          days_on_market: number | null
          id: string
          listing_date: string | null
          listing_status: string
          mls_number: string | null
          open_house_date: string | null
          photos: string[] | null
          price: number | null
          square_feet: number | null
          state: string | null
          updated_at: string
          user_id: string
          zip_code: string | null
        }
        Insert: {
          address: string
          bathrooms?: number | null
          bedrooms?: number | null
          city?: string | null
          created_at?: string
          days_on_market?: number | null
          id?: string
          listing_date?: string | null
          listing_status?: string
          mls_number?: string | null
          open_house_date?: string | null
          photos?: string[] | null
          price?: number | null
          square_feet?: number | null
          state?: string | null
          updated_at?: string
          user_id: string
          zip_code?: string | null
        }
        Update: {
          address?: string
          bathrooms?: number | null
          bedrooms?: number | null
          city?: string | null
          created_at?: string
          days_on_market?: number | null
          id?: string
          listing_date?: string | null
          listing_status?: string
          mls_number?: string | null
          open_house_date?: string | null
          photos?: string[] | null
          price?: number | null
          square_feet?: number | null
          state?: string | null
          updated_at?: string
          user_id?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      media_library: {
        Row: {
          ai_metadata: Json | null
          created_at: string
          description: string | null
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          id: string
          is_headshot: boolean | null
          is_logo: boolean | null
          is_property_media: boolean | null
          is_starter: boolean | null
          mime_type: string
          property_address: string | null
          tags: string[] | null
          thumbnail_path: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_metadata?: Json | null
          created_at?: string
          description?: string | null
          file_name: string
          file_path: string
          file_size: number
          file_type: string
          id?: string
          is_headshot?: boolean | null
          is_logo?: boolean | null
          is_property_media?: boolean | null
          is_starter?: boolean | null
          mime_type: string
          property_address?: string | null
          tags?: string[] | null
          thumbnail_path?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_metadata?: Json | null
          created_at?: string
          description?: string | null
          file_name?: string
          file_path?: string
          file_size?: number
          file_type?: string
          id?: string
          is_headshot?: boolean | null
          is_logo?: boolean | null
          is_property_media?: boolean | null
          is_starter?: boolean | null
          mime_type?: string
          property_address?: string | null
          tags?: string[] | null
          thumbnail_path?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          message: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          message: string
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      power_up_definitions: {
        Row: {
          action_type: string
          config: Json | null
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean | null
          name: string
          sort_order: number | null
          tier: string
        }
        Insert: {
          action_type: string
          config?: Json | null
          created_at?: string
          description: string
          icon: string
          id?: string
          is_active?: boolean | null
          name: string
          sort_order?: number | null
          tier: string
        }
        Update: {
          action_type?: string
          config?: Json | null
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean | null
          name?: string
          sort_order?: number | null
          tier?: string
        }
        Relationships: []
      }
      power_up_favorites: {
        Row: {
          created_at: string
          id: string
          power_up_id: string
          sort_order: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          power_up_id: string
          sort_order?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          power_up_id?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "power_up_favorites_power_up_id_fkey"
            columns: ["power_up_id"]
            isOneToOne: false
            referencedRelation: "power_up_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      power_ups_usage: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          input_data: Json | null
          output_data: Json | null
          power_up_id: string
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          input_data?: Json | null
          output_data?: Json | null
          power_up_id: string
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          input_data?: Json | null
          output_data?: Json | null
          power_up_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "power_ups_usage_power_up_id_fkey"
            columns: ["power_up_id"]
            isOneToOne: false
            referencedRelation: "power_up_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          agent_type: string | null
          avatar_url: string | null
          bio: string | null
          brand_colors: Json | null
          brand_tone: string | null
          content_focus: string[] | null
          created_at: string
          cta_style: string | null
          default_cta: string | null
          display_name: string | null
          emoji_usage: string | null
          hashtag_style: string | null
          headshot_url: string | null
          hook_style: string | null
          id: string
          logo_url: string | null
          primary_city: string | null
          sentence_length: string | null
          service_areas: string[] | null
          social_facebook: string | null
          social_instagram: string | null
          social_tiktok: string | null
          social_youtube: string | null
          specialties: string[] | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          agent_type?: string | null
          avatar_url?: string | null
          bio?: string | null
          brand_colors?: Json | null
          brand_tone?: string | null
          content_focus?: string[] | null
          created_at?: string
          cta_style?: string | null
          default_cta?: string | null
          display_name?: string | null
          emoji_usage?: string | null
          hashtag_style?: string | null
          headshot_url?: string | null
          hook_style?: string | null
          id?: string
          logo_url?: string | null
          primary_city?: string | null
          sentence_length?: string | null
          service_areas?: string[] | null
          social_facebook?: string | null
          social_instagram?: string | null
          social_tiktok?: string | null
          social_youtube?: string | null
          specialties?: string[] | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_type?: string | null
          avatar_url?: string | null
          bio?: string | null
          brand_colors?: Json | null
          brand_tone?: string | null
          content_focus?: string[] | null
          created_at?: string
          cta_style?: string | null
          default_cta?: string | null
          display_name?: string | null
          emoji_usage?: string | null
          hashtag_style?: string | null
          headshot_url?: string | null
          hook_style?: string | null
          id?: string
          logo_url?: string | null
          primary_city?: string | null
          sentence_length?: string | null
          service_areas?: string[] | null
          social_facebook?: string | null
          social_instagram?: string | null
          social_tiktok?: string | null
          social_youtube?: string | null
          specialties?: string[] | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_content: {
        Row: {
          caption: string | null
          content_type: string
          created_at: string
          hashtags: string[] | null
          hook: string | null
          id: string
          impact_score: number | null
          media_source: string | null
          media_url: string | null
          platforms: string[] | null
          script: string | null
          topic: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          content_type?: string
          created_at?: string
          hashtags?: string[] | null
          hook?: string | null
          id?: string
          impact_score?: number | null
          media_source?: string | null
          media_url?: string | null
          platforms?: string[] | null
          script?: string | null
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          caption?: string | null
          content_type?: string
          created_at?: string
          hashtags?: string[] | null
          hook?: string | null
          id?: string
          impact_score?: number | null
          media_source?: string | null
          media_url?: string | null
          platforms?: string[] | null
          script?: string | null
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_suggestions: {
        Row: {
          best_platform: string | null
          category: string | null
          created_at: string
          description: string | null
          hook: string
          id: string
          impact_score: number | null
          user_id: string
        }
        Insert: {
          best_platform?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          hook: string
          id?: string
          impact_score?: number | null
          user_id: string
        }
        Update: {
          best_platform?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          hook?: string
          id?: string
          impact_score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      scheduled_posts: {
        Row: {
          caption: string | null
          content: string
          created_at: string
          hook: string | null
          id: string
          media_url: string | null
          platforms: string[]
          post_results: Json | null
          scheduled_for: string
          script: string | null
          status: string
          template_id: string | null
          topic: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          content: string
          created_at?: string
          hook?: string | null
          id?: string
          media_url?: string | null
          platforms?: string[]
          post_results?: Json | null
          scheduled_for: string
          script?: string | null
          status?: string
          template_id?: string | null
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          caption?: string | null
          content?: string
          created_at?: string
          hook?: string | null
          id?: string
          media_url?: string | null
          platforms?: string[]
          post_results?: Json | null
          scheduled_for?: string
          script?: string | null
          status?: string
          template_id?: string | null
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_posts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "content_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      social_connections: {
        Row: {
          access_token: string
          created_at: string
          expires_at: string | null
          id: string
          page_id: string | null
          page_name: string | null
          platform: string
          refresh_token: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          expires_at?: string | null
          id?: string
          page_id?: string | null
          page_name?: string | null
          platform: string
          refresh_token?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          page_id?: string | null
          page_name?: string | null
          platform?: string
          refresh_token?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      template_favorites: {
        Row: {
          created_at: string
          id: string
          template_category: string
          template_id: number
          template_name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          template_category: string
          template_id: number
          template_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          template_category?: string
          template_id?: number
          template_name?: string
          user_id?: string
        }
        Relationships: []
      }
      trial_reminder_logs: {
        Row: {
          email: string
          id: string
          reminder_type: string
          sent_at: string
          user_id: string
        }
        Insert: {
          email: string
          id?: string
          reminder_type: string
          sent_at?: string
          user_id: string
        }
        Update: {
          email?: string
          id?: string
          reminder_type?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      usage_limits: {
        Row: {
          created_at: string
          daily_mp4_limit: number
          plan: string
        }
        Insert: {
          created_at?: string
          daily_mp4_limit?: number
          plan: string
        }
        Update: {
          created_at?: string
          daily_mp4_limit?: number
          plan?: string
        }
        Relationships: []
      }
      user_market_research: {
        Row: {
          avg_home_price: string | null
          competitor_insight: string | null
          created_at: string
          hot_neighborhoods: string[] | null
          id: string
          location: string | null
          market_snapshot: string | null
          specialties: string[] | null
          top_content_ideas: string[] | null
          unique_angle: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avg_home_price?: string | null
          competitor_insight?: string | null
          created_at?: string
          hot_neighborhoods?: string[] | null
          id?: string
          location?: string | null
          market_snapshot?: string | null
          specialties?: string[] | null
          top_content_ideas?: string[] | null
          unique_angle?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avg_home_price?: string | null
          competitor_insight?: string | null
          created_at?: string
          hot_neighborhoods?: string[] | null
          id?: string
          location?: string | null
          market_snapshot?: string | null
          specialties?: string[] | null
          top_content_ideas?: string[] | null
          unique_angle?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_neighborhoods: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
          zip: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
          zip: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
          zip?: string
        }
        Relationships: []
      }
      user_performance_daily: {
        Row: {
          created_at: string
          date: string
          dms: number
          engagement_count: number
          engagement_rate: number | null
          followers_gained: number
          id: string
          posts_count: number
          top_content_type: string | null
          user_id: string
          views: number
        }
        Insert: {
          created_at?: string
          date: string
          dms?: number
          engagement_count?: number
          engagement_rate?: number | null
          followers_gained?: number
          id?: string
          posts_count?: number
          top_content_type?: string | null
          user_id: string
          views?: number
        }
        Update: {
          created_at?: string
          date?: string
          dms?: number
          engagement_count?: number
          engagement_rate?: number | null
          followers_gained?: number
          id?: string
          posts_count?: number
          top_content_type?: string | null
          user_id?: string
          views?: number
        }
        Relationships: []
      }
      user_performance_weekly: {
        Row: {
          avg_engagement_rate: number | null
          created_at: string
          followers_gained: number
          id: string
          posts_count: number
          top_post_id: string | null
          top_post_views: number | null
          total_dms: number
          total_engagement: number
          total_views: number
          user_id: string
          week_start: string
        }
        Insert: {
          avg_engagement_rate?: number | null
          created_at?: string
          followers_gained?: number
          id?: string
          posts_count?: number
          top_post_id?: string | null
          top_post_views?: number | null
          total_dms?: number
          total_engagement?: number
          total_views?: number
          user_id: string
          week_start: string
        }
        Update: {
          avg_engagement_rate?: number | null
          created_at?: string
          followers_gained?: number
          id?: string
          posts_count?: number
          top_post_id?: string | null
          top_post_views?: number | null
          total_dms?: number
          total_engagement?: number
          total_views?: number
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      user_prompt_preferences: {
        Row: {
          created_at: string
          id: string
          is_favorite: boolean | null
          last_used_at: string | null
          suggestion_id: string | null
          usage_count: number | null
          user_id: string
          weight: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_favorite?: boolean | null
          last_used_at?: string | null
          suggestion_id?: string | null
          usage_count?: number | null
          user_id: string
          weight?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          is_favorite?: boolean | null
          last_used_at?: string | null
          suggestion_id?: string | null
          usage_count?: number | null
          user_id?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_prompt_preferences_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: false
            referencedRelation: "brain_prompt_suggestions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          created_at: string | null
          email_notifications: boolean | null
          notify_engagement_updates: boolean | null
          notify_post_published: boolean | null
          notify_post_scheduled: boolean | null
          notify_tips_and_updates: boolean | null
          notify_weekly_summary: boolean | null
          theme: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          email_notifications?: boolean | null
          notify_engagement_updates?: boolean | null
          notify_post_published?: boolean | null
          notify_post_scheduled?: boolean | null
          notify_tips_and_updates?: boolean | null
          notify_weekly_summary?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          email_notifications?: boolean | null
          notify_engagement_updates?: boolean | null
          notify_post_published?: boolean | null
          notify_post_scheduled?: boolean | null
          notify_tips_and_updates?: boolean | null
          notify_weekly_summary?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          created_at: string
          current_period_ends_at: string | null
          id: string
          scheduled_change_at: string | null
          scheduled_tier: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          tier: Database["public"]["Enums"]["subscription_tier"]
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_period_ends_at?: string | null
          id?: string
          scheduled_change_at?: string | null
          scheduled_tier?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          tier?: Database["public"]["Enums"]["subscription_tier"]
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_ends_at?: string | null
          id?: string
          scheduled_change_at?: string | null
          scheduled_tier?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          tier?: Database["public"]["Enums"]["subscription_tier"]
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_template_preferences: {
        Row: {
          avg_impact_score: number | null
          created_at: string
          id: string
          intent_scores: Json | null
          is_favorite: boolean | null
          last_success_at: string | null
          last_used_at: string | null
          platform_scores: Json | null
          successful_posts: number | null
          template_id: string | null
          total_posts: number | null
          updated_at: string
          usage_count: number | null
          user_id: string
        }
        Insert: {
          avg_impact_score?: number | null
          created_at?: string
          id?: string
          intent_scores?: Json | null
          is_favorite?: boolean | null
          last_success_at?: string | null
          last_used_at?: string | null
          platform_scores?: Json | null
          successful_posts?: number | null
          template_id?: string | null
          total_posts?: number | null
          updated_at?: string
          usage_count?: number | null
          user_id: string
        }
        Update: {
          avg_impact_score?: number | null
          created_at?: string
          id?: string
          intent_scores?: Json | null
          is_favorite?: boolean | null
          last_success_at?: string | null
          last_used_at?: string | null
          platform_scores?: Json | null
          successful_posts?: number | null
          template_id?: string | null
          total_posts?: number | null
          updated_at?: string
          usage_count?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_template_preferences_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "content_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_tip_preferences: {
        Row: {
          cooldown_days: number
          created_at: string
          cta_clicked_count: number
          dismissed_count: number
          id: string
          last_shown_at: string | null
          snoozed_until: string | null
          tip_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cooldown_days?: number
          created_at?: string
          cta_clicked_count?: number
          dismissed_count?: number
          id?: string
          last_shown_at?: string | null
          snoozed_until?: string | null
          tip_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cooldown_days?: number
          created_at?: string
          cta_clicked_count?: number
          dismissed_count?: number
          id?: string
          last_shown_at?: string | null
          snoozed_until?: string | null
          tip_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      video_jobs: {
        Row: {
          created_at: string
          cta_clicks: number | null
          error: string | null
          id: string
          lifecycle_state: string | null
          listing_id: string | null
          metadata: Json | null
          output_url: string | null
          progress: number | null
          reuse_count: number | null
          source_url: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          cta_clicks?: number | null
          error?: string | null
          id?: string
          lifecycle_state?: string | null
          listing_id?: string | null
          metadata?: Json | null
          output_url?: string | null
          progress?: number | null
          reuse_count?: number | null
          source_url: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cta_clicks?: number | null
          error?: string | null
          id?: string
          lifecycle_state?: string | null
          listing_id?: string | null
          metadata?: Json | null
          output_url?: string | null
          progress?: number | null
          reuse_count?: number | null
          source_url?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_jobs_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      video_lead_pages: {
        Row: {
          agent_email: string | null
          agent_name: string | null
          agent_phone: string | null
          agent_title: string | null
          brokerage: string | null
          created_at: string
          cta_text: string | null
          cta_url: string | null
          headshot_url: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          property_address: string | null
          slug: string
          updated_at: string
          user_id: string
          video_job_id: string | null
          views_count: number | null
        }
        Insert: {
          agent_email?: string | null
          agent_name?: string | null
          agent_phone?: string | null
          agent_title?: string | null
          brokerage?: string | null
          created_at?: string
          cta_text?: string | null
          cta_url?: string | null
          headshot_url?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          property_address?: string | null
          slug: string
          updated_at?: string
          user_id: string
          video_job_id?: string | null
          views_count?: number | null
        }
        Update: {
          agent_email?: string | null
          agent_name?: string | null
          agent_phone?: string | null
          agent_title?: string | null
          brokerage?: string | null
          created_at?: string
          cta_text?: string | null
          cta_url?: string | null
          headshot_url?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          property_address?: string | null
          slug?: string
          updated_at?: string
          user_id?: string
          video_job_id?: string | null
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "video_lead_pages_video_job_id_fkey"
            columns: ["video_job_id"]
            isOneToOne: false
            referencedRelation: "video_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      video_lead_submissions: {
        Row: {
          created_at: string
          email: string | null
          id: string
          ip_address: string | null
          lead_page_id: string
          message: string | null
          name: string | null
          phone: string | null
          source: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          ip_address?: string | null
          lead_page_id: string
          message?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          ip_address?: string | null
          lead_page_id?: string
          message?: string | null
          name?: string | null
          phone?: string | null
          source?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_lead_submissions_lead_page_id_fkey"
            columns: ["lead_page_id"]
            isOneToOne: false
            referencedRelation: "video_lead_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      video_lite_defaults: {
        Row: {
          settings: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          settings?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          settings?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aggregate_user_weekly_stats: {
        Args: { _user_id: string; _week_start: string }
        Returns: undefined
      }
      compute_area_benchmark: {
        Args: { _area_type: string; _area_value: string; _period_days?: number }
        Returns: undefined
      }
      get_insight_analytics: {
        Args: { _days?: number }
        Returns: {
          conversion_rate: number
          cta_clicks: number
          ctr: number
          dismiss_rate: number
          dismissals: number
          impressions: number
          posts_after_insight: number
          tip_type: string
        }[]
      }
      get_user_performance_stats: {
        Args: { _period_days?: number; _user_id: string }
        Returns: {
          avg_engagement_rate: number
          avg_posts_per_week: number
          followers_gained: number
          posts_count: number
          total_dms: number
          total_views: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      subscription_status:
        | "free"
        | "trialing"
        | "active"
        | "cancelled"
        | "expired"
      subscription_tier: "free" | "pro" | "agency"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      subscription_status: [
        "free",
        "trialing",
        "active",
        "cancelled",
        "expired",
      ],
      subscription_tier: ["free", "pro", "agency"],
    },
  },
} as const
