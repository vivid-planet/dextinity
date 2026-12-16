import { Injectable } from "@nestjs/common";
import { AsyncLocalStorage } from "async_hooks";

import type { UserStorage } from "./user-storage.interface.js";

@Injectable()
export class UserStorageService {
    private readonly storage = new AsyncLocalStorage<UserStorage>();

    run(callback: () => void): void {
        return this.storage.run({} as UserStorage, callback);
    }

    async runWith(store: UserStorage, callback: () => void): Promise<void> {
        return this.storage.run(store, callback);
    }

    set<K extends keyof UserStorage>(key: K, value: UserStorage[K]): void {
        const store = this.storage.getStore();
        if (!store) {
            throw new Error("AsyncLocalStorage store is not initialized. Make sure to call set() within the context of run().");
        }
        store[key] = value;
    }

    get<K extends keyof UserStorage>(key: K): UserStorage[K] {
        const store = this.storage.getStore();
        if (!store) {
            throw new Error("AsyncLocalStorage store is not initialized. Make sure to call set() within the context of run().");
        }
        return store[key];
    }

    has(key: keyof UserStorage): boolean {
        const store = this.storage.getStore();
        return !!store && key in store;
    }
}
