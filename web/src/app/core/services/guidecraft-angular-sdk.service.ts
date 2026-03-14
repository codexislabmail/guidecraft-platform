import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import GuideCraftSDK, { 
  GuideCraftConfig, 
  Tour, 
  Announcement, 
  User, 
  Segment,
  AnalyticsEvent 
} from '../../../public/guidecraft-sdk';

export interface SDKConfig extends GuideCraftConfig {
  autoInitialize?: boolean;
  trackPageViews?: boolean;
  trackFormSubmissions?: boolean;
  trackClicks?: boolean;
  customEvents?: Record<string, (data: any) => void>;
}

export interface TourDisplay {
  tour: Tour;
  currentStep: number;
  isVisible: boolean;
  position: {
    top: number;
    left: number;
    width: number;
    height: number;
  };
}

export interface AnnouncementDisplay {
  announcement: Announcement;
  isVisible: boolean;
  position: {
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
    center?: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class GuideCraftAngularSDK {
  private sdk: GuideCraftSDK;
  private currentTourDisplay = new BehaviorSubject<TourDisplay | null>(null);
  private currentAnnouncementDisplays = new BehaviorSubject<AnnouncementDisplay[]>([]);
  private user = new BehaviorSubject<User | null>(null);
  private isInitialized = new BehaviorSubject<boolean>(false);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {
    this.sdk = new GuideCraftSDK({
      apiKey: '', // Will be set during initialization
      apiUrl: 'https://api.guidecraft.com',
      debug: false
    });
  }

  async initialize(config: SDKConfig): Promise<void> {
    try {
      // Update SDK configuration
      this.sdk = new GuideCraftSDK(config);

      // Set up event listeners
      this.setupEventListeners();

      // Initialize the SDK
      await this.sdk.initialize();

      // Identify current user if authenticated
      await this.identifyCurrentUser();

      // Set up auto-tracking if enabled
      if (config.trackPageViews !== false) {
        this.setupPageViewTracking();
      }

      if (config.trackFormSubmissions) {
        this.setupFormTracking();
      }

      if (config.trackClicks) {
        this.setupClickTracking();
      }

      // Set up custom events
      if (config.customEvents) {
        this.setupCustomEvents(config.customEvents);
      }

      this.isInitialized.next(true);
    } catch (error) {
      console.error('Failed to initialize GuideCraft Angular SDK:', error);
      throw error;
    }
  }

  // User Management
  async identifyUser(userId?: string, traits?: any): Promise<User> {
    try {
      const user = await this.sdk.identifyUser(userId, traits);
      this.user.next(user);
      return user;
    } catch (error) {
      console.error('Failed to identify user:', error);
      throw error;
    }
  }

  async updateUser(traits: any): Promise<User> {
    try {
      const user = await this.sdk.updateUser(traits);
      this.user.next(user);
      return user;
    } catch (error) {
      console.error('Failed to update user:', error);
      throw error;
    }
  }

  getCurrentUser(): Observable<User | null> {
    return this.user.asObservable();
  }

  // Tour Management
  async startTour(tourId: string, options?: { force?: boolean; startingStep?: number }): Promise<void> {
    try {
      await this.sdk.startTour(tourId, options);
    } catch (error) {
      console.error('Failed to start tour:', error);
      throw error;
    }
  }

  nextStep(): void {
    this.sdk.nextStep();
  }

  previousStep(): void {
    this.sdk.previousStep();
  }

  skipTour(): void {
    this.sdk.skipTour();
  }

  completeTour(): void {
    this.sdk.completeTour();
  }

  getCurrentTour(): Observable<TourDisplay | null> {
    return this.currentTourDisplay.asObservable();
  }

  // Announcement Management
  async showAnnouncement(announcementId: string): Promise<void> {
    try {
      await this.sdk.showAnnouncement(announcementId);
    } catch (error) {
      console.error('Failed to show announcement:', error);
      throw error;
    }
  }

  hideAnnouncement(announcementId: string): void {
    this.sdk.hideAnnouncement(announcementId);
  }

  getCurrentAnnouncements(): Observable<AnnouncementDisplay[]> {
    return this.currentAnnouncementDisplays.asObservable();
  }

  // Segmentation
  async getSegments(): Promise<Segment[]> {
    try {
      const response = await this.sdk.getSegments();
      return response.data;
    } catch (error) {
      console.error('Failed to get segments:', error);
      throw error;
    }
  }

  async evaluateUserSegments(userId?: string): Promise<string[]> {
    try {
      return await this.sdk.evaluateUserSegments(userId);
    } catch (error) {
      console.error('Failed to evaluate user segments:', error);
      throw error;
    }
  }

  // Analytics
  track(event: string, properties?: any): void {
    this.sdk.track(event, properties);
  }

  // Event Callbacks
  onTourEvent(event: string, callback: (data: any) => void): void {
    this.sdk.on(`tour:${event}`, callback);
  }

  onAnnouncementEvent(event: string, callback: (data: any) => void): void {
    this.sdk.on(`announcement:${event}`, callback);
  }

  // Angular-specific Methods
  private setupEventListeners(): void {
    // Tour events
    this.sdk.on('tour:started', (data) => {
      const tourDisplay: TourDisplay = {
        tour: data.tour,
        currentStep: data.step,
        isVisible: true,
        position: this.calculateTourPosition(data.tour, data.step)
      };
      this.currentTourDisplay.next(tourDisplay);
    });

    this.sdk.on('tour:step_completed', (data) => {
      const current = this.currentTourDisplay.getValue();
      if (current) {
        current.currentStep = data.step + 1;
        current.position = this.calculateTourPosition(current.tour, current.currentStep);
        this.currentTourDisplay.next({ ...current });
      }
    });

    this.sdk.on('tour:completed', () => {
      this.currentTourDisplay.next(null);
    });

    this.sdk.on('tour:skipped', () => {
      this.currentTourDisplay.next(null);
    });

    // Announcement events
    this.sdk.on('announcement:shown', (data) => {
      const announcementDisplay: AnnouncementDisplay = {
        announcement: data.announcement,
        isVisible: true,
        position: this.calculateAnnouncementPosition(data.announcement)
      };
      
      const current = this.currentAnnouncementDisplays.getValue();
      this.currentAnnouncementDisplays.next([...current, announcementDisplay]);
    });

    this.sdk.on('announcement:dismissed', (data) => {
      const current = this.currentAnnouncementDisplays.getValue();
      const filtered = current.filter(a => a.announcement.id !== data.announcementId);
      this.currentAnnouncementDisplays.next(filtered);
    });
  }

  private calculateTourPosition(tour: Tour, stepIndex: number): any {
    const step = tour.steps[stepIndex];
    
    if (!step.target) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      };
    }

    const element = document.querySelector(step.target);
    if (!element) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      };
    }

    const rect = element.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

    let top = rect.top + scrollTop;
    let left = rect.left + scrollLeft;

    // Adjust position based on placement
    switch (step.placement) {
      case 'top':
        top -= 100;
        left += rect.width / 2;
        break;
      case 'bottom':
        top += rect.height + 20;
        left += rect.width / 2;
        break;
      case 'left':
        top += rect.height / 2;
        left -= 200;
        break;
      case 'right':
        top += rect.height / 2;
        left += rect.width + 20;
        break;
      case 'center':
        top += rect.height / 2;
        left += rect.width / 2;
        break;
    }

    return {
      top: `${top}px`,
      left: `${left}px`,
      transform: 'translate(-50%, -50%)'
    };
  }

  private calculateAnnouncementPosition(announcement: Announcement): any {
    const position: any = {};

    switch (announcement.appearance?.position) {
      case 'top':
        position.top = '20px';
        position.left = '50%';
        position.transform = 'translateX(-50%)';
        break;
      case 'bottom':
        position.bottom = '20px';
        position.left = '50%';
        position.transform = 'translateX(-50%)';
        break;
      case 'center':
        position.top = '50%';
        position.left = '50%';
        position.transform = 'translate(-50%, -50%)';
        break;
      case 'top-left':
        position.top = '20px';
        position.left = '20px';
        break;
      case 'top-right':
        position.top = '20px';
        position.right = '20px';
        break;
      case 'bottom-left':
        position.bottom = '20px';
        position.left = '20px';
        break;
      case 'bottom-right':
        position.bottom = '20px';
        position.right = '20px';
        break;
    }

    return position;
  }

  private async identifyCurrentUser(): Promise<void> {
    try {
      // Get current user from Supabase
      const { data: { user } } = await this.supabase.supabase.auth.getUser();
      
      if (user) {
        await this.identifyUser(user.id, {
          email: user.email,
          name: user.user_metadata?.name,
          avatar_url: user.user_metadata?.avatar_url
        });
      }
    } catch (error) {
      // User not authenticated, which is fine
    }
  }

  private setupPageViewTracking(): void {
    // Track initial page view
    this.track('page_view', {
      url: window.location.href,
      title: document.title
    });

    // Track route changes (would need router integration)
    // This is a simplified version - in practice you'd integrate with Angular Router
  }

  private setupFormTracking(): void {
    document.addEventListener('submit', (event) => {
      const form = event.target as HTMLFormElement;
      this.track('form_submitted', {
        formId: form.id,
        formName: form.name,
        formAction: form.action,
        formMethod: form.method
      });
    });
  }

  private setupClickTracking(): void {
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      this.track('element_clicked', {
        tagName: target.tagName,
        id: target.id,
        className: target.className,
        textContent: target.textContent?.substring(0, 100),
        href: (target as HTMLAnchorElement).href,
        type: (target as HTMLButtonElement).type
      });
    });
  }

  private setupCustomEvents(customEvents: Record<string, (data: any) => void>): void {
    Object.entries(customEvents).forEach(([eventName, handler]) => {
      // This would be implemented based on your specific needs
      // For example, you could set up global event listeners or integrate with Angular services
    });
  }

  // Utility Methods
  isInitialized(): Observable<boolean> {
    return this.isInitialized.asObservable();
  }

  // Direct SDK access for advanced usage
  getSDK(): GuideCraftSDK {
    return this.sdk;
  }
}

