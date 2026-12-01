import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ai.agriconnect.app',
  appName: 'AgriConnect AI',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
  },
};

export default config;
