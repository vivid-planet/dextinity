import { useEffect, useRef, useState } from "react";

import type { State } from "./main";

interface Doc {
    id: string;
    data(): Record<string, unknown> | undefined;
}
interface Db {
    doc(path: string): { set(data: object): Promise<void> };
    collection(path: string): { onSnapshot(next: (snapshot: { docs: Doc[] }) => void, error: () => void): () => void };
}
interface User {
    id(): Promise<string | null>;
    isOwner(): Promise<boolean | null>;
    can(name: string): Promise<boolean | null>;
}
declare global {
    interface Window {
        claude?: { use(name: string): Promise<unknown> };
    }
}

export type SaveStatus = "connecting" | "saving" | "saved" | "error" | "readonly";
export interface Response extends Pick<State, "experience" | "answers" | "final" | "priorities" | "firstVariant" | "comparison" | "startedAt" | "finishedAt"> {
    id: string;
    owner: boolean;
}

const dbPromise = (window.claude?.use("db") ?? Promise.resolve(null)) as Promise<Db | null>;
const userPromise = (window.claude?.use("user") ?? Promise.resolve(null)) as Promise<User | null>;

/** Saves the answers of this person after every step, in a document only they and the test team can read. */
export function useStore(state: State) {
    const [status, setStatus] = useState<SaveStatus>("connecting");
    const [owner, setOwner] = useState(false);
    const [person, setPerson] = useState<{ db: Db; id: string; owner: boolean } | null>(null);
    const [attempt, setAttempt] = useState(0);
    const queue = useRef<Promise<void>>(Promise.resolve());
    const latest = useRef(0);

    useEffect(() => {
        (async () => {
            const user = await userPromise;
            const isOwner = (await user?.isOwner()) ?? false;
            setOwner(isOwner);
            const [db, id, canWrite] = await Promise.all([dbPromise, user?.id(), user?.can("data.write")]);
            if (db == null || id == null || canWrite === false) {
                setStatus("readonly");
            } else {
                setPerson({ db, id, owner: isOwner });
            }
        })().catch(() => setStatus("readonly"));
    }, []);

    const { step, index, experience, answers, final, priorities, firstVariant, comparison, startedAt, finishedAt } = state;
    // Typing doesn't save: the answers go out with the step that follows
    useEffect(() => {
        if (person == null || startedAt == null || step === "results") {
            return;
        }
        const data = { version: 3, owner: person.owner, step, index, experience, answers, final, priorities, firstVariant, comparison, startedAt, finishedAt };
        const write = ++latest.current;
        const report = (result: SaveStatus) => write === latest.current && setStatus(result);
        setStatus("saving");
        // One write at a time, so an older one never replaces a newer one
        queue.current = queue.current.then(async () => {
            const save = () => person.db.doc(`responses/${person.id}`).set(JSON.parse(JSON.stringify(data)));
            try {
                await save().catch(async () => {
                    await new Promise((resolve) => setTimeout(resolve, 1500));
                    await save();
                });
                report("saved");
            } catch {
                report("error");
            }
        });
    }, [person, step, index, startedAt, finishedAt, attempt]);

    return { status, owner, retry: () => setAttempt((current) => current + 1) };
}

export function useResponses() {
    const [responses, setResponses] = useState<Response[] | null>(null);
    const [error, setError] = useState(false);
    useEffect(() => {
        let stop: (() => void) | undefined;
        let ended = false;
        dbPromise.then((db) => {
            if (db == null) {
                setError(true);
            } else if (!ended) {
                stop = db.collection("responses").onSnapshot(
                    ({ docs }) => setResponses(docs.map((doc) => ({ ...(doc.data() as unknown as Response), id: doc.id }))),
                    () => setError(true),
                );
            }
        });
        return () => {
            ended = true;
            stop?.();
        };
    }, []);
    return { responses, error };
}
