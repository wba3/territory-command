# Territory Command Center: Technical Specification
## Enterprise Sales Research & Account Intelligence Dashboard

**Version:** 1.0  
**Author:** Bryan Acken + Claude  
**Created:** December 24, 2024  
**Purpose:** Complete technical specification for building a sales research dashboard using Lovable, Supabase, Firecrawl, Perplexity, and Claude Code

---

# Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Architecture Overview](#2-architecture-overview)
3. [Supabase Database Schema](#3-supabase-database-schema)
4. [Page Architecture](#4-page-architecture)
5. [Component Specifications](#5-component-specifications)
6. [Integration Specifications](#6-integration-specifications)
7. [Lovable Implementation Prompts](#7-lovable-implementation-prompts)
8. [Claude Code Iteration Guide](#8-claude-code-iteration-guide)
9. [Data Migration Plan](#9-data-migration-plan)
10. [Claude Skills Integration](#10-claude-skills-integration)

---

# 1. Executive Summary

## 1.1 Problem Statement

Enterprise Account Executives managing complex, research-heavy sales motions face a critical challenge: valuable intelligence exists across disconnected islands—Google Drive documents, LinkedIn research, Clay enrichments, NotebookLM libraries, call transcripts, and custom Claude skills—but there's no unified operating system that shows territory health, account status, and actionable next steps in one place.

## 1.2 Solution Overview

Territory Command Center is a lightweight, personal CRM-style dashboard that serves as the single source of truth for a 40-account enterprise territory. It consolidates:

- **Account Intelligence**: Deep research, news signals, competitive intel
- **Power Base Mapping**: Stakeholder org charts with relationship strength indicators
- **Hypothesis & Strategy**: POV development, entry points, value drivers
- **Activity Tracking**: Call uploads, meeting notes, email threads
- **Forecast Operations**: Weekly updates, MEDDICC scoring, pipeline health

## 1.3 Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | Lovable (React/TypeScript) | No-code AI-powered app builder |
| **Database** | Supabase (PostgreSQL) | Backend-as-a-service with auth, real-time, edge functions |
| **Web Scraping** | Firecrawl | Automated news/job monitoring for accounts |
| **AI Research** | Perplexity | On-demand research with cited sources |
| **File Storage** | Google Drive API | Document sync via Supabase Edge Functions |
| **Code Iteration** | Claude Code | Post-Lovable refinement and skill integration |

## 1.4 Key Design Principles

1. **Supabase Schema First**: Design database before UI to prevent rework
2. **Incremental Prompting**: Build in small, testable chunks (3-5 features per prompt)
3. **Pin Stable Versions**: Commit working features before adding complexity
4. **Visual Validation**: Test across views after every major edit
5. **Authentication Early**: Enable Supabase Auth from the start

---

# 2. Architecture Overview

## 2.1 System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    TERRITORY COMMAND CENTER                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Portfolio   │  │   Account    │  │   Power      │          │
│  │  Dashboard   │  │   Detail     │  │   Base       │          │
│  │   View       │  │   View       │  │   Builder    │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                  │                  │                  │
│         └──────────────────┼──────────────────┘                  │
│                            │                                     │
│  ┌─────────────────────────┴─────────────────────────┐          │
│  │              SUPABASE BACKEND                      │          │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ │          │
│  │  │Accounts │ │Contacts │ │Research │ │Activity │ │          │
│  │  │  Table  │ │  Table  │ │  Table  │ │  Table  │ │          │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ │          │
│  │                                                   │          │
│  │  ┌─────────────────────────────────────────────┐ │          │
│  │  │           EDGE FUNCTIONS                     │ │          │
│  │  │  • Google Drive Sync                         │ │          │
│  │  │  • Firecrawl Scheduler                       │ │          │
│  │  │  • Perplexity Research                       │ │          │
│  │  │  • Call Transcript Processing                │ │          │
│  │  └─────────────────────────────────────────────┘ │          │
│  └───────────────────────────────────────────────────┘          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
        ▼                     ▼                     ▼
  ┌───────────┐        ┌───────────┐        ┌───────────┐
  │ Firecrawl │        │ Perplexity│        │  Google   │
  │   API     │        │    API    │        │ Drive API │
  └───────────┘        └───────────┘        └───────────┘
```

## 2.2 Data Flow

1. **Initial Load**: Clay CSV → Supabase accounts table
2. **Enrichment Loop**: Firecrawl monitors accounts → Research table updates
3. **User Research**: Perplexity queries → Research entries created
4. **Document Sync**: G Drive folders → Activity/Research attachments
5. **Skill Outputs**: Claude skill execution → Structured data to appropriate tables

---

# 3. Supabase Database Schema

## 3.1 Schema Design Philosophy

> **CRITICAL LOVABLE BEST PRACTICE**: Design your Supabase schema BEFORE building any UI. Frequent schema changes break generated queries and create technical debt. Draft the complete schema, then build UI around it.

## 3.2 Core Tables

### 3.2.1 accounts

```sql
-- Main accounts table storing Clay enrichment data and account status
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Core Identity
  company_name TEXT NOT NULL,
  domain TEXT UNIQUE NOT NULL,
  
  -- Clay Enrichment Fields
  pricing_model TEXT CHECK (pricing_model IN ('usage based', 'seat based', 'hybrid', 'unable to determine')),
  pricing_model_description TEXT,
  locality TEXT,
  description TEXT,
  total_funding_range TEXT,
  company_investors TEXT,
  
  -- Tech Stack (stored as JSONB for flexibility)
  tech_stack JSONB DEFAULT '{}',
  uses_ai BOOLEAN DEFAULT false,
  crm_detected TEXT,
  erp_detected TEXT,
  data_warehouse_detected TEXT,
  payment_billing_detected TEXT,
  
  -- Strategic Intelligence
  top_business_strategies TEXT[],
  gtm_summary TEXT,
  executive_commentary JSONB DEFAULT '{}',
  strategic_research_brief TEXT,
  
  -- Account Status & Scoring
  engagement_stage TEXT DEFAULT 'prospect' CHECK (engagement_stage IN (
    'prospect', 'target', 'engaged', 'discovery', 'evaluation', 'negotiation', 'closed_won', 'closed_lost', 'customer'
  )),
  pipeline_value DECIMAL(12,2) DEFAULT 0,
  health_score INTEGER CHECK (health_score >= 0 AND health_score <= 100),
  priority_tier TEXT CHECK (priority_tier IN ('tier_1', 'tier_2', 'tier_3', 'whitespace')),
  
  -- Hypothesis & Strategy
  hypothesis TEXT,
  value_drivers TEXT[],
  entry_points TEXT[],
  risk_factors TEXT[],
  competitive_threats TEXT[],
  
  -- MEDDICC Scoring (stored as JSONB for flexibility)
  meddicc_scores JSONB DEFAULT '{
    "metrics": null,
    "economic_buyer": null,
    "decision_criteria": null,
    "decision_process": null,
    "identify_pain": null,
    "champion": null,
    "competition": null
  }',
  
  -- Opportunity Fields
  opportunity_name TEXT,
  close_date DATE,
  next_step TEXT,
  next_step_date DATE,
  
  -- Metadata
  last_activity_date TIMESTAMPTZ,
  last_research_date TIMESTAMPTZ,
  re_invent_flag TEXT, -- Special flag for AWS re:Invent targets
  
  -- System
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id)
);

-- Index for fast queries
CREATE INDEX idx_accounts_engagement ON accounts(engagement_stage);
CREATE INDEX idx_accounts_priority ON accounts(priority_tier);
CREATE INDEX idx_accounts_user ON accounts(user_id);
CREATE INDEX idx_accounts_domain ON accounts(domain);
```

### 3.2.2 contacts

```sql
-- Power base contacts with relationship mapping
CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  
  -- Identity
  first_name TEXT,
  last_name TEXT,
  full_name TEXT GENERATED ALWAYS AS (COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) STORED,
  email TEXT,
  phone TEXT,
  linkedin_url TEXT,
  
  -- Role Information
  title TEXT,
  department TEXT,
  business_unit TEXT,
  seniority_level TEXT CHECK (seniority_level IN ('c_level', 'vp', 'director', 'manager', 'individual_contributor')),
  
  -- MEDDICC Role Classification
  persona_type TEXT CHECK (persona_type IN (
    'economic_buyer', 'champion', 'technical_buyer', 'coach', 'blocker', 'influencer', 'user', 'unknown'
  )),
  
  -- Relationship Status
  relationship_strength INTEGER CHECK (relationship_strength >= 0 AND relationship_strength <= 5),
  -- 0: Unknown, 1: Aware, 2: Engaged, 3: Supporter, 4: Advocate, 5: Champion
  
  last_contact_date TIMESTAMPTZ,
  engagement_notes TEXT,
  
  -- Org Chart Positioning (for visual org chart)
  reports_to UUID REFERENCES contacts(id),
  org_chart_position JSONB DEFAULT '{"x": 0, "y": 0}',
  
  -- Metadata
  source TEXT DEFAULT 'manual', -- manual, linkedin, clay, salesforce
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_contacts_account ON contacts(account_id);
CREATE INDEX idx_contacts_persona ON contacts(persona_type);
CREATE INDEX idx_contacts_linkedin ON contacts(linkedin_url);
```

### 3.2.3 research

```sql
-- Research entries from multiple sources
CREATE TABLE research (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  
  -- Content
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT,
  
  -- Classification
  research_type TEXT NOT NULL CHECK (research_type IN (
    'news', 'job_posting', 'press_release', 'earnings', 'blog_post', 
    'podcast', 'competitive_intel', 'executive_quote', 'custom_research',
    'perplexity_query', 'firecrawl_scrape', 'skill_output'
  )),
  
  -- Source Tracking
  source_url TEXT,
  source_name TEXT,
  source_date DATE,
  
  -- AI Processing
  ai_summary TEXT,
  relevance_score INTEGER CHECK (relevance_score >= 0 AND relevance_score <= 100),
  tags TEXT[],
  
  -- Citation Info (for Perplexity)
  citations JSONB DEFAULT '[]',
  
  -- Skill Integration
  skill_name TEXT, -- e.g., 'enterprise-account-research', 'post-call-execution'
  skill_output JSONB,
  
  -- Status
  is_actionable BOOLEAN DEFAULT false,
  action_taken BOOLEAN DEFAULT false,
  action_notes TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_research_account ON research(account_id);
CREATE INDEX idx_research_type ON research(research_type);
CREATE INDEX idx_research_date ON research(source_date DESC);
```

### 3.2.4 activities

```sql
-- All interactions and activities with accounts
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  
  -- Activity Classification
  activity_type TEXT NOT NULL CHECK (activity_type IN (
    'call', 'meeting', 'email', 'demo', 'pov_session', 'qbr',
    'internal_meeting', 'proposal_sent', 'contract_review', 'note'
  )),
  
  -- Content
  title TEXT NOT NULL,
  description TEXT,
  outcome TEXT,
  
  -- Timing
  activity_date TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER,
  
  -- Participants
  contact_ids UUID[] DEFAULT '{}',
  internal_attendees TEXT[],
  external_attendees TEXT[],
  
  -- Call/Meeting Specific
  transcript_url TEXT,
  transcript_content TEXT,
  recording_url TEXT,
  
  -- Skill Processing
  skill_processed BOOLEAN DEFAULT false,
  meddicc_evidence JSONB, -- Output from post-call-execution skill
  follow_up_email TEXT,
  action_items JSONB DEFAULT '[]',
  risks_identified TEXT[],
  competitive_mentions TEXT[],
  
  -- Files & Attachments
  attachments JSONB DEFAULT '[]', -- {name, url, type}
  gdrive_folder_id TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_activities_account ON activities(account_id);
CREATE INDEX idx_activities_type ON activities(activity_type);
CREATE INDEX idx_activities_date ON activities(activity_date DESC);
```

### 3.2.5 forecast_updates

```sql
-- Weekly forecast update history
CREATE TABLE forecast_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  
  -- Update Content (matches skill output format)
  update_date DATE NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  
  -- Structured Content
  occurred_last_week TEXT NOT NULL,
  next_steps TEXT NOT NULL,
  major_activities_remaining TEXT NOT NULL,
  
  -- Snapshot Data
  pipeline_value_snapshot DECIMAL(12,2),
  engagement_stage_snapshot TEXT,
  health_score_snapshot INTEGER,
  meddicc_snapshot JSONB,
  
  -- Raw Data
  raw_email_data JSONB,
  raw_calendar_data JSONB,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_forecast_account ON forecast_updates(account_id);
CREATE INDEX idx_forecast_date ON forecast_updates(update_date DESC);
```

### 3.2.6 firecrawl_monitors

```sql
-- Firecrawl monitoring configuration
CREATE TABLE firecrawl_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  
  -- Monitor Configuration
  monitor_type TEXT NOT NULL CHECK (monitor_type IN (
    'news', 'careers', 'blog', 'pricing_page', 'press_releases'
  )),
  target_url TEXT NOT NULL,
  crawl_frequency TEXT DEFAULT 'daily' CHECK (crawl_frequency IN ('hourly', 'daily', 'weekly')),
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  last_crawl_at TIMESTAMPTZ,
  last_crawl_status TEXT,
  
  -- Filters
  keyword_filters TEXT[],
  exclude_patterns TEXT[],
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_monitors_account ON firecrawl_monitors(account_id);
CREATE INDEX idx_monitors_active ON firecrawl_monitors(is_active);
```

## 3.3 Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE research ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE forecast_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE firecrawl_monitors ENABLE ROW LEVEL SECURITY;

-- Accounts: User can only see their own accounts
CREATE POLICY "Users can view own accounts" ON accounts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own accounts" ON accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own accounts" ON accounts
  FOR UPDATE USING (auth.uid() = user_id);

-- Similar policies for other tables (referencing account ownership)
CREATE POLICY "Users can view contacts for own accounts" ON contacts
  FOR SELECT USING (
    account_id IN (SELECT id FROM accounts WHERE user_id = auth.uid())
  );

-- Repeat pattern for research, activities, forecast_updates, firecrawl_monitors
```

## 3.4 Database Functions

```sql
-- Function to calculate account health score
CREATE OR REPLACE FUNCTION calculate_health_score(account_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
  score INTEGER := 0;
  recent_activity_count INTEGER;
  contact_count INTEGER;
  champion_exists BOOLEAN;
  eb_exists BOOLEAN;
BEGIN
  -- Activity recency (0-30 points)
  SELECT COUNT(*) INTO recent_activity_count
  FROM activities
  WHERE account_id = account_uuid
    AND activity_date > NOW() - INTERVAL '14 days';
  
  score := score + LEAST(recent_activity_count * 10, 30);
  
  -- Contact coverage (0-25 points)
  SELECT COUNT(*) INTO contact_count
  FROM contacts
  WHERE account_id = account_uuid
    AND relationship_strength >= 2;
  
  score := score + LEAST(contact_count * 5, 25);
  
  -- Champion identified (0-25 points)
  SELECT EXISTS(
    SELECT 1 FROM contacts
    WHERE account_id = account_uuid
      AND persona_type = 'champion'
      AND relationship_strength >= 3
  ) INTO champion_exists;
  
  IF champion_exists THEN
    score := score + 25;
  END IF;
  
  -- Economic Buyer engaged (0-20 points)
  SELECT EXISTS(
    SELECT 1 FROM contacts
    WHERE account_id = account_uuid
      AND persona_type = 'economic_buyer'
      AND relationship_strength >= 2
  ) INTO eb_exists;
  
  IF eb_exists THEN
    score := score + 20;
  END IF;
  
  RETURN score;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update health score on activity changes
CREATE OR REPLACE FUNCTION update_account_health()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE accounts
  SET 
    health_score = calculate_health_score(NEW.account_id),
    last_activity_date = NOW(),
    updated_at = NOW()
  WHERE id = NEW.account_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER activity_health_update
  AFTER INSERT OR UPDATE ON activities
  FOR EACH ROW
  EXECUTE FUNCTION update_account_health();
```

---

# 4. Page Architecture

## 4.1 Application Routes

```
/                       → Redirect to /dashboard
/login                  → Authentication page
/dashboard              → Portfolio overview (40 account cards)
/account/:id            → Account detail view
/account/:id/powerbase  → Power base org chart builder
/account/:id/research   → Research hub for account
/account/:id/activities → Activity timeline
/forecast               → Weekly forecast builder
/settings               → User preferences, integrations
```

## 4.2 Page Specifications

### 4.2.1 Dashboard (Portfolio View)

**Purpose**: Bird's-eye view of entire territory with quick status indicators

**Layout**:
```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: Logo | Search | Notifications | Profile                │
├─────────────────────────────────────────────────────────────────┤
│  FILTERS: Stage ▼ | Priority ▼ | Pricing Model ▼ | Search 🔍   │
├─────────────────────────────────────────────────────────────────┤
│  SUMMARY BAR: Total Accounts | Pipeline Value | Avg Health     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌────────────┐│
│  │ Cloudflare  │ │ Vanta       │ │ Twilio      │ │ Snowflake  ││
│  │ $750K       │ │ $250K       │ │ $400K       │ │ $350K      ││
│  │ ████████░░  │ │ ██████░░░░  │ │ ████░░░░░░  │ │ ██████████ ││
│  │ Negotiation │ │ Evaluation  │ │ Discovery   │ │ Target     ││
│  │ 🔴 Risk     │ │ 🟢 Healthy  │ │ 🟡 Watch    │ │ 🔵 New     ││
│  └─────────────┘ └─────────────┘ └─────────────┘ └────────────┘│
│                                                                  │
│  ┌─────────────┐ ┌─────────────┐ ... (40 cards total)          │
│  │ Anaconda    │ │ Sentry      │                                │
│  │ $225K       │ │ $180K       │                                │
│  └─────────────┘ └─────────────┘                                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Account Card Components**:
- Company name + logo (via Clearbit or fallback)
- Pipeline value
- Health score progress bar
- Engagement stage badge
- Priority tier indicator
- Last activity date
- Quick action menu (View, Research, Add Activity)

### 4.2.2 Account Detail View

**Purpose**: Deep dive into single account with all intelligence consolidated

**Layout**:
```
┌─────────────────────────────────────────────────────────────────┐
│  BREADCRUMB: Dashboard > Cloudflare                             │
├─────────────────────────────────────────────────────────────────┤
│  HEADER SECTION                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ [Logo] CLOUDFLARE                        [Edit] [Actions]│   │
│  │ San Francisco, CA | Hybrid Pricing | $750K Pipeline      │   │
│  │ Stage: Negotiation | Health: 72/100 | Priority: Tier 1   │   │
│  │                                                           │   │
│  │ MEDDICC: M:● E:● D:○ D:● I:● C:● C:○                     │   │
│  └──────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│  TAB NAVIGATION: Overview | Power Base | Research | Activities  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  [OVERVIEW TAB - Default]                                       │
│                                                                  │
│  ┌─────────────────────────┐ ┌────────────────────────────────┐│
│  │ HYPOTHESIS              │ │ RECENT ACTIVITY                ││
│  │ ─────────────────────── │ │ ────────────────────────────── ││
│  │ [Editable text area     │ │ • 12/20 - Demo with CFO       ││
│  │  for strategic POV]     │ │ • 12/18 - Technical deep dive ││
│  │                         │ │ • 12/15 - Discovery call      ││
│  │ Value Drivers:          │ │                                ││
│  │ • Multi-product billing │ │ [View All Activities →]        ││
│  │ • Usage-based transition│ └────────────────────────────────┘│
│  │                         │                                    │
│  │ Entry Points:           │ ┌────────────────────────────────┐│
│  │ • CFO relationship      │ │ NEWS & SIGNALS                 ││
│  │ • Billing modernization │ │ ────────────────────────────── ││
│  │                         │ │ 🔴 CFO preferring build vs buy ││
│  │ Risk Factors:           │ │ 🟢 Q4 earnings beat            ││
│  │ • CTO prefers build     │ │ 🟡 New VP Engineering hired   ││
│  │ • Long procurement      │ │                                ││
│  └─────────────────────────┘ │ [Research Hub →]               ││
│                              └────────────────────────────────┘│
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ NEXT STEPS                                                │   │
│  │ ──────────────────────────────────────────────────────── │   │
│  │ Next Step: Executive briefing with CFO | Due: 12/28      │   │
│  │ Close Date: 2025-01-31 | Days in Stage: 14               │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2.3 Power Base Builder

**Purpose**: Visual org chart with drag-and-drop stakeholder mapping

**Features**:
- Drag-and-drop contact cards
- LinkedIn URL input → auto-populate name/title
- Persona type assignment (Champion, EB, Technical, etc.)
- Relationship strength slider (0-5)
- Reporting line connections
- Export to image

**Layout**:
```
┌─────────────────────────────────────────────────────────────────┐
│  POWER BASE: Cloudflare                    [Add Contact] [Export]│
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│                    ┌─────────────────┐                          │
│                    │ Matthew Prince  │                          │
│                    │ CEO             │                          │
│                    │ ●●●●○ | EB      │                          │
│                    └────────┬────────┘                          │
│                             │                                    │
│           ┌─────────────────┼─────────────────┐                 │
│           │                 │                 │                 │
│    ┌──────┴──────┐  ┌──────┴──────┐  ┌──────┴──────┐          │
│    │ Thomas Seifert│ │ John Graham  │  │ Michelle   │          │
│    │ CFO          │  │ CTO          │  │ Zatlyn     │          │
│    │ ●●●●● | Champ│  │ ●●○○○ | Block│  │ ●●●○○ | Inf│          │
│    └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ─────────────────────────────────────────────────────────────  │
│  CONTACT PANEL (slides in from right when contact selected)     │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Thomas Seifert                                 [Edit] [X] │   │
│  │ CFO, Cloudflare                                           │   │
│  │ thomas@cloudflare.com                                     │   │
│  │ LinkedIn: linkedin.com/in/thomas-seifert                  │   │
│  │                                                           │   │
│  │ Persona: [Champion ▼]                                     │   │
│  │ Relationship: ●●●●● (Strong Advocate)                     │   │
│  │ Reports To: [Matthew Prince ▼]                            │   │
│  │                                                           │   │
│  │ Notes:                                                    │   │
│  │ [Key sponsor. Met at Dreamforce. Strong alignment on      │   │
│  │  billing modernization initiative. Pushing for Q1 close.] │   │
│  │                                                           │   │
│  │ Last Contact: 12/20/2024                                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2.4 Research Hub

**Purpose**: Consolidated research, news signals, and AI-powered queries

**Features**:
- Perplexity integration for on-demand research
- Firecrawl-powered news feed
- Skill output display
- Citation tracking
- Actionable item flagging

### 4.2.5 Activities Timeline

**Purpose**: Chronological view of all interactions with call transcript processing

**Features**:
- Call upload with transcript extraction
- Skill execution (post-call-execution)
- MEDDICC evidence extraction
- Follow-up email generation
- Action item tracking

---

# 5. Component Specifications

## 5.1 Reusable Components

### 5.1.1 AccountCard

```typescript
interface AccountCardProps {
  account: Account;
  onSelect: (id: string) => void;
  onQuickAction: (action: 'research' | 'activity' | 'edit', id: string) => void;
}

// Visual elements:
// - Company logo (Clearbit API or initials fallback)
// - Company name (bold, truncate if long)
// - Pipeline value (formatted currency)
// - Health score (progress bar with color coding)
// - Stage badge (color-coded pill)
// - Priority indicator (subtle corner badge)
// - Last activity (relative time)
// - Hover state with quick actions
```

### 5.1.2 MEDDICCScoreCard

```typescript
interface MEDDICCScoreCardProps {
  scores: {
    metrics: number | null;          // 0-5 or null if not assessed
    economic_buyer: number | null;
    decision_criteria: number | null;
    decision_process: number | null;
    identify_pain: number | null;
    champion: number | null;
    competition: number | null;
  };
  onUpdate: (field: string, value: number) => void;
  compact?: boolean; // For inline display
}

// Visual elements:
// - Horizontal bar with 7 segments
// - Each segment color-coded: ● filled (scored ≥3), ○ empty (scored <3), ◐ partial
// - Expandable detail view with score sliders
// - Evidence notes per category
```

### 5.1.3 ContactCard

```typescript
interface ContactCardProps {
  contact: Contact;
  onEdit: () => void;
  onDrag?: (event: DragEvent) => void;
  draggable?: boolean;
}

// Visual elements:
// - Profile photo (from LinkedIn or initials)
// - Name, title
// - Persona badge (Champion, EB, etc.)
// - Relationship strength dots (●●●○○)
// - Last contact date
// - Quick actions (email, LinkedIn, edit)
```

### 5.1.4 ResearchCard

```typescript
interface ResearchCardProps {
  research: Research;
  onMarkActionable: () => void;
  onArchive: () => void;
}

// Visual elements:
// - Type icon (news, job posting, etc.)
// - Title (linked to source)
// - Summary text
// - Source + date
// - Relevance score badge
// - Tags
// - Action buttons
```

### 5.1.5 ActivityTimelineItem

```typescript
interface ActivityTimelineItemProps {
  activity: Activity;
  onExpand: () => void;
  onProcessWithSkill: (skillName: string) => void;
}

// Visual elements:
// - Timeline dot with type icon
// - Date/time
// - Title
// - Participants list
// - Outcome summary
// - Expandable content (full description, transcript, etc.)
// - Skill action buttons (if transcript available)
```

---

# 6. Integration Specifications

## 6.1 Firecrawl Integration

### 6.1.1 Purpose
Automated monitoring of target accounts for news, job postings, pricing changes, and competitive signals.

### 6.1.2 Implementation

**Lovable Connector Setup**:
1. Navigate to Settings → Connectors → Firecrawl
2. Create API key (free through Jan 2026)
3. Connect to project

**Monitor Configuration** (per account):
```javascript
// Firecrawl monitor types to set up for each priority account
const monitorConfigs = [
  {
    type: 'news',
    url: 'https://news.google.com/search?q=${company_name}',
    frequency: 'daily',
    keywords: ['pricing', 'billing', 'revenue', 'funding', 'acquisition']
  },
  {
    type: 'careers',
    url: '${company_website}/careers',
    frequency: 'weekly',
    keywords: ['billing', 'finance', 'revenue operations', 'pricing']
  },
  {
    type: 'blog',
    url: '${company_website}/blog',
    frequency: 'weekly',
    keywords: ['pricing', 'monetization', 'usage-based', 'consumption']
  }
];
```

**Edge Function for Processing**:
```typescript
// Supabase Edge Function: process-firecrawl-results
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  const { account_id, crawl_results } = await req.json();
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
  
  // Process results and insert into research table
  const researchEntries = crawl_results.map(result => ({
    account_id,
    title: result.title,
    content: result.content,
    research_type: 'firecrawl_scrape',
    source_url: result.url,
    source_date: new Date().toISOString(),
    tags: extractTags(result.content)
  }));
  
  await supabase.from('research').insert(researchEntries);
  
  return new Response(JSON.stringify({ success: true }));
});
```

## 6.2 Perplexity Integration

### 6.2.1 Purpose
On-demand AI-powered research with cited sources for deep account intelligence.

### 6.2.2 Implementation

**Lovable Connector Setup**:
1. Navigate to Settings → Connectors → Perplexity
2. Add API key from Perplexity account
3. Configure usage limits

**Research Query Component**:
```typescript
// Component for triggering Perplexity research
interface PerplexityResearchProps {
  account: Account;
  onResearchComplete: (research: Research) => void;
}

// Suggested query templates
const queryTemplates = [
  "What are ${company_name}'s recent strategic initiatives around pricing or billing?",
  "Who are the key executives at ${company_name} responsible for finance and operations?",
  "What technology stack does ${company_name} use for billing and revenue operations?",
  "What are ${company_name}'s competitors doing with usage-based pricing?",
  "Are there any recent news about ${company_name} related to monetization or pricing changes?"
];
```

**Edge Function for Perplexity Queries**:
```typescript
// Supabase Edge Function: perplexity-research
serve(async (req) => {
  const { account_id, query } = await req.json();
  
  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('PERPLEXITY_API_KEY')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.1-sonar-large-128k-online',
      messages: [{ role: 'user', content: query }]
    })
  });
  
  const data = await response.json();
  
  // Store research with citations
  const supabase = createClient(/* ... */);
  await supabase.from('research').insert({
    account_id,
    title: `Research: ${query.substring(0, 50)}...`,
    content: data.choices[0].message.content,
    research_type: 'perplexity_query',
    citations: data.citations || []
  });
  
  return new Response(JSON.stringify(data));
});
```

## 6.3 Google Drive Integration

### 6.3.1 Purpose
Sync account documents, meeting notes, and research files from existing G Drive structure.

### 6.3.2 Implementation

**OAuth Setup** (following Lovable best practice):
1. Create Google Cloud project
2. Enable Google Drive API
3. Configure OAuth consent screen
4. Add credentials to Supabase secrets

**Database Schema Addition**:
```sql
-- Store Google OAuth tokens
CREATE TABLE google_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) UNIQUE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Edge Function for Drive Sync**:
```typescript
// Supabase Edge Function: sync-google-drive
serve(async (req) => {
  const { user_id, folder_structure } = await req.json();
  
  // folder_structure example:
  // { "Metronome Territory": { "Account_Intel": { "Cloudflare": {...} } } }
  
  // Get user's Google tokens
  const { data: tokens } = await supabase
    .from('google_tokens')
    .select('*')
    .eq('user_id', user_id)
    .single();
  
  // Refresh token if needed
  if (new Date(tokens.expires_at) < new Date()) {
    // Refresh logic...
  }
  
  // List files in account folders and create activity/research entries
  // ...
});
```

