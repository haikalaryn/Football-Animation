# Football Animation

**English** · [Bahasa Indonesia](README.id.md)

A football animation engine for AI agents. Describe the tactic or move, bring your own 3D characters or use the built-in low-poly template, and get an interactive HTML page or an MP4 video. Everything runs on your own computer, with no API key.

<img src="preview-demo.webp" width="300" alt="Number 10 steps over the ball, beats a defender and shoots into the top right corner">

`number 10 does a step-over past a defender, then curls it into the top right corner`

## Install

Clone the repository into your agent's skill folder:

~~~sh
git clone https://github.com/haikalaryn/Football-Animation.git .claude/skills/football-animation
~~~

Use `.agents/skills/football-animation` for agents that read that folder. Then ask in your own words, in any language:

> Use football-animation. This is my character, hero.glb, make him number 10. He beats one defender with a trivela and shoots into the top corner, but the keeper saves it. Save it as MP4.

| You need | For |
|---|---|
| Node.js | Creating HTML |
| `npm install`, Chrome or Edge, and FFmpeg | Rendering MP4 and running the tests |

Set `CHROME_PATH` if your browser is installed somewhere unusual.

## Use it without an agent

Open [simulation.html](simulation.html) in a browser, type a prompt and press **Simulasikan** (Simulate). From a terminal in this folder:

~~~sh
node scripts/simulate.cjs attack.html "3v2 counter attack down the left wing, top-down camera"
node scripts/render-match.cjs goal.mp4 "number 9 dribbles, then shoots into the top left corner"
~~~

Videos are 1080 x 1920 at 60 fps, without sound. Add `landscape` for 1920 x 1080. Rendering uses the `simulation.html` in this folder. Run `node scripts/simulate.cjs` to rebuild it.

## Bring your own characters

Custom characters are optional. Every shirt number without a file keeps the low-poly template.

- **In the simulator:** choose a player number, press **Impor karakter** (Import character) and pick a `.glb` or `.fbx` file. **Pakai template** (Use template) switches back.
- **In a terminal:**

~~~sh
node scripts/render-match.cjs goal.mp4 --player 10=hero.glb "number 10 beats a defender with a trivela, then shoots"
node scripts/render-match.cjs duel.mp4 --player 9=star.glb --player all=star.glb "3v2 counter attack, blue team, red opponents"
node scripts/simulate.cjs team.html --player opponents=rival.glb --player 1=keeper.fbx "3v2 counter attack, saved by the keeper"
~~~

**One character, many players.** Use `opponents`, `team` or `all` instead of a number, or the same choice in the simulator. Shirts, shorts and boots take the team colours, while skin tone, hair colour and height vary. A character given to a single number keeps its own clothes. Faces and hairstyles stay the same on every copy.

| Requirement | Details |
|---|---|
| Humanoid rig | Mixamo, Ready Player Me, VRM, Unreal or Blender bone names. No rig yet? Add one first, for example with Mixamo |
| File | `.glb`, or `.fbx` version 7 or newer with embedded textures. GLB without Draco, Meshopt or KTX2 compression |
| FBX 6.1 | Converted automatically from the terminal when Blender is installed |

Size, facing direction, leg length and shoe shape are fitted automatically. Team colours need clothes that are separate from the body mesh or material. Faces and clothing are not animated on their own. HTML made with `simulate.cjs --player` contains the character file, so make sure you are allowed to share it.

## Writing prompts

Through an agent, any language and any wording works. The simulator and terminal read everyday English and Indonesian directly, without AI. Unknown words are reported, never guessed.

| Type | Examples |
|---|---|
| Scene | `3v2 counter attack`, `1v1`, `overlap`, `high press`, `build-up`, `corner kick from the left`, `bicycle kick from a cross from the right`, `penalty` |
| Chain of actions | `number 10 plays a one-two with 7 and then shoots` |
| Outcome | `goal`, `goes wide`, `over the bar`, `hits the post`, `hits the crossbar`, `saved by the keeper`, `caught by the keeper` |
| Camera | `top-down camera`, `follow the ball`, `follow number 11`, `orbit` |
| Look | `blue team, red opponents, yellow keeper`, `wet pitch`, `without overlay` |

### Technique terms

| For | Terms |
|---|---|
| Beating a defender | trivela, elastico, step-over, cut inside, double touch, body feint |
| Passing | trivela, rabona, finesse, chip, cutback, first time |
| Shooting | trivela, finesse or curled, knuckleball, rabona, chip, panenka, volley, first time |

Name the player's number when you use a term. Left and right corners are seen from the shooter. All synonyms are in the [dictionary](assets/terms.js).

For anything else, write a JSON script and run it with `--plan`. See the [example script](assets/examples/short-corner.script.json) and the [full guide](SKILL.md).

## Limits

- Movement is procedural, not motion capture.
- Scenes follow your prompt. This is not a free match simulation.
- A chain holds up to 8 actions and 2 beaten defenders.
- Roulettes, nutmegs, backheels, sliding tackles, throw-ins and 2D characters are not available yet.
- Simulator buttons and captions are in Indonesian.

## Contributing

See the [contributing guide](CONTRIBUTING.md). In short: run `npm install`, then `npm test`. For a new term, add its data to [terms.js](assets/terms.js), its movement to [sequence.js](assets/sequence.js) and [match.js](assets/match.js), and a test that measures the movement.

## License

[MIT](LICENSE). The code was written with AI assistance. Bundled third-party libraries are Three.js r160 with its GLB and FBX loaders ([MIT](assets/THREE-LICENSE.txt)) and fflate ([MIT](assets/FFLATE-LICENSE.txt)).
