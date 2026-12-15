---
name: football-animation
description: Create offline low-poly 3D football (soccer) animations as interactive HTML or MP4 from a request in any language. Use when the user wants to animate, simulate or visualise a football move, goal, set piece, tactic or drill (animasi bola, simulasi taktik). Covers presets (counter, overlap, pressing, duel, corner, bicycle kick, penalty), action chains, technique terms (trivela, knuckleball, panenka, elastico, step-over, rabona, chip, volley and more), the user's own rigged GLB or FBX characters (optional, otherwise the low-poly template), custom JSON plays, squad portraits and motion studies.
---

Use Node.js to generate a self-contained HTML preview. Resolve paths relative to this skill. Keep user outputs in the requested project directory.

## Any language, any wording

Users may write in any language and describe the move loosely. Do not make them learn the prompt syntax. Work out the intended actors, actions, order, direction, outcome, kits and camera, then write the engine prompt yourself in canonical Indonesian or plain English:

- Chain: `nomor 10 dribel melewati 2 bek, umpan ke nomor 9, lalu nomor 9 menembak ke pojok kanan atas, ditepis kiper`, or `number 10 beats two defenders, passes to 9, then 9 shoots into the top right corner, saved by the keeper`.
- Choose shirts when the user gives none: attackers 10, 9, 7, 11, 8; defenders 4-6; keeper 1. "A striker" is 9, "a winger" 7 or 11.
- Keep the meaning, not the words. If a detail changes the result and is truly ambiguous, ask one short question. If the engine lacks an action, build it (next section) instead of dropping it.
- Reply in the user's language and mention details you had to choose.

[language.js](assets/language.js) lets the offline parser read everyday English directly. Other languages need the agent.

## When the request goes beyond the library

The library is a starting point, not the limit. This skill exists to make the animation the user asks for. A parser rejection ("Belum didukung", "belum dipahami", "belum dikenal", "belum bisa dipakai") means the scene must be built, not that the request should be declined. Climb this ladder and stop at the first rung that produces the requested scene:

1. **Reuse.** Match a preset or an action chain (see Team simulation). Match the requested actors, mechanics, direction, camera and outcome. A similar keyword alone is insufficient.
2. **Author a custom plan.** For new choreography built from existing body actions (run, carry, control, pass, loft, shot, header, keeper dive), write a JSON plan and render it with `--plan`. No engine code changes. See Custom plans below. Penalties, free kicks with a wall, set moves, rondos and positional drills belong here.
3. **Generate a new motion.** Only when the body movement itself is missing (roulette, nutmeg, backheel, scorpion kick, sliding tackle, throw-in), implement an original procedural component with the existing Three.js helpers. Work in the requested project or a separate working copy. Keep a new motion independently callable with a rig and local time. Use [bicycle.js](assets/bicycle.js) as an example. Register the plan, prompt aliases, module load order and any custom ball contact or camera cues. Prefer exposing it as a new touch type or sequence action so later plans and chains can reuse it. Never execute text entered into the simulator as code.
4. **Prove the result.** Build the standalone page, exercise the exact prompt or plan and run the regression suite. Inspect approach, contact and recovery from the side and the delivery camera. Check ground clearance, ball distance on contact, repeated seeking and camera framing. Correct failures before exporting. Retain the reusable component, plan file and a repeatable test in the project.
5. **Be honest about approximations.** Tell the user which parts were reused, authored or newly generated, and anything that still differs from the request. Never silently substitute a different action. The offline prompt field in the generated page selects implemented scenes only, because it cannot run new code. The agent does the building.

## Custom characters

Characters are optional. When the user supplies a 3D model, put it on a shirt with `--player <number>=<file>`; every other shirt keeps the low-poly template. Do not ask for an asset when none was offered.

`node scripts/render-match.cjs out.mp4 --player 10=hero.glb --player 1=keeper.fbx "<prompt>"`, and the same option on `scripts/simulate.cjs`. The generated page also has an import button.

When the user supplies one character, opponents would look out of place as low-poly templates. Offer or use a group: `--player 10=hero.glb --player semua=hero.glb` dresses everyone else from the same model. Groups are `lawan` or `opponents` (defenders and keeper), `tim` or `team` (attackers) and `semua` or `all`; a list such as `7,9=` works the same way. Group copies take kit colours from the prompt plus varied skin tone, hair colour and height, while a shirt named on its own keeps the model's clothes and wins over the group. Faces and hairstyles stay identical, so suggest a second model when the user wants distinct people.