// Angular Module for easy integration
import { NgModule } from '@angular/core';

@NgModule({
  providers: [GuideCraftAngularSDK]
})
export class GuideCraftAngularSDKModule {}

// Directive for tour display
import { Directive, Input, Output, EventEmitter, HostListener } from '@angular/core';

@Directive({
  selector: '[gcTourStep]'
})
export class TourStepDirective {
  @Input() gcTourStep: string;
  @Input() gcTourPlacement: 'top' | 'bottom' | 'left' | 'right' | 'center' = 'top';
  @Input() gcTourTitle: string;
  @Input() gcTourContent: string;
  @Input() gcTourActions: string[] = [];

  constructor(private guideCraft: GuideCraftAngularSDK) {}

  @HostListener('click')
  onClick(): void {
    if (this.gcTourStep) {
      this.guideCraft.track('tour_step_clicked', {
        stepId: this.gcTourStep,
        placement: this.gcTourPlacement,
        title: this.gcTourTitle
      });
    }
  }
}

// Component for tour display
import { Component, Input, Output, EventEmitter, HostListener } from '@angular/core';

@Component({
  selector: 'gc-tour-display',
  template: `
    <div *ngIf="tourDisplay && tourDisplay.isVisible" 
         class="guidecraft-tour" 
         [style]="tourDisplay.position">
      <div class="tour-content">
        <h3>{{ tourDisplay.tour.steps[tourDisplay.currentStep].title }}</h3>
        <p>{{ tourDisplay.tour.steps[tourDisplay.currentStep].content }}</p>
        
        <div class="tour-actions">
          <button *ngIf="tourDisplay.currentStep > 0" 
                  (click)="previousStep()" 
                  class="btn btn-secondary">
            Previous
          </button>
          
          <button (click)="skipTour()" class="btn btn-link">
            Skip
          </button>
          
          <button *ngIf="tourDisplay.currentStep < tourDisplay.tour.steps.length - 1" 
                  (click)="nextStep()" 
                  class="btn btn-primary">
            Next
          </button>
          
          <button *ngIf="tourDisplay.currentStep === tourDisplay.tour.steps.length - 1" 
                  (click)="completeTour()" 
                  class="btn btn-success">
            Complete
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .guidecraft-tour {
      position: fixed;
      z-index: 9999;
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      max-width: 300px;
      padding: 20px;
    }
    
    .tour-content h3 {
      margin-top: 0;
      margin-bottom: 10px;
      color: #333;
    }
    
    .tour-content p {
      margin-bottom: 20px;
      color: #666;
    }
    
    .tour-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .tour-actions button {
      padding: 6px 12px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    
    .btn-primary {
      background: #007bff;
      color: white;
    }
    
    .btn-secondary {
      background: #6c757d;
      color: white;
    }
    
    .btn-success {
      background: #28a745;
      color: white;
    }
    
    .btn-link {
      background: none;
      color: #007bff;
      text-decoration: underline;
    }
  `]
})
export class TourDisplayComponent {
  @Input() set tourDisplay(value: TourDisplay | null) {
    this._tourDisplay = value;
  }
  get tourDisplay(): TourDisplay | null {
    return this._tourDisplay;
  }
  private _tourDisplay: TourDisplay | null = null;

