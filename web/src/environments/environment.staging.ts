export const environment = {
  production: false,
  name: 'staging',
  apiUrl: 'https://staging-api.guidecraft.com/api',
  supabase: {
    url: 'https://hnyoqgpbkmqdkcpvehzn.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhueW9xZ3Bia21xZGtjcHZlaHpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNDg0NzEsImV4cCI6MjA4ODcyNDQ3MX0.VOkmpBJ9fRnvUA82oSjxJtmjeVK6ZZWvvkgRP2qMoRk',
    serviceKey: 'YOUR_STAGING_SUPABASE_SERVICE_KEY'
  },
  featureFlags: {
    enableAdvancedAnalytics: true,
    enableAITourOptimization: true,
    enableBetaFeatures: true
  },
  debug: false
};
