import { getCountries, getStatesOfCountry, getCitiesOfState, type ICity, type IState } from './geography.ts';
import { bindGameLayout, render2Frag, type Markup } from './gameLayout.ts';
import { rankCountries, nextQuestion, observations, canGuess, cityPrediction, rankScore, traceEvidence, type Place, type Rank, type EvidenceTrace } from './engine.ts';
import { limit, questions, type Question } from './questions.ts';
import { fallbackWording, forbiddenOrigins } from './questionWording.ts';
import type { ModelEvent, ModelRequest, AnswerSource, AnswerEvidence } from './model.ts';
import { readJson, hasFields } from './json.ts';
import { makeFeedback, sendFeedback, sendResult, trainingAnswer, withdrawFeedback, type TrainingAnswer, type ResultOutcome } from './feedback.ts';
import { cityNameKey } from './settlements.ts';

const root = document.getElementById('game');
if (!root) throw new Error('Game container missing.');
const container: HTMLElement = root;
const fitGame = bindGameLayout(container);
const base = new URL('../', import.meta.url);
const worker = createWorker();
let requestId = 0;

let places: Place[] = [];
let answers: TrainingAnswer[] = [];
let current: Question | null = null;
let ranks: Rank[] = [];
let endpoint = '';
let resultsEndpoint = '';
let withdrawEndpoint = '';
let completedSent = false;
let ratingSent = false;
let shown = false;
let busy = false;
let generating = false;
let preparing = false;
let modelsReady = false;
let questionModelReady = false;
let forbidden: string[] = [];
let source: AnswerSource = 'written';
let writtenDraft = '';
interface ThinkingUpdate { question: Question; evidence: AnswerEvidence; trace: EvidenceTrace; written: string }
let latest: ThinkingUpdate | null = null;

function mount(node: Markup): void {
    container.replaceChildren(render2Frag(node));
    fitGame();
}

function mountStage(primary: Markup, evidence = thinking()): void {
    mount(<><div className="game-stage">{primary}</div>{evidence}</>);
}
function element<T extends HTMLElement>(id: string, kind: { new(): T }): T {
    const node = document.getElementById(id);
    if (!(node instanceof kind)) throw new Error('Missing control: ' + id);
    return node;
}
function click(id: string, handler: () => void): void {
    element(id, HTMLButtonElement).addEventListener('click', handler);
}

function progress(label: string, percent: number | null, hypothesesReady = false): void {
    const checking = busy && hypothesesReady ? current : null;
    mountStage(<><div role="status"><p>{label}</p><progress aria-label={label} max={100} {...(percent === null ? {} : { value: percent })}/>{percent !== null && <p className="muted">{Math.round(percent)}%</p>}</div>{busy && <div className="actions"><button id="cancel" className="secondary">Cancel</button></div>}</>, <>{checking !== null && <p className="thinking muted">Hypotheses: {checking.yes} / {checking.no}</p>}{thinking()}</>);
    if (busy) click('cancel', cancelModel);
}
function cancelModel(): void {
    requestId += 1;
    busy = false;
    if (preparing) { welcome(); return; }
    if (generating) { finishQuestion(fallbackWordingForCurrent()); return; }
    if (current) question(current);
}
function fail(message: string, retry: () => void): void {
    mount(<><p role="alert" className="error">{message}</p><button id="retry" className="primary">Try again</button></>);
    click('retry', retry);
}

async function init(): Promise<void> {
    progress('Loading countries', null);
    places = await getCountries();
    if (places.length === 0) throw new Error('No countries loaded.');
    forbidden = forbiddenOrigins(places);
    welcome();
}
function start(): void {
    if (new URL(window.location.href).searchParams.has('withdraw')) { withdrawalForm(); return; }
    init().catch(() => fail('Could not load the country database. Check your connection.', start));
}

function welcome(): void {
    busy = false;
    shown = false;
    generating = false;
    preparing = false;
    current = null;
    answers = [];
    completedSent = false;
    ratingSent = false;
    writtenDraft = '';
    latest = null;
    mount(<><p>Answer up to twenty questions about where you grew up.</p><p className="muted"><strong>Responsible AI:</strong> This game runs its neural models on your device, not in a data centre.</p><p className="muted">Playing records anonymous results. Training feedback is optional. Read our <a href="./privacy/">privacy notice</a>.</p><div className="actions"><button className="primary" id="start">Start game</button></div></>);
    click('start', startGame);
}

function startGame(): void {
    if (modelsReady) { advance(); return; }
    preparing = true;
    busy = true;
    progress('Preparing the neural models. First-time downloads may take a while.', null);
    const request: ModelRequest = { requestId: ++requestId, kind: 'prepare' };
    worker.postMessage(request);
}

