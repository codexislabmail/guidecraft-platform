export const environment = {
  production: false,
  name: 'development',
  apiUrl: 'http://localhost:3000/api',
  supabase: {
    url: 'https://hnyoqgpbkmqdkcpvehzn.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhueW9xZ3Bia21xZGtjcHZlaHpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNDg0NzEsImV4cCI6MjA4ODcyNDQ3MX0.VOkmpBJ9fRnvUA82oSjxJtmjeVK6ZZWvvkgRP2qMoRk',
    serviceKey: 'YOUR_DEV_SUPABASE_SERVICE_KEY'
  },
  featureFlags: {
    enableAdvancedAnalytics: true,
    enableAITourOptimization: false,
    enableBetaFeatures: true
  },
  debug: true
};
