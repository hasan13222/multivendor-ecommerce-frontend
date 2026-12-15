---
name: new-dashboard-page
description: Add a new dashboard page for Customer, Vendor or Admin, including its guarded route and menu entry. Use when creating any new page under the dashboard or any role-restricted page.
---

1. **Confirm the role** that should see the page:
   - Any logged-in user: `ProtectedPage`.
   - Vendor: `VendorProtected`.
   - Admin: `AdminProtected`.
   The guards are in `src/pages/`. Ask if the role is unclear.
2. **Create the page** at `src/pages/<feature>/<PageName>.tsx`:
   - Make it a PascalCase component with a default export.
   - Put page-specific sub-components in `src/components/page/<PageName>/`.
   - Use antd widgets (Table, Card, Modal, Spin) and Tailwind theme colours.
   - Put table column definitions in `src/constants/` as the existing `*Cols.ts` and `*History.tsx` files do.
3. **Add the route** in `src/routes/Routes.tsx` as a child of `/`. Always wrap it in the guard:
   ```tsx
   {
     path: "kebab-case-path",
     element: (
       <VendorProtected>
         <DashboardLayout>
           <PageName />
         </DashboardLayout>
       </VendorProtected>
     ),
   },
   ```
   Never add a dashboard route without a guard.
4. **Add the menu entry.** If the page belongs in navigation, add `{ title, path: "/kebab-case-path", access: "<Role>" }` to `src/constants/menuItems.ts`. `Menu.tsx` and `DashboardLayout.tsx` render from it.
5. **Fetch data** through RTK Query hooks. If an endpoint is missing, add it with the `new-api-endpoint` skill.
6. **Finish** by running `/verify`.
