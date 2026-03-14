import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Scheduling } from './scheduling';
import { SupabaseService } from '../../core/services/supabase.service';
import { of } from 'rxjs';

describe('Scheduling', () => {
  let component: Scheduling;
  let fixture: ComponentFixture<Scheduling>;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;

  beforeEach(async () => {
    mockSupabaseService = jasmine.createSpyObj('SupabaseService', ['select', 'insert', 'update', 'delete']);
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    mockSupabaseService.insert.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.update.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.delete.and.returnValue(Promise.resolve({ data: null, error: null }));

    await TestBed.configureTestingModule({
      imports: [Scheduling],
      providers: [
        { provide: SupabaseService, useValue: mockSupabaseService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Scheduling);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load data on init', async () => {
    const mockScheduledContent = [
      {
        id: '1',
        content_type: 'tour',
        content_id: 'tour-1',
        schedule_type: 'immediate',
        schedule_config: {},
        timezone: 'UTC',
        status: 'pending',
        next_run_at: '2023-01-01T00:00:00Z'
      }
    ];
    
    const mockTours = [
      { id: 'tour-1', name: 'Test Tour' },
      { id: 'tour-2', name: 'Another Tour' }
    ];
    
    const mockAnnouncements = [
      { id: 'ann-1', title: 'Test Announcement' },
      { id: 'ann-2', title: 'Another Announcement' }
    ];
    
    mockSupabaseService.select.withArgs('scheduled_content').and.returnValue(Promise.resolve({ data: mockScheduledContent, error: null }));
    mockSupabaseService.select.withArgs('tours').and.returnValue(Promise.resolve({ data: mockTours, error: null }));
    mockSupabaseService.select.withArgs('announcements').and.returnValue(Promise.resolve({ data: mockAnnouncements, error: null }));
    
    await component.loadData();
    
    expect(component.scheduledContent).toEqual(mockScheduledContent);
    expect(component.tours).toEqual(mockTours);
    expect(component.announcements).toEqual(mockAnnouncements);
    expect(mockSupabaseService.select).toHaveBeenCalledTimes(3);
  });

  it('should create schedule', () => {
    component.createSchedule();
    
    expect(component.showCreateModal).toBe(true);
    expect(component.contentForm.content_type).toBe('tour');
    expect(component.contentForm.schedule_type).toBe('immediate');
  });

  it('should edit schedule', () => {
    const mockContent = {
      id: '1',
      content_type: 'tour',
      content_id: 'tour-1',
      schedule_type: 'scheduled',
      schedule_config: {
        start_date: '2023-01-01',
        start_time: '10:00',
        timezone: 'UTC'
      },
      timezone: 'UTC',
      status: 'pending'
    };
    
    component.editSchedule(mockContent);
    
    expect(component.showEditModal).toBe(true);
    expect(component.editingContent).toEqual(mockContent);
    expect(component.contentForm.content_type).toBe('tour');
    expect(component.contentForm.content_id).toBe('tour-1');
    expect(component.contentForm.schedule_type).toBe('scheduled');
  });

  it('should delete schedule', () => {
    const mockContent = { id: '1', content_type: 'tour' };
    
    component.deleteSchedule(mockContent);
    
    expect(component.showDeleteModal).toBe(true);
    expect(component.contentToDelete).toEqual(mockContent);
  });

  it('should save new immediate schedule', async () => {
    component.contentForm.content_type = 'tour';
    component.contentForm.content_id = 'tour-1';
    component.contentForm.schedule_type = 'immediate';
    component.contentForm.timezone = 'UTC';
    component.showCreateModal = true;
    
    mockSupabaseService.insert.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.saveSchedule();
    
    expect(mockSupabaseService.insert).toHaveBeenCalledWith('scheduled_content', jasmine.objectContaining({
      content_type: 'tour',
      content_id: 'tour-1',
      schedule_type: 'immediate',
      timezone: 'UTC',
      status: 'pending'
    }));
    expect(component.showCreateModal).toBe(false);
  });

  it('should save new scheduled content with next run time', async () => {
    component.contentForm.content_type = 'announcement';
    component.contentForm.content_id = 'ann-1';
    component.contentForm.schedule_type = 'scheduled';
    component.contentForm.schedule_config = {
      start_date: '2023-01-01',
      start_time: '10:00',
      timezone: 'UTC'
    };
    component.contentForm.timezone = 'UTC';
    component.showCreateModal = true;
    
    mockSupabaseService.insert.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.saveSchedule();
    
    expect(mockSupabaseService.insert).toHaveBeenCalledWith('scheduled_content', jasmine.objectContaining({
      content_type: 'announcement',
      content_id: 'ann-1',
      schedule_type: 'scheduled',
      timezone: 'UTC',
      status: 'pending'
    }));
    expect(component.showCreateModal).toBe(false);
  });

  it('should update existing schedule', async () => {
    const mockContent = {
      id: '1',
      content_type: 'tour',
      content_id: 'tour-1',
      schedule_type: 'recurring',
      schedule_config: {
        recurring_pattern: {
          type: 'daily',
          interval: 1
        },
        timezone: 'UTC'
      },
      timezone: 'UTC',
      status: 'active'
    };
    
    component.editingContent = mockContent;
    component.contentForm = {
      content_type: 'tour',
      content_id: 'tour-1',
      schedule_type: 'recurring',
      schedule_config: {
        recurring_pattern: {
          type: 'weekly',
          interval: 1,
          days_of_week: [1, 3, 5]
        },
        timezone: 'UTC'
      },
      timezone: 'UTC',
      status: 'active'
    };
    component.showEditModal = true;
    
    mockSupabaseService.update.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.saveSchedule();
    
    expect(mockSupabaseService.update).toHaveBeenCalledWith('scheduled_content', jasmine.objectContaining({
      content_type: 'tour',
      content_id: 'tour-1',
      schedule_type: 'recurring',
      timezone: 'UTC',
      status: 'active'
    }), { id: '1' });
    expect(component.showEditModal).toBe(false);
  });

  it('should confirm delete', async () => {
    const mockContent = { id: '1', content_type: 'tour' };
    component.contentToDelete = mockContent;
    component.showDeleteModal = true;
    
    mockSupabaseService.delete.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.confirmDelete();
    
    expect(mockSupabaseService.delete).toHaveBeenCalledWith('scheduled_content', { id: '1' });
    expect(component.showDeleteModal).toBe(false);
    expect(component.contentToDelete).toBe(null);
  });

  it('should toggle schedule status', async () => {
    const mockContent = { id: '1', status: 'active' };
    
    mockSupabaseService.update.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.toggleScheduleStatus(mockContent);
    
    expect(mockSupabaseService.update).toHaveBeenCalledWith('scheduled_content', 
      { status: 'paused' }, 
      { id: '1' }
    );
  });

  it('should close modal', () => {
    component.showCreateModal = true;
    component.editingContent = { id: '1' };
    
    component.closeModal();
    
    expect(component.showCreateModal).toBe(false);
    expect(component.showEditModal).toBe(false);
    expect(component.editingContent).toBe(null);
  });

  it('should reset form', () => {
    component.contentForm.content_type = 'announcement';
    component.contentForm.content_id = 'ann-1';
    component.contentForm.schedule_type = 'recurring';
    component.contentToDelete = { id: '1' };
    
    component.resetForm();
    
    expect(component.contentForm.content_type).toBe('tour');
    expect(component.contentForm.content_id).toBe('');
    expect(component.contentForm.schedule_type).toBe('immediate');
    expect(component.contentToDelete).toBe(null);
  });

  it('should handle schedule type change', () => {
    component.contentForm.schedule_type = 'scheduled';
    component.onScheduleTypeChange();
    
    expect(component.contentForm.schedule_config).toEqual({
      start_date: '',
      start_time: '',
      end_date: '',
      end_time: '',
      timezone: 'UTC'
    });
    
    component.contentForm.schedule_type = 'recurring';
    component.onScheduleTypeChange();
    
    expect(component.contentForm.schedule_config).toEqual({
      recurring_pattern: {
        type: 'daily',
        interval: 1,
        days_of_week: [],
        day_of_month: 1
      },
      start_date: '',
      start_time: '',
      end_date: '',
      end_time: '',
      timezone: 'UTC'
    });
  });

  it('should handle recurring pattern change', () => {
    component.contentForm.schedule_type = 'recurring';
    component.contentForm.schedule_config = {
      recurring_pattern: {
        type: 'weekly',
        interval: 1,
        days_of_week: [1, 2, 3],
        day_of_month: 15
      }
    };
    
    component.onRecurringPatternChange();
    
    expect(component.contentForm.schedule_config.recurring_pattern?.days_of_week).toEqual([]);
    expect(component.contentForm.schedule_config.recurring_pattern?.day_of_month).toBe(1);
  });

  it('should handle day of week change', () => {
    component.contentForm.schedule_type = 'recurring';
    component.contentForm.schedule_config.recurring_pattern = {
      type: 'weekly',
      interval: 1,
      days_of_week: []
    };
    
    const mockEvent = {
      target: {
        value: '1',
        checked: true
      }
    } as any;
    
    component.onDayOfWeekChange(mockEvent, 1);
    
    expect(component.contentForm.schedule_config.recurring_pattern?.days_of_week).toContain(1);
    
    // Test unchecking
    mockEvent.target.checked = false;
    component.onDayOfWeekChange(mockEvent, 1);
    
    expect(component.contentForm.schedule_config.recurring_pattern?.days_of_week).not.toContain(1);
  });

  it('should get content type label', () => {
    expect(component.getContentTypeLabel('tour')).toBe('Tour');
    expect(component.getContentTypeLabel('announcement')).toBe('Announcement');
    expect(component.getContentTypeLabel('unknown')).toBe('unknown');
  });

  it('should get schedule type label', () => {
    expect(component.getScheduleTypeLabel('immediate')).toBe('Immediate');
    expect(component.getScheduleTypeLabel('scheduled')).toBe('Scheduled');
    expect(component.getScheduleTypeLabel('recurring')).toBe('Recurring');
    expect(component.getScheduleTypeLabel('unknown')).toBe('unknown');
  });

  it('should get timezone label', () => {
    expect(component.getTimezoneLabel('UTC')).toBe('UTC');
    expect(component.getTimezoneLabel('America/New_York')).toBe('Eastern Time (ET)');
    expect(component.getTimezoneLabel('unknown')).toBe('unknown');
  });

  it('should get status class', () => {
    expect(component.getStatusClass('active')).toBe('bg-green-100 text-green-800');
    expect(component.getStatusClass('paused')).toBe('bg-yellow-100 text-yellow-800');
    expect(component.getStatusClass('completed')).toBe('bg-blue-100 text-blue-800');
    expect(component.getStatusClass('failed')).toBe('bg-red-100 text-red-800');
    expect(component.getStatusClass('unknown')).toBe('bg-gray-100 text-gray-800');
  });

  it('should format date', () => {
    const dateString = '2023-01-01T10:00:00Z';
    const formatted = component.formatDate(dateString);
    
    expect(formatted).toContain('1/1/2023');
    expect(formatted).toContain('10:00:00');
    
    expect(component.formatDate('')).toBe('Not set');
  });

  it('should get content name for tour', () => {
    component.tours = [
      { id: 'tour-1', name: 'Test Tour' },
      { id: 'tour-2', name: 'Another Tour' }
    ];
    
    const content = { content_type: 'tour', content_id: 'tour-1' };
    const name = component.getContentName(content);
    
    expect(name).toBe('Test Tour');
  });

  it('should get content name for announcement', () => {
    component.announcements = [
      { id: 'ann-1', title: 'Test Announcement' },
      { id: 'ann-2', title: 'Another Announcement' }
    ];
    
    const content = { content_type: 'announcement', content_id: 'ann-1' };
    const name = component.getContentName(content);
    
    expect(name).toBe('Test Announcement');
  });

  it('should return unknown for missing content', () => {
    component.tours = [];
    component.announcements = [];
    
    const tourContent = { content_type: 'tour', content_id: 'missing' };
    const annContent = { content_type: 'announcement', content_id: 'missing' };
    
    expect(component.getContentName(tourContent)).toBe('Unknown Tour');
    expect(component.getContentName(annContent)).toBe('Unknown Announcement');
  });

  it('should get schedule description for immediate', () => {
    const content = {
      schedule_type: 'immediate',
      schedule_config: {}
    };
    
    const description = component.getScheduleDescription(content);
    
    expect(description).toBe('Runs immediately');
  });

  it('should get schedule description for scheduled', () => {
    const content = {
      schedule_type: 'scheduled',
      schedule_config: {
        start_date: '2023-01-01',
        start_time: '10:00'
      }
    };
    
    const description = component.getScheduleDescription(content);
    
    expect(description).toContain('Runs on');
    expect(description).toContain('1/1/2023');
    expect(description).toContain('10:00:00');
  });

  it('should get schedule description for recurring daily', () => {
    const content = {
      schedule_type: 'recurring',
      schedule_config: {
        recurring_pattern: {
          type: 'daily',
          interval: 2
        },
        start_date: '2023-01-01',
        start_time: '10:00'
      }
    };
    
    const description = component.getScheduleDescription(content);
    
    expect(description).toBe('Runs daily every 2 starting 1/1/2023 10:00:00');
  });

  it('should get schedule description for recurring weekly', () => {
    const content = {
      schedule_type: 'recurring',
      schedule_config: {
        recurring_pattern: {
          type: 'weekly',
          interval: 1,
          days_of_week: [1, 3, 5]
        },
        start_date: '2023-01-01',
        start_time: '10:00'
      }
    };
    
    const description = component.getScheduleDescription(content);
    
    expect(description).toContain('Runs weekly every 1 on Monday, Wednesday, Friday');
    expect(description).toContain('starting 1/1/2023 10:00:00');
  });

  it('should get available content for tours', () => {
    component.contentForm.content_type = 'tour';
    component.tours = [
      { id: 'tour-1', name: 'Test Tour' },
      { id: 'tour-2', name: 'Another Tour' }
    ];
    component.announcements = [
      { id: 'ann-1', title: 'Test Announcement' }
    ];
    
    const available = component.getAvailableContent();
    
    expect(available).toEqual(component.tours);
  });

  it('should get available content for announcements', () => {
    component.contentForm.content_type = 'announcement';
    component.tours = [
      { id: 'tour-1', name: 'Test Tour' }
    ];
    component.announcements = [
      { id: 'ann-1', title: 'Test Announcement' },
      { id: 'ann-2', title: 'Another Announcement' }
    ];
    
    const available = component.getAvailableContent();
    
    expect(available).toEqual(component.announcements);
  });
});
