/**
 * GuideCraft SDK - Client-side JavaScript library for interactive tours and announcements
 * Version: 1.0.0
 */

(function(window, document) {
  'use strict';

  // Cache configuration
  const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes in milliseconds
  const CACHE_KEY = 'guidecraft_cache';
  const ANALYTICS_QUEUE_KEY = 'guidecraft_analytics_queue';

  // SDK state
  let config = null;
  let tours = [];
  let announcements = [];
  let currentTour = null;
  let currentStep = 0;
  let isInitialized = false;

  // Analytics queue
  let analyticsQueue = [];

  /**
   * Main GuideCraft SDK object
   */
  const GuideCraft = {
    /**
     * Initialize the SDK
     * @param {Object} options - Configuration options
     * @param {string} options.apiKey - Your GuideCraft API key
     * @param {string} options.userId - Current user ID (optional)
     * @param {Object} options.userProperties - Additional user properties (optional)
     */
    init: function(options) {
      if (!options || !options.apiKey) {
        console.error('GuideCraft: API key is required');
        return false;
      }

      config = {
        apiKey: options.apiKey,
        userId: options.userId || null,
        userProperties: options.userProperties || {},
        supabaseUrl: 'https://your-project.supabase.co', // Replace with actual Supabase URL
        supabaseAnonKey: 'your-anon-key' // Replace with actual Supabase anon key
      };

      // Load cached data
      this.loadCachedData();
      
      // Load analytics queue
      this.loadAnalyticsQueue();

      // Initialize
      return this.initialize();
    },

    /**
     * Initialize the SDK after configuration
     */
    initialize: async function() {
      try {
        // Validate API key
        const isValid = await this.validateApiKey();
        if (!isValid) {
          console.error('GuideCraft: Invalid API key');
          return false;
        }

        // Fetch tours and announcements
        await this.fetchData();
        
        // Process any queued analytics
        this.processAnalyticsQueue();

        // Start tour if auto-triggered
        this.checkAutoTriggers();

        isInitialized = true;
        console.log('GuideCraft: SDK initialized successfully');
        return true;

      } catch (error) {
        console.error('GuideCraft: Initialization failed', error);
        return false;
      }
    },

    /**
     * Validate API key with Supabase
     */
    validateApiKey: async function() {
      try {
        const response = await fetch(`${config.supabaseUrl}/rest/v1/api_keys?api_key=eq.${config.apiKey}`, {
          headers: {
            'apikey': config.supabaseAnonKey,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          return false;
        }

        const data = await response.json();
        return data && data.length > 0 && data[0].status === 'active';
      } catch (error) {
        console.error('GuideCraft: API key validation failed', error);
        return false;
      }
    },

    /**
     * Fetch tours and announcements from Supabase
     */
    fetchData: async function() {
      try {
        const [toursData, announcementsData] = await Promise.all([
          this.fetchTours(),
          this.fetchAnnouncements()
        ]);

        tours = toursData || [];
        announcements = announcementsData || [];

        // Cache the data
        this.cacheData();

      } catch (error) {
        console.error('GuideCraft: Failed to fetch data', error);
      }
    },

    /**
     * Fetch active tours
     */
    fetchTours: async function() {
      try {
        const response = await fetch(`${config.supabaseUrl}/rest/v1/tours?status=eq.active&order=created_at.desc`, {
          headers: {
            'apikey': config.supabaseAnonKey,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch tours');
        }

        const tours = await response.json();
        
        // Fetch steps for each tour
        for (const tour of tours) {
          const stepsResponse = await fetch(`${config.supabaseUrl}/rest/v1/tour_steps?tour_id=eq.${tour.id}&order=step_order.asc`, {
            headers: {
              'apikey': config.supabaseAnonKey,
              'Content-Type': 'application/json'
            }
          });

          if (stepsResponse.ok) {
            tour.steps = await stepsResponse.json();
          }
        }

        return tours;
      } catch (error) {
        console.error('GuideCraft: Failed to fetch tours', error);
        return [];
      }
    },

    /**
     * Fetch active announcements
     */
    fetchAnnouncements: async function() {
      try {
        const response = await fetch(`${config.supabaseUrl}/rest/v1/announcements?status=eq.active&order=created_at.desc`, {
          headers: {
            'apikey': config.supabaseAnonKey,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch announcements');
        }

        return await response.json();
      } catch (error) {
        console.error('GuideCraft: Failed to fetch announcements', error);
        return [];
      }
    },

    /**
     * Cache data in localStorage
     */
    cacheData: function() {
      const cacheData = {
        tours: tours,
        announcements: announcements,
        timestamp: Date.now()
      };

      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      } catch (error) {
        console.error('GuideCraft: Failed to cache data', error);
      }
    },

    /**
     * Load cached data from localStorage
     */
    loadCachedData: function() {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (!cached) return;

        const cacheData = JSON.parse(cached);
        const now = Date.now();

        // Check if cache is still valid
        if (now - cacheData.timestamp < CACHE_DURATION) {
          tours = cacheData.tours || [];
          announcements = cacheData.announcements || [];
          console.log('GuideCraft: Loaded data from cache');
        }
      } catch (error) {
        console.error('GuideCraft: Failed to load cached data', error);
      }
    },

    /**
     * Load analytics queue from localStorage
     */
    loadAnalyticsQueue: function() {
      try {
        const queued = localStorage.getItem(ANALYTICS_QUEUE_KEY);
        if (queued) {
          analyticsQueue = JSON.parse(queued);
        }
      } catch (error) {
        console.error('GuideCraft: Failed to load analytics queue', error);
      }
    },

    /**
     * Save analytics queue to localStorage
     */
    saveAnalyticsQueue: function() {
      try {
        localStorage.setItem(ANALYTICS_QUEUE_KEY, JSON.stringify(analyticsQueue));
      } catch (error) {
        console.error('GuideCraft: Failed to save analytics queue', error);
      }
    },

    /**
     * Process queued analytics events
     */
    processAnalyticsQueue: async function() {
      if (analyticsQueue.length === 0) return;

      const events = [...analyticsQueue];
      analyticsQueue = [];
      this.saveAnalyticsQueue();

      try {
        await fetch(`${config.supabaseUrl}/rest/v1/analytics_events`, {
          method: 'POST',
          headers: {
            'apikey': config.supabaseAnonKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(events)
        });
      } catch (error) {
        console.error('GuideCraft: Failed to send analytics', error);
        // Re-queue events on failure
        analyticsQueue = [...events, ...analyticsQueue];
        this.saveAnalyticsQueue();
      }
    },

    /**
     * Track analytics event
     */
    track: function(eventType, data) {
      const event = {
        event_type: eventType,
        data: data || {},
        user_id: config.userId,
        api_key: config.apiKey,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        user_agent: navigator.userAgent
      };

      analyticsQueue.push(event);
      this.saveAnalyticsQueue();

      // Process queue every 10 events or every 30 seconds
      if (analyticsQueue.length >= 10) {
        setTimeout(() => this.processAnalyticsQueue(), 100);
      }
    },

    /**
     * Check for auto-triggered tours
     */
    checkAutoTriggers: function() {
      // Check for tours that should trigger on page load
      const autoTours = tours.filter(tour => 
        tour.trigger === 'on_page_load' || tour.trigger === 'on_first_visit'
      );

      for (const tour of autoTours) {
        if (tour.trigger === 'on_first_visit') {
          const hasVisited = localStorage.getItem(`guidecraft_tour_${tour.id}_visited`);
          if (hasVisited) continue;
          localStorage.setItem(`guidecraft_tour_${tour.id}_visited`, 'true');
        }

        if (tour.target_selector) {
          const target = document.querySelector(tour.target_selector);
          if (target) {
            this.startTour(tour.id);
            break;
          }
        } else {
          this.startTour(tour.id);
          break;
        }
      }
    },

    /**
     * Start a tour
     */
    startTour: function(tourId) {
      const tour = tours.find(t => t.id === tourId);
      if (!tour) {
        console.error('GuideCraft: Tour not found', tourId);
        return false;
      }

      currentTour = tour;
      currentStep = 0;

      this.track('tour_started', {
        tour_id: tourId,
        tour_name: tour.name
      });

      this.showCurrentStep();
      return true;
    },

    /**
     * Show current step of tour
     */
    showCurrentStep: function() {
      if (!currentTour || currentStep >= currentTour.steps.length) {
        this.completeTour();
        return;
      }

      const step = currentTour.steps[currentStep];
      this.track('step_viewed', {
        tour_id: currentTour.id,
        step_id: step.id,
        step_order: currentStep
      });

      this.createStepElement(step);
    },

    /**
     * Create step element and show it
     */
    createStepElement: function(step) {
      // Remove existing step elements
      this.removeStepElements();

      const stepElement = document.createElement('div');
      stepElement.className = 'guidecraft-step';
      stepElement.setAttribute('data-step-id', step.id);

      // Apply template if specified
      if (step.template_id) {
        // Apply template styling
        stepElement.innerHTML = this.applyTemplate(step);
      } else {
        // Default step styling
        stepElement.innerHTML = `
          <div class="guidecraft-tooltip" data-position="${step.position || 'bottom'}">
            <div class="guidecraft-content">
              <h3>${step.title || 'Step ' + (currentStep + 1)}</h3>
              <p>${step.content}</p>
              <div class="guidecraft-actions">
                ${currentStep > 0 ? '<button class="guidecraft-btn guidecraft-btn-secondary" onclick="GuideCraft.previousStep()">Previous</button>' : ''}
                <button class="guidecraft-btn guidecraft-btn-primary" onclick="GuideCraft.nextStep()">${currentStep === currentTour.steps.length - 1 ? 'Finish' : 'Next'}</button>
              </div>
            </div>
            <div class="guidecraft-arrow"></div>
          </div>
        `;
      }

      // Position the step
      if (step.target_selector) {
        const target = document.querySelector(step.target_selector);
        if (target) {
          this.positionStepElement(stepElement, target, step.position);
        }
      } else {
        // Center on screen
        stepElement.style.position = 'fixed';
        stepElement.style.top = '50%';
        stepElement.style.left = '50%';
        stepElement.style.transform = 'translate(-50%, -50%)';
      }

      document.body.appendChild(stepElement);

      // Highlight target element if specified
      if (step.target_selector) {
        const target = document.querySelector(step.target_selector);
        if (target) {
          target.classList.add('guidecraft-highlight');
        }
      }
    },

    /**
     * Position step element relative to target
     */
    positionStepElement: function(stepElement, target, position) {
      const rect = target.getBoundingClientRect();
      const stepRect = stepElement.getBoundingClientRect();

      stepElement.style.position = 'absolute';

      switch (position) {
        case 'top':
          stepElement.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
          stepElement.style.left = (rect.left + rect.width / 2 - stepRect.width / 2) + 'px';
          break;
        case 'bottom':
          stepElement.style.top = (rect.bottom + 10) + 'px';
          stepElement.style.left = (rect.left + rect.width / 2 - stepRect.width / 2) + 'px';
          break;
        case 'left':
          stepElement.style.top = (rect.top + rect.height / 2 - stepRect.height / 2) + 'px';
          stepElement.style.right = (window.innerWidth - rect.left + 10) + 'px';
          break;
        case 'right':
          stepElement.style.top = (rect.top + rect.height / 2 - stepRect.height / 2) + 'px';
          stepElement.style.left = (rect.right + 10) + 'px';
          break;
        case 'center':
          stepElement.style.top = (rect.top + rect.height / 2 - stepRect.height / 2) + 'px';
          stepElement.style.left = (rect.left + rect.width / 2 - stepRect.width / 2) + 'px';
          break;
        default:
          stepElement.style.top = (rect.bottom + 10) + 'px';
          stepElement.style.left = (rect.left + rect.width / 2 - stepRect.width / 2) + 'px';
      }
    },

    /**
     * Apply template to step
     */
    applyTemplate: function(step) {
      // This would apply the template styling and content
      // For now, return default content
      return `
        <div class="guidecraft-template">
          <h3>${step.title || 'Step ' + (currentStep + 1)}</h3>
          <p>${step.content}</p>
          <div class="guidecraft-actions">
            ${currentStep > 0 ? '<button class="guidecraft-btn guidecraft-btn-secondary" onclick="GuideCraft.previousStep()">Previous</button>' : ''}
            <button class="guidecraft-btn guidecraft-btn-primary" onclick="GuideCraft.nextStep()">${currentStep === currentTour.steps.length - 1 ? 'Finish' : 'Next'}</button>
          </div>
        </div>
      `;
    },

    /**
     * Remove step elements
     */
    removeStepElements: function() {
      const steps = document.querySelectorAll('.guidecraft-step');
      steps.forEach(step => step.remove());

      const highlights = document.querySelectorAll('.guidecraft-highlight');
      highlights.forEach(el => el.classList.remove('guidecraft-highlight'));
    },

    /**
     * Go to next step
     */
    nextStep: function() {
      if (!currentTour) return;

      this.track('step_completed', {
        tour_id: currentTour.id,
        step_id: currentTour.steps[currentStep].id,
        step_order: currentStep
      });

      currentStep++;
      this.showCurrentStep();
    },

    /**
     * Go to previous step
     */
    previousStep: function() {
      if (!currentTour || currentStep === 0) return;

      currentStep--;
      this.showCurrentStep();
    },

    /**
     * Complete current tour
     */
    completeTour: function() {
      if (!currentTour) return;

      this.track('tour_completed', {
        tour_id: currentTour.id,
        tour_name: currentTour.name
      });

      this.removeStepElements();
      currentTour = null;
      currentStep = 0;
    },

    /**
     * Skip current tour
     */
    skipTour: function() {
      if (!currentTour) return;

      this.track('tour_skipped', {
        tour_id: currentTour.id,
        tour_name: currentTour.name,
        current_step: currentStep
      });

      this.removeStepElements();
      currentTour = null;
      currentStep = 0;
    },

    /**
     * Show announcement
     */
    showAnnouncement: function(announcementId) {
      const announcement = announcements.find(a => a.id === announcementId);
      if (!announcement) {
        console.error('GuideCraft: Announcement not found', announcementId);
        return false;
      }

      this.track('announcement_shown', {
        announcement_id: announcementId,
        announcement_type: announcement.type
      });

      this.createAnnouncementElement(announcement);
      return true;
    },

    /**
     * Create announcement element
     */
    createAnnouncementElement: function(announcement) {
      const element = document.createElement('div');
      element.className = `guidecraft-announcement guidecraft-announcement-${announcement.type}`;
      element.setAttribute('data-announcement-id', announcement.id);

      let content = '';
      switch (announcement.type) {
        case 'banner':
          content = `
            <div class="guidecraft-banner">
              <div class="guidecraft-banner-content">
                <h4>${announcement.title}</h4>
                <p>${announcement.content}</p>
                <button class="guidecraft-close" onclick="GuideCraft.dismissAnnouncement('${announcement.id}')">&times;</button>
              </div>
            </div>
          `;
          break;
        case 'modal':
          content = `
            <div class="guidecraft-modal-overlay">
              <div class="guidecraft-modal">
                <div class="guidecraft-modal-header">
                  <h3>${announcement.title}</h3>
                  <button class="guidecraft-close" onclick="GuideCraft.dismissAnnouncement('${announcement.id}')">&times;</button>
                </div>
                <div class="guidecraft-modal-body">
                  <p>${announcement.content}</p>
                  ${announcement.actions ? this.renderAnnouncementActions(announcement.actions) : ''}
                </div>
              </div>
            </div>
          `;
          break;
        case 'slideout':
          content = `
            <div class="guidecraft-slideout">
              <div class="guidecraft-slideout-content">
                <h4>${announcement.title}</h4>
                <p>${announcement.content}</p>
                <button class="guidecraft-close" onclick="GuideCraft.dismissAnnouncement('${announcement.id}')">&times;</button>
              </div>
            </div>
          `;
          break;
        case 'tooltip':
          content = `
            <div class="guidecraft-tooltip-announcement">
              <div class="guidecraft-tooltip-content">
                <h4>${announcement.title}</h4>
                <p>${announcement.content}</p>
              </div>
            </div>
          `;
          break;
      }

      element.innerHTML = content;
      document.body.appendChild(element);
    },

    /**
     * Render announcement actions
     */
    renderAnnouncementActions: function(actions) {
      return actions.map(action => 
        `<button class="guidecraft-btn guidecraft-btn-primary" onclick="GuideCraft.clickAnnouncementAction('${action.action}', '${action.text}')">${action.text}</button>`
      ).join('');
    },

    /**
     * Dismiss announcement
     */
    dismissAnnouncement: function(announcementId) {
      this.track('announcement_dismissed', {
        announcement_id: announcementId
      });

      const element = document.querySelector(`[data-announcement-id="${announcementId}"]`);
      if (element) {
        element.remove();
      }
    },

    /**
     * Click announcement action
     */
    clickAnnouncementAction: function(action, text) {
      this.track('announcement_clicked', {
        action: action,
        text: text
      });
    },

    /**
     * Get available tours
     */
    getTours: function() {
      return tours;
    },

    /**
     * Get available announcements
     */
    getAnnouncements: function() {
      return announcements;
    },

    /**
     * Check if SDK is initialized
     */
    isInitialized: function() {
      return isInitialized;
    }
  };

  // Add default CSS styles
  const defaultStyles = `
    .guidecraft-step {
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .guidecraft-tooltip {
      background: #fff;
      border: 1px solid #e1e5e9;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      max-width: 300px;
      padding: 16px;
    }

    .guidecraft-content h3 {
      margin: 0 0 8px 0;
      font-size: 16px;
      font-weight: 600;
      color: #1a202c;
    }

    .guidecraft-content p {
      margin: 0 0 16px 0;
      font-size: 14px;
      color: #4a5568;
      line-height: 1.5;
    }

    .guidecraft-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }

    .guidecraft-btn {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    .guidecraft-btn-primary {
      background: #3182ce;
      color: white;
    }

    .guidecraft-btn-primary:hover {
      background: #2c5282;
    }

    .guidecraft-btn-secondary {
      background: #e2e8f0;
      color: #4a5568;
    }

    .guidecraft-btn-secondary:hover {
      background: #cbd5e0;
    }

    .guidecraft-highlight {
      position: relative;
      box-shadow: 0 0 0 3px #3182ce;
      border-radius: 4px;
    }

    .guidecraft-announcement {
      z-index: 999998;
    }

    .guidecraft-banner {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      background: #3182ce;
      color: white;
      padding: 12px 16px;
      z-index: 999998;
    }

    .guidecraft-banner-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      max-width: 1200px;
      margin: 0 auto;
    }

    .guidecraft-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999998;
    }

    .guidecraft-modal {
      background: white;
      border-radius: 8px;
      max-width: 500px;
      width: 90%;
      max-height: 80vh;
      overflow-y: auto;
    }

    .guidecraft-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      border-bottom: 1px solid #e2e8f0;
    }

    .guidecraft-modal-body {
      padding: 16px;
    }

    .guidecraft-slideout {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 300px;
      background: white;
      box-shadow: -2px 0 8px rgba(0, 0, 0, 0.1);
      z-index: 999998;
      transform: translateX(100%);
      transition: transform 0.3s ease;
    }

    .guidecraft-slideout.show {
      transform: translateX(0);
    }

    .guidecraft-close {
      background: none;
      border: none;
      font-size: 18px;
      cursor: pointer;
      padding: 4px;
      color: #718096;
    }

    .guidecraft-close:hover {
      color: #2d3748;
    }
  `;

  // Inject default styles
  const styleElement = document.createElement('style');
  styleElement.textContent = defaultStyles;
  document.head.appendChild(styleElement);

  // Expose GuideCraft to global scope
  window.GuideCraft = GuideCraft;

})(window, document);
