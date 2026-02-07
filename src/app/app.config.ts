import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import {providePrimeNG} from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import {provideHttpClient, withFetch, withInterceptors} from '@angular/common/http';
import {OpeningService} from '@/core/services/opening.service';
import {MockOpeningService} from '@/core/services/opening.service.mock';
import {environment} from '../environments/environment.development';
import {mockTrainingInterceptor} from '@/core/interceptors/mock-training.interceptor';
import {mockDataInterceptor} from '@/core/interceptors/mock-data.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withFetch(),withInterceptors([mockDataInterceptor, mockTrainingInterceptor])),
    /*// Use mock service in development
    {
      provide: OpeningService,
      useClass: environment.useMockData ? MockOpeningService : OpeningService
    },*/
    providePrimeNG({
      theme: {
        preset: Aura
      }
    })
  ]
};