function finishPreparation(generatorReady: boolean): void {
    preparing = false;
    busy = false;
    modelsReady = true;
    questionModelReady = generatorReady;
    advance();
}

function advance(): void {
    writtenDraft = '';
    ranks = rankCountries(places, answers);
    current = nextQuestion(ranks, answers);
    if (!current) {
        results();
        return;
    }
    if (canGuess(ranks, answers)) {
        offerGuess();
        return;
    }
    generateNext(current);
}

function generateNext(q: Question): void {
    generating = true;
    busy = true;
    progress('Selecting the next hypothesis check', null);
    const request: ModelRequest = { requestId: ++requestId, kind: 'question', question: q, forbidden };
    worker.postMessage(request);
}

function fallbackWordingForCurrent(): string {
    return current === null ? '' : fallbackWording(current);
}

function finishQuestion(prompt: string): void {
    generating = false;
    busy = false;
    if (current === null) return;
    current = { ...current, prompt };
    question(current, !questionModelReady && answers.length === 0 ? 'The question model is unavailable. Alternative question wording will be used.' : '');
}

function offerGuess(): void {
    mountStage(<><p className="progress-label"><span>{answers.length} of {limit} questions</span><span>Ready to guess</span></p><progress max={limit} value={answers.length}/><h2>I have a likely answer.</h2><div className="actions"><button id="reveal" className="primary">Reveal guess</button><button id="continue" className="secondary">Keep asking</button></div></>);
    click('reveal', results);
    click('continue', () => { if (current) generateNext(current); });
}

function accept(evidence: AnswerEvidence, consentedText = ''): void {
    if (!current || shown) return;
    const answer = { questionId: current.id, value: evidence.value, related: evidence.related };
    latest = { question: current, evidence, trace: traceEvidence(places, answers, answer), written: source === 'written' ? writtenDraft : '' };
    answers.push(trainingAnswer(current, evidence, source, consentedText, evidence.related));
    busy = false;
    advance();
}

function profileSupport(trace: EvidenceTrace): Markup {
    return <>{trace.supported.length > 0 && <p>Fits profiles {trace.regions.length > 0 ? 'in ' + trace.regions.join(', ') + ' (' + trace.supported.join(', ') + ')' : trace.supported.join(', ')}.</p>}{trace.weakened.length > 0 && <p>Less consistent with {trace.weakened.join(', ')}.</p>}</>;
}

function thinking(): Markup {
    if (latest === null || (latest.evidence.value === .5 && latest.evidence.related.length === 0)) return <></>;
    const { question: q, evidence, trace, written } = latest;
    const hypothesis = evidence.value > .5 ? q.yes : evidence.value < .5 ? q.no : 'Additional clues';
    return <div className="thinking muted" role="status"><p><strong>Checked:</strong> {written || hypothesis}</p>{profileSupport(trace)}</div>;
}

function question(q: Question, note = ''): void {
    busy = false;
    mountStage(<>
        <div className="progress-label"><span>Question {answers.length + 1} of {limit}</span><span>{answers.length} answered</span></div>
        <progress max={limit} value={answers.length} aria-label="Game progress"/>
        <h2>{q.prompt}</h2>
        <div className="answer-list">
            <button id="yes">{q.yes}</button>
            <button id="no">{q.no}</button>
            <button id="skip">Not sure / skip</button>
        </div>
        <label htmlFor="written">Or write your own answer</label>
        <textarea id="written" maxLength={500} rows={3} placeholder="Your answer" defaultValue={writtenDraft}/>
        <div className="actions"><button className="primary" id="submit">Submit answer</button><button className="secondary" id="restart">Start over</button></div>
        {note && <p role="alert" className="error">{note}</p>}
    </>);
    const field = element('written', HTMLTextAreaElement);
    field.addEventListener('input', () => { writtenDraft = field.value; });
    click('yes', () => checkAnswer(q, q.yes, 'yes'));
    click('no', () => checkAnswer(q, q.no, 'no'));
    click('skip', () => checkAnswer(q, 'Not sure / depends', 'skip'));
    click('restart', welcome);
    click('submit', () => interpret(q));
}

function interpret(q: Question): void {
    if (busy) return;
    writtenDraft = element('written', HTMLTextAreaElement).value;
    const input = writtenDraft.trim();
    if (!input) {
        element('written', HTMLTextAreaElement).focus();
        return;
    }
    checkAnswer(q, input, 'written');
}

