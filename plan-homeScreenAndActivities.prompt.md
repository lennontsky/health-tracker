## Plan: Implement Daily Home Screen and Activities Module

Introduce the Activities tracking module and transform the application root into a daily overview home screen. The update adds shared schemas, SQLite database schema and migrations, Fastify REST endpoints for activities and daily summaries, and integrates activity markers into analytics charts. The new Home page provides pending medication check-in, quick-entry action modals for all health events, an upcoming appointment highlight, and a chronological daily timeline, while moving aggregate charts to a dedicated `/analytics` route.

### Steps
1. Define `activityLogSchema`, `ActivityInput`, and `Activity` types in [packages/shared/src/index.ts](packages/shared/src/index.ts), updating `DashboardResponse` to include activities.
2. Create `activities` table in [apps/api/src/db/schema.ts](apps/api/src/db/schema.ts) and generate corresponding Drizzle migrations for SQLite.
3. Implement [apps/api/src/routes/activities.ts](apps/api/src/routes/activities.ts) and daily summary route, register them in [apps/api/src/server.ts](apps/api/src/server.ts), and update `dashboardRoutes`.
4. Build activities API client, hooks, and `ActivityFormModal` in [apps/web/src/components/activities/ActivityFormModal.tsx](apps/web/src/components/activities/ActivityFormModal.tsx) with category and impact pickers.
5. Update [apps/web/src/components/dashboard/MoodTrendChart.tsx](apps/web/src/components/dashboard/MoodTrendChart.tsx) to plot activity scatter markers alongside mood and symptom data.
6. Create [apps/web/src/pages/HomePage.tsx](apps/web/src/pages/HomePage.tsx) with pending medications, timeline feed, and quick modals, rerouting dashboard to `/analytics` in [apps/web/src/App.tsx](apps/web/src/App.tsx).

### Further Considerations
1. Should quick modals reuse full standalone forms or be lightweight quick-entry dialogs? Recommendation: Reuse existing forms wrapped in `Modal`.
2. How should daily summary define local dates? Option A: ISO UTC range / Option B: Client time zone offset parameter for accurate day boundaries.
3. Should the navigation bar replace Dashboard with Home and add Análises? Recommendation: Keep 7-8 tabs cleanly arranged on desktop and mobile.

