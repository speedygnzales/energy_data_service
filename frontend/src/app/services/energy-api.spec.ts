import { TestBed } from '@angular/core/testing';
import { EnergyApi } from './energy-api';

describe('EnergyApi', () => {
  let service: EnergyApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EnergyApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