- Needs a humanoid rig with Mixamo, Ready Player Me, VRM, Unreal or Blender bone names, in `.glb` or `.fbx`. FBX older than 7.0 is converted through Blender when installed (`BLENDER_PATH`). An unrigged model must be rigged first; say so instead of substituting the template silently.
- Name the shirt in the prompt so the character actually appears. The renderer stops when the chosen number is not in the scene.
- [avatar.js](assets/avatar.js) copies the template's pose to the imported skeleton, fits leg length, and solves the feet with the model's own shoes. Moves added to the template work on characters without extra code.
- Check a new model with `node scripts/test-avatar.cjs <file>`, then look at the render: numbers do not reveal missing textures. Report missing textures, stiff clothing and static faces honestly.
- Kit colours reach group copies only when clothes are separate meshes or materials with recognisable names (Shirt, Tops, Shorts, Bottoms, Shoes). Otherwise a note is printed. Characters have no shirt numbers or goalkeeper gloves.
- `simulate.cjs --player` embeds the model in the HTML. Remind the user to check redistribution rights before sharing it. Never add a user's model to this repository.
- 2D images (PNG, sprites) are not supported yet.

## Technique terms

[terms.js](assets/terms.js) is the dictionary: synonyms in Indonesian and English, motion data and the visible signature of each term. Use terms inside an action chain with a named player, for example `nomor 10 trivela melewati 1 bek, lalu menembak melengkung ke pojok kanan atas, ditepis kiper`.

| Use | Terms |
|---|---|
| Beat a defender | trivela, elastico, step over, cut inside, double touch / la croqueta, body feint |
| Pass | trivela, rabona, finesse, chip, cutback, first time |
| Shot | trivela, finesse / melengkung / placing, knuckleball, rabona, chip, panenka, volley, first time |

- The presets 3 lawan 2, 1 lawan 1, overlap and penalti accept shot terms only: trivela, finesse, rabona, knuckleball, chip, panenka. Other terms on a preset are rejected with a message.
- "Pojok kanan/kiri atas/bawah" aims the shot. Left and right are seen by the shooter (his right is +Z).
- Trivela is ambiguous. As a dribble it is an outside-foot touch past the defender; as a pass or shot it is an outside-foot strike. Ask when the request does not settle it.
- Unknown words are reported, never ignored. If a word is merely conversational, rephrase the prompt. If it names a technique, look up how it is performed, then add it to terms.js with its choreography in [sequence.js](assets/sequence.js) and its pose in [match.js](assets/match.js). Test what the body and ball do, not just that the name parses (see the step-over check in scripts/test-sequence.cjs).
- Approximations: terms adjust shared procedural kicks on a low-poly rig. They are not motion capture.

## Custom plans

Prefer a scene script and let the compiler do the arithmetic. Write `{title, goal, ball, players:[{n, team, start:[x,z]}], actions:[...]}` and pass it to `--plan` directly (it compiles automatically), or run `node scripts/compile-plan.cjs <script.json> [<plan.json>]` to inspect the keyframes. See [short-corner.script.json](assets/examples/short-corner.script.json). Actions, in story order:

- `{"who":9,"run":[x,z],"in":1.6}` or `"speed"` (m/s, default 5), or `"run":7` to run to a team-mate's spot. Adds even-paced keys every 0.6 s.
- `{"who":7,"dribble":[x,z],"in":1.8}` carries the ball with a touch every 0.6 s (default 3 m/s).
- `{"who":11,"pass":7}`, `"cross":9` (lofted) or `"chip":9`, with optional `bend`, `foot` and `speed`. The ball meets the receiver where his own run puts him on arrival, and the receiver gets a control touch. Add `"first": true` to the receiver's next pass or shot to play it first time.
- `{"who":9,"shoot":true}` (needs `"goal": true`, optional `side` 1/-1, `bend`, `foot`) or `{"who":9,"header":true}` after a cross to 9.
- `"at"` sets a start time. Without it a ball action waits for the owner (0.55 s after a control) and a run starts at the latest ball event. `"note"` on any action adds a caption, or `{"note":"text"}` alone.
- Headings are automatic: kickers face the target, runners face their path, stationary players face the ball. Ownership, reception, speed and pitch limits are checked with specific messages.

Write a raw plan (below) only for something the script cannot express.

Copy [penalty.json](assets/examples/penalty.json) or [free-kick.json](assets/examples/free-kick.json) into the user's project and edit it. Run `node scripts/simulate.cjs <output.html> --plan <plan.json> "<modifiers>"` and `node scripts/render-match.cjs <output.mp4> --plan <plan.json> "<modifiers>"`. The modifiers only add kits, camera and format, for example "tim biru, kamera atas, landscape".

