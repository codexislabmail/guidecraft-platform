# GuideCraft SDK Documentation

## Overview
The GuideCraft SDK is a lightweight JavaScript library that enables interactive tours and announcements on any website.

## Installation
Include the SDK in your HTML:
```html
<script src="https://your-domain.com/guidecraft-sdk.js"></script>
```

## Initialization
```javascript
GuideCraft.init({
  apiKey: "your-api-key",
  userId: "user-123", // optional
  userProperties: { // optional
    plan: "premium",
    role: "admin"
  }
});
```

## Features

### 1. Tour Management
- **Auto-triggering**: Tours can trigger on page load, first visit, or element click
- **Step navigation**: Previous/Next buttons with keyboard support
- **Target highlighting**: Visual emphasis on target elements
- **Template support**: Custom styling for tour steps
- **Positioning**: Smart positioning relative to target elements

### 2. Announcements
- **Multiple types**: Banner, Modal, Slideout, Tooltip
- **Targeting**: Page-specific and user-segment targeting
- **Actions**: Custom buttons with tracking
- **Dismissal**: User dismiss tracking

### 3. Analytics
- **Event tracking**: All user interactions are tracked
- **Queue system**: Events are queued and sent in batches
- **Offline support**: Events cached when offline
- **Real-time**: Batched every 10 events or 30 seconds

## API Reference

### Methods

#### `GuideCraft.init(options)`
Initialize the SDK with configuration options.

**Parameters:**
- `options.apiKey` (string, required): Your GuideCraft API key
- `options.userId` (string, optional): Current user ID
- `options.userProperties` (object, optional): Additional user properties

**Returns:** `boolean` - Success status

#### `GuideCraft.startTour(tourId)`
Start a specific tour by ID.

**Parameters:**
- `tourId` (string): ID of the tour to start

**Returns:** `boolean` - Success status

#### `GuideCraft.showAnnouncement(announcementId)`
Show a specific announcement by ID.

**Parameters:**
- `announcementId` (string): ID of the announcement to show

**Returns:** `boolean` - Success status

#### `GuideCraft.nextStep()`
Navigate to the next step in the current tour.

#### `GuideCraft.previousStep()`
Navigate to the previous step in the current tour.

#### `GuideCraft.completeTour()`
Complete the current tour and track completion.

#### `GuideCraft.skipTour()`
Skip the current tour and track the skip event.

#### `GuideCraft.getTours()`
Get all available tours.

**Returns:** `Array` - Array of tour objects

#### `GuideCraft.getAnnouncements()`
Get all available announcements.

**Returns:** `Array` - Array of announcement objects

#### `GuideCraft.isInitialized()`
Check if the SDK is properly initialized.

**Returns:** `boolean` - Initialization status

### Analytics Events

The SDK automatically tracks the following events:

#### Tour Events
- `tour_started`: When a user starts a tour
- `step_viewed`: When a step is displayed
- `step_completed`: When a user completes a step
- `tour_completed`: When a user completes a tour
- `tour_skipped`: When a user skips a tour

#### Announcement Events
- `announcement_shown`: When an announcement is displayed
- `announcement_clicked`: When a user clicks an announcement action
- `announcement_dismissed`: When a user dismisses an announcement

## Styling

The SDK includes default styles that can be customized by overriding CSS classes:

### Tour Classes
- `.guidecraft-step`: Main tour step container
- `.guidecraft-tooltip`: Tooltip style step
- `.guidecraft-content`: Step content area
- `.guidecraft-actions`: Navigation buttons
- `.guidecraft-highlight`: Highlighted target element

### Announcement Classes
- `.guidecraft-banner`: Top banner announcement
- `.guidecraft-modal`: Modal announcement
- `.guidecraft-slideout`: Side slideout announcement
- `.guidecraft-tooltip-announcement`: Tooltip announcement

## Configuration

### Tour Triggers
Tours can be configured with different triggers:
- `manual`: Started programmatically
- `on_first_visit`: Started on first visit only
- `on_page_load`: Started every page load
- `on_element_click`: Started when target element is clicked

### Step Positioning
Steps can be positioned relative to target elements:
- `top`: Above the target
- `bottom`: Below the target
- `left`: To the left of target
- `right`: To the right of target
- `center`: Centered on target

### Announcement Types
- `banner`: Full-width top banner
- `modal`: Centered modal overlay
- `slideout`: Slide-out panel from right
- `tooltip`: Small tooltip-style notification

## Example Usage

```html
<!DOCTYPE html>
<html>
<head>
    <title>GuideCraft Example</title>
    <script src="guidecraft-sdk.js"></script>
</head>
<body>
    <div id="welcome-button">Start Tour</div>
    
    <script>
        // Initialize GuideCraft
        GuideCraft.init({
            apiKey: "your-api-key-here",
            userId: "user-123"
        });
        
        // Start tour on button click
        document.getElementById('welcome-button').addEventListener('click', function() {
            GuideCraft.startTour('tour-123');
        });
    </script>
</body>
</html>
```

## Browser Support

The GuideCraft SDK supports all modern browsers:
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Security

- All API communications use HTTPS
- API keys are validated server-side
- User data is encrypted in transit
- No sensitive data stored in localStorage

## Performance

- Lightweight: ~15KB minified
- Lazy loading: Tours loaded on demand
- Efficient caching: 10-minute cache duration
- Batched analytics: Reduced network requests
