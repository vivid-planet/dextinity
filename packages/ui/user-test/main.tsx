import "./setup";
import "./main.css";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { Button } from "../src/components/button/Button";
import { ProgressBar } from "../src/components/progressBar/ProgressBar";
import { Textarea } from "../src/components/textarea/Textarea";
import { type Response, type SaveStatus, useResponses, useStore } from "./store";
import { getTasks, type OpenVariant } from "./tasks";

type Step = "intro" | "task" | "feedback" | "final" | "summary" | "results";
export interface Answer {
    result: "done" | "stuck";
    solved: boolean;
    seconds: number;
    clicks: string[];
    difficulty: number | null;
    comment: string;
}
export interface State {
    step: Step;
    index: number;
    experience: string;
    answers: Record<string, Answer>;
    final: Record<string, string>;
    priorities: string[];
    /** Drawn once per person, so that neither variant profits from coming second. */
    firstVariant: OpenVariant;
    comparison: Partial<Record<"preferred" | "reason" | "doubleClick", string>>;
    startedAt: string | null;
    finishedAt: string | null;
}

const storageKey = "news-user-test-3";
const createState = (): State => ({ step: "intro", index: 0, experience: "", answers: {}, final: {}, priorities: [], firstVariant: Math.random() < 0.5 ? "preview" : "direct", comparison: {}, startedAt: null, finishedAt: null });