- Units are metres and seconds. The attack runs toward +X. With `"goal": true` the goal line is x = 16, the penalty spot x = 5 and the box edge x = -0.5. The engine adds keeper #1, the goal endpoint and the dive. `goalSide` (1 or -1) picks the corner. Give at least 1 s after the final shot or header.
- `players`: up to 10, each `{n, team: "home"|"away", keys: [[t, x, z, heading]]}`. Shirts are 1-11 and each appears once. Heading is degrees clockwise from +Z, so 90 faces the goal. The first key is at 0 and times increase. Speed between keys must not exceed 8.5 m/s. Add mid-run keys for long sprints so the pace stays even.
- `touches`: `[t, n, type, bend, foot]` in time order. Foot is "right" (default) or "left"; the engine places the contact at that boot, times the stride so that leg is swinging and mirrors the hips, trunk and arms. Types: carry, control, settle, pass, loft, shot, header. The ball travels from each touch to the next toucher's foot (or head), so a pass is a touch followed by the receiver's control. Bend (-2..2) curves the path sideways. Space one player's touches at least 0.45 s apart with the same foot, 0.3 s when the foot changes. Without a goal, `ballEnd: [x, z]` sets where the last ball comes to rest.
- `notes`: `[t, "label"]` captions. `title` names the scene.
- `outcome` (goal, miss, post, bar, parry, catch) and `shotHeight` (low, mid, high, over, or metres 0.15-2.3 at the goal line) shape the final shot when `goal` is true. The same fields work in a script.
- validateCustomPlan in [custom.js](assets/custom.js) rejects impossible plans with a specific message (speed, order, unknown shirt, missing finish). Fix the plan and rerun. Add the plan to scripts/test-sequence.cjs to keep it under the frame, contact and seek checks.

## Team simulation

Run `node scripts/simulate.cjs <output.html> "<prompt>"`. Use a canonical phrase below, plus supported modifiers. Pass the prompt as one argument, with no shell interpolation. The generated page accepts new prompts locally.

- Default to 9:16 portrait for team simulation and its MP4. Only request "landscape" or "16:9" for an explicit wide request. Omit the prompt for the default winger, overlapping fullback, cutback and number nine finish. To follow a player use "highlight nomor 11" or "ikuti bola" for the ball. Use "tanpa overlay" for uninterrupted playback without arrows. "Offside" toggles a reference line on eligible passes.
- Use "bicycle kick", "tendangan salto" or "tendangan gunting" with "crossing dari kanan" for an overhead finish. Use "dari kiri" to mirror the service.
- Use "build-up", "high pressing", "inverted fullback" and "sepak pojok" for the dedicated location-specific plays. "Low block" selects the overlap scene against a compact defence. "Latihan murni" removes optional supporting players.
- Use "2 lawan 1" for a continuous scan, first touch, press, cut, acceleration and return pass. Use "3 lawan 2" for a counter with a wing combination and curved shot.
- Use "1 lawan 1", "overlap", "lindungi bola", "duel udara", "perebutan bola" or "saling oper" for the other plans.
- Specify "sayap kiri" or "sayap kanan" for the counter. Without a forced wing, "bek di kanan" moves cover and changes the outlet. "Agresif" and "pasif" affect pressing or the loose-ball winner.
- Camera options include "kamera atas", "ikuti pemain", "ikuti bola", "orbit" and default broadcast. "Lambat" halves playback speed.
- **Shot outcome and height.** Add to any scene that ends in a shot or header: "gol", "meleset" (wide), "melambung" or "di atas mistar" (over), "kena tiang", "kena mistar", "ditepis kiper", "ditangkap kiper"; and "rendah", "setengah tinggi", "tinggi" / "pojok atas" or "tinggi 1.6 m". Example: `3 lawan 2 tinggi, ditepis kiper`. [outcome.js](assets/outcome.js) flies the ball from the real contact; saves meet the keeper's near glove at full reach and a catch stays in the gloves; the keeper's dive is timed to the flight and lifted for high shots. Without these words presets keep their original finish. Outcomes on scenes without a shot are rejected.
- **Action chains.** Describe a move as ordered actions joined by commas, "lalu", "kemudian" or "diakhiri", for example `nomor 10 menerima bola dari nomor 8, dribel melewati 2 bek, umpan terobosan ke nomor 9, lalu nomor 9 menembak`. Actions: terima (receive), dribel / gocek / lewati (n) bek (max 2 per chain), double touch (beats the defender with an inside touch sideways and a second touch forward with the other foot), umpan ke N, umpan terobosan ke N, satu-dua dengan N, crossing ke N, tembak, sundul (only after a crossing). Attackers use shirts 2, 3, 7-11; 1 and 4-6 are the keeper and defenders. The ball owner must perform the next action, and a shot or header ends the chain. A single action is a chain when it names its player ("nomor 10 gocek double touch melewati 1 bek"). Add "kaki kiri" or "kaki kanan" to an action to pick the foot ("menembak kaki kiri"), or "nomor 10 kidal" to make every touch by that player left-footed; otherwise touches use the right foot. The parser rejects any segment it cannot map instead of guessing. [sequence.js](assets/sequence.js) turns the steps into keys and touches, moves a finishing chain into shooting range, adds the keeper and steers the defenders (chase after being beaten, cover between ball and goal, speed-capped, kept clear of other players). In code, pass `{kind:'sequence',steps:[{do:'receive',n:10,from:8},{do:'dribble',n:10,beat:1},{do:'through',n:10,to:9},{do:'shot',n:9}]}`. To add an action, add a branch in planSequence, a rule in validateSequence and a verb in parseSequence, then extend scripts/test-sequence.cjs.
- The parser rejects, with a message, requests it cannot render instead of substituting another play: free kicks, throw-ins, unimplemented skills (roulette, nutmeg, backheel, scorpion…), sliding tackles, requested celebrations, matches larger than 3 v 2, and chains of preset scenarios joined by "lalu", "diakhiri" and similar (action chains above are the supported way to sequence moves). "Tanpa offside" disables the reference line. "Penalti" renders the built-in penalty plan. A rejection is the cue to build the scene with a custom plan or a new motion (see When the request goes beyond the library), not to decline the request. `node scripts/test-prompt.cjs` checks the parser without a browser.
- For custom choreography outside these presets, write a JSON plan (see Custom plans) instead of editing [plans.js](assets/plans.js). Edit plans.js only to promote a proven plan into a named preset.
- For MP4 run `node scripts/render-match.cjs <output.mp4> "<prompt>"` from this folder with simulation.html present (run `node scripts/simulate.cjs` once to create it, and `npm install` for puppeteer-core). Without a prompt the command renders the portrait overlap replay at 1080 x 1920 and 60 fps. Requires Chrome, FFmpeg and puppeteer-core. HTML generation uses Node alone.

