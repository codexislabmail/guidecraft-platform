import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { PersonalizationService, UserProperties } from './personalization.service';

export interface AdaptiveTourStep {
  id: string;
  title: string;
  content: string;
  targetAudience: string[];
  prerequisites: string[];
  learningObjectives: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: number; // in minutes
  skipConditions: {
    segments?: string[];
    roles?: string[];
    plans?: string[];
    customProperties?: Record<string, any>;
  };
  nextSteps: {
    default: string;
    conditional: {
      condition: string;
      stepId: string;
    }[];
  };
  resources: {
    type: 'video' | 'article' | 'documentation' | 'example';
    title: string;
    url: string;
    description?: string;
  }[];
}

export interface AdaptiveTour {
  id: string;
  name: string;
  description: string;
  steps: AdaptiveTourStep[];
  adaptivePaths: {
    name: string;
    conditions: {
      segments?: string[];
      roles?: string[];
      plans?: string[];
      experience?: string[];
    };
    stepOrder: string[];
    customizations: Record<string, any>;
  }[];
  defaultPath: string[];
  isAdaptive: boolean;
}

export interface UserTourProgress {
  userId: string;
  tourId: string;
  currentStepId: string;
  completedSteps: string[];
  skippedSteps: string[];
  timeSpent: Record<string, number>;
  interactions: Record<string, any>;
  path: string[];
  startTime: string;
  lastActivityTime: string;
  isCompleted: boolean;
  completionTime?: string;
}