function checkAnswer(q: Question, answer: string, kind: AnswerSource): void {
    if (busy) return;
    source = kind;
    busy = true;
    progress('Checking your answer', null);
    const known = new Set([...answers, ...observations(answers)].map(item => item.questionId));
    const candidates = questions.filter(item => item.id !== q.id && !known.has(item.id));
    const request: ModelRequest = { requestId: ++requestId, kind: 'answer', question: q, answer, source: kind, candidates };
    worker.postMessage(request);
}

function createWorker(): Worker {
    const active = new Worker(new URL('./model.ts', import.meta.url), { type: 'module' });
    active.addEventListener('message', handleModelEvent);
    active.addEventListener('error', retryAnswer);
    return active;
}

function handleModelEvent(event: MessageEvent<ModelEvent>): void {
    if (!busy || event.data.requestId !== requestId) return;
    const message = event.data.event;
    if (message.type === 'progress') progress(message.label, message.percent, message.hypothesesReady);
    if (message.type === 'ready') finishPreparation(message.generatorReady);
    if (message.type === 'question') finishQuestion(message.prompt);
    if (message.type === 'result') finishCheck(message.evidence);
    if (message.type === 'error') logModelError(message.message);
}

function logModelError(message: string): void {
    console.warn('MobileBERT:', message);
    retryAnswer();
}

function retryAnswer(): void {
    if (preparing) {
        preparing = false;
        busy = false;
        fail('The neural answer model could not load. Check your connection and try again.', startGame);
        return;
    }
    if (generating) { finishQuestion(fallbackWordingForCurrent()); return; }
    busy = false;
    if (current) question(current, 'The model could not process that answer. Try again; the model is required for every answer.');
}

function finishCheck(evidence: AnswerEvidence): void {
    if (source === 'written') { confirmAnswer(evidence); return; }
    accept(evidence);
}

function confirmAnswer(evidence: AnswerEvidence): void {
    const q = current;
    if (!q) return;
    busy = false;
    const trace = traceEvidence(places, answers, { questionId: q.id, value: evidence.value, related: evidence.related });
    if (trace.supported.length === 0 && trace.weakened.length === 0) {
        question(q, 'Could you give more detail about what it was like where you grew up?');
        return;
    }
    const clues = evidence.related.flatMap(trait => questions.filter(item => item.id === trait.questionId).map(item => trait.value > .5 ? item.yes : item.no));
    mountStage(<><p className="progress-label">Question {answers.length + 1} of {limit}</p><progress max={limit} value={answers.length}/><h2>{q.prompt}</h2><p><strong>Your answer</strong></p><p className="written-preview">{writtenDraft}</p><label><input type="checkbox" id="text-consent" disabled={!endpoint}/> Allow this written answer to be used to fine-tune the model if I later submit training feedback. Do not share names, addresses or identifying details.</label><div className="actions"><button id="confirm" className="primary">Use answer</button><button id="correct" className="secondary">Edit answer</button></div></>, <div className="thinking muted">{clues.length > 0 && <ul>{clues.map(clue => <li key={clue}>{clue}</li>)}</ul>}{profileSupport(trace)}</div>);
    click('confirm', () => accept(evidence, element('text-consent', HTMLInputElement).checked ? writtenDraft : ''));
    click('correct', () => { question(q); element('written', HTMLTextAreaElement).focus(); });
}

function scoreLabel(score: number): string {
    return score > 0 && score < .001 ? '<0.1%' : (score * 100).toFixed(1) + '%';
}

function cityResults(best: Rank): Markup {
    const prediction = cityPrediction(best.place, answers);
    const city = prediction.candidates[0] ?? null;
    if (city === null) return <p>City: no profiled settlements in {best.place.name}.</p>;
    return <>
        <p>City: <strong>{city.city.name}</strong> {prediction.status !== 'confident' && <span className="muted">(tentative)</span>}</p>
        <h3>City candidates in {best.place.name}</h3>
        <ul className="ranks">{prediction.candidates.map(row => <li key={row.city.id}><span>{row.city.name}</span><span>{scoreLabel(row.score)}</span></li>)}</ul>
        <p className="muted">Unprofiled places: {scoreLabel(prediction.unprofiledScore)}. {prediction.status === 'tied' ? 'Leading cities are closely matched; exact ties are ordered by population.' : 'City scores are conditional on this country.'}</p>
    </>;
}

function recordCompletion(): void {
    if (completedSent || !resultsEndpoint) return;
    completedSent = true;
    sendResult(resultsEndpoint, 'completed').catch(() => console.warn('Anonymous statistics unavailable.'));
}

