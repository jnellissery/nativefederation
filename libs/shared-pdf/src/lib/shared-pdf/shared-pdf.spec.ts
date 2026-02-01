import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SharedPdf } from './shared-pdf';

describe('SharedPdf', () => {
  let component: SharedPdf;
  let fixture: ComponentFixture<SharedPdf>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedPdf],
    }).compileComponents();

    fixture = TestBed.createComponent(SharedPdf);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