---

# 7. Lovable Implementation Prompts

> **CRITICAL BEST PRACTICES FROM LOVABLE DOCUMENTATION**:
> 
> 1. **Be specific**: Mention exact pages (e.g., `/dashboard`) and expected behavior
> 2. **Set constraints**: Tell the AI what NOT to touch
> 3. **Use screenshots**: Show bugs or desired UX visually
> 4. **Repeat important instructions**: AI memory can be limiting
> 5. **Break into chunks**: Avoid implementing 5+ things at once
> 6. **Pin stable versions**: After every working feature, pin it
> 7. **Use Chat Mode**: Validate between each block before moving on

## 7.1 Phase 1: Foundation Setup

### Prompt 1.1: Project Initialization

```
I'm building a Territory Command Center - a sales research and account intelligence dashboard for enterprise B2B sales. This is the initial setup.

PROJECT OVERVIEW:
- Single-user sales dashboard for managing 40 enterprise accounts
- Primary views: Dashboard (portfolio), Account Detail, Power Base Builder
- Tech stack: React, TypeScript, Tailwind CSS, shadcn/ui components
- Backend: Supabase (we'll connect this after UI scaffolding)

INITIAL REQUIREMENTS:
1. Create the app shell with:
   - Clean, professional design (think Notion meets Salesforce)
   - Dark mode support
   - Responsive layout (desktop-first, but mobile-friendly)
   
2. Set up routing structure:
   - /login (placeholder)
   - /dashboard (main portfolio view)
   - /account/:id (account detail)
   - /account/:id/powerbase (org chart builder)
   - /forecast (weekly forecast)
   - /settings (placeholder)

3. Create a shared layout with:
   - Left sidebar navigation with icons
   - Top header with search bar placeholder
   - Main content area

DESIGN PREFERENCES:
- Use shadcn/ui components
- Color scheme: Professional blues and grays, with accent colors for status indicators
- Clean typography, good whitespace
- Subtle shadows and borders

DO NOT:
- Connect to any backend yet
- Implement authentication logic
- Add complex functionality

Just create the shell structure with placeholder content. We'll build incrementally.
```

