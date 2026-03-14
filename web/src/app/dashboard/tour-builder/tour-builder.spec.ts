import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TourBuilder } from './tour-builder';

describe('TourBuilder', () => {
  let component: TourBuilder;
  let fixture: ComponentFixture<TourBuilder>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TourBuilder],
    }).compileComponents();

    fixture = TestBed.createComponent(TourBuilder);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
