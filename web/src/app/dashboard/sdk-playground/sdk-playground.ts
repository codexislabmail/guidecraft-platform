import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-sdk-playground',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './sdk-playground.html',
  styleUrl: './sdk-playground.css'
})
export class SdkPlaygroundComponent implements OnInit, AfterViewInit {
  // SDK Configuration
  apiKey = '';
  baseUrl = 'https://api.guidecraft.com/v1';
  sdkInitialized = false;
  sdkError: string | null = null;

  // Playground State
  activeTab = 'tours';
  loading = false;
  result: any = null;
  error: string | null = null;

  // Data
  tours: any[] = [];
  announcements: any[] = [];
  segments: any[] = [];
  webhooks: any[] = [];
  integrations: any[] = [];

  // Form Data
  tourForm = {
    name: '',
    description: '',
    steps: [
      { title: 'Welcome!', content: 'This is the first step of your tour.' },
      { title: 'Getting Started', content: 'Let me show you around the platform.' },
      { title: 'All Done!', content: 'You\'ve completed the tour!' }
    ]
  };

  announcementForm = {
    title: '',
    content: '',
    type: 'info',
    position: 'top'
  };

  segmentForm = {
    name: '',
    description: '',
    deviceTypes: [] as string[],
    userProperties: {}
  };

  webhookForm = {
    name: '',
    url: '',
    events: [] as string[]
  };

  integrationForm = {
    provider: '',
    name: '',
    config: {}
  };

  // Available Options
  announcementTypes = [
    { value: 'info', label: 'Info' },
    { value: 'warning', label: 'Warning' },
    { value: 'success', label: 'Success' },
    { value: 'error', label: 'Error' }
  ];

  announcementPositions = [
    { value: 'top', label: 'Top' },
    { value: 'bottom', label: 'Bottom' },
    { value: 'center', label: 'Center' },
    { value: 'modal', label: 'Modal' }
  ];

  deviceTypes = [
    { value: 'mobile', label: 'Mobile' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'desktop', label: 'Desktop' }
  ];

  webhookEvents = [
    { value: 'tour_created', label: 'Tour Created' },
    { value: 'tour_completed', label: 'Tour Completed' },
    { value: 'announcement_viewed', label: 'Announcement Viewed' },
    { value: 'user_registered', label: 'User Registered' }
  ];

  integrationProviders = [
    { value: 'slack', label: 'Slack' },
    { value: 'teams', label: 'Microsoft Teams' },
    { value: 'google_analytics', label: 'Google Analytics' },
    { value: 'hubspot', label: 'HubSpot' }
  ];

  // Code Examples
  codeExamples = {
    javascript: {
      init: `// Initialize GuideCraft SDK
import { createGuideCraftSDK } from './guidecraft-sdk';

const sdk = createGuideCraftSDK({
  apiKey: 'your-api-key-here',
  baseUrl: 'https://api.guidecraft.com/v1'
});

await sdk.initialize();`,
      tour: `// Start a tour
await sdk.startTour('tour-id-here', {
  showClose: true,
  showSkip: true
});`,
      announcement: `// Show an announcement
await sdk.showAnnouncement('announcement-id-here', {
  autoHide: 5000,
  showClose: true
});`,
      segment: `// Check if user is in segment
const isInSegment = await sdk.isInSegment('segment-id-here');
console.log('User in segment:', isInSegment);`
    },
    typescript: {
      init: `// Initialize GuideCraft SDK with TypeScript
import { createGuideCraftSDK, GuideCraftConfig } from './guidecraft-sdk';

const config: GuideCraftConfig = {
  apiKey: 'your-api-key-here',
  baseUrl: 'https://api.guidecraft.com/v1',
  timeout: 10000
};

const sdk = createGuideCraftSDK(config);
await sdk.initialize();`,
      tour: `// Start a tour with TypeScript types
await sdk.startTour('tour-id-here', {
  showClose: true,
  showSkip: true,
  delay: 1000
});

// Listen for tour events
sdk.on('tour_completed', (data) => {
  console.log('Tour completed:', data.tour.name);
});`,
      announcement: `// Show announcement with TypeScript
await sdk.showAnnouncement('announcement-id-here', {
  autoHide: 5000,
  showClose: true,
  position: 'top'
});

// Listen for announcement events
sdk.on('announcement_clicked', (data) => {
  console.log('Announcement clicked:', data.action.label);
});`,
      segment: `// Check segment membership with TypeScript
const userSegments = await sdk.getUserSegments();
console.log('User segments:', userSegments.map(s => s.name));`
    },
    react: {
      init: `// Initialize GuideCraft SDK in React
import { useEffect, useState } from 'react';
import { createGuideCraftSDK } from './guidecraft-sdk';

function useGuideCraft(apiKey: string) {
  const [sdk, setSdk] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const guideCraft = createGuideCraftSDK({ apiKey });
    
    guideCraft.initialize().then(() => {
      setSdk(guideCraft);
      setLoading(false);
    });
  }, [apiKey]);

  return { sdk, loading };
}`,
      tour: `// Use tours in React component
function TourComponent({ tourId }) {
  const { sdk } = useGuideCraft('your-api-key');

  const startTour = async () => {
    if (sdk) {
      await sdk.startTour(tourId);
    }
  };

  return (
    <button onClick={startTour}>
      Start Tour
    </button>
  );
}`,
      announcement: `// Use announcements in React
function AnnouncementComponent({ announcementId }) {
  const { sdk } = useGuideCraft('your-api-key');

  const showAnnouncement = async () => {
    if (sdk) {
      await sdk.showAnnouncement(announcementId);
    }
  };

  return (
    <button onClick={showAnnouncement}>
      Show Announcement
    </button>
  );
}`,
      segment: `// Use segments in React
function SegmentComponent({ segmentId }) {
  const { sdk } = useGuideCraft('your-api-key');
  const [isInSegment, setIsInSegment] = useState(false);

  useEffect(() => {
    if (sdk) {
      sdk.isInSegment(segmentId).then(setIsInSegment);
    }
  }, [sdk, segmentId]);

  return (
    <div>
      User in segment: {isInSegment ? 'Yes' : 'No'}
    </div>
  );
}`
    }
  };

