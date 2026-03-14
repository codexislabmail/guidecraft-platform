# GuideCraft Admin Panel Structure

## Admin Panel Features

### User Management
- Admin login with elevated permissions
- User list with search and filtering
- User role management (Owner, Admin, Editor, Viewer)
- User status management (Active, Inactive, Suspended)
- Bulk user operations
- User activity logs

### System Administration
- Platform settings and configuration
- Feature flags management
- System metrics and health monitoring
- Backup and restore operations
- Audit logs viewing

### Content Moderation
- Review and approve templates
- Monitor tour and announcement content
- Handle user-reported issues
- Content guidelines enforcement

## Admin Panel Folder Structure

```
web/src/app/admin/
├── components/
│   ├── sidebar/
│   │   ├── admin-sidebar.component.html
│   │   ├── admin-sidebar.component.ts
│   │   └── admin-sidebar.component.css
│   ├── header/
│   │   ├── admin-header.component.html
│   │   ├── admin-header.component.ts
│   │   └── admin-header.component.css
│   ├── user-management/
│   │   ├── user-list.component.html
│   │   ├── user-list.component.ts
│   │   ├── user-detail.component.html
│   │   ├── user-detail.component.ts
│   │   ├── user-edit.component.html
│   │   ├── user-edit.component.ts
│   │   └── user-roles.component.ts
│   ├── system/
│   │   ├── system-metrics.component.html
│   │   ├── system-metrics.component.ts
│   │   ├── platform-settings.component.html
│   │   ├── platform-settings.component.ts
│   │   └── feature-flags.component.ts
│   ├── moderation/
│   │   ├── content-review.component.html
│   │   ├── content-review.component.ts
│   │   ├── reported-issues.component.html
│   │   └── reported-issues.component.ts
│   └── shared/
│       ├── admin-card.component.html
│       ├── admin-card.component.ts
│       ├── data-table.component.html
│       └── data-table.component.ts
├── pages/
│   ├── dashboard/
│   │   ├── admin-dashboard.component.html
│   │   ├── admin-dashboard.component.ts
│   │   └── admin-dashboard.component.css
│   ├── users/
│   │   ├── users.component.html
│   │   ├── users.component.ts
│   │   └── users.component.css
│   ├── settings/
│   │   ├── admin-settings.component.html
│   │   ├── admin-settings.component.ts
│   │   └── admin-settings.component.css
│   ├── moderation/
│   │   ├── moderation.component.html
│   │   ├── moderation.component.ts
│   │   └── moderation.component.css
│   └── logs/
│       ├── audit-logs.component.html
│       ├── audit-logs.component.ts
│       └── audit-logs.component.css
├── services/
│   ├── admin-auth.service.ts
│   ├── user-management.service.ts
│   ├── system-metrics.service.ts
│   ├── moderation.service.ts
│   └── audit-logs.service.ts
├── guards/
│   ├── admin-auth.guard.ts
│   ├── admin-role.guard.ts
│   └── super-admin.guard.ts
├── models/
│   ├── admin-user.model.ts
│   ├── system-metrics.model.ts
│   ├── audit-log.model.ts
│   └── content-moderation.model.ts
├── admin-routing.module.ts
├── admin.module.ts
└── admin-layout.component.ts
```

## Authentication Flow

### Role-Based Access Control
```typescript
// User Roles
export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin', 
  OWNER = 'owner',
  EDITOR = 'editor',
  VIEWER = 'viewer'
}

// Admin-only roles
export const ADMIN_ROLES = [UserRole.SUPER_ADMIN, UserRole.ADMIN];
```

### Admin Login Routes
```
/admin/login          # Admin login page
/admin/dashboard      # Admin dashboard
/admin/users          # User management
/admin/settings       # System settings
/admin/moderation     # Content moderation
/admin/logs           # Audit logs
```

## Supabase RLS Policies for Admin

```sql
-- Admin access policy
CREATE POLICY "Admins can access all data" ON all_tables
FOR ALL USING (
  auth.jwt() ->> 'role' IN ('super_admin', 'admin')
);

-- User management policy
CREATE POLICY "Admins can manage users" ON users
FOR ALL USING (
  auth.jwt() ->> 'role' IN ('super_admin', 'admin')
);
```

## Admin Panel Components

### 1. Admin Dashboard
- System overview metrics
- User statistics
- Recent activities
- System health status

### 2. User Management
- Search and filter users
- View user details
- Edit user roles
- Activate/deactivate users
- Bulk operations

### 3. System Settings
- Platform configuration
- Feature flags
- Email settings
- Security settings

### 4. Content Moderation
- Review pending content
- Approve/reject templates
- Handle user reports
- Content guidelines

## Tailwind Styles for Admin Panel

```css
/* Admin-specific styles */
.admin-layout {
  @apply flex min-h-screen bg-gray-50;
}

.admin-sidebar {
  @apply w-64 bg-gray-900 text-white min-h-screen;
}

.admin-main {
  @apply flex-1 bg-gray-50;
}

.admin-card {
  @apply bg-white rounded-lg shadow-sm border border-gray-200 p-6;
}

.admin-button {
  @apply bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors;
}

.admin-table {
  @apply w-full bg-white border border-gray-200 rounded-lg overflow-hidden;
}

.user-role-badge {
  @apply px-2 py-1 text-xs font-medium rounded-full;
}

.role-super-admin {
  @apply bg-red-100 text-red-800;
}

.role-admin {
  @apply bg-orange-100 text-orange-800;
}

.role-owner {
  @apply bg-blue-100 text-blue-800;
}
```

## Admin Navigation Structure

```typescript
// Admin navigation items
export const ADMIN_NAV_ITEMS = [
  {
    title: 'Dashboard',
    icon: 'dashboard',
    route: '/admin/dashboard',
    roles: ['super_admin', 'admin']
  },
  {
    title: 'User Management',
    icon: 'people',
    route: '/admin/users',
    roles: ['super_admin', 'admin']
  },
  {
    title: 'System Settings',
    icon: 'settings',
    route: '/admin/settings',
    roles: ['super_admin']
  },
  {
    title: 'Content Moderation',
    icon: 'moderation',
    route: '/admin/moderation',
    roles: ['super_admin', 'admin']
  },
  {
    title: 'Audit Logs',
    icon: 'history',
    route: '/admin/logs',
    roles: ['super_admin']
  }
];
```

This admin panel structure provides comprehensive user and system management capabilities with proper role-based access control.
