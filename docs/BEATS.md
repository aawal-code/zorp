# Zorp beats: shared spec (v1)

A block (concept) is a sequence of BEATS. Every beat makes the learner do something. Each language (js, py) has its own code; text is shared unless it is an object {js,py}.
Content lives in web/content/<blockId>.js and registers itself: `BEATS['loops'] = {...}` (global `BEATS` is created by web/beats.js; for tests the validator creates it).
Block ids and order are the existing ones in web/lessons.js: vars decide loops lists strings dicts transform recursion search boss funcs errors sorting nested oop structures.
The old lessons.js stays as is (progress keys depend on it). Beats are the new teaching layer on top of the same block ids.

## Block shape
```js
BEATS['loops'] = {
  concept: 'Loops',
  intro: 'One line: why this matters (shown on the first screen, max 140 chars).',
  beats: [ ...5 to 7 beats, in this order of types: predict, poke, fix, build, predict(optional), mastery ],
  mastery: { pass: 2, of: 3 }   // mastery beat has 3 tasks, need 2 right on first try for "solid", 3/3 for "mastered"
};
```
## Beat types (all fields required unless marked optional)
Common: `{ t, title, say }` where `say` is the guide line (string, max 160 chars, friendly, dry humour allowed, no emoji).
A Beat that has code for the learner has `ref: {js, py}` = a reference solution that passes every check. The validator runs it.

### predict
`{ t:'predict', title, code:{js,py}, ask:'What does this print?', options:{js:[3-4 strings], py:[3-4 strings]}, answer:{js:i, py:i}, output:{js,py}, why:'plain-English explanation shown after the answer', twin:{ code, options, answer, output, why } }`
`output` is the exact stdout. The validator runs `code` and compares trimmed stdout to `output` and to options[answer]. `twin` is a second question of the same idea with different values, shown after a wrong answer.

### poke
`{ t:'poke', title, task:'Change it so it prints Grace', start:{js,py}, goal:{js:'// goal: prints Grace', py:'# goal: prints Grace'}, checks:[Check], ref:{js,py}, coach:[Coach] }`

### fix
`{ t:'fix', title, task:'This should print 0 1 2 but crashes', broken:{js,py}, bugs:[{ line:{js:n,py:n}, say:'what is wrong, plain words', fix:{js:'replacement for that whole line',py:'...'} }], checks:[Check], ref:{js,py}, hints:['nudge','points at the line','the exact fix'] }`
`ref` is the broken code with every bug fixed. The validator also checks that `broken` fails at least one check.

### build
`{ t:'build', title, goal:'3 line target in words', steps:[ { say, add:{js,py}, checks:[Check], ref:{js,py}, coach:[Coach] } x2..4 ] }`
`add` is the starter text for the step with `____` blanks (or a comment to write under). `ref` is the CUMULATIVE full program after that step, not a fragment.

### mastery
`{ t:'mastery', title, tasks:[ { prompt, fn:{js:'name',py:'name'}, checks:[Check x4 minimum], ref:{js,py}, hints:['one hint max'] } x3 ] }`
Names: JS camelCase, Python snake_case. Text that names a function must be an object {js,py} or use a placeholder `{fn}` which the engine replaces with the right name. Never write camelCase in Python text.

## Check
`{ expr:{js,py} or string, expect: <json value> }` evaluates the expression after the learner code ran (usually a call: `isEven(4)`), compares with expect. Or `{ out:'0\n1\n2' }` compares trimmed stdout. Expect values are JSON.

## Coach (inline guide, runs on every pause in typing, client side, no network)
`{ match:{js:'regex source',py:'regex source'}, line:'match'|'last'|N, say:'ghost comment text, max 70 chars', kind:'hint'|'warn'|'ok' }` shows the ghost comment on that line while the code matches. `{ missing:{js,py}, line:'last', say, kind }` fires when the regex does NOT match anywhere in the code. Give each poke and build step 2 to 4 coach rules covering the most likely wrong tries (wrong start value, off by one, missing colon or brace, forgot return, wrong operator). Order matters: first match wins.

## Quality bar for content
- Concrete values, small programs (max 8 lines), real-world flavour (scores, prices, names), no foo/bar.
- Every `why` and `say` explains the idea in plain words, not a definition.
- The mastery tasks must be new problems, not repeats of build steps.
- JS and Python versions teach the same idea with idiomatic code in each language.

## Runtime interfaces (owned by the pieces; do not edit files you do not own)
Editor (web/editor.js, piece A): `Editor.mount(host, {lang, code, onChange})` -> `ed` with `ed.getCode() ed.setCode(c) ed.focus() ed.setMarks(marks) ed.clearMarks() ed.setOutputs([{line,text}])`.
`marks` item: `{ line:1-based, kind:'err'|'warn'|'hint'|'ok'|'info'|'cur', msg:string, fix?:{line:n, text:string} }`. Renders gutter marker, squiggle (err/warn), ghost comment at line end (msg), and a "Fix it for me" chip when `fix` is present (click calls `ed.onFix(mark)` default: applies the replacement and shows a diff flash). `kind:'cur'` highlights a row (used by replay). Also `Editor.errorLine(lang, errorString)` -> line number or null.
Trace (web/trace.js + runner changes, piece C): `Trace.run(lang, code, entryCall?)` -> `Promise<{steps:[{line, vars:{name:string}, out:string}], truncated:bool, error?:string}>` max 300 steps; `Trace.mount(host, ed, steps)` renders a step slider, play/pause and the variable panel, driving `ed.setMarks([{kind:'cur',line}])`; returns `{destroy()}`.
Beats engine (web/beats.js, piece B): `Beats.open(host, blockId, lang, hooks)`, `hooks = { onBeatDone(i), onMastery(result) , markDone(stage) }`. Renders every beat type with Editor, Trace on wrong predict, mastery gate.
Guide/review (web/guide.js, piece E): `Guide.say(host, text, mood)`; `Review.record(blockId, concept, ok)`, `Review.due()` -> list, `Streak.state()`, `Streak.touch()`.
Projects/share (web/projects.js, piece F): `Projects.forBlock(blockId, lang)`, `Share.card(kind, data)` -> canvas PNG blob, `Duel` UI.
CSS: each piece owns one stylesheet web/<piece>.css, classes prefixed (ed- beats- tr- gd- pj-). Never touch app.css/app.js/lessons.js/index.html (integrator wires them in).

## Verifying (must pass before you hand back)
`node dev/verify-beats.js` runs every ref, predict output and check for the content files that exist; content pieces must show ALL OK for their blocks. UI pieces: test in headless Chrome at 1280x800 and 390x844 against a local copy of web/ served by server/server.js (see README), include screenshots.
