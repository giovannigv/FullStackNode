import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { map, tap } from 'rxjs/operators';
import { User, AuthResponse, RegisterInput, LoginInput } from '../../models/user.model';
import { REGISTER_MUTATION, LOGIN_MUTATION, GET_ME_QUERY } from '../../graphql/auth.operations';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private apollo: Apollo,
    private router: Router
  ) {
    this.loadUserFromToken();
  }

  register(input: RegisterInput): Observable<AuthResponse> {
    return this.apollo.mutate<{ register: AuthResponse }>({
      mutation: REGISTER_MUTATION,
      variables: { registerInput: input }
    }).pipe(
      map(result => result.data!.register),
      tap(response => this.handleAuthResponse(response))
    );
  }

  login(input: LoginInput): Observable<AuthResponse> {
    return this.apollo.mutate<{ login: AuthResponse }>({
      mutation: LOGIN_MUTATION,
      variables: { loginInput: input }
    }).pipe(
      map(result => result.data!.login),
      tap(response => this.handleAuthResponse(response))
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    this.currentUserSubject.next(null);
    this.router.navigate(['/auth/login']);
  }

  getCurrentUser(): Observable<User> {
    return this.apollo.query<{ me: User }>({
      query: GET_ME_QUERY
    }).pipe(
      map(result => result.data.me),
      tap(user => this.currentUserSubject.next(user))
    );
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  private handleAuthResponse(response: AuthResponse): void {
    localStorage.setItem('token', response.access_token);
    this.currentUserSubject.next(response.user);
    this.router.navigate(['/dashboard']);
  }

  private loadUserFromToken(): void {
    if (this.isAuthenticated()) {
      this.getCurrentUser().subscribe({
        error: () => this.logout()
      });
    }
  }
}