  @Output() stepCompleted = new EventEmitter<number>();
  @Output() tourCompleted = new EventEmitter<void>();
  @Output() tourSkipped = new EventEmitter<void>();

  constructor(private guideCraft: GuideCraftAngularSDK) {}

  nextStep(): void {
    this.guideCraft.nextStep();
    this.stepCompleted.emit(this.tourDisplay?.currentStep);
  }

  previousStep(): void {
    this.guideCraft.previousStep();
  }

  skipTour(): void {
    this.guideCraft.skipTour();
    this.tourSkipped.emit();
  }

  completeTour(): void {
    this.guideCraft.completeTour();
    this.tourCompleted.emit();
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    this.skipTour();
  }
}

// Component for announcement display
@Component({
  selector: 'gc-announcement-display',
  template: `
    <div *ngFor="let announcement of announcements" 
         class="guidecraft-announcement"
         [class]="getAnnouncementClass(announcement.announcement)"
         [style]="announcement.position">
      <div class="announcement-content">
        <div class="announcement-header">
          <h4>{{ announcement.announcement.name }}</h4>
          <button (click)="dismiss(announcement.announcement.id)" class="close-button">
            ×
          </button>
        </div>
        
        <div class="announcement-body">
          <p>{{ announcement.announcement.content }}</p>
        </div>
        
        <div *ngIf="announcement.announcement.actions && announcement.announcement.actions.length > 0" 
             class="announcement-actions">
          <button *ngFor="let action of announcement.announcement.actions"
                  (click)="handleAction(action, announcement.announcement.id)"
                  [class]="getActionClass(action)">
            {{ action.label }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .guidecraft-announcement {
      position: fixed;
      z-index: 9998;
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      max-width: 400px;
      padding: 16px;
    }
    
    .guidecraft-announcement.banner {
      left: 50%;
      transform: translateX(-50%);
    }
    
    .guidecraft-announcement.modal {
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      max-width: 500px;
    }
    
    .announcement-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    
    .announcement-header h4 {
      margin: 0;
      color: #333;
    }
    
    .close-button {
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      color: #999;
    }
    
    .announcement-body p {
      margin: 0 0 16px 0;
      color: #666;
    }
    
    .announcement-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }
    
    .announcement-actions button {
      padding: 6px 12px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    
    .btn-primary {
      background: #007bff;
      color: white;
    }
    
    .btn-secondary {
      background: #6c757d;
      color: white;
    }
  `]
})
export class AnnouncementDisplayComponent {
  @Input() set announcements(value: AnnouncementDisplay[]) {
    this._announcements = value;
  }
  get announcements(): AnnouncementDisplay[] {
    return this._announcements;
  }
  private _announcements: AnnouncementDisplay[] = [];

  @Output() dismissed = new EventEmitter<string>();
  @Output() actionClicked = new EventEmitter<{ action: any; announcementId: string }>();

  constructor(private guideCraft: GuideCraftAngularSDK) {}

  dismiss(announcementId: string): void {
    this.guideCraft.hideAnnouncement(announcementId);
    this.dismissed.emit(announcementId);
  }

  handleAction(action: any, announcementId: string): void {
    this.actionClicked.emit({ action, announcementId });
    
    // Handle built-in actions
    if (action.action === 'dismiss') {
      this.dismiss(announcementId);
    } else if (action.action === 'url' && action.url) {
      window.open(action.url, '_blank');
    }
  }

  getAnnouncementClass(announcement: Announcement): string {
    return announcement.type;
  }

  getActionClass(action: any): string {
    return action.style || 'btn-secondary';
  }
}
