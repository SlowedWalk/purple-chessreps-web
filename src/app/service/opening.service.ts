import { Injectable } from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class OpeningService2 {


  constructor(private http: HttpClient) { }

  getRuyLopez(): Observable<any> {
    return this.http.get<any>('assets/ruy-lopez.json');
  }
}