### Prompt 1.2: Connect Supabase

```
Now let's connect Supabase to our Territory Command Center app.

SUPABASE SETUP:
1. Connect to my Supabase project (I'll provide credentials when prompted)
2. Enable authentication with email/password

IMPORTANT: I have a pre-designed database schema. Please:
1. DO NOT auto-generate any tables yet
2. Just establish the connection
3. Set up the Supabase client in the app
4. Create a basic auth context

After connection, I'll provide the SQL schema to run in Supabase directly.

DO NOT:
- Create any database tables
- Modify the existing routing
- Change any UI components
```

### Prompt 1.3: Authentication Flow

```
Add authentication to our Territory Command Center using the connected Supabase.

REQUIREMENTS:
1. Create a login page at /login:
   - Email and password fields
   - "Sign In" button
   - Link to sign up (for initial setup only)
   - Clean, centered card design
   - Error handling with toast notifications

2. Create a signup page at /signup:
   - Email and password fields
   - Password confirmation
   - "Create Account" button
   
3. Implement route protection:
   - Redirect unauthenticated users to /login
   - Redirect authenticated users from /login to /dashboard
   - Add logout button to the header

4. Create an auth context that:
   - Tracks current user state
   - Provides login/logout functions
   - Persists session across page refreshes

USE SUPABASE AUTH:
- Use supabase.auth.signInWithPassword
- Use supabase.auth.signUp
- Use supabase.auth.signOut
- Listen to auth state changes

DO NOT:
- Modify the dashboard or account pages yet
- Add any database queries
- Change the navigation structure

Keep the login UI simple and professional.
```