function recordRating(outcome: ResultOutcome): void {
    if (ratingSent || !resultsEndpoint) return;
    ratingSent = true;
    sendResult(resultsEndpoint, outcome).catch(() => console.warn('Anonymous statistics unavailable.'));
}

function results(): void {
    shown = true;
    recordCompletion();
    const best = ranks[0] ?? null;
    if (!best) return;
    const evidence = observations(answers).filter(a => Math.abs(a.value - .5) >= .1).length;
    const tied = rankScore(ranks, 1) >= best.score * .95;
    const uncertain = evidence < 3 || tied;
    mount(<>
        <p className="progress-label">{answers.length} of {limit} questions</p><progress max={limit} value={answers.length}/>
        <h2>{uncertain ? 'I could not narrow it down confidently.' : 'My guess is ' + best.place.name + '.'}</h2>
        {evidence > 0 && cityResults(best)}
        <h3>Country candidates</h3>
        <ul className="ranks">{ranks.slice(0, 3).map(row => <li key={row.place.iso2}><span>{row.place.name}</span><span>{(row.score * 100).toFixed(1)}%</span></li>)}</ul>
        <p className="muted">Relative scores, not probabilities.</p>
        <div className="actions result-actions">{!uncertain && evidence > 0 && <button id="right" className="secondary">{cityPrediction(best.place, answers).candidates.length ? "Country and city are correct" : "Country is correct"}</button>}<button id="feedback" className="primary">Tell me the answer</button><button id="again" className="secondary">Play again</button></div>
    </>);
    click('again', welcome);
    click('feedback', () => correction());
    if (document.getElementById('right')) click('right', () => confirmGuess(best));
}

function confirmGuess(best: Rank): void {
    recordRating(cityPrediction(best.place, answers).candidates.length ? 'correct' : 'countryCorrect');
    thankYou('');
}

function correction(): void {
    mount(<><h2>Where did you grow up?</h2>
        <form id="correction">
            <label htmlFor="country">Country</label>
            <select id="country" required defaultValue=""><option value="">Select a country</option>{places.map(place => <option key={place.iso2} value={place.iso2}>{place.name}</option>)}</select>
            <div id="location-fields"></div>
            <label><input type="checkbox" id="consent" disabled={!endpoint}/> Would you like us to use this game to fine-tune the model?</label>
            <p className="muted">{endpoint ? 'Optional. We will send your corrected country and city, question responses and model scores, its guesses, and only the written answers you explicitly allowed. Used to improve future model versions. Raw training records are private and kept for up to 180 days.' : 'Training feedback is not configured.'}</p>
            <div className="actions"><button id="send-correction" className="primary" type="submit">Done</button><button className="secondary" type="button" id="back">Back</button></div>
            <div id="feedback-status" role="status"></div>
        </form></>);
    const country = element('country', HTMLSelectElement);
    country.addEventListener('change', () => loadStates(country.value));
    element('correction', HTMLFormElement).addEventListener('submit', event => {
        event.preventDefault();
        submitCorrection().catch(() => { element('send-correction', HTMLButtonElement).disabled = false; element('back', HTMLButtonElement).disabled = false; status('Feedback failed. You may retry without losing your answers.', true); });
    });
    click('back', results);
}

function location(node: Markup): void {
    element('location-fields', HTMLDivElement).replaceChildren(render2Frag(node));
}
function cityField(cities: readonly ICity[] = []): Markup {
    return <><label htmlFor="city">City or town</label><input id="city" type="text" list="cities" maxLength={120} autoComplete="off"/><datalist id="cities">{cities.map(city => <option key={city.id} value={city.name}/>)}</datalist></>;
}
async function states(code: string): Promise<void> {
    location(<><p>Loading regions…</p><progress aria-label="Loading regions"/></>);
    const regions = await getStatesOfCountry(code);
    if (element('country', HTMLSelectElement).value !== code) return;
    regionOptions(code, regions);
}
function loadStates(code: string): void {
    states(code).catch(() => { if (document.getElementById('location-fields')) location(cityField()); });
}
function regionOptions(code: string, regions: readonly IState[]): void {
    location(<><label htmlFor="region">Region / state (optional)</label><select id="region"><option value="">Select a region</option>{regions.map(region => <option key={region.id} value={region.iso2}>{region.name}</option>)}</select><div id="city-field">{cityField()}</div></>);
    const region = element('region', HTMLSelectElement);
    region.addEventListener('change', () => loadCities(code, region.value));
}
async function cities(code: string, region: string): Promise<void> {
    const target = element('city-field', HTMLDivElement);
    target.replaceChildren(render2Frag(<><p>Loading cities…</p><progress aria-label="Loading cities"/></>));
    const rows = region ? await getCitiesOfState(code, region) : [];
    if (!target.isConnected || element('region', HTMLSelectElement).value !== region) return;
    target.replaceChildren(render2Frag(cityField(rows)));
}
function loadCities(code: string, region: string): void {
    cities(code, region).catch(() => {
        const target = document.getElementById('city-field');
        if (target) target.replaceChildren(render2Frag(cityField()));
    });
}
function status(message: string, error = false): void {
    const target = element('feedback-status', HTMLDivElement);
    target.replaceChildren(render2Frag(<p className={error ? 'error' : 'muted'}>{message}</p>));
}
function outcome(country: string, name: string): ResultOutcome {
    const best = ranks[0] ?? null;
    if (best === null || best.place.iso2 !== country) return 'incorrect';
    if (!name) return 'countryCorrect';
    const city = cityPrediction(best.place, answers).candidates[0] ?? null;
    return city !== null && cityNameKey(city.city.name) === cityNameKey(name) ? 'correct' : 'countryOnly';
}