function loadState(): State {
    try {
        return { ...createState(), ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") };
    } catch {
        return createState();
    }
}

const impressionQuestions = [
    { id: "noticed", label: "Was ist dir insgesamt aufgefallen?", hint: "Gutes und Schlechtes, gern in Stichworten." },
    { id: "missing", label: "Was hat dir gefehlt oder was hättest du anders erwartet?" },
    { id: "change", label: "Wenn du genau eine Sache ändern könntest: Welche wäre das?" },
];
const experienceQuestions = [
    { id: "daily", label: "Was nervt dich im Alltag am meisten, wenn du in langen Listen etwas suchst?", hint: "Egal in welchem Programm." },
    { id: "rolemodel", label: "Welches Programm löst Suchen und Filtern richtig gut, und was macht es besser?" },
];
const priorities = [
    "Schnell per Text suchen",
    "Mehrere Filter kombinieren",
    "Eigene Views speichern",
    "Views mit dem Team teilen",
    "Spalten anpassen",
    "Mehrfach sortieren",
    "Mehrere Einträge auf einmal ändern",
    "Einträge direkt in der Liste bearbeiten",
    "Liste exportieren",
];
const variantDescriptions: Record<OpenVariant, string> = {
    preview: "Mit Vorschau: Ein Klick zeigt den Artikel neben der Liste",
    direct: "Ohne Vorschau: Ein Klick öffnet den Artikel gleich zum Bearbeiten",
};
const noPreference = "Kein Unterschied für mich";
const doubleClickOptions = ["Ja, und ich habe es benutzt", "Nein, finde ich aber praktisch", "Nein, brauche ich auch nicht"];
const maxPriorities = 3;
const difficulties = ["Sehr leicht", "Eher leicht", "Mittel", "Eher schwer", "Sehr schwer"];
const experiences = ["Fast täglich", "Ab und zu", "Kaum oder nie"];

function App() {
    const [state, setState] = useState(loadState);
    const { step, index, answers } = state;
    const tasks = getTasks(state.firstVariant);
    const task = tasks[index];
    const answer = answers[task.id];
    const frameRef = useRef<HTMLIFrameElement>(null);
    const [attempt, setAttempt] = useState(0);
    const { status, owner, retry } = useStore(state);
    const run = useRef({ solved: false, clicks: [] as string[], startedAt: Date.now() });
    const patch = (change: Partial<State>) => setState((current) => ({ ...current, ...change }));
    const patchComparison = (change: State["comparison"]) => patch({ comparison: { ...state.comparison, ...change } });
    const patchAnswer = (change: Partial<Answer>) => patch({ answers: { ...answers, [task.id]: { ...answer, ...change } } });

    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(state));
        } catch {
            // Without storage, a reload starts over
        }
    }, [state]);

    useEffect(() => {
        const onMessage = ({ source, data }: MessageEvent) => {
            if (source !== frameRef.current?.contentWindow || data?.source !== "news-user-test") {
                return;
            }
            if (data.type === "ready") {
                run.current = { solved: false, clicks: [], startedAt: Date.now() };
            } else if (data.type === "state") {
                run.current.solved = data.solved;
            } else if (data.type === "click") {
                if (run.current.clicks.length < 300) {
                    run.current.clicks.push(data.label);
                }
            }
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    function finishTask(result: Answer["result"]) {
        const { solved, clicks, startedAt } = run.current;
        patch({
            step: "feedback",
            answers: { ...answers, [task.id]: { result, solved, clicks, seconds: Math.round((Date.now() - startedAt) / 1000), difficulty: null, comment: "" } },
        });
    }

    function openTask(nextIndex: number) {
        setAttempt((current) => current + 1);
        patch({ startedAt: state.startedAt ?? new Date().toISOString(), ...(nextIndex < tasks.length ? { step: "task", index: nextIndex } : { step: "final" }) });
    }

    const ownerBar = owner && (
        <div className="draft">
            <strong>Nur für dich sichtbar</strong>
            <span>Dein eigener Durchlauf zählt nicht zu den Ergebnissen.</span>
            <label>
                Springe zu{" "}
                <select
                    id="jump"
                    value={step === "task" || step === "feedback" ? String(index) : step}
                    onChange={({ target: { value } }) => (/\d/.test(value) ? openTask(Number(value)) : patch({ step: value as Step }))}
                >
                    <option value="intro">Intro</option>
                    {tasks.map(({ id, topic }, taskIndex) => (
                        <option key={id} value={taskIndex}>
                            {taskIndex + 1}. {topic}
                        </option>
                    ))}
                    <option value="final">Abschluss</option>
                    <option value="summary">Danke-Seite</option>
                    <option value="results">Ergebnisse</option>
                </select>
            </label>
        </div>
    );

    const renderFinalQuestion = ({ id, label, hint }: { id: string; label: string; hint?: string }) => (
        <Question
            key={id}
            id={id}
            label={label}
            hint={hint}
            value={state.final[id] ?? ""}
            onChange={(value) => patch({ final: { ...state.final, [id]: value } })}
        />
    );

    if (step === "task" || step === "feedback") {
        return (
            <div className="run">
                {ownerBar}
                <header>
                    <div className="count">
                        Aufgabe {index + 1} von {tasks.length}
                        <ProgressBar size="small" aria-label="Fortschritt" value={index} max={tasks.length} />
                    </div>
                    <p>{task.text}</p>
                    {step === "task" && (
                        <div className="actions">
                            <Button variant="text" color="secondary" onClick={() => finishTask("stuck")}>
                                Komme nicht weiter
                            </Button>
                            <Button onClick={() => finishTask("done")}>Fertig</Button>
                        </div>
                    )}
                </header>
                <main>
                    <iframe
                        key={`${task.id}-${attempt}`}
                        ref={frameRef}
                        name={task.id}
                        src="grid.html"
                        title="Prototyp der News-Liste"
                        inert={step === "feedback"}
                    />
                    {step === "feedback" && answer != null && (
                        <div className="cover">
                            <form
                                className="sheet"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    openTask(index + 1);
                                }}
                            >
                                <h1>{answer.result === "done" ? "Danke! Kurz dazu:" : "Kein Problem, genau das hilft uns."}</h1>
                                <Choice
                                    legend="Wie schwer war diese Aufgabe?"
                                    name="difficulty"
                                    options={["1", "2", "3", "4", "5"]}
                                    captions={difficulties}
                                    value={answer.difficulty == null ? "" : String(answer.difficulty)}
                                    onChange={(value) => patchAnswer({ difficulty: Number(value) })}
                                />
                                <Question
                                    id="comment"
                                    label={answer.result === "done" ? "Was hat dich gestört oder überrascht?" : "Was hast du versucht, und wo bist du hängen geblieben?"}
                                    hint="Freiwillig, aber für uns das Wertvollste."
                                    value={answer.comment}
                                    onChange={(comment) => patchAnswer({ comment })}
                                />
                                <Button type="submit" disabled={answer.difficulty == null}>
                                    {index + 1 < tasks.length ? "Nächste Aufgabe" : "Zum Abschluss"}
                                </Button>
                            </form>
                        </div>
                    )}
                </main>
            </div>
        );
    }

    return (
        <div className="page">
            {ownerBar}
            <div className="column">
                {step === "intro" && (
                    <>
                        <h1>Hilf uns, Filter für Data Grids besser zu machen</h1>
                        <p>
                            Du bekommst {tasks.length} kleine Aufgaben und löst sie direkt in einem Prototyp. Nach jeder Aufgabe fragen wir kurz, wie es dir
                            ging. Plane dafür etwa 25 Minuten ein, am besten am Laptop oder am großen Bildschirm.
                        </p>
                        <ul>
                            <li>
                                <strong>Wir testen den Prototyp, nicht dich.</strong> Wenn etwas hakt, liegt es an uns. Klick dann einfach auf „Komme nicht
                                weiter“.
                            </li>
                            <li>
                                <strong>Du bist Alex Muster</strong> und betreust die News auf der Website deiner Firma. Oberfläche und Artikel sind auf Englisch.
                            </li>
                            <li>
                                <strong>Jede Aufgabe startet mit einer frischen Liste.</strong> Kaputt machen kannst du nichts.
                            </li>
                        </ul>
                        <Choice
                            legend="Wie oft arbeitest du mit einem CMS?"
                            name="experience"
                            options={experiences}
                            value={state.experience}
                            onChange={(experience) => patch({ experience })}
                        />
                        <p className="small">
                            Wir speichern nach jeder Aufgabe deine Antworten, ob sie gelöst ist, wie lange du brauchst und was du im Prototyp anklickst. Dein
                            Name steht nicht dabei, über deinen Claude-Account ließe er sich aber zuordnen. Lesen kann das nur das Testteam, und Claude
                            hilft beim Auswerten.
                        </p>
                        {status === "readonly" && (
                            <p className="alert" role="alert">
                                Deine Antworten können gerade nicht gespeichert werden. Bitte gib der Person Bescheid, von der du den Link hast: Du brauchst
                                die Rolle „Contributor“.
                            </p>
                        )}
                        <Button
                            disabled={state.experience === "" || status === "readonly"}
                            onClick={() => openTask(0)}
                        >
                            Los geht's
                        </Button>
                    </>
                )}
                {step === "final" && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            const now = new Date().toISOString();
                            patch({ step: "summary", startedAt: state.startedAt ?? now, finishedAt: now });
                        }}
                    >
                        <h1>Geschafft! Zum Schluss noch dein Eindruck</h1>
                        <h2>Die zwei Varianten aus den letzten beiden Aufgaben</h2>
                        <Choice
                            legend="Welche würdest du lieber jeden Tag nutzen?"
                            name="preferred"
                            stacked
                            options={[
                                ...[state.firstVariant, state.firstVariant === "preview" ? ("direct" as const) : ("preview" as const)].map(
                                    (variant) => variantDescriptions[variant],
                                ),
                                noPreference,
                            ]}
                            value={state.comparison.preferred ?? ""}
                            onChange={(preferred) => patchComparison({ preferred })}
                        />
                        <Question
                            id="reason"
                            label="Warum?"
                            value={state.comparison.reason ?? ""}
                            onChange={(reason) => patchComparison({ reason })}
                        />
                        <Choice
                            legend="In der Variante mit Vorschau öffnet ein Doppelklick den Artikel gleich zum Bearbeiten. Hast du das gemerkt?"
                            name="doubleClick"
                            stacked
                            options={doubleClickOptions}
                            value={state.comparison.doubleClick ?? ""}
                            onChange={(doubleClick) => patchComparison({ doubleClick })}
                        />
                        <h2>Und insgesamt?</h2>
                        {impressionQuestions.map(renderFinalQuestion)}
                        <h2>Und aus deiner Erfahrung?</h2>
                        <fieldset>
                            <legend>Was ist dir bei Listen mit vielen Einträgen am wichtigsten?</legend>
                            <span className="small">Wähle bis zu {maxPriorities}.</span>
                            <div className="choices many">
                                {priorities.map((priority) => {
                                    const checked = state.priorities.includes(priority);
                                    return (
                                        <label key={priority}>
                                            <input
                                                type="checkbox"
                                                name="priorities"
                                                checked={checked}
                                                disabled={!checked && state.priorities.length >= maxPriorities}
                                                onChange={() =>
                                                    patch({
                                                        priorities: checked
                                                            ? state.priorities.filter((candidate) => candidate !== priority)
                                                            : [...state.priorities, priority],
                                                    })
                                                }
                                            />
                                            {priority}
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                        {experienceQuestions.map(renderFinalQuestion)}
                        <Button type="submit">
                            Absenden
                        </Button>
                    </form>
                )}
                {step === "summary" && (
                    <>
                        <h1>Danke, das war's!</h1>
                        <SaveNote status={status} state={state} onRetry={retry} />
                        {owner && (
                            <Button variant="outlined" color="secondary" onClick={() => setState(createState())}>
                                Neu starten
                            </Button>
                        )}
                    </>
                )}
                {step === "results" && owner && <Results />}
            </div>
        </div>
    );
}

function SaveNote({ status, state, onRetry }: { status: SaveStatus; state: State; onRetry: () => void }) {
    if (status === "saved") {
        return <p role="status">Deine Antworten sind angekommen. Du kannst das Fenster jetzt schließen.</p>;
    }
    if (status === "connecting" || status === "saving") {
        return <p role="status">Deine Antworten werden gespeichert. Bitte lass das Fenster noch kurz offen.</p>;
    }
    return (
        <>
            <p className="alert" role="alert">
                Deine Antworten konnten nicht gespeichert werden. Versuch es noch einmal. Klappt es nicht, kopiere bitte den Text unten und schick ihn der
                Person, von der du den Link hast.
            </p>
            <Button onClick={onRetry}>Noch einmal speichern</Button>
            <Textarea name="backup" aria-label="Deine Antworten als Text" value={JSON.stringify(state)} onChange={() => undefined} />
        </>
    );
}

function Results() {
    const { responses, error } = useResponses();
    if (error) {
        return <p role="alert">Die Ergebnisse sind gerade nicht erreichbar. Lade die Seite neu.</p>;
    }
    if (responses == null) {
        return <p role="status">Ergebnisse werden geladen …</p>;
    }
    const people = responses.filter((response) => !response.owner);
    const own = responses.filter((response) => response.owner);
    return (
        <>
            <h1>Ergebnisse</h1>
            <p>
                {people.length === 0
                    ? "Noch hat niemand den Test gestartet."
                    : `${people.length} gestartet, ${people.filter((response) => response.finishedAt != null).length} fertig.`}
            </p>
            {people.map((response, position) => (
                <ResponseDetails key={response.id} title={`Person ${position + 1}`} response={response} />
            ))}
            {own.map((response) => (
                <ResponseDetails key={response.id} title="Dein eigener Durchlauf (zählt nicht)" response={response} />
            ))}
        </>
    );
}

function ResponseDetails({ title, response }: { title: string; response: Response }) {
    const { answers, comparison = {} } = response;
    const tasks = getTasks(response.firstVariant ?? "preview");
    const solved = tasks.filter(({ id }) => answers[id]?.solved).length;
    return (
        <details className="response">
            <summary>
                <strong>{title}</strong>, {solved} von {tasks.length} gelöst, CMS: {response.experience}
                {response.finishedAt == null && ", noch nicht fertig"}
            </summary>
            <div className="results">
                <table>
                    <thead>
                        <tr>
                            <th>Aufgabe</th>
                            <th>Gelöst</th>
                            <th>Schwierigkeit</th>
                            <th>Dauer</th>
                            <th>Kommentar und Klickweg</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tasks.map(({ id, topic }, taskIndex) => {
                            const result = answers[id];
                            return (
                                <tr key={id}>
                                    <td>
                                        {taskIndex + 1}. {topic}
                                    </td>
                                    {result == null ? (
                                        <td colSpan={4}>Noch nicht bearbeitet</td>
                                    ) : (
                                        <>
                                            <td>{result.solved ? "Ja" : result.result === "done" ? "Nein, aber „Fertig“ geklickt" : "Nein, abgebrochen"}</td>
                                            <td>{result.difficulty == null ? "–" : `${result.difficulty}, ${difficulties[result.difficulty - 1]}`}</td>
                                            <td>{result.seconds} s</td>
                                            <td>
                                                {result.comment !== "" && <p>„{result.comment}“</p>}
                                                <span className="small">{result.clicks.join(" › ") || "Keine Klicks"}</span>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <dl>
                <div>
                    <dt>Lieber jeden Tag</dt>
                    <dd>{comparison.preferred || "–"}</dd>
                </div>
                <div>
                    <dt>Warum?</dt>
                    <dd>{comparison.reason || "–"}</dd>
                </div>
                <div>
                    <dt>Doppelklick bemerkt</dt>
                    <dd>{comparison.doubleClick || "–"}</dd>
                </div>
                {[...impressionQuestions, ...experienceQuestions].map(({ id, label }) => (
                    <div key={id}>
                        <dt>{label}</dt>
                        <dd>{response.final[id] || "–"}</dd>
                    </div>
                ))}
                <div>
                    <dt>Am wichtigsten</dt>
                    <dd>{response.priorities.join(", ") || "–"}</dd>
                </div>
            </dl>
        </details>
    );
}

function Choice({
    legend,
    name,
    options,
    value,
    onChange,
    captions,
    stacked,
}: {
    legend: string;
    name: string;
    options: string[];
    value: string;
    onChange: (value: string) => void;
    /** What the options mean, in their order. */
    captions?: string[];
    /** One option per line, for longer ones. */
    stacked?: boolean;
}) {
    return (
        <fieldset>
            <legend>{legend}</legend>
            <div className={stacked ? "choices stacked" : "choices"}>
                {options.map((option, position) => (
                    <label key={option}>
                        <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} />
                        {option}
                        {captions && <span>{captions[position]}</span>}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

function Question({ id, label, hint, value, onChange }: { id: string; label: ReactNode; hint?: string; value: string; onChange: (value: string) => void }) {
    return (
        <div className="question">
            <label htmlFor={id}>{label}</label>
            {hint && <span className="small">{hint}</span>}
            <Textarea id={id} name={id} value={value} onChange={(event) => onChange(event.target.value)} />
        </div>
    );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