## 7.2 Phase 2: Dashboard View

### Prompt 2.1: Dashboard Layout

```
Build the main Dashboard view for our Territory Command Center at /dashboard.

CONTEXT: This is a portfolio view showing 40 enterprise accounts as cards in a grid.

LAYOUT REQUIREMENTS:
1. Filter bar at top with:
   - Dropdown for "Stage" filter (All, Prospect, Engaged, Discovery, Evaluation, Negotiation)
   - Dropdown for "Priority" filter (All, Tier 1, Tier 2, Tier 3)
   - Dropdown for "Pricing Model" filter (All, Usage Based, Hybrid, Seat Based)
   - Search input for company name

2. Summary statistics bar:
   - Total accounts count
   - Total pipeline value (formatted as currency)
   - Average health score

3. Account cards grid:
   - Responsive grid (4 columns on large screens, 2 on medium, 1 on mobile)
   - Each card shows placeholder data for now

4. Account card component with:
   - Company name (bold)
   - Pipeline value
   - Health score as progress bar (0-100)
   - Stage badge (color-coded pill)
   - Priority indicator (small badge in corner)
   - Last activity date (relative time like "2 days ago")
   - Hover state that elevates the card slightly

MOCK DATA: Create an array of 10 sample accounts with realistic data for testing the UI.

DO NOT:
- Connect to Supabase yet for real data
- Implement filter logic yet
- Add click handlers to cards yet

Focus on the visual layout and component structure.
```

