# GuideCraft Platform - Folder Structure with Tailwind CSS

## Recommended Folder Structure

```
guidecraft-platform/
├── web/                          # Angular frontend application
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/            # Core services, interceptors, guards
│   │   │   │   ├── services/
│   │   │   │   ├── guards/
│   │   │   │   ├── interceptors/
│   │   │   │   └── models/
│   │   │   ├── auth/            # Authentication components
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── shared/          # Shared components, pipes, directives
│   │   │   │   ├── components/
│   │   │   │   ├── directives/
│   │   │   │   ├── pipes/
│   │   │   │   └── utils/
│   │   │   ├── dashboard/       # Dashboard main layout
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── landing/         # Landing pages
│   │   │   │   ├── components/
│   │   │   │   └── pages/
│   │   │   ├── projects/        # Project management
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── templates/       # Template system
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── tours/           # Onboarding tours
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── announcements/   # Announcement system
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── analytics/       # Analytics dashboard
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   ├── billing/         # Billing & plans
│   │   │   │   ├── components/
│   │   │   │   ├── pages/
│   │   │   │   └── services/
│   │   │   └── docs/           # Documentation pages
│   │   │       ├── components/
│   │   │       └── pages/
│   │   ├── environments/
│   │   │   ├── environment.dev.ts
│   │   │   ├── environment.staging.ts
│   │   │   └── environment.prod.ts
│   │   ├── styles/              # Tailwind CSS and global styles
│   │   │   ├── main.css         # Tailwind imports
│   │   │   ├── components.css   # Component-specific styles
│   │   │   └── utilities.css    # Custom utility classes
│   │   └── assets/
│   │       ├── images/
│   │       ├── icons/
│   │       └── fonts/
│   ├── angular.json
│   ├── package.json
│   ├── tailwind.config.js       # Tailwind configuration
│   ├── postcss.config.js        # PostCSS configuration
│   └── tsconfig.json
├── sdk/                          # Vanilla JavaScript SDK
│   ├── src/
│   │   ├── guidecraft-sdk.js
│   │   ├── components/          # Tour/announcement UI components
│   │   │   ├── tour.js
│   │   │   ├── announcement.js
│   │   │   └── styles/          # Tailwind styles for SDK
│   │   │       └── sdk.css      # Tailwind for SDK components
│   │   └── utils/
│   ├── dist/                    # Built SDK
│   ├── package.json
│   └── tailwind.config.js       # SDK-specific Tailwind config
├── supabase/                     # Backend configuration
│   ├── migrations/              # Database migrations
│   ├── seeds/                   # Sample data
│   ├── functions/               # Supabase edge functions
│   └── policies/                # RLS policies
├── docs/                        # Documentation
│   ├── api/                     # API documentation
│   ├── sdk/                     # SDK documentation
│   ├── deployment/              # Deployment guides
│   └── tailwind/               # Tailwind usage documentation
├── docker/                      # Docker configurations
├── .github/workflows/          # CI/CD pipelines
├── README.md
└── package.json                # Root package.json
```

## Tailwind CSS Configuration

### Main Tailwind Config (web/tailwind.config.js)
```javascript
module.exports = {
  content: [
    './src/**/*.{html,ts}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        secondary: {
          50: '#f8fafc',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}
```

### SDK Tailwind Config (sdk/tailwind.config.js)
```javascript
module.exports = {
  content: [
    './src/**/*.{js,html}',
  ],
  theme: {
    extend: {
      colors: {
        guidecraft: {
          primary: '#3b82f6',
          dark: '#1e293b',
        }
      }
    },
  },
  corePlugins: {
    preflight: false, // Don't reset browser styles for SDK
  },
}
```

### Main Styles File (web/src/styles/main.css)
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html {
    font-family: 'Inter', system-ui, sans-serif;
  }
}

@layer components {
  .btn-primary {
    @apply bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors;
  }
  
  .card {
    @apply bg-white border border-secondary-200 rounded-lg shadow-sm;
  }
}
```

### SDK Styles File (sdk/src/components/styles/sdk.css)
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

.guidecraft-tour {
  @apply fixed z-50 bg-white rounded-lg shadow-lg border border-gray-200;
}

.guidecraft-announcement {
  @apply fixed z-50 bg-white rounded-lg shadow-lg border border-gray-200;
}
```

## Tailwind Usage Guidelines

1. **Component-based styling**: Use Tailwind classes in Angular components
2. **Custom components**: Define common patterns in `@layer components`
3. **Responsive design**: Utilize Tailwind's responsive prefixes (sm:, md:, lg:)
4. **Dark mode**: Configure for dark mode support if needed
5. **Performance**: Enable JIT compilation and purging unused styles

This structure supports clean separation of concerns while leveraging Tailwind CSS for rapid UI development.