- Preserve kit instructions, for example `tim biru, lawan merah, kiper kuning`. Each role accepts a six-digit hex code. Combine jersey instructions with "bola kuning, panel bola ungu, celana tim putih, sepatu lawan hitam, kaus kaki tim navy, sarung tangan kiper hijau". Use "jersey polos", "jersey bergaris" or "strip tim merah" for the chest band. In the simulator appearance-only prompts keep the current playhead. "reset warna" restores the defaults. The goalkeeper has built-in gloves. The simulator accepts an optional /football-animation prefix in its own input.

## Squad preview

1. For a generic team run `node scripts/build.cjs <output.html>`. This produces eleven distinct profiles. For a specific cast, copy [trio.json](assets/trio.json) into the project and adjust it. Run `node scripts/build.cjs <output.html> <cast.json>`. Quote paths containing spaces.
2. List the featured player first. Use 1-22 unique shirt numbers from 1-99 per preview. Preserve the same JSON for subsequent shots and edits. Numbers 1-11 each have an original preset. Higher numbers reuse presets, so vary their appearance explicitly. Number 1 defaults to a gold goalkeeper kit.
3. Optional overrides include style (crop, curls, afro, sweep, bun, shaved), beard (boolean), hair, skin and kit (#RRGGBB), height, face and build (scale factors 0.90-1.12). Keep a light kit for number contrast. Fill unspecified details from presets.
4. Verify the lineup and featured face. Keys 1-4 show the group, full body, face and whole squad. Left/right select players. Drag to turn, space to pause. Show the HTML path and retain the cast for revisions.

## Motion previews

For movement requests run `node scripts/lab.cjs <output.html>` for the offline single-player viewer. Select a player, camera and motion. Select Semua for consecutive clips. Space pauses, comma and period step by 1/60 s. Drag to orbit.

Use [motion.js](assets/motion.js) with the hierarchy from [players.js](assets/players.js). Call FootballMotion.bind once per player. Call FootballMotion.sample(rig, id, localSeconds) each frame. Read durations from FootballMotion.clips and optional world-space ball coordinates from the returned pose. See [lab.js](assets/lab.js) for playback.

The clips cover idle, walk, jog, sprint, dribble, turn, pass, strike, tackle (standing poke) and keeper (low catch). These are independent procedural studies. Ball travel is scripted. Team simulation uses separate choreography, foot targets and ball trajectories. It does not resolve arbitrary collisions.

For development checks use Node with puppeteer-core, Chrome (set CHROME_PATH if necessary) and FFmpeg for the reel. From this folder build motion.html, run node scripts/test-motion.cjs, then node scripts/reel.cjs to render football-animation.mp4.
