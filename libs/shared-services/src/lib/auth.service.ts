import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private _user: string | null = null;
    private _instanceId = Math.random().toString(36).substring(7);

    constructor() {
        console.log(`[AuthService] Instance created: ${this._instanceId}`);
    }

    get instanceId(): string {
        return this._instanceId;
    }

    get user(): string | null {
        return this._user;
    }

    login(username: string): void {
        this._user = username;
        console.log(`[AuthService ${this._instanceId}] User logged in: ${username}`);
    }

    logout(): void {
        this._user = null;
        console.log(`[AuthService ${this._instanceId}] User logged out`);
    }
}