function withdrawalForm(): void {
    mount(<><h2>Withdraw training feedback</h2><form id="withdraw-form"><label htmlFor="receipt">Withdrawal receipt</label><input id="receipt" type="text" required maxLength={36} autoComplete="off"/><div className="actions"><button id="withdraw-submit" type="submit" className="primary">Withdraw</button><button type="button" id="again" className="secondary">Play</button></div></form><div id="feedback-status" role="status"></div></>);
    click('again', () => { window.history.replaceState(null, '', './'); init().catch(() => fail('Could not load the country database. Check your connection.', start)); });
    element('withdraw-form', HTMLFormElement).addEventListener('submit', event => {
        event.preventDefault();
        const receipt = element('receipt', HTMLInputElement).value.trim();
        element('withdraw-submit', HTMLButtonElement).disabled = true;
        status('Withdrawing feedback…');
        withdrawFeedback(withdrawEndpoint, receipt).then(() => status('Withdrawal request completed.')).catch(() => {
            element('withdraw-submit', HTMLButtonElement).disabled = false;
            status('Withdrawal failed. Check your receipt and try again.', true);
        });
    });
}

function thankYou(receipt: string): void {
    mount(<><h2>Thanks for playing.</h2>{receipt && <><p>Feedback sent. Save this receipt to withdraw your submission.</p><p className="written-preview"><strong>{receipt}</strong></p></>}<div className="actions">{receipt && <button id="withdraw-now" className="secondary">Withdraw feedback</button>}<button id="again" className="primary">Play again</button></div>{receipt && <div id="feedback-status" role="status"></div>}</>);
    click('again', welcome);
    if (receipt && withdrawEndpoint) click('withdraw-now', () => {
        element('withdraw-now', HTMLButtonElement).disabled = true;
        status('Withdrawing feedback…');
        withdrawFeedback(withdrawEndpoint, receipt).then(() => status('Feedback withdrawn.')).catch(() => {
            element('withdraw-now', HTMLButtonElement).disabled = false;
            status('Could not withdraw feedback. Please retry.', true);
        });
    });
}

async function submitCorrection(): Promise<void> {
    const country = element('country', HTMLSelectElement).value;
    const city = document.getElementById('city');
    const name = city instanceof HTMLInputElement ? city.value.trim() : '';
    const consent = element('consent', HTMLInputElement).checked;
    recordRating(outcome(country, name));
    if (!consent || !endpoint) { thankYou(''); return; }
    element('send-correction', HTMLButtonElement).disabled = true;
    element('back', HTMLButtonElement).disabled = true;
    status('Sending optional feedback…');
    element('feedback-status', HTMLDivElement).append(render2Frag(<progress aria-label="Sending feedback"/>));
    const receipt = await sendFeedback(endpoint, makeFeedback(country, name, answers, ranks));
    thankYou(receipt);
}
async function loadConfig(): Promise<void> {
    const response = await fetch(new URL('feedback.json', base));
    if (!response.ok) return;
    const config = await readJson(response);
    if (!hasFields(config)) return;
    const url = config.endpoint ?? '';
    endpoint = typeof url === 'string' && url.startsWith('https://') ? url : '';
    const stats = config.resultsEndpoint ?? '';
    resultsEndpoint = typeof stats === 'string' && stats.startsWith('https://') ? stats : '';
    const withdraw = config.withdrawEndpoint ?? '';
    withdrawEndpoint = typeof withdraw === 'string' && withdraw.startsWith('https://') ? withdraw : '';
}
loadConfig().catch(() => { endpoint = ''; }).then(start);
