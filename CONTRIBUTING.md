# Contributing

Thanks for helping. Issues and pull requests are welcome in English or Indonesian. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report a bug or suggest an idea

Open an [issue](https://github.com/haikalaryn/Football-Animation/issues/new/choose). For a bug, include the exact prompt or command, because the same prompt always describes the same scene. Report security problems privately, as described in the [security policy](SECURITY.md).

For a large change, open an issue first so we can agree on the approach.

## Set up

You need Node.js and Chrome or Edge. FFmpeg is only needed to render MP4.

~~~sh
git clone https://github.com/haikalaryn/Football-Animation.git
cd Football-Animation
npm install
npm test
~~~

Set `CHROME_PATH` if your browser is installed somewhere unusual. To check only the prompt parser, without a browser, run `node scripts/test-prompt.cjs`.

## Where things are

| To change | Look in |
|---|---|
| Words the parser understands | [terms.js](assets/terms.js), [language.js](assets/language.js), [prompt.js](assets/prompt.js) |
| Order and timing of actions | [sequence.js](assets/sequence.js) |
| Body poses in a match | [match.js](assets/match.js) |
| Custom JSON plans | [custom.js](assets/custom.js), [compile-plan.cjs](scripts/compile-plan.cjs) |
| Imported characters | [avatar.js](assets/avatar.js), [convert.cjs](scripts/convert.cjs) |
| Simulator page | [sim.html](assets/sim.html), [sim.js](assets/sim.js) |

Two files are generated, so do not edit them by hand:

- `simulation.html` is built by `node scripts/simulate.cjs`. Commit the rebuilt file when you change something in `assets`.
- `assets/loaders.js` is built by `node scripts/vendor.cjs`, only when updating Three.js.

## Add a technique term

1. Add the term and its synonyms to [terms.js](assets/terms.js).
2. Add its movement to [sequence.js](assets/sequence.js) and its pose to [match.js](assets/match.js).
3. Add a test to [test-sequence.cjs](scripts/test-sequence.cjs) that measures what the body and ball do, not only that the word is recognised.

Unknown words must be reported to the user, never ignored or guessed.

## Pull requests

- Keep each pull request to one topic and match the style of the code around it.
- Run `npm test` and make sure it passes.
- For a visible change, attach a screenshot or short video and the prompt you used.
- If usage changes, update both [README.md](README.md) and [README.id.md](README.id.md), plus [SKILL.md](SKILL.md) when agents need to know.
- Do not commit character files or other assets you have no right to share.

Contributions are released under the [MIT License](LICENSE). AI-assisted code is fine if you have read and tested it.