  constructor() {}

  ngOnInit(): void {
    this.loadSdkFromStorage();
  }

  ngAfterViewInit(): void {
    // Load the SDK script dynamically
    this.loadSdkScript();
  }

  // SDK Management
  async initializeSdk(): Promise<void> {
    if (!this.apiKey.trim()) {
      this.sdkError = 'API key is required';
      return;
    }

    this.loading = true;
    this.sdkError = null;

    try {
      // In a real implementation, this would initialize the actual SDK
      // For the playground, we'll simulate initialization
      await this.simulateSdkInitialization();
      
      this.sdkInitialized = true;
      this.saveSdkToStorage();
      
      // Load initial data
      await this.loadInitialData();
    } catch (error) {
      console.error('SDK initialization failed:', error);
      this.sdkError = 'Failed to initialize SDK';
    } finally {
      this.loading = false;
    }
  }

  private async simulateSdkInitialization(): Promise<void> {
    // Simulate API call to validate API key
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (this.apiKey === 'demo-key' || this.apiKey.startsWith('gc_')) {
          resolve();
        } else {
          reject(new Error('Invalid API key'));
        }
      }, 1000);
    });
  }

  private loadSdkScript(): void {
    // In a real implementation, this would load the actual SDK script
    // For the playground, we'll simulate it
    console.log('Loading GuideCraft SDK...');
  }

  private saveSdkToStorage(): void {
    localStorage.setItem('guidecraft-playground-api-key', this.apiKey);
    localStorage.setItem('guidecraft-playground-base-url', this.baseUrl);
  }

  private loadSdkFromStorage(): void {
    this.apiKey = localStorage.getItem('guidecraft-playground-api-key') || '';
    this.baseUrl = localStorage.getItem('guidecraft-playground-base-url') || 'https://api.guidecraft.com/v1';
    
    if (this.apiKey) {
      this.initializeSdk();
    }
  }

  private async loadInitialData(): Promise<void> {
    // Load mock data for the playground
    this.tours = [
      {
        id: 'tour-1',
        name: 'Getting Started Tour',
        description: 'Learn the basics of GuideCraft',
        steps: [
          { title: 'Welcome!', content: 'This is your first step' },
          { title: 'Dashboard', content: 'Here\'s your dashboard' }
        ],
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    this.announcements = [
      {
        id: 'ann-1',
        title: 'Welcome to GuideCraft',
        content: 'Get started with our platform',
        type: 'info',
        position: 'top',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    this.segments = [
      {
        id: 'seg-1',
        name: 'New Users',
        description: 'Users who joined recently',
        conditions: { deviceTypes: ['mobile', 'desktop'] },
        isActive: true,
        userCount: 150,
        createdAt: new Date().toISOString()
      }
    ];
  }

  // Tour Methods
  async createTour(): Promise<void> {
    if (!this.sdkInitialized) {
      this.error = 'SDK not initialized';
      return;
    }

    this.loading = true;
    this.error = null;

    try {
      const tourData = {
        name: this.tourForm.name,
        description: this.tourForm.description,
        steps: this.tourForm.steps.map((step, index) => ({
          id: `step-${index}`,
          title: step.title,
          content: step.content,
          order: index
        })),
        isActive: true
      };

      // Simulate API call
      const newTour = await this.simulateApiCall('POST', '/tours', tourData);
      this.tours.push(newTour);
      this.result = newTour;
      
      // Reset form
      this.tourForm = {
        name: '',
        description: '',
        steps: [
          { title: 'Welcome!', content: 'This is the first step of your tour.' },
          { title: 'Getting Started', content: 'Let me show you around the platform.' },
          { title: 'All Done!', content: 'You\'ve completed the tour!' }
        ]
      };
    } catch (error) {
      console.error('Error creating tour:', error);
      this.error = 'Failed to create tour';
    } finally {
      this.loading = false;
    }
  }

  async startTour(tourId: string): Promise<void> {
    if (!this.sdkInitialized) {
      this.error = 'SDK not initialized';
      return;
    }

    try {
      // Simulate starting a tour
      console.log('Starting tour:', tourId);
      
      // In a real implementation, this would show the actual tour
      this.showMockTour(tourId);
      
      this.result = { message: 'Tour started successfully', tourId };
    } catch (error) {
      console.error('Error starting tour:', error);
      this.error = 'Failed to start tour';
    }
  }

  private showMockTour(tourId: string): void {
    const tour = this.tours.find(t => t.id === tourId);
    if (!tour) return;

    // Create a simple mock tour display
    const tourElement = document.createElement('div');
    tourElement.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 2px solid #007bff;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      z-index: 10000;
      max-width: 400px;
    `;

    tourElement.innerHTML = `
      <h3 style="margin: 0 0 10px 0; color: #007bff;">${tour.name}</h3>
      <p style="margin: 0 0 20px 0;">${tour.description}</p>
      <div style="display: flex; gap: 10px; justify-content: flex-end;">
        <button onclick="this.parentElement.parentElement.remove()" style="
          padding: 8px 16px;
          border: 1px solid #ddd;
          background: #f8f9fa;
          border-radius: 4px;
          cursor: pointer;
        ">Skip</button>
        <button onclick="this.parentElement.parentElement.remove()" style="
          padding: 8px 16px;
          border: 1px solid #007bff;
          background: #007bff;
          color: white;
          border-radius: 4px;
          cursor: pointer;
        ">Next</button>
      </div>
    `;

    document.body.appendChild(tourElement);
  }

  // Announcement Methods
  async createAnnouncement(): Promise<void> {
    if (!this.sdkInitialized) {
      this.error = 'SDK not initialized';
      return;
    }

    this.loading = true;
    this.error = null;

    try {
      const announcementData = {
        title: this.announcementForm.title,
        content: this.announcementForm.content,
        type: this.announcementForm.type,
        position: this.announcementForm.position,
        isActive: true
      };

      // Simulate API call
      const newAnnouncement = await this.simulateApiCall('POST', '/announcements', announcementData);
      this.announcements.push(newAnnouncement);
      this.result = newAnnouncement;
      
      // Reset form
      this.announcementForm = {
        title: '',
        content: '',
        type: 'info',
        position: 'top'
      };
    } catch (error) {
      console.error('Error creating announcement:', error);
      this.error = 'Failed to create announcement';
    } finally {
      this.loading = false;
    }
  }

  async showAnnouncement(announcementId: string): Promise<void> {
    if (!this.sdkInitialized) {
      this.error = 'SDK not initialized';
      return;
    }

    try {
      // Simulate showing an announcement
      console.log('Showing announcement:', announcementId);
      
      // In a real implementation, this would show the actual announcement
      this.showMockAnnouncement(announcementId);
      
      this.result = { message: 'Announcement shown successfully', announcementId };
    } catch (error) {
      console.error('Error showing announcement:', error);
      this.error = 'Failed to show announcement';
    }
  }

  private showMockAnnouncement(announcementId: string): void {
    const announcement = this.announcements.find(a => a.id === announcementId);
    if (!announcement) return;

    // Create a simple mock announcement display
    const announcementElement = document.createElement('div');
    announcementElement.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${this.getAnnouncementColor(announcement.type)};
      color: white;
      border-radius: 8px;
      padding: 15px 20px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.2);
      z-index: 10000;
      max-width: 300px;
    `;

    announcementElement.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
        <strong style="margin: 0;">${announcement.title}</strong>
        <button onclick="this.parentElement.parentElement.remove()" style="
          background: none;
          border: none;
          color: white;
          font-size: 18px;
          cursor: pointer;
          padding: 0;
          margin-left: 10px;
        ">&times;</button>
      </div>
      <p style="margin: 0;">${announcement.content}</p>
    `;

    document.body.appendChild(announcementElement);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (announcementElement.parentNode) {
        announcementElement.remove();
      }
    }, 5000);
  }

  private getAnnouncementColor(type: string): string {
    switch (type) {
      case 'info': return '#007bff';
      case 'warning': return '#ffc107';
      case 'success': return '#28a745';
      case 'error': return '#dc3545';
      default: return '#007bff';
    }
  }

  // Segment Methods
  async createSegment(): Promise<void> {
    if (!this.sdkInitialized) {
      this.error = 'SDK not initialized';
      return;
    }

    this.loading = true;
    this.error = null;

    try {
      const segmentData = {
        name: this.segmentForm.name,
        description: this.segmentForm.description,
        conditions: {
          deviceTypes: this.segmentForm.deviceTypes,
          userProperties: this.segmentForm.userProperties
        },
        isActive: true
      };

      // Simulate API call
      const newSegment = await this.simulateApiCall('POST', '/segments', segmentData);
      this.segments.push(newSegment);
      this.result = newSegment;
      
      // Reset form
      this.segmentForm = {
        name: '',
        description: '',
        deviceTypes: [],
        userProperties: {}
      };
    } catch (error) {
      console.error('Error creating segment:', error);
      this.error = 'Failed to create segment';
    } finally {
      this.loading = false;
    }
  }

  async checkSegment(segmentId: string): Promise<void> {
    if (!this.sdkInitialized) {
      this.error = 'SDK not initialized';
      return;
    }

    try {
      // Simulate checking segment membership
      const isInSegment = Math.random() > 0.5; // Random for demo
      
      this.result = { 
        segmentId, 
        isInSegment,
        message: isInSegment ? 'User is in this segment' : 'User is not in this segment'
      };
    } catch (error) {
      console.error('Error checking segment:', error);
      this.error = 'Failed to check segment';
    }
  }

  // Helper Methods
  private async simulateApiCall(method: string, endpoint: string, data?: any): Promise<any> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simulate API response
    const id = Math.random().toString(36).substr(2, 9);
    
    switch (method) {
      case 'POST':
        if (endpoint === '/tours') {
          return { id, ...data, createdAt: new Date().toISOString() };
        }
        if (endpoint === '/announcements') {
          return { id, ...data, createdAt: new Date().toISOString() };
        }
        if (endpoint === '/segments') {
          return { id, ...data, userCount: Math.floor(Math.random() * 1000), createdAt: new Date().toISOString() };
        }
        break;
      case 'GET':
        if (endpoint === '/tours') {
          return this.tours;
        }
        if (endpoint === '/announcements') {
          return this.announcements;
        }
        if (endpoint === '/segments') {
          return this.segments;
        }
        break;
    }
    
    return { success: true };
  }

  // Form Helpers
  addTourStep(): void {
    this.tourForm.steps.push({
      title: `Step ${this.tourForm.steps.length + 1}`,
      content: 'Enter step content here...'
    });
  }

  removeTourStep(index: number): void {
    if (this.tourForm.steps.length > 1) {
      this.tourForm.steps.splice(index, 1);
    }
  }

  addUserProperty(): void {
    const key = prompt('Enter property name:');
    if (key) {
      this.segmentForm.userProperties[key] = '';
    }
  }

  removeUserProperty(key: string): void {
    delete this.segmentForm.userProperties[key];
  }

  // UI Helpers
  switchTab(tab: string): void {
    this.activeTab = tab;
    this.result = null;
    this.error = null;
  }

  resetSdk(): void {
    this.sdkInitialized = false;
    this.apiKey = '';
    this.sdkError = null;
    localStorage.removeItem('guidecraft-playground-api-key');
    localStorage.removeItem('guidecraft-playground-base-url');
  }

  copyCodeExample(language: string, type: string): void {
    const code = this.codeExamples[language as keyof typeof this.codeExamples]?.[type as keyof typeof this.codeExamples.javascript];
    if (code) {
      navigator.clipboard.writeText(code).then(() => {
        // Show success message
        this.result = { message: 'Code copied to clipboard!' };
        setTimeout(() => {
          this.result = null;
        }, 2000);
      });
    }
  }

  // Format helpers
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  getStatusClass(active: boolean): string {
    return active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  // Mock data generators
  generateMockApiKey(): void {
    this.apiKey = 'gc_' + Math.random().toString(36).substr(2, 32);
  }

  generateMockData(): void {
    // Generate more mock data for testing
    this.tours = [
      ...this.tours,
      {
        id: 'tour-' + Math.random().toString(36).substr(2, 9),
        name: 'Advanced Features Tour',
        description: 'Learn about advanced GuideCraft features',
        steps: [
          { title: 'Analytics', content: 'View your analytics data' },
          { title: 'Integrations', content: 'Connect with third-party tools' }
        ],
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    this.announcements = [
      ...this.announcements,
      {
        id: 'ann-' + Math.random().toString(36).substr(2, 9),
        title: 'New Feature Available',
        content: 'Check out our latest features',
        type: 'success',
        position: 'bottom',
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];
  }
}
