import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Segments } from './segments';
import { SupabaseService } from '../../core/services/supabase.service';
import { of } from 'rxjs';

describe('Segments', () => {
  let component: Segments;
  let fixture: ComponentFixture<Segments>;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;

  beforeEach(async () => {
    mockSupabaseService = jasmine.createSpyObj('SupabaseService', ['select', 'insert', 'update', 'delete']);
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    mockSupabaseService.insert.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.update.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.delete.and.returnValue(Promise.resolve({ data: null, error: null }));

    await TestBed.configureTestingModule({
      imports: [Segments],
      providers: [
        { provide: SupabaseService, useValue: mockSupabaseService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Segments);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load segments on init', async () => {
    const mockSegments = [
      {
        id: '1',
        name: 'Test Segment',
        description: 'Test Description',
        conditions: {
          device_types: ['mobile'],
          geographic: { countries: ['US'] },
          user_properties: { plan: ['free'] },
          behavior: { pages_visited: [] }
        },
        is_active: true,
        user_count: 100,
        created_at: '2023-01-01T00:00:00Z'
      }
    ];
    
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: mockSegments, error: null }));
    
    await component.loadSegments();
    
    expect(component.segments).toEqual(mockSegments);
    expect(mockSupabaseService.select).toHaveBeenCalledWith('user_segments');
  });

  it('should create segment', () => {
    component.createSegment();
    
    expect(component.showCreateModal).toBe(true);
    expect(component.segmentForm.name).toBe('');
    expect(component.segmentForm.description).toBe('');
  });

  it('should edit segment', () => {
    const mockSegment = {
      id: '1',
      name: 'Test Segment',
      description: 'Test Description',
      conditions: {
        device_types: ['mobile'],
        geographic: { countries: ['US'] },
        user_properties: { plan: ['free'] },
        behavior: { pages_visited: [] }
      }
    };
    
    component.editSegment(mockSegment);
    
    expect(component.showEditModal).toBe(true);
    expect(component.editingSegment).toEqual(mockSegment);
    expect(component.segmentForm.name).toBe('Test Segment');
  });

  it('should delete segment', () => {
    const mockSegment = { id: '1', name: 'Test Segment' };
    
    component.deleteSegment(mockSegment);
    
    expect(component.showDeleteModal).toBe(true);
    expect(component.segmentToDelete).toEqual(mockSegment);
  });

  it('should save new segment', async () => {
    component.segmentForm.name = 'New Segment';
    component.segmentForm.description = 'New Description';
    component.showCreateModal = true;
    
    mockSupabaseService.insert.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.saveSegment();
    
    expect(mockSupabaseService.insert).toHaveBeenCalledWith('user_segments', {
      name: 'New Segment',
      description: 'New Description',
      conditions: component.segmentForm.conditions
    });
    expect(component.showCreateModal).toBe(false);
  });

  it('should update existing segment', async () => {
    const mockSegment = {
      id: '1',
      name: 'Test Segment',
      description: 'Test Description',
      conditions: {
        device_types: ['mobile'],
        geographic: { countries: ['US'] },
        user_properties: { plan: ['free'] },
        behavior: { pages_visited: [] }
      }
    };
    
    component.editingSegment = mockSegment;
    component.segmentForm.name = 'Updated Segment';
    component.showEditModal = true;
    
    mockSupabaseService.update.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.saveSegment();
    
    expect(mockSupabaseService.update).toHaveBeenCalledWith('user_segments', {
      name: 'Updated Segment',
      description: 'Test Description',
      conditions: mockSegment.conditions
    }, { id: '1' });
    expect(component.showEditModal).toBe(false);
  });

  it('should confirm delete', async () => {
    const mockSegment = { id: '1', name: 'Test Segment' };
    component.segmentToDelete = mockSegment;
    component.showDeleteModal = true;
    
    mockSupabaseService.delete.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.confirmDelete();
    
    expect(mockSupabaseService.delete).toHaveBeenCalledWith('user_segments', { id: '1' });
    expect(component.showDeleteModal).toBe(false);
    expect(component.segmentToDelete).toBe(null);
  });

  it('should close modal', () => {
    component.showCreateModal = true;
    component.editingSegment = { id: '1' };
    
    component.closeModal();
    
    expect(component.showCreateModal).toBe(false);
    expect(component.showEditModal).toBe(false);
    expect(component.editingSegment).toBe(null);
  });

  it('should reset form', () => {
    component.segmentForm.name = 'Test Name';
    component.segmentForm.description = 'Test Description';
    component.segmentForm.conditions.device_types = ['mobile'];
    component.segmentToDelete = { id: '1' };
    
    component.resetForm();
    
    expect(component.segmentForm.name).toBe('');
    expect(component.segmentForm.description).toBe('');
    expect(component.segmentForm.conditions.device_types).toEqual([]);
    expect(component.segmentToDelete).toBe(null);
  });

  it('should handle device type change', () => {
    const mockEvent = {
      target: {
        value: 'mobile',
        checked: true
      }
    } as any;
    
    component.onDeviceTypeChange(mockEvent);
    
    expect(component.segmentForm.conditions.device_types).toContain('mobile');
    
    // Test unchecking
    mockEvent.target.checked = false;
    component.onDeviceTypeChange(mockEvent);
    
    expect(component.segmentForm.conditions.device_types).not.toContain('mobile');
  });

  it('should handle country change', () => {
    const mockEvent = {
      target: {
        value: 'US',
        checked: true
      }
    } as any;
    
    component.onCountryChange(mockEvent);
    
    expect(component.segmentForm.conditions.geographic.countries).toContain('US');
    
    // Test unchecking
    mockEvent.target.checked = false;
    component.onCountryChange(mockEvent);
    
    expect(component.segmentForm.conditions.geographic.countries).not.toContain('US');
  });

  it('should handle plan change', () => {
    const mockEvent = {
      target: {
        value: 'free',
        checked: true
      }
    } as any;
    
    component.onPlanChange(mockEvent);
    
    expect(component.segmentForm.conditions.user_properties.plan).toContain('free');
    
    // Test unchecking
    mockEvent.target.checked = false;
    component.onPlanChange(mockEvent);
    
    expect(component.segmentForm.conditions.user_properties.plan).not.toContain('free');
  });

  it('should handle role change', () => {
    const mockEvent = {
      target: {
        value: 'admin',
        checked: true
      }
    } as any;
    
    component.onRoleChange(mockEvent);
    
    expect(component.segmentForm.conditions.user_properties.role).toContain('admin');
    
    // Test unchecking
    mockEvent.target.checked = false;
    component.onRoleChange(mockEvent);
    
    expect(component.segmentForm.conditions.user_properties.role).not.toContain('admin');
  });

  it('should format date', () => {
    const dateString = '2023-01-01T00:00:00Z';
    const formatted = component.formatDate(dateString);
    
    expect(formatted).toBe('1/1/2023');
  });

  it('should return unknown for invalid date', () => {
    const formatted = component.formatDate('');
    
    expect(formatted).toBe('Unknown');
  });

  it('should get segment size', () => {
    expect(component.getSegmentSize({ user_count: 0 })).toBe('No users');
    expect(component.getSegmentSize({ user_count: 1 })).toBe('1 user');
    expect(component.getSegmentSize({ user_count: 100 })).toBe('100 users');
    expect(component.getSegmentSize({ user_count: 1000 })).toBe('1,000 users');
    expect(component.getSegmentSize({ user_count: undefined })).toBe('No users');
  });

  it('should check if segment is active', () => {
    expect(component.isActive({ is_active: true })).toBe(true);
    expect(component.isActive({ is_active: false })).toBe(false);
    expect(component.isActive({ is_active: undefined })).toBe(true);
  });

  it('should toggle segment status', async () => {
    const mockSegment = { id: '1', is_active: true };
    
    mockSupabaseService.update.and.returnValue(Promise.resolve({ data: null, error: null }));
    mockSupabaseService.select.and.returnValue(Promise.resolve({ data: [], error: null }));
    
    await component.toggleSegmentStatus(mockSegment);
    
    expect(mockSupabaseService.update).toHaveBeenCalledWith('user_segments', 
      { is_active: false }, 
      { id: '1' }
    );
  });

  it('should get device types label', () => {
    const types = ['mobile', 'desktop'];
    const label = component.getDeviceTypesLabel(types);
    
    expect(label).toBe('Mobile, Desktop');
  });

  it('should get countries label', () => {
    const countries = ['US', 'GB'];
    const label = component.getCountriesLabel(countries);
    
    expect(label).toBe('United States, United Kingdom');
  });

  it('should get plans label', () => {
    const plans = ['free', 'growth'];
    const label = component.getPlansLabel(plans);
    
    expect(label).toBe('Free, Growth');
  });

  it('should get roles label', () => {
    const roles = ['admin', 'editor'];
    const label = component.getRolesLabel(roles);
    
    expect(label).toBe('Admin, Editor');
  });
});