### Prompt 2.2: Account Cards with Supabase Data

```
Now connect the Dashboard to real Supabase data.

ASSUMPTIONS:
- The 'accounts' table exists in Supabase with the schema I provided
- User is authenticated

REQUIREMENTS:
1. Fetch accounts from Supabase:
   - Query the 'accounts' table
   - Filter by user_id (current authenticated user)
   - Order by last_activity_date descending

2. Replace mock data with real data:
   - Map Supabase results to account cards
   - Handle loading state (skeleton cards)
   - Handle empty state ("No accounts yet. Import your first account.")
   - Handle error state with toast notification

3. Implement filter logic:
   - Stage filter updates the query
   - Priority filter updates the query
   - Pricing model filter updates the query
   - Search filters by company_name (client-side for now)

4. Make cards clickable:
   - Click navigates to /account/:id

5. Add real-time subscription:
   - Subscribe to changes on accounts table
   - Update UI when accounts are modified

USE THESE SUPABASE PATTERNS:
```javascript
// Fetch with filters
const { data, error } = await supabase
  .from('accounts')
  .select('*')
  .eq('user_id', user.id)
  .order('last_activity_date', { ascending: false });

// Real-time subscription
const subscription = supabase
  .channel('accounts')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'accounts' }, handleChange)
  .subscribe();
```

DO NOT:
- Modify the account detail page yet
- Add create/edit account functionality yet
- Change the filter bar design
```

### Prompt 2.3: Summary Statistics

```
Add real calculated statistics to the Dashboard summary bar.

CURRENT STATE: The summary bar shows static placeholder values.

REQUIREMENTS:
1. Calculate and display:
   - Total Accounts: Count of accounts for current user
   - Total Pipeline: Sum of pipeline_value for all accounts (format as $X.XM or $XXK)
   - Average Health: Average of health_score across accounts (show as X/100)

2. Add visual indicators:
   - Color code health score (green if >70, yellow if 50-70, red if <50)
   - Add small trend indicators if you want (optional)

3. Update statistics when:
   - Filters change (show stats for filtered set)
   - Real-time updates occur

IMPLEMENTATION:
- Can calculate client-side from fetched data OR
- Use Supabase aggregate queries if available

DO NOT:
- Modify account cards
- Change filter behavior
- Add new sections to dashboard
```

## 7.3 Phase 3: Account Detail View

### Prompt 3.1: Account Detail Layout

```
Build the Account Detail view at /account/:id.

CONTEXT: Deep dive into a single account with tabs for different sections.

LAYOUT REQUIREMENTS:
1. Header section:
   - Company name (large)
   - Location, pricing model, pipeline value inline
   - Stage badge and health score
   - Priority tier indicator
   - MEDDICC score summary (horizontal bar with 7 dots: M E D D I C C)
   - Edit button, Actions dropdown

2. Tab navigation:
   - Overview (default)
   - Power Base
   - Research
   - Activities

3. Overview tab content (two-column layout):
   LEFT COLUMN:
   - Hypothesis section (editable text area)
   - Value Drivers (bulleted list, editable)
   - Entry Points (bulleted list, editable)
   - Risk Factors (bulleted list, editable)
   
   RIGHT COLUMN:
   - Recent Activity (last 5 activities, links to full list)
   - News & Signals (last 5 research items, links to Research tab)

4. Bottom section:
   - Next Steps card (next_step field, next_step_date, close_date)
   - Days in Stage indicator

FETCH DATA: Get account by ID from Supabase including related data:
```javascript
const { data: account } = await supabase
  .from('accounts')
  .select(`
    *,
    activities (id, title, activity_date, activity_type),
    research (id, title, research_type, source_date)
  `)
  .eq('id', id)
  .single();
```

DO NOT:
- Build the Power Base, Research, or Activities tabs yet (just show placeholders)
- Implement edit functionality yet
- Add the MEDDICC detail modal yet

Focus on the layout and data display for the Overview tab.
```

### Prompt 3.2: Editable Hypothesis Section

```
Make the Hypothesis section on the Account Detail page editable.

CURRENT STATE: Hypothesis, Value Drivers, Entry Points, and Risk Factors display as static text.

REQUIREMENTS:
1. Hypothesis textarea:
   - Click to edit (or always editable)
   - Auto-save on blur (debounced)
   - Show saving indicator
   - Toast on save success/error

2. Value Drivers list:
   - Display as editable tags/chips
   - Click to edit inline
   - "Add" button to add new
   - Delete button on each item
   - Auto-save changes

3. Entry Points list:
   - Same behavior as Value Drivers

4. Risk Factors list:
   - Same behavior as Value Drivers

SUPABASE UPDATE PATTERN:
```javascript
const updateAccount = async (field, value) => {
  const { error } = await supabase
    .from('accounts')
    .update({ [field]: value, updated_at: new Date().toISOString() })
    .eq('id', accountId);
};
```

IMPORTANT:
- Use optimistic updates for smooth UX
- Debounce saves (500ms) to avoid too many API calls
- Show loading state during save

DO NOT:
- Modify other tabs
- Change the header section
- Add new fields
```

### Prompt 3.3: MEDDICC Score Component

```
Build the interactive MEDDICC score component for the Account Detail header.

CURRENT STATE: Shows 7 dots (M E D D I C C) in the header.

REQUIREMENTS:
1. Header display (compact):
   - 7 labeled segments: M E D D I C C
   - Each shows filled dot (●) if score ≥ 3, empty (○) if < 3 or null
   - Clickable to open detail modal

2. Detail modal:
   - Full names: Metrics, Economic Buyer, Decision Criteria, Decision Process, Identify Pain, Champion, Competition
   - Slider for each (0-5 scale)
   - Text area for evidence notes per category
   - Current score displayed
   - Save button
   - Cancel button

3. Score storage:
   - Use the meddicc_scores JSONB field
   - Structure: { metrics: {score: 3, notes: "..."}, economic_buyer: {...}, ... }

4. Visual scoring guide:
   - 0: Not assessed
   - 1-2: Weak (red)
   - 3: Developing (yellow)
   - 4-5: Strong (green)

IMPLEMENTATION:
- Use shadcn/ui Dialog for modal
- Use shadcn/ui Slider for score input
- Save entire meddicc_scores object on save

DO NOT:
- Modify other sections of account detail
- Change the tab structure
- Add any new pages
```