export interface TourRecommendation {
  tourId: string;
  score: number;
  reasons: string[];
  suggestedPath: string[];
  estimatedTime: number;
  difficulty: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdaptiveTourService {
  private userProgress: Map<string, UserTourProgress> = new Map();
  private tourCache: Map<string, AdaptiveTour> = new Map();

  constructor(
    private supabaseService: SupabaseService,
    private personalizationService: PersonalizationService
  ) {}

  async initializeAdaptiveTours(): Promise<void> {
    try {
      // Load adaptive tours from database
      const { data, error } = await this.supabaseService.select('adaptive_tours');
      if (error) {
        console.error('Error loading adaptive tours:', error);
      } else {
        (data || []).forEach((tour: any) => {
          this.tourCache.set(tour.id, this.parseAdaptiveTour(tour));
        });
      }
    } catch (error) {
      console.error('Error initializing adaptive tours:', error);
    }
  }

  async getAdaptiveTour(tourId: string, userId: string): Promise<AdaptiveTour | null> {
    // Get tour from cache or database
    let tour = this.tourCache.get(tourId);
    if (!tour) {
      const { data, error } = await this.supabaseService.select('adaptive_tours', { id: tourId });
      if (error || !data || data.length === 0) {
        return null;
      }
      tour = this.parseAdaptiveTour(data[0]);
      this.tourCache.set(tourId, tour);
    }

    // Get user progress
    const progress = await this.getUserTourProgress(tourId, userId);
    
    // Personalize tour based on user progress and properties
    return await this.personalizeTour(tour, userId, progress);
  }

  async getUserTourProgress(tourId: string, userId: string): Promise<UserTourProgress> {
    const cacheKey = `${userId}-${tourId}`;
    
    // Check cache first
    if (this.userProgress.has(cacheKey)) {
      return this.userProgress.get(cacheKey)!;
    }

    try {
      // Get progress from database
      const { data, error } = await this.supabaseService.select('user_tour_progress', {
        user_id: userId,
        tour_id: tourId
      });

      if (error || !data || data.length === 0) {
        // Create new progress
        const newProgress: UserTourProgress = {
          userId,
          tourId,
          currentStepId: '',
          completedSteps: [],
          skippedSteps: [],
          timeSpent: {},
          interactions: {},
          path: [],
          startTime: new Date().toISOString(),
          lastActivityTime: new Date().toISOString(),
          isCompleted: false
        };

        await this.saveUserTourProgress(newProgress);
        this.userProgress.set(cacheKey, newProgress);
        return newProgress;
      }

      const progress = this.parseUserTourProgress(data[0]);
      this.userProgress.set(cacheKey, progress);
      return progress;
    } catch (error) {
      console.error('Error getting user tour progress:', error);
      
      // Return default progress
      const defaultProgress: UserTourProgress = {
        userId,
        tourId,
        currentStepId: '',
        completedSteps: [],
        skippedSteps: [],
        timeSpent: {},
        interactions: {},
        path: [],
        startTime: new Date().toISOString(),
        lastActivityTime: new Date().toISOString(),
        isCompleted: false
      };
      
      return defaultProgress;
    }
  }

  async getNextStep(tourId: string, userId: string): Promise<AdaptiveTourStep | null> {
    const tour = await this.getAdaptiveTour(tourId, userId);
    if (!tour) return null;

    const progress = await this.getUserTourProgress(tourId, userId);
    const userProperties = await this.personalizationService.getUserProperties(userId);

    // If tour is completed, return null
    if (progress.isCompleted) {
      return null;
    }

    // If no current step, start with the first step in the appropriate path
    if (!progress.currentStepId) {
      const firstStepId = this.getFirstStepId(tour, userProperties, progress);
      return tour.steps.find(step => step.id === firstStepId) || null;
    }

    // Get current step
    const currentStep = tour.steps.find(step => step.id === progress.currentStepId);
    if (!currentStep) return null;

    // Determine next step based on current step's nextSteps configuration
    const nextStepId = this.getNextStepId(currentStep, userProperties, progress);
    if (!nextStepId) return null;

    return tour.steps.find(step => step.id === nextStepId) || null;
  }

  async completeStep(tourId: string, userId: string, stepId: string, interactions: any = {}): Promise<void> {
    const progress = await this.getUserTourProgress(tourId, userId);
    
    // Mark step as completed
    if (!progress.completedSteps.includes(stepId)) {
      progress.completedSteps.push(stepId);
    }

    // Record interactions
    progress.interactions[stepId] = {
      ...progress.interactions[stepId],
      ...interactions,
      completedAt: new Date().toISOString()
    };

    // Update current step to next step
    const nextStep = await this.getNextStep(tourId, userId);
    progress.currentStepId = nextStep?.id || '';
    
    // Update path
    if (!progress.path.includes(stepId)) {
      progress.path.push(stepId);
    }

    // Update last activity time
    progress.lastActivityTime = new Date().toISOString();

    // Check if tour is completed
    const tour = await this.getAdaptiveTour(tourId, userId);
    if (tour) {
      const requiredSteps = tour.steps.filter(step => !step.skipConditions || !this.shouldSkipStep(step, userProperties));
      progress.isCompleted = requiredSteps.every(step => progress.completedSteps.includes(step.id));
      
      if (progress.isCompleted) {
        progress.completionTime = new Date().toISOString();
      }
    }

    await this.saveUserTourProgress(progress);
    this.userProgress.set(`${userId}-${tourId}`, progress);
  }

  async skipStep(tourId: string, userId: string, stepId: string, reason?: string): Promise<void> {
    const progress = await this.getUserTourProgress(tourId, userId);
    const userProperties = await this.personalizationService.getUserProperties(userId);
    const tour = await this.getAdaptiveTour(tourId, userId);
    
    if (!tour) return;

    const step = tour.steps.find(s => s.id === stepId);
    if (!step) return;

    // Check if step can be skipped
    if (!this.canSkipStep(step, userProperties)) {
      throw new Error('Step cannot be skipped based on user properties');
    }

    // Mark step as skipped
    if (!progress.skippedSteps.includes(stepId)) {
      progress.skippedSteps.push(stepId);
    }

    // Record skip reason
    progress.interactions[stepId] = {
      ...progress.interactions[stepId],
      skippedAt: new Date().toISOString(),
      skipReason: reason || 'User skipped'
    };

    // Move to next step
    const nextStep = await this.getNextStep(tourId, userId);
    progress.currentStepId = nextStep?.id || '';
    progress.lastActivityTime = new Date().toISOString();

    await this.saveUserTourProgress(progress);
    this.userProgress.set(`${userId}-${tourId}`, progress);
  }

  async getTourRecommendations(userId: string, limit: number = 5): Promise<TourRecommendation[]> {
    const userProperties = await this.personizationService.getUserProperties(userId);
    const recommendations: TourRecommendation[] = [];

    // Get all tours
    const { data: toursData, error: toursError } = await this.supabaseService.select('adaptive_tours');
    if (toursError || !toursData) {
      return recommendations;
    }

    // Get user's completed tours
    const { data: progressData, error: progressError } = await this.supabaseService.select('user_tour_progress', {
      user_id: userId,
      is_completed: true
    });
    const completedTourIds = (progressError ? [] : (progressData || [])).map((p: any) => p.tour_id);

    // Score each tour
    for (const tourData of toursData) {
      if (completedTourIds.includes(tourData.id)) continue; // Skip completed tours

      const tour = this.parseAdaptiveTour(tourData);
      const score = this.calculateTourScore(tour, userProperties);
      
      if (score > 0) {
        const suggestedPath = this.getSuggestedPath(tour, userProperties);
        const estimatedTime = this.calculateEstimatedTime(tour, suggestedPath);
        const difficulty = this.calculateTourDifficulty(tour, suggestedPath);

        recommendations.push({
          tourId: tour.id,
          score,
          reasons: this.getRecommendationReasons(tour, userProperties, score),
          suggestedPath,
          estimatedTime,
          difficulty
        });
      }
    }

    // Sort by score and limit results
    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  private async personalizeTour(tour: AdaptiveTour, userId: string, progress: UserTourProgress): Promise<AdaptiveTour> {
    const userProperties = await this.personizationService.getUserProperties(userId);
    
    // Create a personalized copy of the tour
    const personalizedTour: AdaptiveTour = {
      ...tour,
      steps: tour.steps.map(step => this.personalizeStep(step, userProperties, progress))
    };

    // Select the best adaptive path
    if (tour.isAdaptive && tour.adaptivePaths.length > 0) {
      const bestPath = this.selectBestAdaptivePath(tour.adaptivePaths, userProperties);
      if (bestPath) {
        personalizedTour.defaultPath = bestPath.stepOrder;
        
        // Apply path customizations
        this.applyPathCustomizations(personalizedTour, bestPath.customizations);
      }
    }

    return personalizedTour;
  }

  private personalizeStep(step: AdaptiveTourStep, userProperties: UserProperties, progress: UserTourProgress): AdaptiveTourStep {
    const personalizedStep = { ...step };

    // Skip steps that don't match user properties
    if (this.shouldSkipStep(step, userProperties)) {
      return personalizedStep;
    }

    // Adjust content based on user experience
    if (userProperties.plan === 'free' && step.difficulty === 'advanced') {
      personalizedStep.difficulty = 'intermediate';
      personalizedStep.content += '\n\n(Note: Some advanced features may require a paid plan)';
    }

    // Add personalized resources based on user role
    if (userProperties.role === 'admin') {
      personalizedStep.resources.push({
        type: 'documentation',
        title: 'Admin Configuration Guide',
        url: '/docs/admin-configuration',
        description: 'Learn how to configure this feature for your team'
      });
    }

    return personalizedStep;
  }

  private shouldSkipStep(step: AdaptiveTourStep, userProperties: UserProperties): boolean {
    const conditions = step.skipConditions;
    
    if (!conditions) return false;

    // Check segments
    if (conditions.segments && conditions.segments.length > 0) {
      const hasMatchingSegment = conditions.segments.some((segment: string) => 
        userProperties.segments.includes(segment)
      );
      if (hasMatchingSegment) return true;
    }

    // Check roles
    if (conditions.roles && conditions.roles.length > 0) {
      if (conditions.roles.includes(userProperties.role)) return true;
    }

    // Check plans
    if (conditions.plans && conditions.plans.length > 0) {
      if (conditions.plans.includes(userProperties.plan)) return true;
    }

    // Check custom properties
    if (conditions.customProperties) {
      for (const [key, value] of Object.entries(conditions.customProperties)) {
        const userValue = userProperties.customProperties[key];
        if (userValue === value) return true;
      }
    }

    return false;
  }

  private canSkipStep(step: AdaptiveTourStep, userProperties: UserProperties): boolean {
    // Users can always skip steps, but some steps might be recommended based on their properties
    return true;
  }

  private getFirstStepId(tour: AdaptiveTour, userProperties: UserProperties, progress: UserTourProgress): string {
    if (tour.isAdaptive && tour.adaptivePaths.length > 0) {
      const bestPath = this.selectBestAdaptivePath(tour.adaptivePaths, userProperties);
      if (bestPath && bestPath.stepOrder.length > 0) {
        return bestPath.stepOrder[0];
      }
    }

    // Fall back to default path
    return tour.defaultPath[0] || tour.steps[0]?.id || '';
  }

  private getNextStepId(currentStep: AdaptiveTourStep, userProperties: UserProperties, progress: UserTourProgress): string | null {
    // Check conditional next steps
    for (const conditional of currentStep.nextSteps.conditional) {
      if (this.evaluateCondition(conditional.condition, userProperties, progress)) {
        return conditional.stepId;
      }
    }

    // Return default next step
    return currentStep.nextSteps.default;
  }

  private evaluateCondition(condition: string, userProperties: UserProperties, progress: UserTourProgress): boolean {
    // Simple condition evaluation (can be enhanced)
    const conditions = condition.split(' AND ');
    
    return conditions.every(cond => {
      const [field, operator, value] = cond.trim().split(' ');
      const fieldValue = this.getFieldValue(field, userProperties, progress);
      
      switch (operator) {
        case '==':
          return fieldValue === value;
        case '!=':
          return fieldValue !== value;
        case '>':
          return Number(fieldValue) > Number(value);
        case '<':
          return Number(fieldValue) < Number(value);
        case 'contains':
          return Array.isArray(fieldValue) && fieldValue.includes(value);
        default:
          return false;
      }
    });
  }

  private getFieldValue(field: string, userProperties: UserProperties, progress: UserTourProgress): any {
    if (field.startsWith('user.')) {
      const userField = field.substring(5);
      return (userProperties as any)[userField];
    } else if (field.startsWith('progress.')) {
      const progressField = field.substring(9);
      return (progress as any)[progressField];
    }
    return undefined;
  }

  private selectBestAdaptivePath(paths: any[], userProperties: UserProperties): any | null {
    let bestPath = null;
    let highestScore = 0;

    for (const path of paths) {
      let score = 0;
      
      // Check segments
      if (path.conditions.segments && path.conditions.segments.length > 0) {
        const matchingSegments = path.conditions.segments.filter((segment: string) => 
          userProperties.segments.includes(segment)
        );
        score += matchingSegments.length * 2;
      }

      // Check roles
      if (path.conditions.roles && path.conditions.roles.includes(userProperties.role)) {
        score += 3;
      }

      // Check plans
      if (path.conditions.plans && path.conditions.plans.includes(userProperties.plan)) {
        score += 2;
      }

      // Check experience level
      if (path.conditions.experience && path.conditions.experience.length > 0) {
        const userExperience = this.getUserExperienceLevel(userProperties);
        if (path.conditions.experience.includes(userExperience)) {
          score += 4;
        }
      }

      if (score > highestScore) {
        highestScore = score;
        bestPath = path;
      }
    }

    return bestPath;
  }

  private getUserExperienceLevel(userProperties: UserProperties): string {
    // Determine experience level based on user properties
    const completedToursCount = userProperties.customProperties.completedToursCount || 0;
    const accountAge = userProperties.customProperties.accountAge || 0;
    
    if (completedToursCount >= 10 || accountAge >= 365) {
      return 'advanced';
    } else if (completedToursCount >= 3 || accountAge >= 30) {
      return 'intermediate';
    } else {
      return 'beginner';
    }
  }

  private applyPathCustomizations(tour: AdaptiveTour, customizations: Record<string, any>): void {
    // Apply customizations to tour steps
    for (const [stepId, customization] of Object.entries(customizations)) {
      const step = tour.steps.find(s => s.id === stepId);
      if (step && typeof customization === 'object') {
        Object.assign(step, customization);
      }
    }
  }

  private calculateTourScore(tour: AdaptiveTour, userProperties: UserProperties): number {
    let score = 0;

    // Base score
    score += 10;

    // Segment matching
    if (tour.adaptivePaths.length > 0) {
      const bestPath = this.selectBestAdaptivePath(tour.adaptivePaths, userProperties);
      if (bestPath) {
        score += 20;
      }
    }

    // Difficulty matching
    const userExperience = this.getUserExperienceLevel(userProperties);
    const tourDifficulty = this.calculateTourDifficulty(tour, tour.defaultPath);
    
    if (userExperience === tourDifficulty) {
      score += 15;
    } else if (Math.abs(this.getDifficultyLevel(userExperience) - this.getDifficultyLevel(tourDifficulty)) === 1) {
      score += 5;
    }

    // Prerequisites matching
    const userHasPrerequisites = tour.steps.every(step => 
      !step.prerequisites || step.prerequisites.every(prereq => 
        userProperties.customProperties[prereq] === true
      )
    );
    
    if (userHasPrerequisites) {
      score += 10;
    }

    return Math.max(0, score);
  }

  private getDifficultyLevel(difficulty: string): number {
    switch (difficulty) {
      case 'beginner': return 1;
      case 'intermediate': return 2;
      case 'advanced': return 3;
      default: return 2;
    }
  }

  private calculateTourDifficulty(tour: AdaptiveTour, path: string[]): string {
    const relevantSteps = tour.steps.filter(step => path.includes(step.id));
    if (relevantSteps.length === 0) return 'intermediate';

    const totalDifficulty = relevantSteps.reduce((sum, step) => 
      sum + this.getDifficultyLevel(step.difficulty), 0
    );
    const averageDifficulty = totalDifficulty / relevantSteps.length;

    if (averageDifficulty <= 1.5) return 'beginner';
    if (averageDifficulty <= 2.5) return 'intermediate';
    return 'advanced';
  }

  private getSuggestedPath(tour: AdaptiveTour, userProperties: UserProperties): string[] {
    if (tour.isAdaptive && tour.adaptivePaths.length > 0) {
      const bestPath = this.selectBestAdaptivePath(tour.adaptivePaths, userProperties);
      return bestPath ? bestPath.stepOrder : tour.defaultPath;
    }
    return tour.defaultPath;
  }

  private calculateEstimatedTime(tour: AdaptiveTour, path: string[]): number {
    return tour.steps
      .filter(step => path.includes(step.id))
      .reduce((total, step) => total + (step.estimatedTime || 5), 0);
  }

  private getRecommendationReasons(tour: AdaptiveTour, userProperties: UserProperties, score: number): string[] {
    const reasons: string[] = [];

    if (score >= 30) {
      reasons.push('Highly recommended based on your profile');
    } else if (score >= 20) {
      reasons.push('Good match for your experience level');
    }

    const userExperience = this.getUserExperienceLevel(userProperties);
    const tourDifficulty = this.calculateTourDifficulty(tour, tour.defaultPath);
    
    if (userExperience === tourDifficulty) {
      reasons.push('Matches your experience level');
    }

    if (tour.adaptivePaths.length > 0) {
      reasons.push('Adaptive learning path available');
    }

    return reasons;
  }

  private parseAdaptiveTour(data: any): AdaptiveTour {
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      steps: JSON.parse(data.steps || '[]'),
      adaptivePaths: JSON.parse(data.adaptive_paths || '[]'),
      defaultPath: JSON.parse(data.default_path || '[]'),
      isAdaptive: data.is_adaptive !== false
    };
  }

  private parseUserTourProgress(data: any): UserTourProgress {
    return {
      userId: data.user_id,
      tourId: data.tour_id,
      currentStepId: data.current_step_id,
      completedSteps: JSON.parse(data.completed_steps || '[]'),
      skippedSteps: JSON.parse(data.skipped_steps || '[]'),
      timeSpent: JSON.parse(data.time_spent || '{}'),
      interactions: JSON.parse(data.interactions || '{}'),
      path: JSON.parse(data.path || '[]'),
      startTime: data.start_time,
      lastActivityTime: data.last_activity_time,
      isCompleted: data.is_completed,
      completionTime: data.completion_time
    };
  }

  private async saveUserTourProgress(progress: UserTourProgress): Promise<void> {
    try {
      const { error } = await this.supabaseService.upsert('user_tour_progress', {
        user_id: progress.userId,
        tour_id: progress.tourId,
        current_step_id: progress.currentStepId,
        completed_steps: JSON.stringify(progress.completedSteps),
        skipped_steps: JSON.stringify(progress.skippedSteps),
        time_spent: JSON.stringify(progress.timeSpent),
        interactions: JSON.stringify(progress.interactions),
        path: JSON.stringify(progress.path),
        start_time: progress.startTime,
        last_activity_time: progress.lastActivityTime,
        is_completed: progress.isCompleted,
        completion_time: progress.completionTime,
        updated_at: new Date().toISOString()
      });

      if (error) {
        console.error('Error saving user tour progress:', error);
      }
    } catch (error) {
      console.error('Error saving user tour progress:', error);
    }
  }

  // Utility methods
  async resetTourProgress(tourId: string, userId: string): Promise<void> {
    const progress: UserTourProgress = {
      userId,
      tourId,
      currentStepId: '',
      completedSteps: [],
      skippedSteps: [],
      timeSpent: {},
      interactions: {},
      path: [],
      startTime: new Date().toISOString(),
      lastActivityTime: new Date().toISOString(),
      isCompleted: false
    };

    await this.saveUserTourProgress(progress);
    this.userProgress.set(`${userId}-${tourId}`, progress);
  }

  async getTourAnalytics(tourId: string): Promise<any> {
    try {
      const { data, error } = await this.supabaseService.select('user_tour_progress', { tour_id: tourId });
      if (error) {
        console.error('Error getting tour analytics:', error);
        return null;
      }

      const progress = (data || []).map((p: any) => this.parseUserTourProgress(p));
      
      return {
        totalUsers: progress.length,
        completedUsers: progress.filter(p => p.isCompleted).length,
        averageCompletionTime: this.calculateAverageCompletionTime(progress),
        stepAnalytics: this.calculateStepAnalytics(tourId, progress),
        pathAnalytics: this.calculatePathAnalytics(progress)
      };
    } catch (error) {
      console.error('Error getting tour analytics:', error);
      return null;
    }
  }

  private calculateAverageCompletionTime(progress: UserTourProgress[]): number {
    const completedProgress = progress.filter(p => p.isCompleted && p.completionTime);
    if (completedProgress.length === 0) return 0;

    const totalTime = completedProgress.reduce((sum, p) => {
      const start = new Date(p.startTime).getTime();
      const end = new Date(p.completionTime!).getTime();
      return sum + (end - start);
    }, 0);

    return Math.round(totalTime / completedProgress.length / (1000 * 60)); // minutes
  }

  private calculateStepAnalytics(tourId: string, progress: UserTourProgress[]): any {
    const tour = this.tourCache.get(tourId);
    if (!tour) return {};

    const stepStats: Record<string, any> = {};

    tour.steps.forEach(step => {
      const completions = progress.filter(p => p.completedSteps.includes(step.id)).length;
      const skips = progress.filter(p => p.skippedSteps.includes(step.id)).length;
      const total = progress.length;

      stepStats[step.id] = {
        stepName: step.title,
        completions,
        skips,
        total,
        completionRate: total > 0 ? (completions / total) * 100 : 0,
        skipRate: total > 0 ? (skips / total) * 100 : 0
      };
    });

    return stepStats;
  }

  private calculatePathAnalytics(progress: UserTourProgress[]): any {
    const pathCounts: Record<string, number> = {};

    progress.forEach(p => {
      const pathKey = p.path.join(' -> ');
      pathCounts[pathKey] = (pathCounts[pathKey] || 0) + 1;
    });

    return Object.entries(pathCounts)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count);
  }
}
