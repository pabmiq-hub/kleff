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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      badges: {
        Row: {
          auto_metric: string | null
          auto_param: string | null
          code: string
          color: string
          created_at: string
          description_ca: string
          description_en: string
          description_es: string
          grp: string
          icon: string
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["badge_kind"]
          name_ca: string
          name_en: string
          name_es: string
          sort_order: number
          source: Database["public"]["Enums"]["badge_source"]
          tiers: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_metric?: string | null
          auto_param?: string | null
          code: string
          color?: string
          created_at?: string
          description_ca?: string
          description_en?: string
          description_es?: string
          grp?: string
          icon?: string
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["badge_kind"]
          name_ca: string
          name_en: string
          name_es: string
          sort_order?: number
          source?: Database["public"]["Enums"]["badge_source"]
          tiers?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          auto_metric?: string | null
          auto_param?: string | null
          code?: string
          color?: string
          created_at?: string
          description_ca?: string
          description_en?: string
          description_es?: string
          grp?: string
          icon?: string
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["badge_kind"]
          name_ca?: string
          name_en?: string
          name_es?: string
          sort_order?: number
          source?: Database["public"]["Enums"]["badge_source"]
          tiers?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      bgg_games: {
        Row: {
          bgg_id: number | null
          bgg_rank: number | null
          bgg_rating: number | null
          bgg_rating_users: number | null
          bgg_type: string | null
          bgg_url: string | null
          bgg_weight: number | null
          bgg_weight_users: number | null
          categories: string[] | null
          created_at: string
          description: string | null
          designers: string[] | null
          drawer_letter: Database["public"]["Enums"]["drawer_letter"] | null
          drawer_number: number | null
          duration_minutes: number | null
          families: string[] | null
          id: string
          image_url: string | null
          in_drawer: boolean
          is_active: boolean
          last_synced_at: string | null
          max_players: number | null
          max_playtime: number | null
          max_rental_days: number
          mechanics: string[] | null
          min_age: number | null
          min_players: number | null
          min_playtime: number | null
          notes_admin: string | null
          publishers: string[] | null
          shape: Database["public"]["Enums"]["shelf_shape"] | null
          shelf: Database["public"]["Enums"]["shelf_location"] | null
          shelf_color: Database["public"]["Enums"]["shelf_color"] | null
          slot_number: number | null
          thumbnail_url: string | null
          title: string
          total_copies: number
          updated_at: string
          year_published: number | null
        }
        ComputedFields: never
        Insert: {
          bgg_id?: number | null
          bgg_rank?: number | null
          bgg_rating?: number | null
          bgg_rating_users?: number | null
          bgg_type?: string | null
          bgg_url?: string | null
          bgg_weight?: number | null
          bgg_weight_users?: number | null
          categories?: string[] | null
          created_at?: string
          description?: string | null
          designers?: string[] | null
          drawer_letter?: Database["public"]["Enums"]["drawer_letter"] | null
          drawer_number?: number | null
          duration_minutes?: number | null
          families?: string[] | null
          id?: string
          image_url?: string | null
          in_drawer?: boolean
          is_active?: boolean
          last_synced_at?: string | null
          max_players?: number | null
          max_playtime?: number | null
          max_rental_days?: number
          mechanics?: string[] | null
          min_age?: number | null
          min_players?: number | null
          min_playtime?: number | null
          notes_admin?: string | null
          publishers?: string[] | null
          shape?: Database["public"]["Enums"]["shelf_shape"] | null
          shelf?: Database["public"]["Enums"]["shelf_location"] | null
          shelf_color?: Database["public"]["Enums"]["shelf_color"] | null
          slot_number?: number | null
          thumbnail_url?: string | null
          title: string
          total_copies?: number
          updated_at?: string
          year_published?: number | null
        }
        Update: {
          bgg_id?: number | null
          bgg_rank?: number | null
          bgg_rating?: number | null
          bgg_rating_users?: number | null
          bgg_type?: string | null
          bgg_url?: string | null
          bgg_weight?: number | null
          bgg_weight_users?: number | null
          categories?: string[] | null
          created_at?: string
          description?: string | null
          designers?: string[] | null
          drawer_letter?: Database["public"]["Enums"]["drawer_letter"] | null
          drawer_number?: number | null
          duration_minutes?: number | null
          families?: string[] | null
          id?: string
          image_url?: string | null
          in_drawer?: boolean
          is_active?: boolean
          last_synced_at?: string | null
          max_players?: number | null
          max_playtime?: number | null
          max_rental_days?: number
          mechanics?: string[] | null
          min_age?: number | null
          min_players?: number | null
          min_playtime?: number | null
          notes_admin?: string | null
          publishers?: string[] | null
          shape?: Database["public"]["Enums"]["shelf_shape"] | null
          shelf?: Database["public"]["Enums"]["shelf_location"] | null
          shelf_color?: Database["public"]["Enums"]["shelf_color"] | null
          slot_number?: number | null
          thumbnail_url?: string | null
          title?: string
          total_copies?: number
          updated_at?: string
          year_published?: number | null
        }
        Relationships: []
      }
      bgg_sync_exclusions: {
        Row: {
          bgg_id: number
          created_at: string
          excluded_by: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          bgg_id: number
          created_at?: string
          excluded_by?: string | null
          title?: string | null
        }
        Update: {
          bgg_id?: number
          created_at?: string
          excluded_by?: string | null
          title?: string | null
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_name: string | null
          content_ca: string | null
          content_en: string | null
          content_es: string | null
          cover_image_url: string | null
          created_at: string
          excerpt_ca: string | null
          excerpt_en: string | null
          excerpt_es: string | null
          id: string
          keywords: string[]
          meta_description_ca: string | null
          meta_description_en: string | null
          meta_description_es: string | null
          old_slugs: string[]
          published_at: string
          reading_time_minutes: number | null
          seo_title_ca: string | null
          seo_title_en: string | null
          seo_title_es: string | null
          slug: string
          slug_ca: string | null
          slug_en: string | null
          slug_es: string | null
          status: string
          tags: string[]
          title_ca: string | null
          title_en: string | null
          title_es: string | null
          updated_at: string
          wp_id: number | null
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          content_ca?: string | null
          content_en?: string | null
          content_es?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt_ca?: string | null
          excerpt_en?: string | null
          excerpt_es?: string | null
          id?: string
          keywords?: string[]
          meta_description_ca?: string | null
          meta_description_en?: string | null
          meta_description_es?: string | null
          old_slugs?: string[]
          published_at?: string
          reading_time_minutes?: number | null
          seo_title_ca?: string | null
          seo_title_en?: string | null
          seo_title_es?: string | null
          slug: string
          slug_ca?: string | null
          slug_en?: string | null
          slug_es?: string | null
          status?: string
          tags?: string[]
          title_ca?: string | null
          title_en?: string | null
          title_es?: string | null
          updated_at?: string
          wp_id?: number | null
        }
        Update: {
          author_name?: string | null
          content_ca?: string | null
          content_en?: string | null
          content_es?: string | null
          cover_image_url?: string | null
          created_at?: string
          excerpt_ca?: string | null
          excerpt_en?: string | null
          excerpt_es?: string | null
          id?: string
          keywords?: string[]
          meta_description_ca?: string | null
          meta_description_en?: string | null
          meta_description_es?: string | null
          old_slugs?: string[]
          published_at?: string
          reading_time_minutes?: number | null
          seo_title_ca?: string | null
          seo_title_en?: string | null
          seo_title_es?: string | null
          slug?: string
          slug_ca?: string | null
          slug_en?: string | null
          slug_es?: string | null
          status?: string
          tags?: string[]
          title_ca?: string | null
          title_en?: string | null
          title_es?: string | null
          updated_at?: string
          wp_id?: number | null
        }
        Relationships: []
      }
      content_overrides: {
        Row: {
          element_id: string
          id: string
          locale: string
          page_path: string
          property: string
          status: string
          updated_at: string
          updated_by: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          element_id: string
          id?: string
          locale?: string
          page_path: string
          property: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json | null
        }
        Update: {
          element_id?: string
          id?: string
          locale?: string
          page_path?: string
          property?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      content_page_blocks: {
        Row: {
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          hidden: boolean
          id: string
          locale: string
          page_id: string
          position: number
          type: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          hidden?: boolean
          id?: string
          locale: string
          page_id: string
          position?: number
          type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          hidden?: boolean
          id?: string
          locale?: string
          page_id?: string
          position?: number
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "content_page_blocks_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "content_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      content_pages: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_builtin: boolean
          is_published: boolean
          page_key: string | null
          path: string
          slug_ca: string | null
          slug_en: string | null
          slug_es: string | null
          template: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_builtin?: boolean
          is_published?: boolean
          page_key?: string | null
          path: string
          slug_ca?: string | null
          slug_en?: string | null
          slug_es?: string | null
          template?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_builtin?: boolean
          is_published?: boolean
          page_key?: string | null
          path?: string
          slug_ca?: string | null
          slug_en?: string | null
          slug_es?: string | null
          template?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      content_redirects: {
        Row: {
          created_at: string
          created_by: string | null
          from_path: string
          id: string
          locale: string | null
          page_key: string | null
          to_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          from_path: string
          id?: string
          locale?: string | null
          page_key?: string | null
          to_path: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          from_path?: string
          id?: string
          locale?: string | null
          page_key?: string | null
          to_path?: string
        }
        Relationships: []
      }
      content_section_history: {
        Row: {
          content: NonNullable<Json>
          id: string
          locale: string
          saved_at: string
          saved_by: string | null
          schema_version: number
          section_key: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          id?: string
          locale?: string
          saved_at?: string
          saved_by?: string | null
          schema_version: number
          section_key: string
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          locale?: string
          saved_at?: string
          saved_by?: string | null
          schema_version?: number
          section_key?: string
        }
        Relationships: []
      }
      content_sections: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          locale: string
          schema_version: number
          section_key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          locale?: string
          schema_version?: number
          section_key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          locale?: string
          schema_version?: number
          section_key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      featured_games: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string
          game_id: string
          id: string
          notified_at: string | null
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date: string
          game_id: string
          id?: string
          notified_at?: string | null
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string
          game_id?: string
          id?: string
          notified_at?: string | null
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "featured_games_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bgg_games"
            referencedColumns: ["id"]
          },
        ]
      }
      hitster_answers: {
        Row: {
          answer_text: string
          created_at: string
          game_id: string
          id: string
          is_correct: boolean | null
          is_exact_year: boolean
          marked_cell: number | null
          participant_id: string
          punished_cell: number | null
          punished_participant_id: string | null
          round_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer_text?: string
          created_at?: string
          game_id: string
          id?: string
          is_correct?: boolean | null
          is_exact_year?: boolean
          marked_cell?: number | null
          participant_id: string
          punished_cell?: number | null
          punished_participant_id?: string | null
          round_id: string
          updated_at?: string
        }
        Update: {
          answer_text?: string
          created_at?: string
          game_id?: string
          id?: string
          is_correct?: boolean | null
          is_exact_year?: boolean
          marked_cell?: number | null
          participant_id?: string
          punished_cell?: number | null
          punished_participant_id?: string | null
          round_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hitster_answers_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "hitster_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hitster_answers_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "hitster_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hitster_answers_punished_participant_id_fkey"
            columns: ["punished_participant_id"]
            isOneToOne: false
            referencedRelation: "hitster_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hitster_answers_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "hitster_rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      hitster_collaborators: {
        Row: {
          email: string
          game_id: string
          id: string
          invited_at: string
          token: string
        }
        ComputedFields: never
        Insert: {
          email: string
          game_id: string
          id?: string
          invited_at?: string
          token: string
        }
        Update: {
          email?: string
          game_id?: string
          id?: string
          invited_at?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "hitster_collaborators_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "hitster_games"
            referencedColumns: ["id"]
          },
        ]
      }
      hitster_games: {
        Row: {
          created_at: string
          current_round_id: string | null
          id: string
          play_number: number
          round_offset: number
          side: string
          slug: string
          status: string
          tiebreak_participant_ids: string[]
          timer_seconds: number
          title: string
          updated_at: string
          winner_participant_ids: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_round_id?: string | null
          id?: string
          play_number?: number
          round_offset?: number
          side?: string
          slug: string
          status?: string
          tiebreak_participant_ids?: string[]
          timer_seconds?: number
          title: string
          updated_at?: string
          winner_participant_ids?: string[]
        }
        Update: {
          created_at?: string
          current_round_id?: string | null
          id?: string
          play_number?: number
          round_offset?: number
          side?: string
          slug?: string
          status?: string
          tiebreak_participant_ids?: string[]
          timer_seconds?: number
          title?: string
          updated_at?: string
          winner_participant_ids?: string[]
        }
        Relationships: []
      }
      hitster_participants: {
        Row: {
          access_code: string
          avatar_url: string
          board: NonNullable<Json>
          created_at: string
          game_id: string
          id: string
          language: string
          marks: NonNullable<Json>
          nickname: string
          nickname_key: string
          token: string
        }
        ComputedFields: never
        Insert: {
          access_code: string
          avatar_url: string
          board: NonNullable<Json>
          created_at?: string
          game_id: string
          id?: string
          language?: string
          marks: NonNullable<Json>
          nickname: string
          nickname_key: string
          token: string
        }
        Update: {
          access_code?: string
          avatar_url?: string
          board?: NonNullable<Json>
          created_at?: string
          game_id?: string
          id?: string
          language?: string
          marks?: NonNullable<Json>
          nickname?: string
          nickname_key?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "hitster_participants_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "hitster_games"
            referencedColumns: ["id"]
          },
        ]
      }
      hitster_rounds: {
        Row: {
          category_key: string
          created_at: string
          ends_at: string
          game_id: string
          id: string
          phase: string
          play_number: number
          revealed_at: string | null
          round_number: number
          started_at: string
        }
        ComputedFields: never
        Insert: {
          category_key: string
          created_at?: string
          ends_at: string
          game_id: string
          id?: string
          phase?: string
          play_number?: number
          revealed_at?: string | null
          round_number: number
          started_at?: string
        }
        Update: {
          category_key?: string
          created_at?: string
          ends_at?: string
          game_id?: string
          id?: string
          phase?: string
          play_number?: number
          revealed_at?: string | null
          round_number?: number
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hitster_rounds_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "hitster_games"
            referencedColumns: ["id"]
          },
        ]
      }
      id_document_audit: {
        Row: {
          accessed_at: string
          accessed_by: string
          id: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          accessed_at?: string
          accessed_by: string
          id?: string
          target_user_id: string
        }
        Update: {
          accessed_at?: string
          accessed_by?: string
          id?: string
          target_user_id?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          locale: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by: string
          locale?: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          locale?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: []
      }
      karma_categories: {
        Row: {
          code: string
          created_at: string
          description_ca: string
          description_en: string
          description_es: string
          grp: Database["public"]["Enums"]["karma_category_group"]
          id: string
          is_active: boolean
          limit_count: number | null
          limit_period: Database["public"]["Enums"]["karma_limit_period"]
          member_requestable: boolean
          name_ca: string
          name_en: string
          name_es: string
          points: number
          points_max: number | null
          points_min: number | null
          requires_evidence: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description_ca?: string
          description_en?: string
          description_es?: string
          grp: Database["public"]["Enums"]["karma_category_group"]
          id?: string
          is_active?: boolean
          limit_count?: number | null
          limit_period?: Database["public"]["Enums"]["karma_limit_period"]
          member_requestable?: boolean
          name_ca?: string
          name_en?: string
          name_es: string
          points?: number
          points_max?: number | null
          points_min?: number | null
          requires_evidence?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description_ca?: string
          description_en?: string
          description_es?: string
          grp?: Database["public"]["Enums"]["karma_category_group"]
          id?: string
          is_active?: boolean
          limit_count?: number | null
          limit_period?: Database["public"]["Enums"]["karma_limit_period"]
          member_requestable?: boolean
          name_ca?: string
          name_en?: string
          name_es?: string
          points?: number
          points_max?: number | null
          points_min?: number | null
          requires_evidence?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      karma_entries: {
        Row: {
          category_id: string | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          description: string | null
          event_ref: string | null
          evidence_url: string | null
          game_id: string | null
          id: string
          points: number
          season_id: string | null
          status: Database["public"]["Enums"]["karma_entry_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          description?: string | null
          event_ref?: string | null
          evidence_url?: string | null
          game_id?: string | null
          id?: string
          points?: number
          season_id?: string | null
          status?: Database["public"]["Enums"]["karma_entry_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          description?: string | null
          event_ref?: string | null
          evidence_url?: string | null
          game_id?: string | null
          id?: string
          points?: number
          season_id?: string | null
          status?: Database["public"]["Enums"]["karma_entry_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "karma_entries_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "karma_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "karma_entries_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bgg_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "karma_entries_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "karma_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      karma_perks: {
        Row: {
          consumed_at: string | null
          created_at: string
          expires_at: string | null
          id: string
          kind: Database["public"]["Enums"]["karma_reward_effect"]
          redemption_id: string | null
          user_id: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["karma_reward_effect"]
          redemption_id?: string | null
          user_id: string
          value?: number | null
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["karma_reward_effect"]
          redemption_id?: string | null
          user_id?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "karma_perks_redemption_id_fkey"
            columns: ["redemption_id"]
            isOneToOne: false
            referencedRelation: "karma_redemptions"
            referencedColumns: ["id"]
          },
        ]
      }
      karma_redemptions: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          note: string | null
          points_spent: number
          reward_id: string | null
          season_id: string | null
          status: Database["public"]["Enums"]["karma_redemption_status"]
          target_rental_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          note?: string | null
          points_spent: number
          reward_id?: string | null
          season_id?: string | null
          status?: Database["public"]["Enums"]["karma_redemption_status"]
          target_rental_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          note?: string | null
          points_spent?: number
          reward_id?: string | null
          season_id?: string | null
          status?: Database["public"]["Enums"]["karma_redemption_status"]
          target_rental_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "karma_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "karma_rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "karma_redemptions_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "karma_seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "karma_redemptions_target_rental_id_fkey"
            columns: ["target_rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["id"]
          },
        ]
      }
      karma_referrals: {
        Row: {
          created_at: string
          id: string
          loyalty_awarded: boolean
          note: string | null
          referred_name: string
          referred_user_id: string | null
          referrer_id: string
          signup_awarded: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          loyalty_awarded?: boolean
          note?: string | null
          referred_name: string
          referred_user_id?: string | null
          referrer_id: string
          signup_awarded?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          loyalty_awarded?: boolean
          note?: string | null
          referred_name?: string
          referred_user_id?: string | null
          referrer_id?: string
          signup_awarded?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      karma_rewards: {
        Row: {
          code: string
          cost: number
          created_at: string
          description_ca: string
          description_en: string
          description_es: string
          effect: Database["public"]["Enums"]["karma_reward_effect"]
          effect_value: number | null
          id: string
          is_active: boolean
          name_ca: string
          name_en: string
          name_es: string
          sort_order: number
          stock: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          cost: number
          created_at?: string
          description_ca?: string
          description_en?: string
          description_es?: string
          effect?: Database["public"]["Enums"]["karma_reward_effect"]
          effect_value?: number | null
          id?: string
          is_active?: boolean
          name_ca?: string
          name_en?: string
          name_es: string
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Update: {
          code?: string
          cost?: number
          created_at?: string
          description_ca?: string
          description_en?: string
          description_es?: string
          effect?: Database["public"]["Enums"]["karma_reward_effect"]
          effect_value?: number | null
          id?: string
          is_active?: boolean
          name_ca?: string
          name_en?: string
          name_es?: string
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      karma_seasons: {
        Row: {
          carryover_max: number
          closed_at: string | null
          created_at: string
          ends_on: string
          id: string
          is_active: boolean
          name: string
          starts_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carryover_max?: number
          closed_at?: string | null
          created_at?: string
          ends_on: string
          id?: string
          is_active?: boolean
          name: string
          starts_on: string
          updated_at?: string
        }
        Update: {
          carryover_max?: number
          closed_at?: string | null
          created_at?: string
          ends_on?: string
          id?: string
          is_active?: boolean
          name?: string
          starts_on?: string
          updated_at?: string
        }
        Relationships: []
      }
      karma_settings: {
        Row: {
          carryover_max: number
          enabled: boolean
          id: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          carryover_max?: number
          enabled?: boolean
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          carryover_max?: number
          enabled?: boolean
          id?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      karma_user_cycles: {
        Row: {
          carryover_in: number
          closed_at: string | null
          created_at: string
          cycle_index: number
          ends_at: string
          id: string
          points_at_close: number | null
          starts_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carryover_in?: number
          closed_at?: string | null
          created_at?: string
          cycle_index?: number
          ends_at: string
          id?: string
          points_at_close?: number | null
          starts_at: string
          updated_at?: string
          user_id: string
        }
        Update: {
          carryover_in?: number
          closed_at?: string | null
          created_at?: string
          cycle_index?: number
          ends_at?: string
          id?: string
          points_at_close?: number | null
          starts_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      kon_crush_requests: {
        Row: {
          created_at: string
          event_id: string
          id: string
          requester_id: string
          responded_at: string | null
          scheduled_round: number | null
          status: string
          target_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          requester_id: string
          responded_at?: string | null
          scheduled_round?: number | null
          status?: string
          target_id: string
          token: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          requester_id?: string
          responded_at?: string | null
          scheduled_round?: number | null
          status?: string
          target_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_crush_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_crush_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_crush_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_crush_requests_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_email_logs: {
        Row: {
          created_at: string
          email_type: string
          error_message: string | null
          event_id: string
          id: string
          participant_id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_type: string
          error_message?: string | null
          event_id: string
          id?: string
          participant_id: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email_type?: string
          error_message?: string | null
          event_id?: string
          id?: string
          participant_id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_email_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_email_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_email_logs_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_event_games: {
        Row: {
          duration_minutes: number | null
          event_id: string
          id: string
          image_url: string | null
          library_id: string | null
          max_players: number | null
          min_players: number | null
          montaje_done: boolean
          title: string
          title_key: string
          year_published: number | null
        }
        ComputedFields: never
        Insert: {
          duration_minutes?: number | null
          event_id: string
          id?: string
          image_url?: string | null
          library_id?: string | null
          max_players?: number | null
          min_players?: number | null
          montaje_done?: boolean
          title: string
          title_key: string
          year_published?: number | null
        }
        Update: {
          duration_minutes?: number | null
          event_id?: string
          id?: string
          image_url?: string | null
          library_id?: string | null
          max_players?: number | null
          min_players?: number | null
          montaje_done?: boolean
          title?: string
          title_key?: string
          year_published?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_event_games_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_event_games_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_event_games_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "bgg_games"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_event_series: {
        Row: {
          created_at: string
          id: string
          name: string
          organizer_id: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          organizer_id: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organizer_id?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      kon_event_waitlist: {
        Row: {
          age_range: string | null
          birth_date: string | null
          company_name: string | null
          company_size: string | null
          created_at: string
          dating_preference: string | null
          email: string
          entity_type: string | null
          event_id: string
          first_name: string | null
          game_answers: Json | null
          gender: string | null
          id: string
          is_returning_participant: boolean | null
          last_name: string | null
          marketing_consent: boolean
          name: string
          needs: string[] | null
          phone: string | null
          position: number
          preference: string | null
          preferred_age_range: string | null
          promoted_at: string | null
          sector: string | null
          solutions: string[] | null
          spoken_languages: string[]
          status: string
          wrapped_answers: Json | null
        }
        ComputedFields: never
        Insert: {
          age_range?: string | null
          birth_date?: string | null
          company_name?: string | null
          company_size?: string | null
          created_at?: string
          dating_preference?: string | null
          email: string
          entity_type?: string | null
          event_id: string
          first_name?: string | null
          game_answers?: Json | null
          gender?: string | null
          id?: string
          is_returning_participant?: boolean | null
          last_name?: string | null
          marketing_consent?: boolean
          name: string
          needs?: string[] | null
          phone?: string | null
          position?: number
          preference?: string | null
          preferred_age_range?: string | null
          promoted_at?: string | null
          sector?: string | null
          solutions?: string[] | null
          spoken_languages?: string[]
          status?: string
          wrapped_answers?: Json | null
        }
        Update: {
          age_range?: string | null
          birth_date?: string | null
          company_name?: string | null
          company_size?: string | null
          created_at?: string
          dating_preference?: string | null
          email?: string
          entity_type?: string | null
          event_id?: string
          first_name?: string | null
          game_answers?: Json | null
          gender?: string | null
          id?: string
          is_returning_participant?: boolean | null
          last_name?: string | null
          marketing_consent?: boolean
          name?: string
          needs?: string[] | null
          phone?: string | null
          position?: number
          preference?: string | null
          preferred_age_range?: string | null
          promoted_at?: string | null
          sector?: string | null
          solutions?: string[] | null
          spoken_languages?: string[]
          status?: string
          wrapped_answers?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_event_waitlist_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_event_waitlist_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_events: {
        Row: {
          available_languages: string[]
          avoid_encounters_mode: string
          avoid_previous_encounters: boolean
          checkin_open: boolean | null
          checkin_opens_minutes_before: number | null
          code_send_mode: string
          completed_rounds: number[] | null
          created_at: string
          crush_enabled: boolean
          current_round: number | null
          custom_age_ranges: Json | null
          custom_dating_preferences: Json | null
          custom_genders: Json | null
          custom_preferences: Json | null
          custom_registration_form: Json | null
          custom_tables: Json | null
          date: string
          draft_round: number | null
          email_template: Json | null
          emails_sent_at: string | null
          event_location: string | null
          event_time: string | null
          game_mode: Json | null
          games_catalog: NonNullable<Json>
          games_catalog_enabled: boolean
          games_catalog_note: string | null
          gender_parity: boolean | null
          group_rounds: Json | null
          id: string
          is_test_event: boolean
          language: string
          languages_enabled: boolean
          module: string | null
          montaje_enabled: boolean
          montaje_fail_at: string | null
          montaje_fails: number
          montaje_password: string | null
          montaje_token: string | null
          name: string
          organizer_id: string | null
          organizer_profile_id: string | null
          original_participants_count: number | null
          participants_count: number
          payment_reminder_first_hours: number
          payment_reminder_second_hours: number | null
          payment_reminders_enabled: boolean
          payment_tracking_enabled: boolean
          preliminary_round: Json | null
          primary_target_gender: string | null
          professional_config: Json | null
          public_preliminary_tables_available: boolean
          quota_waitlist_enabled: boolean
          registration_description: string | null
          registration_open: boolean
          registration_requirements_enabled: boolean | null
          registration_subtitle: string | null
          reminder_mode: string
          reminder_scheduled_at: string | null
          repeat_request_enabled: boolean
          rotation_mode: string
          round_duration: number
          round_elapsed_seconds: number | null
          round_paused_at: string | null
          round_started_at: string | null
          rounds: number
          scheduled_email_at: string | null
          secondary_event_name: string | null
          secondary_registration_description: string | null
          secondary_registration_subtitle: string | null
          secondary_slug: string | null
          secondary_target_gender: string | null
          selection_closed_at: string | null
          selection_deadline_hours: number | null
          series_id: string | null
          slot_quotas: Json | null
          slug: string | null
          social_game: Json | null
          status: string
          super_like_enabled: boolean
          table_gender_mode: string
          table_size: number
          tables: Json | null
          tables_generation_mode: string
          test_config: Json | null
          updated_at: string
          waitlist_enabled: boolean
          waitlist_promotion_mode: string
          wrapped_enabled: boolean
          wrapped_questions: Json | null
        }
        ComputedFields: never
        Insert: {
          available_languages?: string[]
          avoid_encounters_mode?: string
          avoid_previous_encounters?: boolean
          checkin_open?: boolean | null
          checkin_opens_minutes_before?: number | null
          code_send_mode?: string
          completed_rounds?: number[] | null
          created_at?: string
          crush_enabled?: boolean
          current_round?: number | null
          custom_age_ranges?: Json | null
          custom_dating_preferences?: Json | null
          custom_genders?: Json | null
          custom_preferences?: Json | null
          custom_registration_form?: Json | null
          custom_tables?: Json | null
          date: string
          draft_round?: number | null
          email_template?: Json | null
          emails_sent_at?: string | null
          event_location?: string | null
          event_time?: string | null
          game_mode?: Json | null
          games_catalog?: NonNullable<Json>
          games_catalog_enabled?: boolean
          games_catalog_note?: string | null
          gender_parity?: boolean | null
          group_rounds?: Json | null
          id?: string
          is_test_event?: boolean
          language?: string
          languages_enabled?: boolean
          module?: string | null
          montaje_enabled?: boolean
          montaje_fail_at?: string | null
          montaje_fails?: number
          montaje_password?: string | null
          montaje_token?: string | null
          name: string
          organizer_id?: string | null
          organizer_profile_id?: string | null
          original_participants_count?: number | null
          participants_count?: number
          payment_reminder_first_hours?: number
          payment_reminder_second_hours?: number | null
          payment_reminders_enabled?: boolean
          payment_tracking_enabled?: boolean
          preliminary_round?: Json | null
          primary_target_gender?: string | null
          professional_config?: Json | null
          public_preliminary_tables_available?: boolean
          quota_waitlist_enabled?: boolean
          registration_description?: string | null
          registration_open?: boolean
          registration_requirements_enabled?: boolean | null
          registration_subtitle?: string | null
          reminder_mode?: string
          reminder_scheduled_at?: string | null
          repeat_request_enabled?: boolean
          rotation_mode?: string
          round_duration?: number
          round_elapsed_seconds?: number | null
          round_paused_at?: string | null
          round_started_at?: string | null
          rounds?: number
          scheduled_email_at?: string | null
          secondary_event_name?: string | null
          secondary_registration_description?: string | null
          secondary_registration_subtitle?: string | null
          secondary_slug?: string | null
          secondary_target_gender?: string | null
          selection_closed_at?: string | null
          selection_deadline_hours?: number | null
          series_id?: string | null
          slot_quotas?: Json | null
          slug?: string | null
          social_game?: Json | null
          status?: string
          super_like_enabled?: boolean
          table_gender_mode?: string
          table_size?: number
          tables?: Json | null
          tables_generation_mode?: string
          test_config?: Json | null
          updated_at?: string
          waitlist_enabled?: boolean
          waitlist_promotion_mode?: string
          wrapped_enabled?: boolean
          wrapped_questions?: Json | null
        }
        Update: {
          available_languages?: string[]
          avoid_encounters_mode?: string
          avoid_previous_encounters?: boolean
          checkin_open?: boolean | null
          checkin_opens_minutes_before?: number | null
          code_send_mode?: string
          completed_rounds?: number[] | null
          created_at?: string
          crush_enabled?: boolean
          current_round?: number | null
          custom_age_ranges?: Json | null
          custom_dating_preferences?: Json | null
          custom_genders?: Json | null
          custom_preferences?: Json | null
          custom_registration_form?: Json | null
          custom_tables?: Json | null
          date?: string
          draft_round?: number | null
          email_template?: Json | null
          emails_sent_at?: string | null
          event_location?: string | null
          event_time?: string | null
          game_mode?: Json | null
          games_catalog?: NonNullable<Json>
          games_catalog_enabled?: boolean
          games_catalog_note?: string | null
          gender_parity?: boolean | null
          group_rounds?: Json | null
          id?: string
          is_test_event?: boolean
          language?: string
          languages_enabled?: boolean
          module?: string | null
          montaje_enabled?: boolean
          montaje_fail_at?: string | null
          montaje_fails?: number
          montaje_password?: string | null
          montaje_token?: string | null
          name?: string
          organizer_id?: string | null
          organizer_profile_id?: string | null
          original_participants_count?: number | null
          participants_count?: number
          payment_reminder_first_hours?: number
          payment_reminder_second_hours?: number | null
          payment_reminders_enabled?: boolean
          payment_tracking_enabled?: boolean
          preliminary_round?: Json | null
          primary_target_gender?: string | null
          professional_config?: Json | null
          public_preliminary_tables_available?: boolean
          quota_waitlist_enabled?: boolean
          registration_description?: string | null
          registration_open?: boolean
          registration_requirements_enabled?: boolean | null
          registration_subtitle?: string | null
          reminder_mode?: string
          reminder_scheduled_at?: string | null
          repeat_request_enabled?: boolean
          rotation_mode?: string
          round_duration?: number
          round_elapsed_seconds?: number | null
          round_paused_at?: string | null
          round_started_at?: string | null
          rounds?: number
          scheduled_email_at?: string | null
          secondary_event_name?: string | null
          secondary_registration_description?: string | null
          secondary_registration_subtitle?: string | null
          secondary_slug?: string | null
          secondary_target_gender?: string | null
          selection_closed_at?: string | null
          selection_deadline_hours?: number | null
          series_id?: string | null
          slot_quotas?: Json | null
          slug?: string | null
          social_game?: Json | null
          status?: string
          super_like_enabled?: boolean
          table_gender_mode?: string
          table_size?: number
          tables?: Json | null
          tables_generation_mode?: string
          test_config?: Json | null
          updated_at?: string
          waitlist_enabled?: boolean
          waitlist_promotion_mode?: string
          wrapped_enabled?: boolean
          wrapped_questions?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_events_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "kon_event_series"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_features: {
        Row: {
          category: string | null
          code: string
          created_at: string | null
          description: string | null
          id: string
          module: string
          name: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          module?: string
          name: string
        }
        Update: {
          category?: string | null
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          module?: string
          name?: string
        }
        Relationships: []
      }
      kon_game_rewards: {
        Row: {
          created_at: string
          event_id: string
          game_code: string
          id: string
          participant_id: string
          reward_type: string
          round: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          game_code?: string
          id?: string
          participant_id: string
          reward_type: string
          round: number
        }
        Update: {
          created_at?: string
          event_id?: string
          game_code?: string
          id?: string
          participant_id?: string
          reward_type?: string
          round?: number
        }
        Relationships: [
          {
            foreignKeyName: "kon_game_rewards_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_rewards_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_rewards_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_game_sessions: {
        Row: {
          created_at: string
          event_id: string
          game_code: string
          id: string
          payload: NonNullable<Json>
          ready_participant_ids: string[]
          round: number
          started_at: string | null
          status: string
          table_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          game_code: string
          id?: string
          payload?: NonNullable<Json>
          ready_participant_ids?: string[]
          round: number
          started_at?: string | null
          status?: string
          table_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          game_code?: string
          id?: string
          payload?: NonNullable<Json>
          ready_participant_ids?: string[]
          round?: number
          started_at?: string | null
          status?: string
          table_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_game_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_game_votes: {
        Row: {
          created_at: string
          event_id: string
          game_code: string
          guessed_participant_id: string
          id: string
          is_correct: boolean
          question_id: string
          round: number
          target_participant_id: string
          voter_participant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          game_code?: string
          guessed_participant_id: string
          id?: string
          is_correct: boolean
          question_id: string
          round: number
          target_participant_id: string
          voter_participant_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          game_code?: string
          guessed_participant_id?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          round?: number
          target_participant_id?: string
          voter_participant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_game_votes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_votes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_votes_guessed_participant_id_fkey"
            columns: ["guessed_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_votes_target_participant_id_fkey"
            columns: ["target_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_game_votes_voter_participant_id_fkey"
            columns: ["voter_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_global_participants: {
        Row: {
          avatar_config: Json | null
          avatar_url: string | null
          birth_date: string | null
          created_at: string
          display_name: string
          email: string | null
          events_attended: number
          events_cancelled: number
          events_no_show: number
          events_registered: number
          first_name: string | null
          gender: string | null
          id: string
          last_attended_on: string | null
          last_name: string | null
          organizer_id: string
          phone: string | null
          source_notes: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_config?: Json | null
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          display_name: string
          email?: string | null
          events_attended?: number
          events_cancelled?: number
          events_no_show?: number
          events_registered?: number
          first_name?: string | null
          gender?: string | null
          id?: string
          last_attended_on?: string | null
          last_name?: string | null
          organizer_id: string
          phone?: string | null
          source_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          avatar_config?: Json | null
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          display_name?: string
          email?: string | null
          events_attended?: number
          events_cancelled?: number
          events_no_show?: number
          events_registered?: number
          first_name?: string | null
          gender?: string | null
          id?: string
          last_attended_on?: string | null
          last_name?: string | null
          organizer_id?: string
          phone?: string | null
          source_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      kon_modules: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          requires_plans: string[] | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          requires_plans?: string[] | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          requires_plans?: string[] | null
        }
        Relationships: []
      }
      kon_organizer_branding: {
        Row: {
          background_color: string | null
          created_at: string | null
          custom_footer_text: string | null
          custom_welcome_text: string | null
          font_family: string | null
          hide_konektum_branding: boolean
          id: string
          is_white_label: boolean
          organizer_id: string
          primary_color: string | null
          secondary_color: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          background_color?: string | null
          created_at?: string | null
          custom_footer_text?: string | null
          custom_welcome_text?: string | null
          font_family?: string | null
          hide_konektum_branding?: boolean
          id?: string
          is_white_label?: boolean
          organizer_id: string
          primary_color?: string | null
          secondary_color?: string | null
          updated_at?: string | null
        }
        Update: {
          background_color?: string | null
          created_at?: string | null
          custom_footer_text?: string | null
          custom_welcome_text?: string | null
          font_family?: string | null
          hide_konektum_branding?: boolean
          id?: string
          is_white_label?: boolean
          organizer_id?: string
          primary_color?: string | null
          secondary_color?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_branding_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_branding_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizer_email_connections: {
        Row: {
          access_token: string | null
          created_at: string
          email_address: string
          id: string
          is_active: boolean
          organizer_id: string
          provider: string
          refresh_token: string
          token_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          created_at?: string
          email_address: string
          id?: string
          is_active?: boolean
          organizer_id: string
          provider?: string
          refresh_token: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          created_at?: string
          email_address?: string
          id?: string
          is_active?: boolean
          organizer_id?: string
          provider?: string
          refresh_token?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_email_connections_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_email_connections_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizer_features: {
        Row: {
          created_at: string | null
          feature_code: string
          id: string
          is_enabled: boolean | null
          organizer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          feature_code: string
          id?: string
          is_enabled?: boolean | null
          organizer_id: string
        }
        Update: {
          created_at?: string | null
          feature_code?: string
          id?: string
          is_enabled?: boolean | null
          organizer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_features_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_features_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizer_resend_config: {
        Row: {
          created_at: string
          id: string
          is_verified: boolean
          organizer_id: string
          resend_api_key: string
          sender_email: string
          sender_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_verified?: boolean
          organizer_id: string
          resend_api_key: string
          sender_email: string
          sender_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_verified?: boolean
          organizer_id?: string
          resend_api_key?: string
          sender_email?: string
          sender_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_resend_config_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_resend_config_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizer_templates: {
        Row: {
          content: NonNullable<Json>
          created_at: string | null
          description: string | null
          id: string
          is_default: boolean | null
          name: string
          organizer_id: string
          subtype: string | null
          type: string
          updated_at: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string | null
          description?: string | null
          id?: string
          is_default?: boolean | null
          name: string
          organizer_id: string
          subtype?: string | null
          type: string
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string | null
          description?: string | null
          id?: string
          is_default?: boolean | null
          name?: string
          organizer_id?: string
          subtype?: string | null
          type?: string
          updated_at?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_templates_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_templates_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizer_verified_domains: {
        Row: {
          created_at: string
          dns_records: Json | null
          domain: string
          id: string
          organizer_id: string
          resend_domain_id: string | null
          sender_email: string | null
          sender_name: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dns_records?: Json | null
          domain: string
          id?: string
          organizer_id: string
          resend_domain_id?: string | null
          sender_email?: string | null
          sender_name?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dns_records?: Json | null
          domain?: string
          id?: string
          organizer_id?: string
          resend_domain_id?: string | null
          sender_email?: string | null
          sender_name?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_verified_domains_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_verified_domains_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizers: {
        Row: {
          active_modules: string[] | null
          company_name: string | null
          contact_email: string
          contact_phone: string | null
          created_at: string | null
          id: string
          logo_url: string | null
          plan_id: string | null
          slug: string | null
          status: string
          stripe_customer_id: string | null
          subscription_ends_at: string | null
          subscription_starts_at: string | null
          trial_ends_at: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_modules?: string[] | null
          company_name?: string | null
          contact_email: string
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          plan_id?: string | null
          slug?: string | null
          status?: string
          stripe_customer_id?: string | null
          subscription_ends_at?: string | null
          subscription_starts_at?: string | null
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          active_modules?: string[] | null
          company_name?: string | null
          contact_email?: string
          contact_phone?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          plan_id?: string | null
          slug?: string | null
          status?: string
          stripe_customer_id?: string | null
          subscription_ends_at?: string | null
          subscription_starts_at?: string | null
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizers_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "kon_subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_participant_avatars: {
        Row: {
          created_at: string
          drawing: string | null
          email: string
          id: string
          layers: NonNullable<Json>
          organizer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drawing?: string | null
          email: string
          id?: string
          layers?: NonNullable<Json>
          organizer_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          drawing?: string | null
          email?: string
          id?: string
          layers?: NonNullable<Json>
          organizer_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      kon_participant_encounters: {
        Row: {
          encountered_at: string
          event_id: string
          global_participant_1_id: string
          global_participant_2_id: string
          id: string
          organizer_id: string
          round_number: number
          table_number: number
        }
        ComputedFields: never
        Insert: {
          encountered_at?: string
          event_id: string
          global_participant_1_id: string
          global_participant_2_id: string
          id?: string
          organizer_id: string
          round_number: number
          table_number: number
        }
        Update: {
          encountered_at?: string
          event_id?: string
          global_participant_1_id?: string
          global_participant_2_id?: string
          id?: string
          organizer_id?: string
          round_number?: number
          table_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "kon_participant_encounters_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_encounters_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_encounters_global_participant_1_id_fkey"
            columns: ["global_participant_1_id"]
            isOneToOne: false
            referencedRelation: "kon_global_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_encounters_global_participant_2_id_fkey"
            columns: ["global_participant_2_id"]
            isOneToOne: false
            referencedRelation: "kon_global_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_participant_exclusions: {
        Row: {
          created_at: string
          event_id: string
          group_id: string | null
          id: string
          participant_1_id: string
          participant_2_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          group_id?: string | null
          id?: string
          participant_1_id: string
          participant_2_id: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string
          group_id?: string | null
          id?: string
          participant_1_id?: string
          participant_2_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_participant_exclusions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_exclusions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_exclusions_participant_1_id_fkey"
            columns: ["participant_1_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_exclusions_participant_2_id_fkey"
            columns: ["participant_2_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_participant_inclusions: {
        Row: {
          created_at: string
          event_id: string
          group_id: string | null
          id: string
          participant_1_id: string
          participant_2_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          group_id?: string | null
          id?: string
          participant_1_id: string
          participant_2_id: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string
          group_id?: string | null
          id?: string
          participant_1_id?: string
          participant_2_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_participant_inclusions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_inclusions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_inclusions_participant_1_id_fkey"
            columns: ["participant_1_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_inclusions_participant_2_id_fkey"
            columns: ["participant_2_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_participant_selections: {
        Row: {
          created_at: string
          event_id: string
          id: string
          is_super_like: boolean
          selected_id: string
          selection_type: string | null
          selector_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          is_super_like?: boolean
          selected_id: string
          selection_type?: string | null
          selector_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          is_super_like?: boolean
          selected_id?: string
          selection_type?: string | null
          selector_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_participant_selections_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_selections_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_selections_selected_id_fkey"
            columns: ["selected_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participant_selections_selector_id_fkey"
            columns: ["selector_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_participants: {
        Row: {
          age: number | null
          age_range: string | null
          birth_date: string | null
          business_interests: string[] | null
          cancelled_at: string | null
          checked_in: boolean | null
          company_name: string | null
          company_size: string | null
          created_at: string
          dating_preference: string | null
          email: string | null
          entity_type: string | null
          event_id: string
          first_name: string | null
          game_answers: Json | null
          gender: string | null
          global_participant_id: string | null
          id: string
          is_anonymous: boolean
          is_fake: boolean
          is_returning_participant: boolean | null
          last_name: string | null
          marketing_consent: boolean
          name: string
          needs: string[] | null
          paid_at: string | null
          payment_last_reminder_at: string | null
          payment_reminder_count: number
          payment_status: string
          phone: string | null
          preference: string | null
          preferred_age_range: string | null
          registration_variant: string
          sector: string | null
          selection_submitted_at: string | null
          solutions: string[] | null
          spoken_languages: string[]
          verification_code: string | null
          verification_email_sent_at: string | null
          wrapped_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          age_range?: string | null
          birth_date?: string | null
          business_interests?: string[] | null
          cancelled_at?: string | null
          checked_in?: boolean | null
          company_name?: string | null
          company_size?: string | null
          created_at?: string
          dating_preference?: string | null
          email?: string | null
          entity_type?: string | null
          event_id: string
          first_name?: string | null
          game_answers?: Json | null
          gender?: string | null
          global_participant_id?: string | null
          id?: string
          is_anonymous?: boolean
          is_fake?: boolean
          is_returning_participant?: boolean | null
          last_name?: string | null
          marketing_consent?: boolean
          name: string
          needs?: string[] | null
          paid_at?: string | null
          payment_last_reminder_at?: string | null
          payment_reminder_count?: number
          payment_status?: string
          phone?: string | null
          preference?: string | null
          preferred_age_range?: string | null
          registration_variant?: string
          sector?: string | null
          selection_submitted_at?: string | null
          solutions?: string[] | null
          spoken_languages?: string[]
          verification_code?: string | null
          verification_email_sent_at?: string | null
          wrapped_profile_id?: string | null
        }
        Update: {
          age?: number | null
          age_range?: string | null
          birth_date?: string | null
          business_interests?: string[] | null
          cancelled_at?: string | null
          checked_in?: boolean | null
          company_name?: string | null
          company_size?: string | null
          created_at?: string
          dating_preference?: string | null
          email?: string | null
          entity_type?: string | null
          event_id?: string
          first_name?: string | null
          game_answers?: Json | null
          gender?: string | null
          global_participant_id?: string | null
          id?: string
          is_anonymous?: boolean
          is_fake?: boolean
          is_returning_participant?: boolean | null
          last_name?: string | null
          marketing_consent?: boolean
          name?: string
          needs?: string[] | null
          paid_at?: string | null
          payment_last_reminder_at?: string | null
          payment_reminder_count?: number
          payment_status?: string
          phone?: string | null
          preference?: string | null
          preferred_age_range?: string | null
          registration_variant?: string
          sector?: string | null
          selection_submitted_at?: string | null
          solutions?: string[] | null
          spoken_languages?: string[]
          verification_code?: string | null
          verification_email_sent_at?: string | null
          wrapped_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participants_global_participant_id_fkey"
            columns: ["global_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_global_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_participants_wrapped_profile_id_fkey"
            columns: ["wrapped_profile_id"]
            isOneToOne: false
            referencedRelation: "kon_wrapped_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_plan_features: {
        Row: {
          feature_code: string
          id: string
          is_limited: boolean | null
          limit_value: number | null
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          feature_code: string
          id?: string
          is_limited?: boolean | null
          limit_value?: number | null
          plan_id: string
        }
        Update: {
          feature_code?: string
          id?: string
          is_limited?: boolean | null
          limit_value?: number | null
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_plan_features_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "kon_subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_profile_recovery_codes: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          email: string
          expires_at: string
          id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          used_at?: string | null
        }
        Relationships: []
      }
      kon_remarketing_campaigns: {
        Row: {
          body: string
          created_at: string | null
          id: string
          organizer_id: string
          recipients_count: number | null
          recipients_filter: Json | null
          sent_at: string | null
          status: string
          subject: string
          target_event_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string | null
          id?: string
          organizer_id: string
          recipients_count?: number | null
          recipients_filter?: Json | null
          sent_at?: string | null
          status?: string
          subject: string
          target_event_id?: string | null
          updated_at?: string | null
        }
        Update: {
          body?: string
          created_at?: string | null
          id?: string
          organizer_id?: string
          recipients_count?: number | null
          recipients_filter?: Json | null
          sent_at?: string | null
          status?: string
          subject?: string
          target_event_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_remarketing_campaigns_target_event_id_fkey"
            columns: ["target_event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_remarketing_campaigns_target_event_id_fkey"
            columns: ["target_event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_remarketing_recipients: {
        Row: {
          campaign_id: string
          created_at: string | null
          email: string
          error_message: string | null
          global_participant_id: string | null
          id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string | null
          email: string
          error_message?: string | null
          global_participant_id?: string | null
          id?: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string | null
          email?: string
          error_message?: string | null
          global_participant_id?: string | null
          id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_remarketing_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "kon_remarketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_remarketing_recipients_global_participant_id_fkey"
            columns: ["global_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_global_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_reminder_claims: {
        Row: {
          attempts: number
          created_at: string
          due_at: string | null
          event_id: string
          participant_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          due_at?: string | null
          event_id: string
          participant_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          due_at?: string | null
          event_id?: string
          participant_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_reminder_claims_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_reminder_claims_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_reminder_claims_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_repeat_requests: {
        Row: {
          accepted_at: string | null
          created_at: string
          event_id: string
          expires_at: string | null
          id: string
          requester_id: string
          scheduled_round: number | null
          status: string
          target_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          event_id: string
          expires_at?: string | null
          id?: string
          requester_id: string
          scheduled_round?: number | null
          status?: string
          target_id: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          event_id?: string
          expires_at?: string | null
          id?: string
          requester_id?: string
          scheduled_round?: number | null
          status?: string
          target_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_repeat_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_repeat_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_repeat_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_repeat_requests_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_subscription_plans: {
        Row: {
          created_at: string | null
          description: string | null
          display_name: string
          id: string
          is_active: boolean | null
          is_default: boolean | null
          max_active_events: number | null
          max_events: number | null
          max_participants_per_event: number | null
          name: string
          price_monthly: number | null
          price_yearly: number | null
          sort_order: number | null
          stripe_price_id_monthly: string | null
          stripe_price_id_yearly: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          display_name: string
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          max_active_events?: number | null
          max_events?: number | null
          max_participants_per_event?: number | null
          name: string
          price_monthly?: number | null
          price_yearly?: number | null
          sort_order?: number | null
          stripe_price_id_monthly?: string | null
          stripe_price_id_yearly?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_name?: string
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          max_active_events?: number | null
          max_events?: number | null
          max_participants_per_event?: number | null
          name?: string
          price_monthly?: number | null
          price_yearly?: number | null
          sort_order?: number | null
          stripe_price_id_monthly?: string | null
          stripe_price_id_yearly?: string | null
        }
        Relationships: []
      }
      kon_template_versions: {
        Row: {
          changed_by: string | null
          content: NonNullable<Json>
          created_at: string | null
          id: string
          template_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          content: NonNullable<Json>
          created_at?: string | null
          id?: string
          template_id: string
          version: number
        }
        Update: {
          changed_by?: string | null
          content?: NonNullable<Json>
          created_at?: string | null
          id?: string
          template_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "kon_template_versions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "kon_organizer_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_wrapped_profiles: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          email: string
          hobbies_ranked: string[]
          id: string
          organizer_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          email: string
          hobbies_ranked?: string[]
          id?: string
          organizer_id: string
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          email?: string
          hobbies_ranked?: string[]
          id?: string
          organizer_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      kon_wrapped_table_requests: {
        Row: {
          compatibility_score: number | null
          created_at: string
          event_id: string
          id: string
          receiver_participant_id: string
          responded_at: string | null
          sender_participant_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          compatibility_score?: number | null
          created_at?: string
          event_id: string
          id?: string
          receiver_participant_id: string
          responded_at?: string | null
          sender_participant_id: string
          status?: string
        }
        Update: {
          compatibility_score?: number | null
          created_at?: string
          event_id?: string
          id?: string
          receiver_participant_id?: string
          responded_at?: string | null
          sender_participant_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "kon_wrapped_table_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_wrapped_table_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "kon_events_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_wrapped_table_requests_receiver_participant_id_fkey"
            columns: ["receiver_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_wrapped_table_requests_sender_participant_id_fkey"
            columns: ["sender_participant_id"]
            isOneToOne: false
            referencedRelation: "kon_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      kv_cache: {
        Row: {
          fetched_at: string
          key: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          key: string
          value: NonNullable<Json>
        }
        Update: {
          fetched_at?: string
          key?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      media_appearances: {
        Row: {
          created_at: string
          date_label: string | null
          description: string | null
          description_ca: string | null
          description_en: string | null
          description_es: string | null
          display_order: number
          id: string
          image_url: string | null
          is_published: boolean
          month: number
          outlet: string
          title: string
          title_ca: string | null
          title_en: string | null
          title_es: string | null
          updated_at: string
          url: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_label?: string | null
          description?: string | null
          description_ca?: string | null
          description_en?: string | null
          description_es?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_published?: boolean
          month: number
          outlet: string
          title: string
          title_ca?: string | null
          title_en?: string | null
          title_es?: string | null
          updated_at?: string
          url: string
          year: number
        }
        Update: {
          created_at?: string
          date_label?: string | null
          description?: string | null
          description_ca?: string | null
          description_en?: string | null
          description_es?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_published?: boolean
          month?: number
          outlet?: string
          title?: string
          title_ca?: string | null
          title_en?: string | null
          title_es?: string | null
          updated_at?: string
          url?: string
          year?: number
        }
        Relationships: []
      }
      media_og_cache: {
        Row: {
          error: string | null
          fetched_at: string
          og_description: string | null
          og_image: string | null
          og_site_name: string | null
          og_title: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          fetched_at?: string
          og_description?: string | null
          og_image?: string | null
          og_site_name?: string | null
          og_title?: string | null
          url: string
        }
        Update: {
          error?: string | null
          fetched_at?: string
          og_description?: string | null
          og_image?: string | null
          og_site_name?: string | null
          og_title?: string | null
          url?: string
        }
        Relationships: []
      }
      member_profiles: {
        Row: {
          attends_alone: string | null
          availability: string[]
          bio: string | null
          created_at: string
          experience_level: string | null
          favorite_games: NonNullable<Json>
          game_types: string[]
          goals: string[]
          is_public: boolean
          languages: string[]
          scheduled_games: string | null
          teaches: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attends_alone?: string | null
          availability?: string[]
          bio?: string | null
          created_at?: string
          experience_level?: string | null
          favorite_games?: NonNullable<Json>
          game_types?: string[]
          goals?: string[]
          is_public?: boolean
          languages?: string[]
          scheduled_games?: string | null
          teaches?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attends_alone?: string | null
          availability?: string[]
          bio?: string | null
          created_at?: string
          experience_level?: string | null
          favorite_games?: NonNullable<Json>
          game_types?: string[]
          goals?: string[]
          is_public?: boolean
          languages?: string[]
          scheduled_games?: string | null
          teaches?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_state: {
        Row: {
          created_at: string
          onboarded_at: string | null
          rental_terms_accepted_at: string | null
          rental_terms_version: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          onboarded_at?: string | null
          rental_terms_accepted_at?: string | null
          rental_terms_version?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          onboarded_at?: string | null
          rental_terms_accepted_at?: string | null
          rental_terms_version?: number | null
          user_id?: string
        }
        Relationships: []
      }
      membership_applications: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          invitation_id: string | null
          locale: string
          notes: string | null
          phone: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          invitation_id?: string | null
          locale?: string
          notes?: string | null
          phone?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          invitation_id?: string | null
          locale?: string
          notes?: string | null
          phone?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_applications_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          read_at: string | null
          title: string
          type: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          type: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      poll_options: {
        Row: {
          created_at: string
          description: string | null
          description_ca: string | null
          description_en: string | null
          game_image_url: string | null
          game_ref: string | null
          game_year: number | null
          id: string
          label: string
          label_ca: string | null
          label_en: string | null
          poll_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          description_ca?: string | null
          description_en?: string | null
          game_image_url?: string | null
          game_ref?: string | null
          game_year?: number | null
          id?: string
          label: string
          label_ca?: string | null
          label_en?: string | null
          poll_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          description_ca?: string | null
          description_en?: string | null
          game_image_url?: string | null
          game_ref?: string | null
          game_year?: number | null
          id?: string
          label?: string
          label_ca?: string | null
          label_en?: string | null
          poll_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_responses: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          id: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          poll_id: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_responses_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_id: string
          poll_id: string
          user_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_id: string
          poll_id: string
          user_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          id?: string
          option_id?: string
          poll_id?: string
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          closes_at: string | null
          created_at: string
          created_by: string | null
          description_ca: string | null
          description_en: string | null
          description_es: string | null
          id: string
          karma_category_id: string | null
          kind: Database["public"]["Enums"]["poll_kind"]
          max_choices: number
          opens_at: string
          questions: NonNullable<Json>
          show_results: boolean
          status: Database["public"]["Enums"]["poll_status"]
          title_ca: string | null
          title_en: string | null
          title_es: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          description_ca?: string | null
          description_en?: string | null
          description_es?: string | null
          id?: string
          karma_category_id?: string | null
          kind?: Database["public"]["Enums"]["poll_kind"]
          max_choices?: number
          opens_at?: string
          questions?: NonNullable<Json>
          show_results?: boolean
          status?: Database["public"]["Enums"]["poll_status"]
          title_ca?: string | null
          title_en?: string | null
          title_es: string
          updated_at?: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          created_by?: string | null
          description_ca?: string | null
          description_en?: string | null
          description_es?: string | null
          id?: string
          karma_category_id?: string | null
          kind?: Database["public"]["Enums"]["poll_kind"]
          max_choices?: number
          opens_at?: string
          questions?: NonNullable<Json>
          show_results?: boolean
          status?: Database["public"]["Enums"]["poll_status"]
          title_ca?: string | null
          title_en?: string | null
          title_es?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "polls_karma_category_id_fkey"
            columns: ["karma_category_id"]
            isOneToOne: false
            referencedRelation: "karma_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          date_of_birth: string
          dues_paid: boolean
          dues_paid_at: string | null
          dues_paid_by: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender_type"]
          id: string
          id_document_encrypted: string
          id_document_nonce: string
          karma_ranking_opt_in: boolean
          ludoya_avatar_url: string | null
          ludoya_display_name: string | null
          ludoya_linked_at: string | null
          ludoya_user_id: string | null
          ludoya_username: string | null
          member_number: number
          preferred_locale: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth: string
          dues_paid?: boolean
          dues_paid_at?: string | null
          dues_paid_by?: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender_type"]
          id: string
          id_document_encrypted: string
          id_document_nonce: string
          karma_ranking_opt_in?: boolean
          ludoya_avatar_url?: string | null
          ludoya_display_name?: string | null
          ludoya_linked_at?: string | null
          ludoya_user_id?: string | null
          ludoya_username?: string | null
          member_number?: number
          preferred_locale?: string
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string
          dues_paid?: boolean
          dues_paid_at?: string | null
          dues_paid_by?: string | null
          full_name?: string
          gender?: Database["public"]["Enums"]["gender_type"]
          id?: string
          id_document_encrypted?: string
          id_document_nonce?: string
          karma_ranking_opt_in?: boolean
          ludoya_avatar_url?: string | null
          ludoya_display_name?: string | null
          ludoya_linked_at?: string | null
          ludoya_user_id?: string | null
          ludoya_username?: string | null
          member_number?: number
          preferred_locale?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      registration_announcements: {
        Row: {
          blocks: NonNullable<Json>
          body_html: string
          created_at: string
          created_by: string | null
          failed_count: number
          form_id: string
          id: string
          recipients_count: number
          sent_at: string | null
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocks?: NonNullable<Json>
          body_html?: string
          created_at?: string
          created_by?: string | null
          failed_count?: number
          form_id: string
          id?: string
          recipients_count?: number
          sent_at?: string | null
          subject: string
          updated_at?: string
        }
        Update: {
          blocks?: NonNullable<Json>
          body_html?: string
          created_at?: string
          created_by?: string | null
          failed_count?: number
          form_id?: string
          id?: string
          recipients_count?: number
          sent_at?: string | null
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "registration_announcements_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "registration_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      registration_files: {
        Row: {
          created_at: string
          file_name: string
          id: string
          mime_type: string | null
          question_id: string | null
          response_id: string
          size_bytes: number | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          mime_type?: string | null
          question_id?: string | null
          response_id: string
          size_bytes?: number | null
          storage_path: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string | null
          question_id?: string | null
          response_id?: string
          size_bytes?: number | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "registration_files_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "registration_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registration_files_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "registration_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      registration_forms: {
        Row: {
          allow_guests: boolean
          closes_at: string | null
          confirmation_email_body: string | null
          confirmation_email_subject: string | null
          confirmation_message: string | null
          cover_image_url: string | null
          cover_position: string
          created_at: string
          description: string | null
          description_html: string | null
          event_date: string | null
          event_location: string | null
          external_iframe_height: number
          external_mode: string | null
          external_url: string | null
          extra_sessions: NonNullable<Json>
          highlights: NonNullable<Json>
          id: string
          is_published: boolean
          kind: string
          legal_info_enabled: boolean
          legal_info_html: string | null
          max_guests_per_response: number
          max_responses: number | null
          notify_emails: string[]
          payment_amount_cents: number | null
          payment_currency: string
          payment_instructions: string | null
          payment_required: boolean
          reminder_at: string | null
          reminder_body: string | null
          reminder_enabled: boolean
          reminder_offsets_hours: number[]
          reminder_sent_at: string | null
          reminder_subject: string | null
          send_confirmation_email: boolean
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_guests?: boolean
          closes_at?: string | null
          confirmation_email_body?: string | null
          confirmation_email_subject?: string | null
          confirmation_message?: string | null
          cover_image_url?: string | null
          cover_position?: string
          created_at?: string
          description?: string | null
          description_html?: string | null
          event_date?: string | null
          event_location?: string | null
          external_iframe_height?: number
          external_mode?: string | null
          external_url?: string | null
          extra_sessions?: NonNullable<Json>
          highlights?: NonNullable<Json>
          id?: string
          is_published?: boolean
          kind?: string
          legal_info_enabled?: boolean
          legal_info_html?: string | null
          max_guests_per_response?: number
          max_responses?: number | null
          notify_emails?: string[]
          payment_amount_cents?: number | null
          payment_currency?: string
          payment_instructions?: string | null
          payment_required?: boolean
          reminder_at?: string | null
          reminder_body?: string | null
          reminder_enabled?: boolean
          reminder_offsets_hours?: number[]
          reminder_sent_at?: string | null
          reminder_subject?: string | null
          send_confirmation_email?: boolean
          slug: string
          title?: string
          updated_at?: string
        }
        Update: {
          allow_guests?: boolean
          closes_at?: string | null
          confirmation_email_body?: string | null
          confirmation_email_subject?: string | null
          confirmation_message?: string | null
          cover_image_url?: string | null
          cover_position?: string
          created_at?: string
          description?: string | null
          description_html?: string | null
          event_date?: string | null
          event_location?: string | null
          external_iframe_height?: number
          external_mode?: string | null
          external_url?: string | null
          extra_sessions?: NonNullable<Json>
          highlights?: NonNullable<Json>
          id?: string
          is_published?: boolean
          kind?: string
          legal_info_enabled?: boolean
          legal_info_html?: string | null
          max_guests_per_response?: number
          max_responses?: number | null
          notify_emails?: string[]
          payment_amount_cents?: number | null
          payment_currency?: string
          payment_instructions?: string | null
          payment_required?: boolean
          reminder_at?: string | null
          reminder_body?: string | null
          reminder_enabled?: boolean
          reminder_offsets_hours?: number[]
          reminder_sent_at?: string | null
          reminder_subject?: string | null
          send_confirmation_email?: boolean
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      registration_questions: {
        Row: {
          created_at: string
          form_id: string
          help: string | null
          hide_after_wednesday: boolean
          id: string
          label: string
          options: NonNullable<Json>
          position: number
          required: boolean
          special: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          form_id: string
          help?: string | null
          hide_after_wednesday?: boolean
          id?: string
          label?: string
          options?: NonNullable<Json>
          position?: number
          required?: boolean
          special?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          form_id?: string
          help?: string | null
          hide_after_wednesday?: boolean
          id?: string
          label?: string
          options?: NonNullable<Json>
          position?: number
          required?: boolean
          special?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "registration_questions_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "registration_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      registration_responses: {
        Row: {
          cancel_token: string
          cancelled_at: string | null
          created_at: string
          data: NonNullable<Json>
          email_contact: string | null
          form_id: string
          guests_count: number
          id: string
          internal_notes: string | null
          ip_address: string | null
          payment_status: string
          reminder_email_ids: NonNullable<Json>
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          cancel_token?: string
          cancelled_at?: string | null
          created_at?: string
          data?: NonNullable<Json>
          email_contact?: string | null
          form_id: string
          guests_count?: number
          id?: string
          internal_notes?: string | null
          ip_address?: string | null
          payment_status?: string
          reminder_email_ids?: NonNullable<Json>
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          cancel_token?: string
          cancelled_at?: string | null
          created_at?: string
          data?: NonNullable<Json>
          email_contact?: string | null
          form_id?: string
          guests_count?: number
          id?: string
          internal_notes?: string | null
          ip_address?: string | null
          payment_status?: string
          reminder_email_ids?: NonNullable<Json>
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registration_responses_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "registration_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_reminders_sent: {
        Row: {
          rental_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          rental_id: string
          sent_at?: string
        }
        Update: {
          rental_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_reminders_sent_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: true
            referencedRelation: "rentals"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          game_id: string
          id: string
          message: string | null
          pickup_date: string | null
          requested_days: number
          return_date: string | null
          status: Database["public"]["Enums"]["rental_request_status"]
          updated_at: string
          user_id: string
          waitlist_position: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          game_id: string
          id?: string
          message?: string | null
          pickup_date?: string | null
          requested_days?: number
          return_date?: string | null
          status?: Database["public"]["Enums"]["rental_request_status"]
          updated_at?: string
          user_id: string
          waitlist_position?: number | null
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          game_id?: string
          id?: string
          message?: string | null
          pickup_date?: string | null
          requested_days?: number
          return_date?: string | null
          status?: Database["public"]["Enums"]["rental_request_status"]
          updated_at?: string
          user_id?: string
          waitlist_position?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rental_requests_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bgg_games"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_settings: {
        Row: {
          block_if_overdue: boolean
          cooldown_weeks: number
          enabled: boolean
          game_night_weekday: number
          id: boolean
          monthly_quota: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          block_if_overdue?: boolean
          cooldown_weeks?: number
          enabled?: boolean
          game_night_weekday?: number
          id?: boolean
          monthly_quota?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          block_if_overdue?: boolean
          cooldown_weeks?: number
          enabled?: boolean
          game_night_weekday?: number
          id?: boolean
          monthly_quota?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      rentals: {
        Row: {
          created_at: string
          created_by: string
          due_at: string
          game_id: string
          id: string
          notes: string | null
          request_id: string | null
          returned_at: string | null
          started_at: string
          status: Database["public"]["Enums"]["rental_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          due_at: string
          game_id: string
          id?: string
          notes?: string | null
          request_id?: string | null
          returned_at?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["rental_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          due_at?: string
          game_id?: string
          id?: string
          notes?: string | null
          request_id?: string | null
          returned_at?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["rental_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rentals_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "bgg_games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "rental_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_closing_sends: {
        Row: {
          attempts: number
          batch_day: string | null
          claimed_at: string | null
          created_at: string
          email_key: string
          event_id: string
          id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          batch_day?: string | null
          claimed_at?: string | null
          created_at?: string
          email_key: string
          event_id: string
          id?: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          batch_day?: string | null
          claimed_at?: string | null
          created_at?: string
          email_key?: string
          event_id?: string
          id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "solidario_closing_sends_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "solidario_events"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_donations: {
        Row: {
          amount: number
          confirmed_at: string | null
          created_at: string
          email: string
          email_key: string
          event_id: string
          id: string
          is_repeat: boolean
          language: string
          nickname: string
          payment_method: string | null
          reminder_sent_at: string | null
          reminders: number
          status: string
          tickets_email_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          confirmed_at?: string | null
          created_at?: string
          email: string
          email_key: string
          event_id: string
          id?: string
          is_repeat?: boolean
          language?: string
          nickname: string
          payment_method?: string | null
          reminder_sent_at?: string | null
          reminders?: number
          status?: string
          tickets_email_sent_at?: string | null
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          created_at?: string
          email?: string
          email_key?: string
          event_id?: string
          id?: string
          is_repeat?: boolean
          language?: string
          nickname?: string
          payment_method?: string | null
          reminder_sent_at?: string | null
          reminders?: number
          status?: string
          tickets_email_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solidario_donations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "solidario_events"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_events: {
        Row: {
          bonus_enabled: boolean
          bonus_every: number
          bonus_tickets: number
          closing_message: string
          closing_started_at: string | null
          cover_url: string | null
          created_at: string
          description: string
          euros_per_ticket: number
          event_date: string | null
          i18n: NonNullable<Json>
          id: string
          legal_info: string
          location: string | null
          more_prizes_coming: boolean
          payment_info: string
          pickup_deadline: string | null
          pickup_paused: boolean
          pickup_send_at: string | null
          prizes_intro: string
          results_published: boolean
          slug: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          bonus_enabled?: boolean
          bonus_every?: number
          bonus_tickets?: number
          closing_message?: string
          closing_started_at?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          euros_per_ticket?: number
          event_date?: string | null
          i18n?: NonNullable<Json>
          id?: string
          legal_info?: string
          location?: string | null
          more_prizes_coming?: boolean
          payment_info?: string
          pickup_deadline?: string | null
          pickup_paused?: boolean
          pickup_send_at?: string | null
          prizes_intro?: string
          results_published?: boolean
          slug: string
          status?: string
          title: string
        }
        Update: {
          bonus_enabled?: boolean
          bonus_every?: number
          bonus_tickets?: number
          closing_message?: string
          closing_started_at?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string
          euros_per_ticket?: number
          event_date?: string | null
          i18n?: NonNullable<Json>
          id?: string
          legal_info?: string
          location?: string | null
          more_prizes_coming?: boolean
          payment_info?: string
          pickup_deadline?: string | null
          pickup_paused?: boolean
          pickup_send_at?: string | null
          prizes_intro?: string
          results_published?: boolean
          slug?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      solidario_pickup_sends: {
        Row: {
          attempts: number
          batch_day: string | null
          claimed_at: string | null
          created_at: string
          email_key: string
          event_id: string
          id: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          batch_day?: string | null
          claimed_at?: string | null
          created_at?: string
          email_key: string
          event_id: string
          id?: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          batch_day?: string | null
          claimed_at?: string | null
          created_at?: string
          email_key?: string
          event_id?: string
          id?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "solidario_pickup_sends_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "solidario_events"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_prize_wins: {
        Row: {
          drawn_at: string
          id: string
          notified_at: string | null
          prize_id: string
          ticket_id: string
          unit: number
        }
        ComputedFields: never
        Insert: {
          drawn_at?: string
          id?: string
          notified_at?: string | null
          prize_id: string
          ticket_id: string
          unit: number
        }
        Update: {
          drawn_at?: string
          id?: string
          notified_at?: string | null
          prize_id?: string
          ticket_id?: string
          unit?: number
        }
        Relationships: [
          {
            foreignKeyName: "solidario_prize_wins_prize_id_fkey"
            columns: ["prize_id"]
            isOneToOne: false
            referencedRelation: "solidario_prizes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solidario_prize_wins_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: true
            referencedRelation: "solidario_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_prizes: {
        Row: {
          created_at: string
          description: string
          donor: string
          drawn_at: string | null
          event_id: string
          i18n: NonNullable<Json>
          id: string
          image_url: string | null
          sort_order: number
          title: string
          units: number
          winner_notified_at: string | null
          winner_ticket_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          donor?: string
          drawn_at?: string | null
          event_id: string
          i18n?: NonNullable<Json>
          id?: string
          image_url?: string | null
          sort_order?: number
          title: string
          units?: number
          winner_notified_at?: string | null
          winner_ticket_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          donor?: string
          drawn_at?: string | null
          event_id?: string
          i18n?: NonNullable<Json>
          id?: string
          image_url?: string | null
          sort_order?: number
          title?: string
          units?: number
          winner_notified_at?: string | null
          winner_ticket_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solidario_prizes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "solidario_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solidario_prizes_winner_ticket_id_fkey"
            columns: ["winner_ticket_id"]
            isOneToOne: true
            referencedRelation: "solidario_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_sponsors: {
        Row: {
          created_at: string
          event_id: string
          id: string
          logo_url: string | null
          name: string
          sort_order: number
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          logo_url?: string | null
          name: string
          sort_order?: number
          website?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          logo_url?: string | null
          name?: string
          sort_order?: number
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solidario_sponsors_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "solidario_events"
            referencedColumns: ["id"]
          },
        ]
      }
      solidario_tickets: {
        Row: {
          created_at: string
          email_key: string
          event_id: string
          id: string
          number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_key: string
          event_id: string
          id?: string
          number: number
        }
        Update: {
          created_at?: string
          email_key?: string
          event_id?: string
          id?: string
          number?: number
        }
        Relationships: [
          {
            foreignKeyName: "solidario_tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "solidario_events"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          active: boolean
          bio_ca: string
          bio_en: string
          bio_es: string
          color_ca: string
          color_en: string
          color_es: string
          created_at: string
          emoji: string
          favorite_game: string
          id: string
          lucky_number: string
          name: string
          photo_url: string | null
          role_ca: string
          role_en: string
          role_es: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bio_ca?: string
          bio_en?: string
          bio_es?: string
          color_ca?: string
          color_en?: string
          color_es?: string
          created_at?: string
          emoji?: string
          favorite_game?: string
          id?: string
          lucky_number?: string
          name: string
          photo_url?: string | null
          role_ca?: string
          role_en?: string
          role_es?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          bio_ca?: string
          bio_en?: string
          bio_es?: string
          color_ca?: string
          color_en?: string
          color_es?: string
          created_at?: string
          emoji?: string
          favorite_game?: string
          id?: string
          lucky_number?: string
          name?: string
          photo_url?: string | null
          role_ca?: string
          role_en?: string
          role_es?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          awarded_by: string | null
          badge_id: string
          created_at: string
          id: string
          note: string | null
          progress: number
          seen_at: string | null
          tier: string | null
          unlocked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_by?: string | null
          badge_id: string
          created_at?: string
          id?: string
          note?: string | null
          progress?: number
          seen_at?: string | null
          tier?: string | null
          unlocked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          awarded_by?: string | null
          badge_id?: string
          created_at?: string
          id?: string
          note?: string | null
          progress?: number
          seen_at?: string | null
          tier?: string | null
          unlocked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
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
        ComputedFields: never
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
      volunteer_applications: {
        Row: {
          admin_notes: string | null
          answers: NonNullable<Json>
          created_at: string
          decided_at: string | null
          email: string
          full_name: string
          id: string
          phone: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          answers?: NonNullable<Json>
          created_at?: string
          decided_at?: string | null
          email: string
          full_name: string
          id?: string
          phone?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          answers?: NonNullable<Json>
          created_at?: string
          decided_at?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      kon_events_public: {
        Row: {
          available_languages: string[] | null
          checkin_open: boolean | null
          checkin_opens_minutes_before: number | null
          crush_enabled: boolean | null
          current_round: number | null
          custom_age_ranges: Json | null
          custom_dating_preferences: Json | null
          custom_genders: Json | null
          custom_preferences: Json | null
          custom_registration_form: Json | null
          date: string | null
          draft_round: number | null
          event_location: string | null
          event_time: string | null
          group_rounds: Json | null
          has_preliminary_tables: boolean | null
          id: string | null
          language: string | null
          languages_enabled: boolean | null
          module: string | null
          name: string | null
          organizer_id: string | null
          organizer_profile_id: string | null
          participants_count: number | null
          payment_tracking_enabled: boolean | null
          primary_target_gender: string | null
          professional_config: Json | null
          quota_waitlist_enabled: boolean | null
          registration_description: string | null
          registration_open: boolean | null
          registration_requirements_enabled: boolean | null
          registration_subtitle: string | null
          repeat_request_enabled: boolean | null
          round_duration: number | null
          round_elapsed_seconds: number | null
          round_paused_at: string | null
          round_started_at: string | null
          rounds: number | null
          scheduled_email_at: string | null
          secondary_registration_description: string | null
          secondary_registration_subtitle: string | null
          secondary_slug: string | null
          secondary_target_gender: string | null
          selection_closed_at: string | null
          selection_deadline_hours: number | null
          slot_quotas: Json | null
          slug: string | null
          social_game: Json | null
          status: string | null
          super_like_enabled: boolean | null
          table_gender_mode: string | null
          table_size: number | null
          waitlist_enabled: boolean | null
          wrapped_enabled: boolean | null
          wrapped_questions: Json | null
        }
        ComputedFields: never
        Insert: {
          available_languages?: string[] | null
          checkin_open?: boolean | null
          checkin_opens_minutes_before?: number | null
          crush_enabled?: boolean | null
          current_round?: number | null
          custom_age_ranges?: Json | null
          custom_dating_preferences?: Json | null
          custom_genders?: Json | null
          custom_preferences?: Json | null
          custom_registration_form?: Json | null
          date?: string | null
          draft_round?: number | null
          event_location?: string | null
          event_time?: string | null
          group_rounds?: Json | null
          has_preliminary_tables?: boolean | null
          id?: string | null
          language?: string | null
          languages_enabled?: boolean | null
          module?: string | null
          name?: string | null
          organizer_id?: string | null
          organizer_profile_id?: string | null
          participants_count?: number | null
          payment_tracking_enabled?: boolean | null
          primary_target_gender?: string | null
          professional_config?: Json | null
          quota_waitlist_enabled?: boolean | null
          registration_description?: string | null
          registration_open?: boolean | null
          registration_requirements_enabled?: boolean | null
          registration_subtitle?: string | null
          repeat_request_enabled?: boolean | null
          round_duration?: number | null
          round_elapsed_seconds?: number | null
          round_paused_at?: string | null
          round_started_at?: string | null
          rounds?: number | null
          scheduled_email_at?: string | null
          secondary_registration_description?: string | null
          secondary_registration_subtitle?: string | null
          secondary_slug?: string | null
          secondary_target_gender?: string | null
          selection_closed_at?: string | null
          selection_deadline_hours?: number | null
          slot_quotas?: Json | null
          slug?: string | null
          social_game?: Json | null
          status?: string | null
          super_like_enabled?: boolean | null
          table_gender_mode?: string | null
          table_size?: number | null
          waitlist_enabled?: boolean | null
          wrapped_enabled?: boolean | null
          wrapped_questions?: Json | null
        }
        Update: {
          available_languages?: string[] | null
          checkin_open?: boolean | null
          checkin_opens_minutes_before?: number | null
          crush_enabled?: boolean | null
          current_round?: number | null
          custom_age_ranges?: Json | null
          custom_dating_preferences?: Json | null
          custom_genders?: Json | null
          custom_preferences?: Json | null
          custom_registration_form?: Json | null
          date?: string | null
          draft_round?: number | null
          event_location?: string | null
          event_time?: string | null
          group_rounds?: Json | null
          has_preliminary_tables?: boolean | null
          id?: string | null
          language?: string | null
          languages_enabled?: boolean | null
          module?: string | null
          name?: string | null
          organizer_id?: string | null
          organizer_profile_id?: string | null
          participants_count?: number | null
          payment_tracking_enabled?: boolean | null
          primary_target_gender?: string | null
          professional_config?: Json | null
          quota_waitlist_enabled?: boolean | null
          registration_description?: string | null
          registration_open?: boolean | null
          registration_requirements_enabled?: boolean | null
          registration_subtitle?: string | null
          repeat_request_enabled?: boolean | null
          round_duration?: number | null
          round_elapsed_seconds?: number | null
          round_paused_at?: string | null
          round_started_at?: string | null
          rounds?: number | null
          scheduled_email_at?: string | null
          secondary_registration_description?: string | null
          secondary_registration_subtitle?: string | null
          secondary_slug?: string | null
          secondary_target_gender?: string | null
          selection_closed_at?: string | null
          selection_deadline_hours?: number | null
          slot_quotas?: Json | null
          slug?: string | null
          social_game?: Json | null
          status?: string | null
          super_like_enabled?: boolean | null
          table_gender_mode?: string | null
          table_size?: number | null
          waitlist_enabled?: boolean | null
          wrapped_enabled?: boolean | null
          wrapped_questions?: Json | null
        }
        Relationships: []
      }
      kon_organizer_branding_public: {
        Row: {
          background_color: string | null
          custom_footer_text: string | null
          custom_welcome_text: string | null
          font_family: string | null
          hide_konektum_branding: boolean | null
          id: string | null
          is_white_label: boolean | null
          organizer_id: string | null
          primary_color: string | null
          secondary_color: string | null
        }
        ComputedFields: never
        Insert: {
          background_color?: string | null
          custom_footer_text?: string | null
          custom_welcome_text?: string | null
          font_family?: string | null
          hide_konektum_branding?: boolean | null
          id?: string | null
          is_white_label?: boolean | null
          organizer_id?: string | null
          primary_color?: string | null
          secondary_color?: string | null
        }
        Update: {
          background_color?: string | null
          custom_footer_text?: string | null
          custom_welcome_text?: string | null
          font_family?: string | null
          hide_konektum_branding?: boolean | null
          id?: string | null
          is_white_label?: boolean | null
          organizer_id?: string | null
          primary_color?: string | null
          secondary_color?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kon_organizer_branding_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kon_organizer_branding_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: true
            referencedRelation: "kon_organizers_public"
            referencedColumns: ["id"]
          },
        ]
      }
      kon_organizers_public: {
        Row: {
          active_modules: string[] | null
          company_name: string | null
          id: string | null
          logo_url: string | null
          slug: string | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active_modules?: never
          company_name?: string | null
          id?: string | null
          logo_url?: string | null
          slug?: string | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          active_modules?: never
          company_name?: string | null
          id?: string | null
          logo_url?: string | null
          slug?: string | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      encrypt_id_document: {
        Args: { _plain: string }
        Returns: {
          ciphertext: string
          nonce: string
        }[]
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_id_document: { Args: { _target_user_id: string }; Returns: string }
      get_series_current_event: {
        Args: { _slug: string }
        Returns: {
          event_id: string
          organizer_slug: string
          series_name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hitster_restart_game: {
        Args: { p_expected_play: number; p_game_id: string }
        Returns: undefined
      }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      karma_active_season: { Args: Record<PropertyKey, never>; Returns: string }
      karma_balance: { Args: { _user_id: string }; Returns: number }
      karma_category_usage: {
        Args: { _category_id: string; _user_id: string }
        Returns: number
      }
      karma_lifetime: { Args: { _user_id: string }; Returns: number }
      kon_close_without_notifying: {
        Args: { _event_id: string }
        Returns: undefined
      }
      kon_create_series_from_event: {
        Args: {
          _event_id: string
          _name: string
          _previous_event_id: string
          _slug: string
        }
        Returns: {
          created_at: string
          id: string
          name: string
          organizer_id: string
          slug: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "kon_event_series"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      kon_game_key: { Args: { _title: string }; Returns: string }
      kon_montaje_fail: { Args: { _event: string }; Returns: number }
      kon_montaje_save: {
        Args: {
          _added: Json
          _event: string
          _key: string
          _marks: Json
          _removed: string[]
        }
        Returns: undefined
      }
      kon_normalize_email: { Args: { _email: string }; Returns: string }
      kon_normalize_phone: { Args: { _phone: string }; Returns: string }
      kon_sync_global_profiles: { Args: { _ids: string[] }; Returns: undefined }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      purge_cron_history: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      send_rental_due_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      solidario_sync_tickets: {
        Args: { _email_key: string; _event: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "super_admin" | "user"
      badge_kind: "tiered" | "unique"
      badge_source: "ludoya" | "karma" | "manual"
      drawer_letter: "a" | "b" | "c" | "d"
      gender_type:
        | "female"
        | "male"
        | "non_binary"
        | "other"
        | "prefer_not_to_say"
      karma_category_group:
        | "ludoteca"
        | "difusion"
        | "referidos"
        | "participacion"
        | "organizacion"
        | "otras"
      karma_entry_status: "pending" | "approved" | "rejected" | "voided"
      karma_limit_period: "none" | "weekly" | "monthly"
      karma_redemption_status:
        | "requested"
        | "approved"
        | "delivered"
        | "rejected"
      karma_reward_effect:
        | "manual"
        | "fee_discount"
        | "raffle_ticket"
        | "extra_rental"
        | "extend_rental"
        | "tournament_discount"
        | "priority_access"
        | "double_vote"
      poll_kind: "survey" | "acquisition"
      poll_status: "draft" | "published" | "closed"
      rental_request_status:
        | "pending"
        | "approved"
        | "rejected"
        | "cancelled"
        | "waitlisted"
      rental_status: "active" | "returned" | "overdue" | "lost"
      shelf_color: "green" | "pink" | "red" | "yellow" | "blue" | "purple"
      shelf_location:
        | "1"
        | "2"
        | "3"
        | "4"
        | "on_demand"
        | "drawer"
        | "A"
        | "B"
        | "C"
        | "D"
        | "restocking"
        | "especiales"
      shelf_shape:
        | "triangle"
        | "heart"
        | "square"
        | "circle"
        | "star"
        | "pentagon"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["super_admin", "user"],
      badge_kind: ["tiered", "unique"],
      badge_source: ["ludoya", "karma", "manual"],
      drawer_letter: ["a", "b", "c", "d"],
      gender_type: [
        "female",
        "male",
        "non_binary",
        "other",
        "prefer_not_to_say",
      ],
      karma_category_group: [
        "ludoteca",
        "difusion",
        "referidos",
        "participacion",
        "organizacion",
        "otras",
      ],
      karma_entry_status: ["pending", "approved", "rejected", "voided"],
      karma_limit_period: ["none", "weekly", "monthly"],
      karma_redemption_status: [
        "requested",
        "approved",
        "delivered",
        "rejected",
      ],
      karma_reward_effect: [
        "manual",
        "fee_discount",
        "raffle_ticket",
        "extra_rental",
        "extend_rental",
        "tournament_discount",
        "priority_access",
        "double_vote",
      ],
      poll_kind: ["survey", "acquisition"],
      poll_status: ["draft", "published", "closed"],
      rental_request_status: [
        "pending",
        "approved",
        "rejected",
        "cancelled",
        "waitlisted",
      ],
      rental_status: ["active", "returned", "overdue", "lost"],
      shelf_color: ["green", "pink", "red", "yellow", "blue", "purple"],
      shelf_location: [
        "1",
        "2",
        "3",
        "4",
        "on_demand",
        "drawer",
        "A",
        "B",
        "C",
        "D",
        "restocking",
        "especiales",
      ],
      shelf_shape: [
        "triangle",
        "heart",
        "square",
        "circle",
        "star",
        "pentagon",
      ],
    },
  },
} as const