## 7.4 Phase 4: Power Base Builder

### Prompt 4.1: Power Base Org Chart

```
Build the Power Base Builder at /account/:id/powerbase (or as a tab within Account Detail).

CONTEXT: Visual org chart for mapping stakeholders with drag-and-drop functionality.

REQUIREMENTS:
1. Canvas area:
   - Large scrollable/zoomable area for org chart
   - Grid background (subtle)
   - Zoom controls (+/- buttons)

2. Contact cards on canvas:
   - Draggable cards for each contact
   - Card shows: Name, Title, Persona badge, Relationship dots (●●●○○)
   - Click to select (shows detail panel)
   - Position saved to contact.org_chart_position

3. Connection lines:
   - Draw lines between contacts based on reports_to field
   - Lines should be hierarchical (top to bottom)

4. Add Contact panel (right sidebar):
   - "Add Contact" button opens form
   - Fields: First Name, Last Name, Title, Email, LinkedIn URL
   - Persona dropdown: Economic Buyer, Champion, Technical Buyer, Coach, Blocker, Influencer, User
   - Save creates contact and adds to canvas

5. Contact detail panel (when selected):
   - Shows full contact info
   - Editable fields
   - Relationship strength slider (0-5)
   - Reports To dropdown (other contacts)
   - Notes textarea
   - Delete button

SUPABASE QUERIES:
```javascript
// Fetch contacts for account
const { data: contacts } = await supabase
  .from('contacts')
  .select('*')
  .eq('account_id', accountId);

// Update contact position
await supabase
  .from('contacts')
  .update({ org_chart_position: { x: 100, y: 200 } })
  .eq('id', contactId);
```

DRAG IMPLEMENTATION:
- Use react-draggable or similar
- Save position on drag end

DO NOT:
- Implement LinkedIn URL scraping yet
- Add advanced org chart features
- Modify other tabs
```

### Prompt 4.2: LinkedIn URL Population

```
Add LinkedIn URL auto-population to the Power Base Builder.

CURRENT STATE: Users manually enter contact details.

NEW FEATURE:
When user pastes a LinkedIn URL, attempt to extract basic info.

REQUIREMENTS:
1. In the Add Contact form:
   - LinkedIn URL input field at top
   - "Fetch Info" button next to it
   - On click, attempt to extract name and title from URL

2. URL parsing (client-side):
   - Extract name from URL slug: linkedin.com/in/thomas-seifert → "Thomas Seifert"
   - Parse hyphenated names correctly
   - Auto-populate First Name and Last Name fields

3. For more data, we'll use Firecrawl:
   - Create an Edge Function that:
     - Takes LinkedIn URL
     - Uses Firecrawl to scrape public profile
     - Returns: name, title, company, profile_photo_url
   - Display loading state while fetching
   - Handle errors gracefully

EDGE FUNCTION STRUCTURE:
```typescript
// Supabase Edge Function: fetch-linkedin-profile
serve(async (req) => {
  const { linkedin_url } = await req.json();
  
  // Use Firecrawl to scrape
  const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('FIRECRAWL_API_KEY')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      url: linkedin_url,
      formats: ['markdown']
    })
  });
  
  // Parse response and extract name, title
  // ...
});
```

FALLBACK:
- If Firecrawl fails, just use URL parsing for name
- Show message: "Couldn't fetch full profile. Please enter details manually."

DO NOT:
- Store LinkedIn credentials
- Implement bulk import
- Modify existing contact cards
```

## 7.5 Phase 5: Research Hub

### Prompt 5.1: Research Hub Layout

```
Build the Research Hub as a tab in Account Detail (/account/:id with Research tab).

CONTEXT: Consolidated view of all research, news, and AI-generated insights for an account.

LAYOUT REQUIREMENTS:
1. Research toolbar:
   - Filter by type dropdown (All, News, Job Posting, Competitive Intel, etc.)
   - Date range filter
   - Search input
   - "New Research" button

2. Research cards list:
   - Vertical list of research entries
   - Each card shows:
     - Type icon (📰 news, 💼 job, 🔬 research, etc.)
     - Title (linked to source_url)
     - Summary or content preview (2-3 lines)
     - Source name + date
     - Tags as pills
     - Relevance score badge if available
     - Action buttons: Mark Actionable, Archive

3. Perplexity research panel:
   - "Ask AI" button in toolbar
   - Opens panel with query input
   - Suggested queries based on account context
   - Results display with citations

4. Empty state:
   - "No research yet. Run your first AI research or wait for automated news updates."
   - Quick action button to trigger Perplexity query

FETCH DATA:
```javascript
const { data: research } = await supabase
  .from('research')
  .select('*')
  .eq('account_id', accountId)
  .order('source_date', { ascending: false });
```

DO NOT:
- Implement Firecrawl automation yet
- Build the full Perplexity integration yet
- Add file upload functionality
```

### Prompt 5.2: Perplexity Integration

```
Add Perplexity AI research capability to the Research Hub.

CURRENT STATE: Research Hub shows existing research entries.

NEW FEATURE: On-demand AI research with Perplexity.

REQUIREMENTS:
1. "Ask AI" button in toolbar opens research panel:
   - Text input for custom query
   - Suggested queries dropdown:
     - "What are recent news about {company_name}?"
     - "What is {company_name}'s pricing strategy?"
     - "Who are the key executives at {company_name}?"
     - "What technology does {company_name} use for billing?"
     - "What are {company_name}'s main competitors?"
   
2. Query execution:
   - Show loading state with spinner
   - Call Supabase Edge Function
   - Display results in panel

3. Results display:
   - Formatted markdown response
   - Citations section with numbered sources
   - "Save to Research" button
   
4. Save functionality:
   - Creates new research entry
   - Type: 'perplexity_query'
   - Stores citations in JSON field
   - Shows success toast

PERPLEXITY EDGE FUNCTION (use existing or create):
```typescript
serve(async (req) => {
  const { query, account_id } = await req.json();
  
  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('PERPLEXITY_API_KEY')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.1-sonar-large-128k-online',
      messages: [
        { role: 'system', content: 'You are a B2B sales research assistant. Provide detailed, factual information with sources.' },
        { role: 'user', content: query }
      ]
    })
  });
  
  return new Response(JSON.stringify(await response.json()));
});
```

DO NOT:
- Modify the research cards
- Add automatic refresh
- Implement bulk queries
```

## 7.6 Phase 6: Activities & Forecast

### Prompt 6.1: Activities Timeline

```
Build the Activities tab in Account Detail.

CONTEXT: Chronological timeline of all interactions with an account.

LAYOUT REQUIREMENTS:
1. Activities toolbar:
   - Filter by type (All, Call, Meeting, Email, Demo, etc.)
   - Date range filter
   - "Add Activity" button

2. Timeline view:
   - Vertical timeline with activity cards
   - Timeline line on left side
   - Type icons as timeline dots
   - Most recent at top

3. Activity card:
   - Date/time header
   - Title (bold)
   - Type badge
   - Description preview (2-3 lines)
   - Participants list (internal + external)
   - Outcome summary if available
   - Expand/collapse for full content
   - Edit/Delete actions

4. Add Activity form (modal):
   - Activity type dropdown
   - Title input
   - Date/time picker
   - Description textarea
   - Participants multi-select (from contacts)
   - Outcome textarea
   - Save button

FETCH DATA:
```javascript
const { data: activities } = await supabase
  .from('activities')
  .select(`
    *,
    contacts:contact_ids (id, full_name)
  `)
  .eq('account_id', accountId)
  .order('activity_date', { ascending: false });
```

DO NOT:
- Implement transcript upload yet
- Add skill processing yet
- Build the forecast page yet
```

### Prompt 6.2: Call Transcript Upload

```
Add call transcript upload capability to Activities.

CURRENT STATE: Activities can be created manually.

NEW FEATURE: Upload call transcripts and process with AI.

REQUIREMENTS:
1. In Add Activity form (for type = 'call'):
   - File upload field for transcript
   - Accepts: .txt, .vtt, .doc, .docx, .pdf
   - Or paste transcript directly into textarea
   - "Process with AI" checkbox (default checked)

2. File handling:
   - Upload file to Supabase Storage
   - Store URL in activity.transcript_url
   - Extract text content for processing

3. Transcript display:
   - In expanded activity view
   - Show formatted transcript
   - Collapsible sections if long

4. Processing indicator:
   - If "Process with AI" checked, show processing badge
   - Update when skill processing completes

SUPABASE STORAGE:
```javascript
// Upload transcript
const { data, error } = await supabase.storage
  .from('transcripts')
  .upload(`${accountId}/${activityId}.txt`, file);

// Get public URL
const { data: { publicUrl } } = supabase.storage
  .from('transcripts')
  .getPublicUrl(`${accountId}/${activityId}.txt`);
```

DO NOT:
- Implement the actual skill processing yet
- Add automatic transcription from audio
- Modify existing activities
```

### Prompt 6.3: Weekly Forecast Page

```
Build the Forecast page at /forecast.

CONTEXT: Weekly forecast updates across all accounts.

LAYOUT REQUIREMENTS:
1. Header:
   - "Weekly Forecast" title
   - Week selector (current week, previous weeks)
   - "Generate Updates" button

2. Account list:
   - Vertical list of accounts with forecast updates
   - Each account section shows:
     - Account name header with pipeline value
     - Three sections (collapsible):
       - "What occurred last week" 
       - "Next steps for coming week"
       - "Major activities remaining"
     - Edit button to modify content
     - MEDDICC quick scores inline

3. Generation flow:
   - "Generate Updates" opens modal
   - Select which accounts to include
   - Shows progress as it processes each account
   - Uses forecast-update skill output format

4. Save/Export:
   - Auto-save changes
   - Export to clipboard (formatted for Slack/email)
   - Export to Google Doc (future)

FETCH DATA:
```javascript
// Get latest forecast updates
const { data: forecasts } = await supabase
  .from('forecast_updates')
  .select(`
    *,
    accounts (company_name, pipeline_value, engagement_stage)
  `)
  .gte('update_date', startOfWeek)
  .order('accounts(company_name)');
```

DO NOT:
- Implement automated generation yet
- Add Slack integration
- Build export functionality
```

---

# 8. Claude Code Iteration Guide

## 8.1 Handoff from Lovable to Claude Code

Once the core application is built in Lovable and pushed to GitHub, use Claude Code for:

1. **Complex Logic**: Business logic that requires iteration
2. **Skill Integration**: Connecting Claude skills to the dashboard
3. **Edge Function Refinement**: Debugging and optimizing Supabase functions
4. **UI Polish**: Detailed styling adjustments
5. **Performance Optimization**: Query optimization, caching

## 8.2 Claude Code Setup

```bash
# Clone the Lovable-generated repo
git clone https://github.com/YOUR_USERNAME/territory-command-center.git
cd territory-command-center

# Open with Claude Code
claude

# First command: Read the codebase
> Read the project structure and understand how Lovable organized the code. 
> Look at the Supabase integration patterns used.
```

## 8.3 CLAUDE.md File for Project

Create this file in your repo root for Claude Code context:

```markdown
# Territory Command Center - CLAUDE.md

## Project Overview
Enterprise sales research dashboard built with Lovable, React, TypeScript, Tailwind, and Supabase.

## Key Commands
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npx supabase functions serve` - Run Edge Functions locally

## Code Patterns

### Supabase Queries
All Supabase calls use the client from `src/lib/supabase.ts`.
Pattern: `const { data, error } = await supabase.from('table').select('*')`

### Component Organization
- Shared components: `src/components/ui/`
- Page components: `src/pages/`
- Account-specific: `src/components/account/`

### State Management
Using React Query for server state with Supabase.
Local state with React useState/useReducer.

## Claude Skills Integration Points

The following Claude skills should be integrated:

1. **enterprise-account-research** → Research Hub
   - Trigger: "Run Account Research" button
   - Input: account domain, company name
   - Output: Save to research table with skill_name = 'enterprise-account-research'

2. **post-call-execution** → Activities
   - Trigger: When call transcript is uploaded
   - Input: transcript content, account context
   - Output: Update activity with meddicc_evidence, follow_up_email, action_items

3. **forecast-update** → Forecast Page
   - Trigger: "Generate Updates" button
   - Input: Account list, date range
   - Output: Create forecast_updates entries

## Important Files
- `src/lib/supabase.ts` - Supabase client
- `supabase/functions/` - Edge Functions
- `src/pages/AccountDetail.tsx` - Main account view
- `src/components/account/PowerBaseBuilder.tsx` - Org chart

## DO NOT MODIFY
- Authentication flow (working correctly)
- Supabase schema (modify through migrations only)
```

## 8.4 Skill Integration Prompts for Claude Code

### Integrate enterprise-account-research Skill

```
I want to integrate my enterprise-account-research Claude skill with the Research Hub.

SKILL LOCATION: /mnt/skills/user/enterprise-account-research/SKILL.md

REQUIREMENTS:
1. Add a "Run Deep Research" button to the Research Hub toolbar
2. On click, open a modal that:
   - Shows the account name and domain
   - Has a "Start Research" button
   - Shows progress indicators for each research section (13 total)

3. When research runs:
   - Use the skill's 13-section framework
   - Call web search, LinkedIn, etc. as specified
   - Stream progress updates to the UI
   - Save results to research table with:
     - research_type: 'skill_output'
     - skill_name: 'enterprise-account-research'
     - skill_output: { full structured output }
     - Also create individual research entries for key findings

4. Display results:
   - Show formatted research brief
   - Highlight actionable items
   - Allow saving specific sections

READ THE SKILL FILE FIRST to understand the expected workflow and outputs.
```

### Integrate post-call-execution Skill

```
I want to integrate my post-call-execution Claude skill with the Activities section.

SKILL LOCATION: /mnt/skills/user/post-call-execution/SKILL.md

REQUIREMENTS:
1. When a call transcript is uploaded:
   - Show a "Process with AI" button
   - On click, send transcript to skill processing

2. Processing should extract:
   - MEDDICC evidence (update account.meddicc_scores)
   - Follow-up email draft
   - Action items with owners and dates
   - Risks and red flags
   - Competitive mentions

3. Update the activity record with:
   - skill_processed: true
   - meddicc_evidence: { extracted evidence }
   - follow_up_email: "generated email text"
   - action_items: [{ item, owner, due_date }]
   - risks_identified: ["risk1", "risk2"]
   - competitive_mentions: ["competitor1"]

4. Show results in activity detail:
   - Tabbed view: Summary | MEDDICC | Email | Actions
   - Copy button for follow-up email
   - Checkbox to mark actions complete

READ THE SKILL FILE FIRST to understand the output structure.
```

### Integrate forecast-update Skill

```
I want to integrate my forecast-update Claude skill with the Forecast page.

SKILL LOCATION: /mnt/skills/user/forecast-update/SKILL.md

REQUIREMENTS:
1. "Generate Updates" button workflow:
   - Select accounts to include
   - Set date range (default: past 6 business days)
   - Click "Generate"

2. For each account, the skill:
   - Searches Gmail for account activity
   - Reviews calendar for meetings
   - Checks Google Drive for documents
   - Synthesizes into three sections

3. Output format (per account):
   - What's occurred in the last week
   - Next steps for the coming week
   - Major activities remaining

4. Save to forecast_updates table:
   - One entry per account per week
   - Include snapshot of current pipeline, stage, MEDDICC

5. Display:
   - Editable text areas for each section
   - Auto-save on changes
   - Copy all to clipboard (Slack format)

READ THE SKILL FILE FIRST to understand the data gathering process.
```

---

# 9. Data Migration Plan

## 9.1 Clay Data Import

Your Clay export contains 54 accounts with rich enrichment data. Here's the migration plan:

### Step 1: Prepare CSV

Clean the Clay export to match Supabase schema:

```python
# Python script to transform Clay CSV
import pandas as pd
import json

df = pd.read_csv('clay_export.csv')

# Map Clay columns to Supabase schema
column_mapping = {
    'Enrich Company': 'company_name',
    'Company': 'domain',
    'Pricing Model Pricing Model': 'pricing_model',
    'Pricing Model Description': 'pricing_model_description',
    'Locality': 'locality',
    'Description': 'description',
    'Total Funding Amount Range Usd': 'total_funding_range',
    'Company Investors': 'company_investors',
    'CRM': 'crm_detected',
    'ERP': 'erp_detected',
    '4-Sentence GTM Summary': 'gtm_summary',
    'Strategic Account Research Response': 'strategic_research_brief',
    're:Invent': 're_invent_flag'
}

df = df.rename(columns=column_mapping)

# Parse pricing model to enum
def normalize_pricing(val):
    if pd.isna(val):
        return 'unable to determine'
    val = str(val).lower().strip()
    if 'usage' in val:
        return 'usage based'
    elif 'seat' in val:
        return 'seat based'
    elif 'hybrid' in val:
        return 'hybrid'
    return 'unable to determine'

df['pricing_model'] = df['pricing_model'].apply(normalize_pricing)

# Set defaults
df['engagement_stage'] = 'prospect'
df['priority_tier'] = 'tier_2'  # Default, adjust manually
df['pipeline_value'] = 0
df['health_score'] = 50

# Export for Supabase
df.to_csv('supabase_accounts_import.csv', index=False)
```

### Step 2: Import to Supabase

Use Supabase Dashboard:
1. Go to Table Editor → accounts
2. Click "Insert" → "Import data from CSV"
3. Upload transformed CSV
4. Map columns
5. Import

### Step 3: Set User Association

After import, associate accounts with your user:

```sql
-- Run in Supabase SQL Editor
UPDATE accounts 
SET user_id = 'YOUR_USER_UUID'
WHERE user_id IS NULL;
```

### Step 4: Extract LinkedIn URLs to Contacts

```sql
-- Create contacts from LinkedIn URLs in Clay data
INSERT INTO contacts (account_id, linkedin_url, source)
SELECT 
  a.id,
  unnest(string_to_array(a.linkedin_urls, ', ')),
  'clay_import'
FROM accounts a
WHERE a.linkedin_urls IS NOT NULL;
```

## 9.2 G Drive Migration

### Folder Structure Setup

Create this structure in Google Drive:

```
Metronome Territory/
├── _Dashboard_Data/
│   └── (auto-synced JSON files)
├── Account_Intel/
│   ├── Cloudflare/
│   │   ├── research/
│   │   ├── contacts/
│   │   ├── calls/
│   │   └── hypothesis.md
│   ├── Vanta/
│   │   └── ...
│   └── [40 account folders]/
└── Weekly_Forecasts/
    ├── 2024-W52/
    └── 2025-W01/
```

---

# 10. Claude Skills Integration

## 10.1 Skills Available

| Skill Name | Purpose | Integration Point |
|------------|---------|-------------------|
| enterprise-account-research | 13-section research framework | Research Hub "Deep Research" |
| post-call-execution | Call transcript processing | Activities → Process Call |
| forecast-update | Weekly forecast generation | Forecast Page |
| metronome-discovery | Discovery call frameworks | Activities → Call Prep |
| revenue-on-repeat-sales | Sales execution framework | Account Hypothesis |
| weekly-forecast-ops | Forecast hygiene | Forecast Page |

## 10.2 Integration Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    TERRITORY COMMAND CENTER                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  User Action (e.g., "Run Deep Research")                        │
│         │                                                        │
│         ▼                                                        │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Supabase Edge Function: process-skill                      │ │
│  │  ─────────────────────────────────────────────────────────  │ │
│  │  1. Receive request with skill_name, account_id, input     │ │
│  │  2. Load skill instructions from storage                    │ │
│  │  3. Call Claude API with skill prompt + context             │ │
│  │  4. Parse structured output                                 │ │
│  │  5. Save to appropriate tables                              │ │
│  │  6. Return results to frontend                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│         │                                                        │
│         ▼                                                        │
│  ┌──────────────┐                                               │
│  │  Claude API  │  (Anthropic Messages API)                     │
│  └──────────────┘                                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## 10.3 Skill Execution Edge Function

```typescript
// supabase/functions/process-skill/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Anthropic from 'https://esm.sh/@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: Deno.env.get('ANTHROPIC_API_KEY')
});

const SKILL_PROMPTS = {
  'enterprise-account-research': `You are conducting systematic enterprise account research...`,
  'post-call-execution': `You are processing a sales call transcript...`,
  'forecast-update': `You are generating weekly forecast updates...`
};

serve(async (req) => {
  const { skill_name, account_id, input_data } = await req.json();
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
  
  // Get account context
  const { data: account } = await supabase
    .from('accounts')
    .select('*')
    .eq('id', account_id)
    .single();
  
  // Build prompt with skill instructions and account context
  const systemPrompt = SKILL_PROMPTS[skill_name];
  const userPrompt = `
Account: ${account.company_name} (${account.domain})
Industry Context: ${account.description}
Pricing Model: ${account.pricing_model}

${input_data.additional_context || ''}

Execute the ${skill_name} workflow and provide structured output.
`;

  // Call Claude
  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }]
  });

  const output = message.content[0].text;
  
  // Save results based on skill type
  switch (skill_name) {
    case 'enterprise-account-research':
      await supabase.from('research').insert({
        account_id,
        title: `Deep Research: ${account.company_name}`,
        content: output,
        research_type: 'skill_output',
        skill_name,
        skill_output: parseResearchOutput(output)
      });
      break;
    
    case 'post-call-execution':
      await supabase.from('activities')
        .update({
          skill_processed: true,
          meddicc_evidence: parseMEDDICCOutput(output),
          follow_up_email: parseEmailOutput(output),
          action_items: parseActionItems(output)
        })
        .eq('id', input_data.activity_id);
      break;
    
    case 'forecast-update':
      await supabase.from('forecast_updates').insert({
        account_id,
        update_date: new Date().toISOString(),
        ...parseForecastOutput(output)
      });
      break;
  }
  
  return new Response(JSON.stringify({ success: true, output }));
});
```

---

# Appendix A: Quick Reference

## Lovable Prompting Cheat Sheet

| Do | Don't |
|----|-------|
| Be specific about pages and components | Give vague instructions |
| Set constraints ("DO NOT modify X") | Assume AI remembers everything |
| Break into 3-5 features per prompt | Try to build 10+ features at once |
| Use screenshots for bugs/UI issues | Describe visual issues in text only |
| Pin stable versions after each feature | Skip version control |
| Use Chat Mode to validate | Move fast without testing |

## Supabase Best Practices

| Do | Don't |
|----|-------|
| Design schema before building UI | Let Lovable auto-generate tables |
| Enable RLS from the start | Add security as an afterthought |
| Use migrations for schema changes | Edit schema directly in production |
| Store secrets in Edge Function secrets | Expose API keys in frontend |
| Use real-time for collaborative features | Poll database constantly |

## Claude Code Tips

| Do | Don't |
|----|-------|
| Read CLAUDE.md and skill files first | Jump into coding immediately |
| Commit checkpoints frequently | Make massive changes without saves |
| Use "think" for complex problems | Expect one-shot perfect solutions |
| Let Claude work autonomously, then review | Interrupt constantly |
| Create self-verifying loops (run tests) | Trust output without verification |

---

# Appendix B: Deployment Checklist

## Pre-Launch

- [ ] All Supabase RLS policies enabled
- [ ] API keys stored in Supabase secrets (not env vars)
- [ ] Error handling for all Edge Functions
- [ ] Loading states for all async operations
- [ ] Mobile responsive tested
- [ ] Authentication flow tested
- [ ] Data import completed
- [ ] Firecrawl monitors configured
- [ ] Perplexity API key added

## Post-Launch Monitoring

- [ ] Supabase Edge Function logs
- [ ] Firecrawl crawl status
- [ ] Error tracking (Sentry recommended)
- [ ] Usage analytics
- [ ] Performance metrics

---

*Document generated by Claude for Bryan Acken's Territory Command Center project.*
*Version 1.0 - December 24, 2024*
