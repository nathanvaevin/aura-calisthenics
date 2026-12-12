# Aura · Visual content reference

How the two master characters, their muscle activation, the Aura and the exercise animations are made, and how they relate to videos and to the review workflow. Status of each part is in [REGISTER.md](REGISTER.md) (F-100 to F-112); this file explains how it works.

Last updated: 2026-11-19 · every exercise in the library has a movement (116); 48 of them wait for the owner's approval

## 1 · The parts, and what depends on what

```
anatomy (shapes)  ──build──▶  character file (.glb)  ─┐
skeleton (34 bones) ─────────────────────────────────┤
                                                      ├─▶ Player ─▶ Stage (the picture)
movement (per exercise, per revision) ───────────────┤
exercise library (which muscles work) ──▶ muscle layer┤
Aura theme (data) + intensity ──▶ Aura field ─────────┘

demonstration (a row an admin reviews) = exercise + character + movement revision + camera
```

Five things are kept apart on purpose, so that each can change without the others:

| Part | Where | Changes when |
| --- | --- | --- |
| Character (mesh, skeleton, clothes) | `scripts/character/`, built into `public/characters/aura-*.glb` | The look of a character is improved or replaced |
| Movement | `src/visual/motions/` | An exercise is added or its technique corrected |
| Muscle activation | `src/visual/body/muscles.ts` + the exercise library | Never per animation: it follows the library |
| Aura | `src/visual/aura/` | A theme is added or tuned |
| Recorded video | a row in `demo_assets` (kind `video`) | You upload or replace one |

A demonstration never contains a picture or a video of the animation. It is a small record that says *which* character performs *which revision* of *which* movement; the app draws it live. That is why twenty animations add nothing to the download, and why one corrected movement updates both characters at once.

## 2 · The master characters

**What they are.** Two rigged 3D models in the standard glTF format (`.glb`): `aura-male.glb` (about 67,000 triangles, 1.6 MB) and `aura-female.glb` (about 83,000 triangles, 2.0 MB). Each has one skeleton of 34 bones, skin weights, and per-vertex muscle data. Clothes and hair are separate meshes on the same skeleton. They open in Blender or any other 3D package.

**How they are made.** By code, not by hand: `npm run character:build` (`-- male`, `-- female`, `-- --draft` for a quick coarse build).

1. `anatomy.ts` describes a body as about 150 simple shapes placed relative to the skeleton: a frame (ribcage, pelvis, limbs), soft masses (chest, lats, glutes, thighs) and, on top, each muscle as a *relief*: a patch of skin raised by a few millimetres. One description serves both characters on one skeleton; the female one states its own proportions (see *The female body*, below).
2. `sdf.ts` blends the shapes into one smooth surface. `mesh.ts` turns that into triangles (surface nets), in parts: trunk on a 4 mm grid, head 3 mm, hands 1.6 mm, feet 2.5 mm, cut along flat planes so the parts meet exactly. Each part is then simplified.
3. `skin.ts` gives every vertex its bones (from the shapes it sits on and how far along each bone it lies) and its muscles (from the reliefs it lies under).
4. Clothes are made one of two ways. *Laid over* (the shorts, wristbands, sash, wraps): the same surface a few millimetres out, cut to a region, meshed on its own and weighted as the skin beneath it; skin well under it is left out. *Worn on the skin* (her top, `fitted` in `anatomy.ts`, made in `wear.ts`): cut out of the skin's own surface along the garment's outline and raised by the thickness of the cloth, so every point of it is held by the bones exactly as the skin was, and the skin stops where the cloth begins (see *Her top*, below).
5. `glb.ts` writes the file. The muscle data is the custom attribute `_MUSCLE` (two muscle slots and their shares per vertex).

**The skeleton** (`src/visual/body/skeleton.ts`) is shared by generator and app. Rest pose: arms out to the sides, palms down, legs slightly apart; every bone's rest rotation is identity. Names follow the usual humanoid set (hips, spine, chest, upperChest, neck, head; per side shoulder, upperArm, lowerArm, hand, upperLeg, lowerLeg, foot, toes) plus a forearm twist bone, three finger joints shared by the four fingers and two thumb joints.

**Honest limits.**
- Generated, not sculpted: stylised anatomy, simple hair, no face by design.
- No corrective shapes. Since 2026-11-18 the skin no longer loses its girth where bones are turned far apart (see *How the skin follows the bones*, below); a deep fold (the back of a knee in a full squat) can still crease.
- The four fingers bend together.
- **The shorts are still laid over**, on both characters. With the hip folded deep (a deep squat, a German hang) specks of skin can show at their waistband and at the front of her leg hems. Cutting them from the skin, as her top is, was tried on 2026-11-24 and made the hems worse: along a thigh the hip bone holds neighbouring points of skin by amounts that differ by a percent or so, which on bare skin is invisible and along the edge of dark cloth comes out as a scalloped line once the hip folds. The cure is in how skin is weighted (`skin.ts`), which changes how all six characters deform in every movement, and so is a piece of work with its own review. Not done.
- **A bridge tears at the shoulders**, on both characters: with the arms that far behind the head the shoulder's surface breaks into facets. Same cause as the last point's cure: the weighting, not the movement.
- **Glutes swell in a deep fold** (deep squat, pike, manna), on both; more visibly on her since they are fuller.
- The files are not compressed. Mesh compression (meshopt) would bring each to roughly a quarter of its size.

**The female body** (2026-11-24). She used to be the male description with most sizes multiplied down: a smaller man. She now has proportions of her own, on the same skeleton and joints: upper arm 0.8 and deltoid 0.86 long by 0.84 high of his (this is what removed the "ballooning" arm), lats 0.66, traps 0.8, neck 0.84, waist 0.95 wide; pelvis 1.09 wide, glutes 1.16; knee 0.9 and shin 0.94, so the leg tapers; muscle relief 0.56 of his, so she reads as athletic and not as carved; the fold of skin in front of the armpit 0.78. Shapes only: no joint moved. All three builds (Aura, Goku, Baki) take these and then their own `TUNE`. **Yours to judge:** whether this is the athlete you want her to be is a matter of taste, and I have only my own eye.

**Her top** (2026-11-24, twice the same day). It used to be laid over the body like the shorts. Beside an armpit the skin slides: a fold comes forward when the arm hangs and another stretches when it goes overhead, and a separate layer of cloth cannot follow that, so its edge showed as flaps first and, once those were cut away, as a ragged line (every handstand and every hang). Three things make it hold now:
- It is **cut from the skin itself** (`wear.ts`): no skin under it, and one shared line of points along its edge held by the same bones in the same amounts.
- It **holds to the ribcage** (`stays` in `anatomy.ts`): none of it follows an arm, and from the armpit down it does not lift with the shoulder either; its straps do. The skin just outside its edge is eased into that over two centimetres. So the armhole keeps its shape whatever the arms do, which is what lets its edge lie close to the fold.
- Its **cut is a halter** (the owner's choice, from photographs of the kind of top he meant, and recut once more to match them from the front and the side): a thin band round the ribs; two wide cups whose points sit well out towards the shoulders, which meet in a scooped V a third of the way up and wrap round her sides, narrowing to the band behind the arm; and a thin strap from the point of each that meets the other behind the neck. The back is bare but for the band. The strap is laid on the skin point by point (`onSkin`). The cut is ours and plain: nothing of the photographs, no maker's mark. (Three earlier cuts the same day: one kept clear of the armpit's fold by going deep, which left the side bare and read as torn with the arms up; one was a full crop top, which made little sense on her; one was two narrow triangles with a slit for a neckline, which left the side of the chest bare.)
- **Cloth narrower than a triangle** (the 2 cm band, the strap): the cutter first gives a point to any edge that crosses the outline twice (`refine` in `wear.ts`). Without that it never saw the band where a triangle lay right across it, and left holes.

Tests check on all three of her files that the top's edge is the skin's edge with the same bones, and that no point of it follows an arm. Her chest also follows the arm less than his (0.07 against 0.25), as breast tissue does.

**Her chest** (2026-11-24, at the owner's word after women asked for it: natural, not a ball set on the ribs). Two shapes blended into the chest on each side instead of one sphere: most of its fullness low and a little to the side, and above it a long slope that rises out of the upper chest with no edge to it; the two sides stand apart, with a valley between. A natural size for an athlete. Skin over shapes blended this widely can stand clear of every one of them, and then had no bone to follow but the hips, which is what tore the middle of her chest away in a bridge: a body with soft tissue is given a second, longer reach to find its bones (`reaches` in `skin.ts`). His body has none and is weighted as before.

**Soft tissue: gravity and movement** (2026-11-24, owner's request). Her chest gives a little to gravity and moves a little with her.
- *Gravity*: towards the head when she is upside down, a little flatter lying on her back, a little forward in a plank. She wears a sports top, so it is little: 5 mm for each unit that gravity has turned against the chest, which is 1 cm upside down (`SOFT_GIVE` in `skinning.ts`). Standing is how the body was made, so only the difference from standing is added, and upright nothing changes. Worked out in the shader from which way the upper chest points.
- *Movement*: a weight on a spring fixed to the upper chest (`Actor.sway` in `character.ts`, `SOFT_SWING` in `skinning.ts`: at most 1.2 cm, 3.2 swings a second, well damped). When the chest moves off quickly it stays behind for a moment and settles. Measured: about 1 cm in an explosive pull-up, 3 mm in a push-up, nothing in a plank. It runs on the clock on the wall, so a jump to another moment or a still picture has none of it.
- Each point carries how far it gives (`_SOFT` in her files: nothing at the base of the chest, all of it across the front; the generator works it out from what the shapes marked `soft` add to the body).
- Both are in the shared skinning text, so the body, its outline, its shadow and the Aura move together. The swing reaches the shaders as the translation of one spare "bone" after the 34 real ones (`SOFT_SLOT`): three.js keeps the bones in a texture with room for 36. **If the skeleton ever grows past 35 bones this needs another way in**; the code checks for the room and simply does not swing without it.
- His files carry nothing for it and are byte for byte what they were.

**The female shoulder** (2026-11-19, owner's request: less bulky, fitted). In `anatomy.ts` the female yoke is 0.9 of the male's and her deltoid 0.8, set 0.01 lower. Shapes only: the skeleton is the same.

**How the skin follows the bones** (`src/visual/body/skinning.ts`, 2026-11-18). The usual way averages the places each bone would carry a point to; where two bones are turned far apart that average lies inside the limb, which is what made the shoulder cap vanish with the arms overhead and a forearm thin to a ribbon with the palm turned up. The bones' movements themselves are now blended into one rigid movement per point (dual quaternions), so a point turns part of the way with each bone and keeps its distance from the joint. It is shader text, with no change to the character files or the skeleton, and it is used by everything that draws the body so that they agree: the body's materials, its drawn outline, its shadow and the Aura's shells. Any new shader that draws the body with skinning must include it (`SKIN_DECL`, `SKIN_BLEND`).

**Replacing a character.** A character artist can supply a different mesh. The app needs: the same bone names and rest pose, materials named `skin`, `cloth`, `hair`, and the `_MUSCLE` attribute (slot numbers in the order of `CHANNELS` in `muscles.ts`). Movements, muscles and Aura then work unchanged.

## 3 · The three visual states

They are three independent dials on one material (`src/visual/character.ts`), not three versions of the character.

| State | What it is | Dial |
| --- | --- | --- |
| Base | Grey-white satin body, dark clothes, a quiet rim of light | nothing switched on |
| Muscle activation | Working muscles take a colour and glow, brighter at their outline; shows through clothing | one level (0–1) per muscle slot, 48 slots |
| Full Aura | The body itself becomes luminous and the Aura field surrounds it | the Aura field's intensity |

The default for a demonstration is base + muscles, no Aura.

## 4 · Muscle activation

- **Which muscles**: from the exercise library (`primary`, `secondary`, `stabilizers` of each of the 116 exercises). Nothing is decided per animation. Primary shows at 100%, secondary at 55%, stabilisers at 24%.
- **Where they are on the body**: 24 channels per side (`CHANNELS`), finer than the library's 19 names: three heads of the deltoid, upper and lower chest, forearm flexors and extensors. `MUSCLE_CHANNELS` maps one to the other.
- **Refinements per movement**: a movement may correct a channel (`detail`: a push-up uses the front of the shoulder, not the side; in a split squat the front leg works harder than the back one) and may move emphasis between phases (`shift`: cat-cow lights the abdominals when rounding and the back when arching). The level also rises and falls with the effort through each repetition.
- **Colour**: Aura pink by default; the discipline's colour is the alternative. Not yet decided which becomes standard.

- **One pattern for both characters** (decided on the evidence, 2026-11-24). The question was whether the female character should show a different recruitment for some exercises. A review of the electromyography literature (52 sources; four read in full, the rest from their abstracts) found no exercise family where a sex difference in *which* muscles work is both replicated and separable from strength, load and technique:
  - What recurs is that women show a higher share of their maximum in most muscles during bodyweight work (planks, push-ups, single-leg squats). That is relative effort, bodyweight being a larger share of strength on average, and it mostly disappears when load is matched to strength (Nimphius 2019; Olsson 2026; Seyedahmadi 2022, a meta-analysis). It is an argument for showing effort per athlete one day, not for a different picture per sex.
  - Glutes: findings contradict each other inside the same tasks (Zeller 2003, Dwyer 2010, Bouillon 2012, Bolgla 2014). Hamstrings: mixed in squats, and the one Nordic-curl study points the other way. Push-ups, "more triceps, less chest": two studies for, one against, and tissue over the chest muscle distorts the measurement.
  - Pulling, handstands, holds, hollow work, leg raises, bridges, stretching: not studied by sex at all.
  - The one borderline case: a little more quadriceps in single-leg knee-dominant work (single-leg squat, lunge, step-up) in three small studies from two laboratories, against one null with the step scaled to leg length and none with strength matched. **Left out**; if you want it shown it is a small `detail` on those movements for her, and your decision.
  - Not shown either: knees drifting inward. The tendency is real on average, and it is a movement fault that varies with strength, not activation.

  So both characters read the library's primary, secondary and stabilisers identically, which a render of the same exercises on both confirms (T-23). What differs between them is the body it is drawn on.

## 5 · Movements

A movement is a function: for any moment of one cycle and any body, it writes a pose (`src/visual/motions/`, one per exercise).

- A **pose** is written like a coach's description: where the hips are and how the trunk is turned, where each hand and foot is, which way elbows and knees point (`src/visual/rig.ts`). The solver finds every joint, including the shoulder girdle rising with the arm and the forearm turning with the hand.
- Because contacts are stated (hands on the floor, hands round the bar, the ball of the foot planted), the same movement fits both characters exactly. Nothing is copied from one to the other.
- Each movement states its `standard` (what correct looks like) and a `revision`. Changing a movement means raising its revision; the old one stays in the code until the new one is approved, so the two can be compared.
- `kit.ts` holds the recurring geometry: a straight body on its toes, a hand round a bar or rail, a foot on its ball.
- A movement lists its **equipment** (`props`): a bar across the stage, two rails (dip bars, or parallettes when low), a box, a wall, an ab wheel that follows the hands. `src/visual/props.ts` draws them, sized to the character.
- A movement lists what is **planted** (a hand on the floor, a foot on the ground); that is checked for every movement automatically.

**Checked automatically.** `testkit.ts` holds what every movement must satisfy, for both characters at 48 moments: hands and feet reach where they are put; what is planted does not drift (under 4 mm); no elbow or knee folds past its range; nothing goes through the floor. Each family then has its own test file with each exercise's standard (lockout, depth, alignment, what touches the equipment, what stays off the floor).

**What exists** (`motions/index.ts`): 116 movements, one for every exercise in the library. The first 68 are approved and published; the 48 added on 2026-11-19 (`REST`, the last six rows) are written, checked and waiting in the Studio.

| Family | File | Exercises |
| --- | --- | --- |
| Pilot | `pushup`, `hang`, `squat`, `holds`, `pike` | push-up, strict pull-up, squat, front plank, pike push-up, hollow hold, split squat, dead hang, freestanding handstand, cat-cow |
| Push | `pushes.ts` | wall, high incline, low incline, knee, diamond, decline, archer and pseudo planche push-ups, elevated pike push-up, wall handstand push-up |
| Rows and dips | `rows.ts` | incline, horizontal and feet-elevated rows, bench dip, negative dip, parallel bar dip |
| Bar | `bar.ts` | scapular pull-up, negative pull-up, chin-up, chest-to-bar, hanging knee raise, hanging leg raise, toes-to-bar, tuck and advanced tuck front lever, muscle-up |
| Floor and core | `floor.ts` | dead bug, glute bridge, single-leg bridge, side plank, hollow rock, reverse plank, tuck L-sit, L-sit, kneeling ab-wheel rollout, Nordic curl negative |
| Legs | `legs.ts` | box squat, wall sit, single-leg calf raise, Bulgarian split squat, Cossack squat, deep squat hold, assisted pistol, pistol squat, shrimp squat |
| Handstand station | `inverted.ts` | box pike hold, crow pose, wall walk, chest-to-wall and back-to-wall handstand, wall and freestanding shoulder taps, elbow lever |
| Mobility | `mobility.ts` | standing toe touch, deep lunge stretch, overhead wall reach, pancake to elbows, full bridge |
| Pulling past the pull-up | `pulls.ts` | band-assisted pull-up, archer row, explosive pull-up, archer pull-up, assisted one-arm pull-up, one-arm pull-up |
| Levers | `levers.ts` | German hang, skin the cat, tuck back lever, hanging windshield wipers, back lever, straddle front lever, front lever |
| Planche line | `planche.ts` | scapular push-up, incline one-arm push-up, one-arm push-up, planche lean, tuck, advanced tuck, straddle and full planche, ring dip |
| Handstand, beyond the first | `balance.ts` | wrist preparation, heel pulls, tripod headstand, wall HSPU negative, tuck and straddle handstand, press to handstand, freestanding HSPU, one-arm handstand |
| Trunk and legs | `trunk.ts` | arch hold, box pistol, dragon flag negative, dragon flag, standing ab-wheel rollout, advanced shrimp squat, Nordic curl, V-sit, manna |
| Range | `flex.ts` | 90/90 hip switch, lunge with rotation, palms-to-floor fold, seated pike, full pancake, front split, middle split, straight-leg bridge |

The first eight rows are every exercise of the first-day assessment (all 67 of its guided tests and menu variations) plus cat-cow. The last six are the rest of the library.

**The 48 of 2026-11-19: what the owner should look at.** Each was rendered and looked at from more than one side and on both bodies while it was written, then looked at again in one pass at the end; each has its standard in its test file (413 checks). What is known not to be fully faithful, so that it is judged knowingly:
- *Scapular push-up, corrected the same day (revision 2).* At his first look the owner found its range, execution and look wrong: it bent the spine a little and the chest travelled under 3 cm. The skeleton had no way to move a shoulder blade on purpose, so it got one: `ArmPose.protract` (`rig.ts`), 1 wrapped forward round the ribs, -1 drawn back to the spine, 0 for every other movement, which are unchanged. The exercise is now that and nothing else: arms locked, hands still, the body one rigid line turning on the toes, the chest sinking about 8 cm between the shoulders (the shoulder joints stay where they are, the blades stand proud at the bottom) and pushed back up broad. Revision 1 is kept in `EARLIER` until 2 is approved.
- *Balance by calculation.* The lean of every planche, the tuck handstand, the press and the one-arm handstand is solved so that the body's weight is over the hands (`massCentre` in `planche.ts`, `centreOf` in `balance.ts`), not drawn by eye.
- *Press to handstand:* the shoulders lean about 26° past the wrists at lift-off, more than a flexible gymnast shows (nearer 15°): the skeleton's trunk does not shorten when the back rounds.
- *Wall HSPU negative* shares the approved wall HSPU's bottom (forearm 31° off vertical); the freestanding HSPU's bottom is a truer tripod (15°). Its way back up is a headstand exit and a kick-up, not a press.
- *Dragon flag:* the top is 84°, not vertical: the neck cannot fold enough for a true shoulder stand.
- *Front split:* the thigh cannot be twisted on its own; kneecap and foot of the back leg are turned down by the knee and the foot.
- *Advanced shrimp squat:* the standing ankle bends more than most have. *V-sit:* the trunk leans back about 28°.
- *Skin the cat:* the legs pass under the bar with centimetres to spare; look at that moment.
- *Rings* hang still and are held palms in; the turn-out at the top of a ring dip is not shown. *The band* is one straight strip, without its loop over the bar.
- *Equipment chosen where the library allows two:* tuck and advanced tuck planche and the V-sit on parallettes; straddle and full planche and the manna on the floor. *Assisted one-arm pull-up:* the free hand holds a band beside the working hand, as the library describes, not the wrist.
- *Fingers cannot spread* on this hand, and at full shoulder stretch (deep pancake, bridges) the skin at the shoulder bunches, as it does on the approved bridge.

**Adding an exercise.** Write its movement with the kit, give it a standard, its equipment and what is planted, add it to its family's list (or a new family in `motions/index.ts`), add its checks, and generate it in the Studio. It arrives as pending.

**Corrected after the owner's review (2026-11-18)**, each at revision 2, with revision 1 kept in `motions/index.ts` (`EARLIER`) until its replacement is approved, and a check that would fail on the old movement:
- *Wall handstand shoulder taps*: the hips travel most of the way over the supporting hand (a lean of about 8 degrees, was 3.4) before the other hand lifts, and the palm lands on the shoulder's cap, not a hand's width inside it. The freestanding version was already approved and is unchanged.
- *Parallel bar dip, negative dip*: the forearm stands over the rail and the hand goes on down from it, closed round the rail, so the wrist is all but straight. It was laid across the rail and bent sharply.
- *Freestanding handstand*: the head is lifted about 46 degrees, eyes on the floor between the hands (was 18).
- *Crow pose*: the shin is laid across the back of the upper arm just below the knee, a limb's thickness away from it and never inside it; the knee is past the arm. The distance between the centre lines of shin and arm went from 2.6 cm to 9 cm.

**Known limits.** The shoulder blades cannot be drawn back on their own, so the squeeze at the top of a row does not show. A hand keeps one orientation on a bar through a repetition. Rings and resistance bands do not exist as equipment. Transitions between exercises do not exist. The muscle-up and the wall walk travel the furthest from anything the rig was built for: look at those two hardest.

## 6 · The Aura

`src/visual/aura/`. One field per character, made of nine components, each a single draw: glowing outline, energy field, light rays, light ribbons, particles, rising streams, ground rings, sparks, lightning.

- A **theme** (`themes.ts`) is data only: a palette of up to six colours, a rhythm, and a level and starting point for each component. Seven exist: Cosmic, Electric, Solar, Ethereal, Primal (the five asked for), Signature (Aura's six discipline colours) and Lunar (silver).
- **Intensity** is separate from theme and continuous from 0 to 1. Components join in as it rises.
- **At rest an Aura is a glow; Activate lets it go** (owner's request, 2026-11-19: "less spiritual, more I'm gaining strong aura"). Standing, every theme shows only its outline and its field, and the outline burns at least as much as `FLAME_FLOOR` (heat off a body at work) and reaches at least 0.8 of the usual width. Rays, ribbons, particles, streams, ground rings, lightning and crackling sparks are let out only by a burst. **Activate** (`AuraField.charge`, `Player.charge`, the `activate` button on a stage: profile, Personalize, Character Studio; Studio → Characters' review button) gathers for `CHARGE_SECONDS`: the outline pulls in and quickens, the body brightens, streams and particles rise; then it bursts and settles back to the glow. A theme's own levels still decide how its burst looks. Choosing the instructor still bursts in Electric (`release`).
- **Tuning** an admin can apply per theme without touching it: strength, pulse speed, particle density, components switched off. Stored in `app_settings`, with whether the theme is approved and which is the default.
- **Behaviour** (`director.ts`): repetitions climb a little each rep and swell in the hard part; holds build steadily with a growing tremor; balance follows the small corrections; mobility breathes. A completed repetition sends a wave across the floor; the end of a set settles and starts again. **It no longer bursts by itself** (2026-11-19): bursting is the athlete's, with Activate.
- The field measures the body every frame, so it wraps a standing athlete, a plank and someone hanging alike.

**Activations** (2026-11-19, owner's request: one for each Aura, after its name; no swirling lines). Each theme carries `act`: a **sign**, a `manner` of it, and which loose components join its burst (`with`). The sign is one more sheet behind the body (`field.ts`, drawn only for `SIGN_SECONDS` after a burst), one pattern per kind. Ribbons join no burst any more. In a burst the outline stays about as wide as at rest and gets brighter instead.

| Aura | Sign | With |
|---|---|---|
| Cosmic | **Galaxy**: a spiral disc opens behind the body, its stars come out | particles |
| Electric | **Bolt**: forked lightning leaps out of the chest in every direction, never the same twice, with a flash (first drawn coming down onto the head; changed at the owner's request) | lightning between the limbs, sparks, ground rings |
| Solar | **Sun**: rises behind the shoulders, disc and turning corona | rays, particles |
| Ethereal | **Aurora**: curtains of light in an arch, like wings | particles |
| Primal | **Pillar**, as an eruption: wide, rough fire from the floor | streams, sparks, ground rings |
| Signature | **Wheel**: the six discipline colours light round a ring, each with its beam | particles, ground rings |
| Lunar | **Eclipse**: a full moon, a shadow across it, a ring of white fire | particles, ground rings |
| Saiyan (`ignition`) | **Blaze**: a wall of gold fire in climbing spikes, beating, with white lightning through it and two great bolts behind (made more extreme at the owner's request; first a pillar) | lightning between the limbs, streams, sparks, ground rings |
| God (`awakened`) | **Nimbus**: rings of fine light open behind the head | streams, particles |
| Destruction (`ascended`) | **Sphere**: a ball of force grows out of the chest, cracked with light | lightning, sparks |
| Kaio-ken (`overdrive`) | **Pulse**: ring after ring races out, with a rush of lines | lightning, sparks, streams |
| Ultra Instinct (`transcendent`) | **Ripple**: one quiet ring and a silver veil | particles |
| Zeno | **Galaxy**, wider, with more stars | particles |
| Pressure | **Steam**: comes off the body and climbs | streams |
| Tempered | **Steam**, lit red from below, as at a quench | ground rings, sparks |
| Forged | **Strike**: one blow at the floor, sparks along their lines | sparks, ground rings |
| Unbroken | **Ripple**, as two hard white edges | ground rings |
| Apex | **Pulse**, in heavy beats | streams, sparks, ground rings |

**Where a burst happens by itself** (owner's request, 2026-11-19): when an exercise is completed. `useBurst` in `StageScreen.tsx` holds the screen for about two seconds, lets the character on stage go (`release`), then does what was waiting (recording the set or the result). Demonstrations still wear no Aura while they run. And on choosing the instructor.

A new sign is a new branch in the sign shader and a name in `SIGNS`. Check it on the paper stage too.

**Theme pictures** (`public/themes/*.jpg`, the cards in Personalize) are rendered from the live characters by `npm run posters` (`scripts/render-posters.mjs` through `scripts/stage.html`, with the dev server running): each universe's poster form, at rest or in its activation. The Aura pictures show Electric at rest, as it is worn (owner's choice, 2026-11-19); the others are still the earlier renders.

**Adding a theme**: one entry in `THEMES`. A new kind of effect is a new component in `field.ts` plus its entry in every theme.

**Not built**: giving a theme to a challenge or an event; an explosive behaviour (no explosive exercise is in the pilot).

## 7 · Review and publishing

`src/domain/media.ts` (rules), `src/features/studio/` (screens), table `demo_assets` (migration 0009).

- **Where it happens: Studio → Exercises** (`Exercises.tsx`), one row per exercise in the library. An exercise is *waiting* while a movement exists and either character is not live, *needs correction* when one was sent back, *live* when both are published and current, and has *no animation yet* when nobody has written its movement. A movement is created `pending` the first time its exercise is opened there; the only way to an athlete is the admin's *Approve and send*.
- Statuses: draft → pending review → approved → published, with needs correction and archived. Only an admin moves them; athletes are served published rows only. On screen `published` reads **Official** and `approved` reads **Approved, hidden** (taken down).
- **Approval is one decision** (`makeOfficial`): *Approve and send* takes a pending version straight to published, and an archived one back to it. A version sent back for correction cannot be approved; it needs a new version.
- One version per exercise and slot (`male`, `female`, `instructor`, `instructor:<label>`) is published at a time. Publishing another archives the one before; it stays in the history.
- **One exercise record, one question.** Every screen that shows an exercise uses `DemoSlot` (`src/features/library/DemoSlot.tsx`), which asks for the published version of that exercise. Nothing is attached per screen, so approving, replacing or taking down reaches the library page, the skill sheet, the workout's technique sheet and both kinds of assessment at once. Where there is no approved animation the slot renders nothing and the screen keeps what it had.
- **The demonstration as the screen itself** (2026-11-18). During a workout and an assessment test the approved demonstration fills the screen and the screen's controls lie over it (`src/features/library/StageScreen.tsx`, fed by `DemoStage` in `DemoSlot.tsx`: the same published version, the same question). Two layers: everything, or, when the athlete touches the stage or the *Watch* button, only what must never be out of sight: the exercise's name, a clock that is running, and the one thing to press next. Starting a hold timer goes to the second by itself; stopping it comes back. The layers report how much of the canvas they cover (`Demo` `safe` → `Stage.setCover`), and the camera frames the subject in the band that is free, moving there smoothly: the canvas is a taller window round that band (`setViewOffset`), so nothing is resized. Over a dark stage on a light page (Aura Light) the screen is written in the dark theme of the same universe (`stageTheme`). An assessment's stage is the official presentation, as everywhere in an assessment. No approved demonstration: the screen is exactly as it was.
- **Choosing the instructor** (2026-11-19). An assessment opens with the two Aura master characters side by side, standing, no Aura. Touching one gives that character the Electric Aura at full and, a moment later, its release (`Player.release(who)` lets go for one performer only); the assessment then opens by itself. Electric is used here and nowhere else in an assessment: the demonstrations stay as they were, with no Aura. The choice is kept on the device for that assessment (`settings.instructor`) and `Demos.tsx` reads it for official demonstrations.
- **Looking through exercises** (2026-11-19). In an area of the assessment the stage stays up and the exercise on it changes the moment another is touched (`DemoPreview`): the official demonstration, the 360° button and nothing else. There is no "Watch the demonstration" step. Where an exercise has no approved animation, its muscle map stands in.
- **Looking round is one thing everywhere**: a 360° button that turns the subject once and stops where it began, and a drag across the stage (sideways for athletes; from above as well in the Studio's review). The Front / ¾ / Side / Back buttons are gone. A movement still opens on its own best angle.
- **Both characters, counted apart** (2026-11-24, `src/features/studio/coverage.ts`). Above the list: how many exercises are with athletes on the male character and on the female one, and how many on one only. Each row carries an M and an F, filled when that character's animation is with athletes. A movement that exists, or a version waiting for review, does not count: only one approved, sent, and of the movement as it now is. A movement is written once and solved for each body, so there is no exercise that has a movement for one and not the other; what can differ is what has been approved.
- A correction note stays on the version it was written on and is copied to the next version. The earlier version is kept.
- **A published animation is shown only while the movement is the revision that was approved.** If the code changes the movement, the animation drops out of athletes' view until a new version is approved. Screens that are loaded for every athlete check this against `src/visual/revisions.ts`, a plain list of the current revisions (the movements themselves come with the 3D engine); a test fails when the list and the movements disagree, so raise both together.
- The content has its own channel to the server (`src/data/cloud/content.ts`), apart from the sync of personal data. If the tables are missing or the server is unreachable the app carries on; nothing is published.

## 8 · Recorded video

- **Exercise videos** are rows of kind `video` in the same table and the same review flow. Source is a link (YouTube, Vimeo, a file) or an upload to the `demonstrations` storage bucket (up to 50 MB; MP4 with H.264 plays everywhere). They sit beside the animations on the exercise page; neither replaces the other.
- **Workout videos** have their own table (`workout_videos`): title, description, focus, level, length, equipment, linked exercises, course, chapters. They can be recorded in the Studio. **Athletes cannot watch them in Aura yet**: there is no player for them.
- **When full workouts arrive**, they should not be stored in Supabase: a 30-minute video is hundreds of megabytes and needs adaptive streaming. Use a video host (Mux, Cloudflare Stream, Bunny Stream; or Vimeo/YouTube as the simple route) and keep only the link here. The `video` field already holds either kind of source.

## 9 · Later: from a recorded video to an Aura animation

Not built. What it would take, and what has been kept open for it:

1. **Pose from video.** Open models (MediaPipe Pose, MoveNet; for more accuracy a server-side 3D model) give joint positions per frame. Reliable for clear, side-on or front-on footage of one person; unreliable for inverted positions, crossed limbs, the body behind a bar, hands and feet. Calisthenics has a lot of exactly those.
2. **Onto the skeleton.** Bone names follow the usual humanoid set so that joint data maps directly. A captured movement would be a third kind of movement beside the written ones: sampled joint rotations, with the same contact rules applied afterwards so that hands and feet stay planted.
3. **Clean-up.** Smoothing, loop points, depth and lockout checked against the same standards the written movements are tested with.
4. **Review.** It enters the same queue as pending.

Expect it to need a person to correct most movements, at least at first. A realistic first step is using the video as a reference beside the Studio preview while a movement is written or adjusted.

## 10 · Performance

- Loaded only where a demonstration is shown: the 3D engine is a separate file (about 166 kB compressed), the characters are fetched when first needed and cached.
- One exercise with muscles: 4 draws, about 67,000 triangles. With an Aura: up to about 250,000 triangles, because the outline redraws the body twice.
- Measured (T-14): a steady 60 frames a second in desktop Chrome on an Apple M2, including at phone size and with the processor slowed sixfold. **No real phone has been measured.** If older phones struggle, the first things to reduce are the outline (one pass instead of two) and the shadow.
- A stage stops drawing when it is off screen or the tab is hidden.

## 11 · Universes: a character for each theme

The five themes of the app (`src/theme/themes.ts`) stand on three **universes**: Aura (Aura Dark and Aura Light), Goku (Goku and Goku Light), Baki. A universe is what a theme shares with the 3D side.

| | Aura | Goku | Baki |
| --- | --- | --- | --- |
| Body (`build`) | the two masters | hero build: broad shoulders, tapered waist; swept spiked hair; wristbands and sash | heavy build: thick neck and traps, wide lats, deep separation; hand wraps |
| Files | `aura-*.glb` | `power-*.glb` | `iron-*.glb` |
| Shading | modelled by studio light | flat colour in two tones and a black outline. **Goku**: a warm shade, black in the deepest shadow, an edge lit from behind in the colour of the fire. **Goku Light**: a grey wash, skin drawn almost as pale as the paper |
| Stage | cool key, two cool rims | **Goku**: storm dark, a fire with a ring of white heat behind the subject (`sun.blaze`), which takes the colour of the form while an Aura is shown (`sun.follows`). **Goku Light**: a sheet of paper, a vermilion sun behind the subject, an ink wash on the floor; the only light stage, its Aura **painted**, not lit (`paint`) | one hard key from the side, a faint red rim |
| Muscle colour | Aura pink | crimson | red |
| Hair | as the finish | takes the colour of the Aura as it rises | as the finish |

- **One skeleton.** Every build stands on `skeletonOf(id)`, bone for bone at the same joints, so a movement is written once and plays on all of them. A body is bigger round its bones, never longer. `assets.test.ts` checks every file.
- **A build is a parameter of the generator** (`anatomyOf(id, build)`); `npm run character:build -- power` builds one universe. The Aura files must come out unchanged when another build is touched.
- **How a universe is drawn is data** (`src/visual/styles.ts`): shading, outline, cloth colour, stage lighting, how much room the hair needs. The shading runs after the lights in the character's one material, so the three states (base, muscles, Aura) work in every universe.
- **Finishes** are the athlete's colours for a universe (skin, hair, accent): three each, in `themes.ts`. Material names a character file may use: `skin`, `cloth`, `hair`, `accent`.
- **A universe reaches athletes only when an administrator releases it** (Studio → Characters; stored with the Aura settings). Until then `wearing()` gives the original theme and the Aura character: an athlete is never shown a character nobody approved, and never a different universe's character in place of a missing one.
- Original designs. They take a genre's manner (flat colour and speed lines; ink and anatomy), not any existing character's likeness, costume or mark. The themes are *named* Goku and Baki by the owner's decision (2026-11-18; until then Anime Power and Iron Will). That is a name only: the characters, their clothes, the forms and their names stay Aura's own, and must not be drawn towards the characters those names belong to. The Aura wordmark keeps its own typeface in every theme.

- **Two themes, one universe** (2026-11-18). Goku and Goku Light share the character files, the forms, the finishes (Dawn, Dusk, Night: skin tones) and the release switch. `STYLES.power` is the dark rendition; `STYLES.power.variants.light` lists what the paper one changes, and `styleOf({ universe, variant })` lays it over. A theme names its variant (`AppTheme.variant`); `cast.ts` passes it on. The Aura universe has no variant: its stage is dark in both of its themes.
- **Zeno, the body as sky** (2026-11-18). An Aura theme may set `cosmos`: as the Aura rises the body itself is drawn as night sky (cloud in the theme's second and fourth colours, stars fixed to the body in three sizes, a white edge) and the drawn outline turns to light; with the Aura off the body is as it always is, so a demonstration is unchanged. One uniform on the body's material (`uCosmos`), driven by the player like the hair.
- **Goku Light is ink on paper** (2026-11-18, after a picture the owner supplied: black line, grey wash, vermilion, navy; the palette and manner were taken, not the artwork). Shorts vermilion, sash and wristbands navy, hair black; finishes Paper, Clay, Earth change the skin. On a pale stage additive light disappears, so `StageLook.paint` makes `AuraField.setPaint()` lay every component on with normal blending, deepen what was a white-hot core, and draw the outline shells from behind only, so paint never coats the body. A dark stage is untouched by this: `paint` is off for Aura and Baki.

Known limits: on paper the palest forms (Ultra Instinct's pale gold) read faintly. The new bodies were looked at in nine poses as stills, not through every movement. Goku hair goes through the floor when the head is close to it. The drawn outline draws each body a second time.

## 12 · Forms: the Aura variations of a universe

A **form** is an Aura theme (§6) given a name, a place in a universe and a condition (`Form` in `themes.ts`). Aura has six (Cosmic, Signature, Lunar, Solar, Ethereal, Electric), Goku six (ids `ignition` → `transcendent`, then `zeno`; shown as Saiyan, God, Destruction, Kaio-ken, Ultra Instinct, Zeno, the owner's names of 2026-11-18; Saiyan is gold and Ultra Instinct silver-blue since then), Baki five (Pressure → Apex). The ten new ones are ordinary entries in `aura/themes.ts`, marked with their universe; Baki's use no rays and no ribbons, only heat, steam, sparks and the ground.

- The first form of a universe is everyone's. The others are unlocked by an Aura class reached, a number of skills mastered, or a skill verified by a coach (`Unlock`). **An unlock reads the scoring and nothing reads a form**: `personal.ts` imports the class thresholds, and no file under `src/domain/scoring` knows a theme exists.
- A form that is chosen but not earned is not worn; the first one is, and the choice is kept for when it is earned. An administrator can wear all of them, to review them.
- Intensity stays separate (§6): the athlete's own, 10 to 100%.
- Earning a form is announced once per device (`Celebration.tsx`), never during a workout or an assessment.

## 13 · Whose character, and where

`src/theme/cast.ts` is the one place that turns an athlete's look (`wearing()`: universe, character, form, finish, intensity) into what the player is given, so the profile, the Character Studio and a demonstration show the same character.

- **Demonstrations outside assessments**: the approved movement, performed by the athlete's own character in their universe, with the working muscles as they prefer. Which of the two characters that is, is chosen in the Character Studio and nowhere else (the owner, 2026-11-25): there is no Male / Female switch in the library or during an exercise. If only the other one's animation is with athletes, that one is shown. The movement and its camera are the approved ones; only who performs it differs.
- **Official assessments**: always `standardLook()`: the Aura master character, silver (the Graphite finish, the first of its universe and so everyone's default since 2026-11-25), Cosmic Aura, in Aura outside, and the whole athlete-side assessment in the Aura Dark theme with its plain wording. Exercise requirements, technique and scoring cannot differ, because they never depended on a theme.
- **The athlete's Character Studio** (`src/features/personalize/`) previews and saves preferences. The only movements it can play are published ones. It has no way to create, change or publish an asset. Since 2026-12-03 it is laid out as a game lays out the making of a character: the character in the whole screen, and one dock over its foot with a row of tabs (Aura, Wear, Place, Body, View) and the open tab's choices side by side. The stage is told how much the dock covers and keeps the character in what is left; dressing a part of the body, the camera moves in on it (`CLOSE_UPS` in `player.ts`: head, neck, top, middle, hands, legs, feet) and back out for the whole figure, and a figure that is moving is always seen whole. Going between an Aura and bare, the camera glides to the new room round the figure (`Player.margin`) instead of the stage being built again.

## 14 · Places: what is behind the character

`src/visual/scenes.ts` (which places exist, plain data), `src/visual/backdrop.ts` (how they are painted), `src/visual/signature.ts` (the signature places), 2026-11-25, at the owner's request: the stage of Goku had something epic behind it, and every theme should.

**What a place is.** A background and the light that goes with it. Five **signature** places, made for one character and offered first on its stage, and seven more, each offered on the stages it suits (a *stage* is what a theme shows its character on: `aura` for both Aura themes, `power`, `power-light`, `iron`):

| Place | What it is | What moves | Stages |
| --- | --- | --- | --- |
| **Aura inside** (signature) | A dark hall with a round window on the dawn, a rack before it with rings, the window mirrored in the floor. The wordmark on a plate hung from the bar | Cloud outside, the rings, dust, the light breathing | Aura |
| **Aura outside** (signature) | A stone terrace over the sea, the sun going down, a rack against it. The wordmark in brass on a standing stone | Sea, the sun's road on it, gulls | Aura |
| **Universe Tournament** (signature; *World ring* until 2026-12-02, renamed at the owner's word) | A disc of cut stone afloat among nebulae, standing stones in pairs, a ringed world. The gold pattern once inlaid in its floor was taken out the same day, at his word | Nebula, the rim alight, stones floating, sparks | Goku; in ink and red on Goku Light |
| **The pit** (signature) | Sand, a wall of planks with a ring brushed on it, a crowd on its feet, inked and dotted as in a printed page | The crowd and its boards, dust, cloths | Baki |
| Dojo | A wooden hall at the end of the day, sun through paper screens | Dust in the light | Aura, Goku, Baki |
| Hall at dusk | An empty sports hall, the last light across a polished floor | Dust in the light | Aura, Baki |
| Mountain meadow | Grass, woods, a mountain, cloud | Cloud, wind in the grass, seeds | Goku, Aura (as evening) |
| Blossom garden | Dusk under cherry trees, lanterns | Petals, the lanterns swaying | Aura, Goku |
| Ember sky | A burning sunset over a dark field | Cloud, sparks | Goku, Aura, Baki |
| Storm night | Stars over still water, cloud | Stars, cloud, lightning far off every few seconds | Goku, Aura, Baki |
| Ink mountains | Grey wash ranges on paper, mist, the red sun kept | Mist, a few red petals | Goku Light |

Every stage also keeps its own plain look (Studio, Burning sun, Red sun, Black room), **first in the list**.

**The default** (the owner's choice, 2026-11-25; `DEFAULT_SCENE`): until someone chooses, a stage shows a signature place: Aura outside, Universe Tournament (in ink on Goku Light), The pit. If the owner switches a default off, that stage shows its plain look. Choosing the plain look is a choice like any other (`PLAIN_CHOICE`) and stays.

**How it is painted.** One rectangle that covers the picture and is drawn first. For each pixel the shader works out which way the camera looks there and paints what lies that way: a floor where the look meets the ground, walls where it meets a room (the two halls are real boxes), a horizon and sky beyond. So a place turns correctly as the camera goes round the subject, the floor is in true perspective under the feet, and the shadow falls on it. Nothing is loaded: it is rules and noise. **None of the pictures the owner gave as a direction is in the app.** For the pit and the ring he gave frames of existing works; what was taken is the kind of place (a fighting pit with a crowd; a tournament floor afloat in space). Emblems, floor pattern, stones and crowd are ours; no character, no writing, no crest, and the names are our own.

- **A place faces the camera an exercise is shown from** (`Stage.face`, set when the player frames a movement). Most exercises are shown from the side; without this the rack, the window and the name would be behind the camera in most of them. The place also stands round the middle of the movement, not the origin, and its light turns with it. Dragging still looks all round.
- **It is painted on its own sheet first**, at 1.25 dots to a point of the screen, and laid behind everything: fewer dots on a phone, and a little softness that keeps the eye on the subject. Each place is a shader program of its own, so a device compiles only the one it shows. Measured on the owner's laptop at a phone's size and two dots a point: before, the ring took 18.6 ms a frame and the two Aura places 8 and 11; after, about 8, 6 and 6, against 3 to 4 for a stage with no place.
- **Someone who asked their device for less movement** sees the place standing still.
- **The camera looks a little down**, so only about ten degrees of sky are ever in the picture. Everything that makes a place (ridge, trees, cloud, windows) is composed inside that band; the first versions put it higher and showed a bare floor.
- **It must not get in the way of the exercise.** A place is dimmer on a dark stage than on Goku's (`on` in `scenes.ts`: the meadow is an evening meadow under the Aura), what moves is small and slow, and the workout screen's own shading over the top and bottom of the stage keeps its words readable. Checked behind the workout screen in every theme.
- **The light follows the place** (`look`): the main light, the two lights from behind, the fill and the floor take the place's colours, and what burned behind the subject (Goku's sun) is taken away, except on paper.
- Things adrift (dust, petals, sparks, seeds) are drawn between the camera and the place, so they do not turn with the camera.

**Who has it.** Everyone, every place (the owner's word, 2026-11-25), unless the owner switches one off: Studio → Characters → Backgrounds, one switch a place (`auraSettings.scenes`, kept with the other Aura settings, so it needs no database step). An athlete chooses in the Character Studio, under *Background*. The owner also sees a place that is off. A place withdrawn again falls back to the default and leaves the athlete's choice as it was.

**Where the choice lives.** On the device (`settings.scenes`, one choice a stage), not on the account: signing in elsewhere starts from the default. Putting it on the account is three columns and a database step, and was left out so this could be released without one.

**In an assessment it is the same for everyone**: Aura outside (`officialScene`), whatever someone's theme or own choice, from the choice of instructor to the last test. An athlete's own place is never part of one; a test checks it. Where two stand side by side (the choice of instructor, which fills the screen), the name stands between them over their shoulders, on a taller stone (inside: on a plate between the bars), instead of beside one of them (`Stage.pair`).

**On a device that cannot keep up** the place gives way, not the exercise: under 22 frames a second for three seconds running, it is painted more coarsely (0.75 dots to a point); if that is not enough, it is left out until the app is opened again (`Player.keepPace`). Tried with frames made slow on purpose: coarse after 4 seconds, gone after 8; at normal speed nothing changes.

**Theme pictures** (`npm run posters`) show each theme as it is first worn: its default place, first finish and poster form, at rest. Rendered again whenever one of those changes.

**Honest limits.** Painted by rule, so stylised and simple next to a painted picture: the blossom is a line of heaps, the halls are boxes; the seven earlier places are plainer than the signature ones. The crowd is one figure varied. No depth between layers (the far ridge does not slide against the near woods as you turn). Seen on a computer only: what it costs a phone's graphics chip has not been measured there; the Universe Tournament is the heaviest of these. Adding a place: an entry in `scenes.ts`, a branch in `backdrop.ts`, then look at it on each of its stages, from all round, and behind the workout screen.

## 15 · Winter Wonderland: a seasonal universe

Added 2026-12-02, from the owner's brief, in two stages (the theme and its Auras; then, 2026-12-03, its places, what the character wears, and the small things). This section says what exists and what does not.

**What it is.** A fourth universe, `winter`, and a sixth theme on it (*Winter Wonderland*), added the way the others were: an entry in `src/theme/themes.ts`, a block of tokens and three tone blocks in `index.css`, a style and a stage in `src/visual/styles.ts`, Aura themes in `aura/themes.ts`. Nothing existing was changed to make room for it. Its character is the **Aura master character** (`build: 'aura'`, the same two files) in a colder light, with three finishes of its own (Glacier, Snow, Midnight). It shares the original theme's type, and speaks in a voice of its own (below).

**Who has it.** The owner, until he switches it on. He said it is complete and to be enabled (2026-12-08), and the next day asked that a publish carry the Alumni course and nothing else, so it is named in `STARTS_OFF` again (`src/theme/personal.ts`: a universe named there starts switched off). Studio → Characters → Winter switches it on at once, and off again whenever he wants, as for any universe; or he says the word and it is on in the code. Switched off, the theme is listed as in preparation and a stored choice of it shows the original theme. Official assessments are untouched by it.

**The eight winter Auras** (stage one, built). Each is data in `aura/themes.ts`, with a sign for its activation and its own way of turning the body:

| Aura | Mood | Its activation (the sign) | What the body becomes | From |
| --- | --- | --- | --- | --- |
| Frostbite | intense, frozen | `frost`: shards of ice thrown out and frozen | `crystal`: facets of clear ice | the start |
| Snowstorm | cold, moving | `snow`: snow on a turning wind, flakes falling | `rime`: hoar frost settling, glitter | the start |
| Christmas Spirit | warm, festive | `hearth`: a warm light, a garland of lights lit one by one, a star | `lights`: small lights in gold, red and green | the start |
| Northern Lights | mystical | `aurora` (manner 1): three curtains across the sky | `aurora`: bands of light flowing through it | 3 skills |
| Crystal Ice | exact, clear | `crystal`: a six-armed snow crystal grown arm by arm | `crystal` | Aura class 2 |
| Winter Solstice | mystical | `solstice`: a low sun in its ring of ice, mock suns, a pillar | `aurora` | Aura class 3 |
| Blizzard | intense | `snow` (manner 1): driven flat, a white-out | `rime` | Aura class 5 |
| Frozen Galaxy | cosmic | `galaxy` (manner 1) | a night sky (`cosmos`), as Zeno | Aura class 7 |

Three are given from the start, where every other universe gives one: a cold one, a snowy one and a warm one, so that two beginners need not look alike. That is my choice to propose; the unlocks read the scoring and never feed it.

**How a winter Aura turns the body** (`AuraTheme.frost`, the body shader in `character.ts`). Like `cosmos`, it rises with the Aura and goes back as it settles, and it spreads in patches from the edge of the figure inward rather than fading in evenly. Four kinds (`FROSTS`): `crystal` (facets from a 3D cell pattern, each catching the light at its own angle, bright cracks), `rime` (matt white where a surface faces up, with glitter), `aurora` (moving bands in the Aura's colours, dark between them), `lights` (the body keeps its colour and small lights come on over it).

**Working muscles under a winter Aura.** Still the exercise library's activation and nothing else (§4): the same slots, the same levels, both characters alike. What changes is how a lit muscle is *drawn*, by the Aura worn, whether or not the Aura itself is shown: under `crystal` and `rime` the muscle crystallises into facets with light in the cracks and frost creeping past its edge; under `aurora` light flows through it in bands; under `lights` small lights come on across it. The colour is the universe's (an ice blue, `MUSCLE_GLOW.winter`) unless the Aura brings one (`AuraTheme.muscle`: Christmas Spirit's is a warm gold).

**Snow.** The particles of an Aura (`motes`) can now fall instead of rise (`fall`) and be drawn as six-armed flakes (`flake`). They join a burst only, as every loose component does: at rest a winter Aura is still its outline, its field, and what it has made of the body.

**Seen.** Each Aura rendered in four states on the male character (working muscles with the Aura off, Full Aura, and two moments of an activation), and Christmas Spirit on the female character in the Character Studio; an exercise on the winter stage. Found and corrected while looking: the Northern Lights' curtains were too faint (they now have a manner of their own), and the Blizzard's streaks lined up in columns.

**The eight winter places** (stage two, 2026-12-03). Data in `scenes.ts`, painted in `src/visual/winterPlaces.ts` (paintings 13 to 20), on the winter stage only. The stage starts in the **Christmas penthouse** (the owner's choice, 2026-12-03; `DEFAULT_SCENE.winter`); the plain look, *Clear night*, stays first in the list and can be chosen. Half have snow coming down, three are warm rooms.

| Place | Feel | What is in it | What moves |
| --- | --- | --- | --- |
| **North Pole** | playful | Cottages under snow round a green, striped lamp posts with a string of lights, the pole itself with a gold ball, firs, hills, a low moon | Snow falling, windows glowing, lights twinkling, smoke from the chimneys, northern lights low in the sky |
| **Christmas penthouse** | warm | A wall of glass over a city at night, a hearth in a pier of dark stone with stockings and a wreath, a decorated tree with presents, polished stone and a round rug | The fire, the tree's lights, snow outside the glass, lit windows across the city |
| **Alpine retreat** | warm | A chalet's gable end in glass and timber, two ranges at the end of the day with the last sun on one side of each peak, firs, a balcony rail, a fieldstone hearth with green, lights and candles along its beam | The fire, candles, a little snow outside only |
| **Frozen kingdom** | mystical | A court of clear ice among clusters of crystal, a palace of ice with lit windows and a gate, a frozen fall, mountains of ice, a great pale moon | Light rising through the crystals, light sliding down the fall, motes of ice going up; no snow |
| **Christmas village** | festive | A market square: stalls with striped valances and goods laid out, iron lamps with a string of lights, a great tree, timbered houses, a church | Snow falling, lights twinkling, the stalls' lamps |
| **Winter forest** | quiet | Four rounds of firs in deep snow, the moon through them, long shadows across the snow, a cabin far off with one window alight | Mist, the cabin's smoke, and every eleven seconds or so the wind carrying snow across |
| **Frozen lake** | mystical | Black ice with cracks and bubbles in it, the sky lying in it, lanterns of ice with a candle in each, mountains across the water | The northern lights, stars, a falling star now and then; no snow |
| **Snowed-in loft** | warm | A training loft in brick and timber: a big iron window with frost in the corners of its panes and snow on the sill, a pull-up rig with rings, wall bars, a stove with its pipe, split logs | The stove's fire, the rings swaying a little, snow outside the window |

How they are made, where that differs from the earlier places:
- **Depth.** What stands at a distance stands on a round wall of its own radius, so near things pass in front of far ones as the camera goes round (lamp posts before stalls before houses before the church). Trees, crystals, the two Christmas trees and the presents are solids met by the ray.
- **A phone's picture is narrow**: about seven degrees either side of the athlete. Each place puts what it is about within that, either side of the athlete or over their head (the hearth to one side and the view to the other; the great tree behind the head).
- **Firelight wavers** on whoever stands by a fire: a place may name one of the two lights from behind (`SceneDef.fire`), and the stage varies it.
- **Changing from one winter place to another**, a gust of snow crosses the picture and the new place is what it leaves (`uGust`). Not on first showing a place, and not for someone who asked for less movement.
- **Snow settles**: over two and a half minutes the path at the North Pole and the bare stones of the village square go under (`uSettle`), and start afresh when the place is put up again.

**What the character can wear** (stage two, 2026-12-03). Nineteen things in eight places on the body, one to a place, each in five colourways (Red, Ice blue, Pine green, Midnight, Cream; the crown and the snowflake pin are ice and have none). Data in `src/theme/wear.ts`; all of it is everyone's from the start.

| Where | What |
| --- | --- |
| Head | Santa hat · long Santa hat · bobble hat · beanie · snowflake crown · reindeer antlers |
| Ears | Earmuffs (with any hat) |
| Neck | Knotted scarf (striped) · long scarf · shawl |
| Top | Festive sweater (a band of knitted snowflakes across the chest and round each sleeve) · winter knit (the same, plain) |
| Hands | Gloves · mittens with a fur cuff |
| Legs | Leg warmers · festive socks (striped) |
| Feet | Winter boots with a fur cuff |
| Small things | A bell on a ribbon · a snowflake pin on the waistband · a glass ornament on a wristband |

- **Each thing is a file of its own** for each of the two Aura characters (`public/characters/wear/`, built by `npm run winter:build` from `scripts/character/winter.ts`), on the shared skeleton. Only what someone has on is fetched (52 to 375 kB each). The six character files are not touched.
- **Worn close** (sweater, gloves, mittens, socks, leg warmers, boots, shawl, the scarf round the neck): the body's own surface inside the garment's outline, raised by the thickness of the cloth and held by the bones exactly as the skin under it. It moves as the body does in every movement because it *is* the body's surface. The skin it covers is left out while it is on (`Look.hide`, boxes in the body's rest space), so nothing can show through; her own top is not drawn under a sweater. This is the laid-over way (§2 says why her top is not made so): it is safe here because the skin beneath is not drawn at all.
- **Made to a shape** (hats, crown, antlers, earmuffs, bell, pin, ornament): modelled, and held by the head, or by the bones of the skin they sit on. A hat is shaped over the head *and her hair*, so it fits both characters.
- **What hangs, hangs** (`HANG` in `body/skinning.ts`): the tail of a Santa hat and the ends of a scarf are built lying straight and say where they hang from. The shared skinning text bends them the way gravity pulls, as the bone they hang from sees it, so they fall towards the floor in a handstand and hang from the neck in a push-up; told a moment late, so they swing and settle. They lie on the floor instead of passing through it. Because it is in the shared text, the shadow and the Aura's outline follow.
- **Leg warmers go into boots**: with boots on, what is worn on the leg is not drawn below the boot's fur.
- **Under an Aura** a thing worn is treated as her top and the shorts are: working muscles show through thick cloth by their middles only, and frost takes it less than skin.
- **A character starts with a Santa hat on** (the owner's choice, 2026-12-03; `STARTS_WITH` in `wear.ts`). It is worn until something else is chosen for the head, and can be taken off like anything: a slot the character starts with something in is then kept as `BARE`, so the hat does not come back. Only in winter, as everything worn.
- **Kept with the account** (migration 0018: `form_winter`, `finish_winter`, `wear`). Worn in Winter Wonderland only; another theme keeps the choice and shows nothing. Never in an assessment.

**How it opens** (the owner's wish, 2026-12-03): opening the Character Studio in Winter Wonderland, with a place behind the character, the camera goes once all the way round it by itself, in about six seconds, to show the place from every side, and stops where it began (`AppTheme.opens`, `opens` on `Demo`). A touch on the character or the 360 button stops it; someone who asked their device for less movement does not get it. The theme is fourth in the list of themes, and its picture on the theme card shows what someone gets: the penthouse and the hat.

**Small things** (stage two): the theme has a voice of its own (`winter` in `voice.ts`: the Aura voice with a little of the season; ending a workout asks *Ho ho ho! Do you wish to be put on the naughty list?*, the owner's line); an unlock is celebrated in falling snowflakes; putting on another winter Aura sends frost over the body, which clears to where that Aura has it.

**Seen** (stage two). Every place at phone and wide size from the front and from behind; all eight at 60 frames a second on this computer. A full outfit on both characters standing, and in a handstand, a push-up, a pull-up and an L-sit; every head piece close up; inside the app: dressing in the Character Studio, two places and the gust between them, a workout in the chalet, the question on ending it (14 checks). Found and corrected while looking: a hard line across the North Pole's snow, glints drawn as dashes, the forest's nearest firs drawn as blocks, frost over the whole loft window, the sweater open at the shoulders, leg warmers showing through boots, scarf ends like a necktie.

**Not built**: presents or ornaments that move on their own in a place; reflections of the coloured lights on the character (the light from behind is one warm colour); a hat for the Goku or Baki characters (the files are made for the Aura build, which is winter's).

**Honest limits.** Everything here was judged from stills on a computer, not on a phone, and never timed there: the ice pattern costs 27 samples a pixel on the body while a winter Aura is worn, the frozen kingdom meets up to nine crystals and paints them again in the ice, and `keepPace` relieves the place, not the body. Places are painted by rule, so stylised: the city is three rows of towers, a cottage is a gable seen flat. A thing worn close is as tight as the body under it: a sweater shows the shoulders and chest it lies on, it does not hang loose. Mittens show the fingers a little. In a handstand the long scarf's ends fall past the face, as cloth would. The floor a hanging thing lies on is the stage's floor: on a raised bar or box it would pass through that. The shawl and the sweater are drawn to the neck by a straight edge. Everything here is the owner's to accept or change before anyone else sees it.

## 16 · The skill tree as a world

Started 2026-12-04, from the owner's brief: the tree remade as a place an athlete goes through. Built in stages; this section says what exists.

**The idea, in three layers.** A universe of the six disciplines at a glance (2D); each discipline a world of its own to travel up (2.5D); a skill entered as the 3D exercise that already exists. The first stage is the middle layer; it is with athletes as an early version (see *Who has it*).

**Generated, not drawn** (`src/domain/world.ts`). A discipline's world is worked out from its skills: each branch of the discipline (the catalogue's `lane`) is a chain of stones, each skill a stone, each prerequisite a bridge, and a stone's height is its skill's rating, as on the tree. A stone never stands lower than what it needs. The eleven prerequisites that lie in another discipline arrive as a bridge from a light of that discipline's colour at the world's edge. `BRANCHES` gives each chain a name (Wall work, The handstand, Press…): the coach's to correct. Add a skill or change a prerequisite in the catalogue and the world changes with it; nothing is placed by hand.

**What an athlete sees of it** (`worldState`): each stone as reached, open, locked, or still in the mist (locked with nothing next to it open: a shape and no more); where they stand (the skill they reached last); the horizon (the next one or two places: what a goal asks for first, then what is nearest to done); the way to each goal. `milestoneOf` tells a step from a milestone (a destination they set, the top of a chain, the first skill of a higher band), for the celebrations to come.

**How it is drawn** (`src/visual/world/`). Low floating rocks with a flat top, a few shapes shared and each turned its own way. A reached stone carries a crystal alight in the discipline's colour (fainter when the skill is only estimated or implied); an open one a ring that breathes, with an arc for how far along it is; a locked one a small dark stone. Bridges are lines of light: steady between two reached stones, travelling towards an open one, a thread otherwise. A beam of light stands on a destination, a softer one on the horizon. The athlete's own character, as their theme draws it and in what they have on, stands on the stone they reached, in the light of their Aura's colour. Behind it one sheet of sky: the end of a day at the foot of the world, night and stars at its top, cloud, and two ranks of far islands that slide past at their own speeds. A finger drawn up or down travels the world; across, it turns a little; a touch on a stone opens the same sheet the tree opens.

**A look per universe** (`skins.ts`): plain data (the sky from foot to top, rock, what lies on a stone, mist, light). The Aura's is built, and winter's as snow on blue rock; the others wear the Aura's for now. Planets for Goku and training grounds for Baki are stages to come, and will be other shapes of stone (`kind`), not other code for the world.

**Who has it.** Athletes, since 2026-12-09, on the owner's word, and **in place of the tree**: the Skills tab opens on the world, all six disciplines (`Skills.tsx`). For an hour that day it was a card on the tree (*Open … as a world*); he corrected that at once: the world is the main view, and the tree is what one switches to. His judgement with it: it is nowhere near the standard the Master Pack sets for the world, and it is offered until that exists.

**The switch.** *3D / 2D*, in the same place in both views (`ViewSwitch`). 2D is the tree exactly as it was; 3D brings the world back; both open on the discipline that was open in the other. The choice is kept on the device (`settings.skillsView`; unset is the world). A device that cannot start the 3D view is given the tree with one line saying why, and no switch.

**Inside the app's frame.** The world fills the screen under the Shell's navigation: beside the rail when wide, and on a phone its horizon stands above the tab bar, wherever that is (it is measured, so a running workout's bar is cleared too). What the tree offered is here as well: the rating opens its explanation; a course of one's own shows its way on over the world; a link to a skill opens its world with the skill's sheet; the introduction's step about the skills is spoken over the world while it is climbed from foot to top (`climb`; not with less movement asked for). **A skill just reached**: the world goes to its stone and a light stands on it for a few seconds, once (`ascend`), after the unlock moment. That is plain beside the level-up the tree draws, which is still the tree's.

**Seen.** All six worlds at phone size at several heights, and wide; 60 frames a second and about 48 draws on this computer; entering from the tree, a touch on a stone, the horizon, travelling, back (13 checks). Found while looking: a touch opened a skill and the same touch closed it again (it now opens on the click that ends the touch).

**Not built yet**: the universe overview; choosing a destination from the world itself (it is chosen on the sheet, as before); flying into a stone to its exercise, and a place for each chain; a celebration in the world worth the name (a skill just reached has a light on its stone; the drawn level-up is the tree's); the assessment as charting the map; planets, training grounds and paper for the other themes.

**Honest limits.** Run on one phone, the owner's, where it works well (his word, 2026-12-09); older phones are unknown: a device that cannot start it says so and keeps the way back to the tree. Stylised by rule: a stone is a rock, not a modelled island with things on it. What is written under stones can overlap where two stand close. The character is small at this scale. In a light theme the world is still a night sky.

### World 2.0: a second direction, explored for the Handstand world (2026-12-04)

The owner's second brief: the floating stones are a start, not the benchmark; show what a richer world could be, as a proposal with a working example, without touching the first world or anything an athlete has. It is at `/lab/world`, the owner's alone, in files of its own (`src/visual/world2/`, `src/features/world/LabWorld.tsx`).

**One mountain instead of stones in a sky.** The same world data (`worldOf`, `worldState`): nothing about a skill's place is chosen. A skill's terrace stands as far round the mountain as its chain lies across the world, as high as its rating, and as far out as the mountain's own shape is there. Each chain is a district with a look of its own (`DISTRICTS`, taken in turn): a garden with a stone lantern, a wall to train against, gates on the way up, a pavilion, a spire. Prerequisites are paths of stepping stones over the rock: bare, with light walking up them towards what is open, alight where both ends are reached. Meadow and woods low down, bare rock, snow at the summit; water falling from it into a sea of cloud that goes past underneath; cloud going round it; birds. What is not yet in reach lies under cloud, which lifts when it comes into reach. The sky is the first world's, with the sun down in one direction so that turning the mountain turns towards it and away.

**Travelling.** One finger goes all the way round the mountain and up and down it. Two fingers, or a double touch, come nearer and stand back; the button at the top stands back to the whole mountain. It opens on the whole mountain and comes in to where the athlete stands.

**Choosing in the world.** A touch on a terrace brings the camera to it and puts what it is on a card at the foot of the screen, over the world: its chain and band, how far along the athlete is or what opens the way there, *Go there*, *Make it my destination*, and *Details* (the sheet the tree has, with everything on it). No sheet covers the world unless it is asked for.

**Into the exercise without leaving.** *Go there*: the character goes ahead to the terrace, the camera goes right in to it, light opens from the terrace and takes the screen, and the exercise begins behind the light: the same *Try it now* screen, shown on a terrace of the world (the place *Sky terrace*, painting 21 in `worldPlaces.ts`: stone in rings, a gate at its back, two fires, the peak behind, the sea of cloud below). That place is not in the list of places and belongs to no stage (`ARRIVALS`); it is named only by the way in (`PlaceContext`).

**Seen.** At phone size from the whole mountain to the exercise, moment by moment, and wide; 60 frames a second, 52 draws and 93,000 triangles on this computer; 10 checks (an athlete cannot open it; opening, turning, choosing, a destination, details, going in, the exercise on the terrace).

**What it does not do yet.** After an attempt the exercise goes back to the tree, as *Try it now* does. Only Handstand; only the Aura's look. No celebration in the world. The character does not walk: it is on one terrace, then on another. The peak behind the terrace is a plain shape.

**Honest limits.** Not run on a phone. Everything is made by rule from simple shapes: a gate is three beams, a tree two cones. That is the price of a world that makes itself from the skill data and weighs nothing to download; modelled or painted pieces would look richer and would have to be made by hand or bought, one by one.

## 17 · Universes being sketched: the universe lab

The owner's third brief of the Master Pack (2026-12-08): four directions for a universe, made far enough to be looked at, walked through and compared, and no further. Two more, and the reason behind each, came at his word on 2026-12-12 (below: *Why*, *The ideas*). **Only the owner is shown any of it** (`/lab/universes`, `src/features/lab/`; the card under the themes in Personalize). Nothing in it is offered to an athlete, saved, or read by scoring.

**The four.** The Ascension (a mountain climbed into the light), The Grounded (a grove that grows as you do), The Frontier (an outpost at the edge of the map), The Phoenix (burnt ground that comes back to life). Each is described by three qualities (Height, Clarity, Ceremony…), never by a kind of athlete. They are starting points to be judged, not decisions.

**Two more (2026-12-12, the owner's request).** The Flow (a river that finds its course: Ease, Rhythm, Attention) and The Stillness (a lake that settles until it holds the sky: Quiet, Space, Rest). He asked for *Peace* and for another name for it; The Stillness is the working name, his to change (The Haven, The Quiet and The Sanctuary were the others weighed). They are made of the same parts as the four: treatments `flow` and `stillness`, Auras `flo-0…3` and `sti-0…3`, paintings 26 (*The river*: a thread of water on smooth rock, a stream with stepping stones, a river with green banks at sunrise, the sea through a gap in the hills) and 27 (*The lake*: rain on the water from a jetty, the rain over and two lanterns lit, a clear evening with lights afloat and the moon rising, the night sky held in the water). They are meant as a pair: water that moves, and water that settles.

**Seven more (2026-12-12, later: the owner took the ideas, all but The Evergreen).** Each made of the same parts, to the same depth:

| Universe | Place (painting) | Its four stages | What is seen |
| --- | --- | --- | --- |
| The Circle | `park` (28) | An empty park, First company, Round the fire, A full square | Bars in a park at dusk. Lamps come on going back into the park, people arrive a few a stage as plain silhouettes (no faces, no likeness), a fire in a drum, bulbs strung across at the last. **The first universe with other people in it** |
| The Arena | `hall` (29) | An empty hall, The floor, The stands fill, Under every light | A round hall with one lamp over bare boards; then lines and a run-off, stands that fill row by row, banners with plain shapes, moving beams. Not the Universe Tournament ring and not the pit |
| The Playground | `yard` (30) | A bare yard, First paint, Things to try, The whole playground | A grey walled yard with one bar; then paint on wall and ground, wall bars, a high frame with rings, boxes, flags |
| The Stage | `spotlight` (31) | A room to practise in, One lamp, The curtain, Opening night | A rehearsal room with a mirror and a rail; a black floor and one beam; a curtain and coloured lamps; a pelmet, footlights and moving beams |
| The Atelier | `studio` (32) | The block, Roughed out, Taking shape, The finished figure | A north window and a block of stone on a stand; each stage more of a figure stands out of it; drawings pinned up, plaster studies on a bench |
| The Daybreak | `roofgarden` (33) | Before dawn, First colour, Sunrise, Full morning | A roof garden with a lantern and a town over the wall; the sky goes from stars to rose to gold to clear blue, with dew, birds and flowers |
| The Rooftops | `skyline` (34) | One roof, The next roof, Higher up, The whole skyline | A flat roof with a bar over a dark city; a plank and a ladder, a water tower and washing lines, bulbs from roof to roof and the sun at the city's edge |

Their Auras are `cir-`, `are-`, `pla-`, `sta-`, `ate-`, `day-` and `roo-0…3`. **What is still weak in them, to be said when they are judged:** the Atelier's figure is made of rods and reads as a jointed mannequin more than carved stone; the Stage's single beam at its second stage is faint; the Arena's crowd is blocky and its first stage very plain; on a phone the Playground's low bar, the Rooftops' water tower and the Daybreak's planters are cut by the frame (whole on a wide screen); the Rooftops' far skyline is mostly behind the near blocks; the last Auras of the Playground, the Atelier and the Daybreak are pale against their bright places. For whoever paints a place: the camera stands about 1.7 m up and looks slightly down, so it sees over anything waist high.

**Why.** Every universe in the lab, the four with athletes included, carries a `why` (`LabWhy` in `universes.ts`): the reason for training it is made around, in a sentence; three things someone who has that reason might say, in the first person; what the universe gives back; and what is known about that reason, with how well it is known. The *Why* button in the lab's header opens it. **A reason is not a kind of person.** Anyone may have it, most people have several, and a universe is offered by reason and by look, never by sex or age: a test keeps the words *men*, *women* and their like out of what a universe says. The whys of the four that exist were written after the fact: none of them was built from one.

**The ideas.** Reasons no universe is made around yet, in words and two colours only (`IDEAS`; a chip at the end of the row). There were eight on 2026-12-12: The Circle (belonging), The Arena (rivalry), The Playground (play), The Stage (expression), The Atelier (how the body looks), The Daybreak (energy), The Evergreen (the long run), The Rooftops (freedom to train anywhere). The owner took seven as universes the same day (above) and set **The Evergreen** aside: it is the one idea left, in words, with nothing drawn. An idea says what its world could be over four stages and which universe is nearest to it today. Two reasons were left out on purpose: obligation and guilt, which start people and do not keep them; and habit, which is how people stay rather than why they come, and belongs in every universe.

**Where the reasons come from** (looked up 2026-12-12; the limits are part of it). The questionnaires in use: EMI-2 (fourteen motives), PALMS (eight), MPAM-R (five); BREQ measures how much a reason is one's own, not what it is. What keeps people training, in a review of 66 studies (Teixeira and others, 2012): reasons that are one's own, enjoyment and competence first; how the body looks starts many and keeps few. Between men and women, on average: rivalry is consistently higher in men; whether looks matter more to women or to men is reversed between studies (students in the United States, exercisers in Malaysia, gym members in Norway), and the groups overlap heavily on everything. With age: mastery, company and rivalry are stronger in the young; calm and health grow from midlife; company comes back after forty. Calisthenics itself is thinly studied: one Spanish survey of street workout (216 athletes, 93% men: enjoyment, competence, fitness), one small French set of interviews (freedom, fun, freestyle, being seen), and a 2025 analysis of exercise forums (looks 24%, health 19%, mental health 17% as the reason; habit as what keeps people going). Nothing was found on women or on people over forty in calisthenics, and nothing on handstands. Freedom, play, expression and absorbed attention are what its athletes name and the questionnaires hardly ask. That flow makes people stay is not shown. **So the list is a reading of thin evidence, and the owner's own research with athletes (Prompt 04) is what will test it.**

**What each is made of**, all of it data beside what exists:

| Part | Where | What it is |
| --- | --- | --- |
| The body | `STYLES.aura.variants` (`styles.ts`) | A treatment of the Aura build, as Winter is: cloth, gloss, rim light. No new character file, the same skeleton |
| Four Auras | `SKETCH_AURAS` (`aura/themes.ts`) | A ladder from quiet to full, built from the signs and components that exist. Found by `themeById`, in no athlete's list |
| A place that changes | `sketchPlaces.ts` (paintings 22 to 34), `SKETCH_PLACES` (`scenes.ts`) | The high terrace, The grove, The outpost, The ashfield, The river, The lake, and the seven of 2026-12-12 (below). On no stage (`on: {}`) |
| The skill world | `SKETCH_SKINS` (`world/skins.ts`) | The first world (§16) in that universe's sky and stone, given to `World3D` as `skin` |
| Kit | `universes.ts` | Three pieces, earned a stage at a time: **Winter's garment shapes in new colours, as stand-ins** for kit a universe would have drawn for it |
| Words, type, accent | `universes.ts` | Three lines in its voice (morning, session done, stopping early), its display type and accent as tokens laid over the page |

**A place that changes with the athlete** is the one new mechanism. A painting reads `uStage`, 0 to 3; `Backdrop.progress` eases towards what it is given (`Stage.progress`, `Player.progress`, the `progress` of `Demo`), so reaching a stage is seen to happen: the summit sinks and columns rise, moss and lanterns come, beacons light on the horizon, ash turns to meadow. A place's light is worked out between its first and last (`lightBetween`); `terrace@2` is the terrace at its third stage. Every place there was before ignores it.

**The journey.** Four stages, each with a name, what is seen on arriving, and what it took. What it takes is **one rule for all four** (`STAGE_RULES`: from the start, three skills mastered, Kindled, Luminous), the kind of rule that already unlocks an Aura (`Unlock`, `isUnlocked`); a universe says it in its own words and cannot change it. The lab marks the stage the owner's own results have reached.

**The lab** is made the way the Character Studio is: the character has the screen, one dock lies over it. Journey (the stages, and *Reach stage n*: the place changes, the new Aura bursts, a strip says what came), Aura, Place, Wear (with the Aura put down so cloth can be seen), Skills (the tree as that universe's world; a stone opens the usual sheet), Voice. *Train* shows an approved movement in the place. In Aura, Place and Wear a part can be **taken from another sketch**: that is how combining is tried. The four universes that exist stand in the same row, described the same way from their own data, with their real unlocks; their places do not change.

**Seen.** Each place at its four stages at phone size; the lab walked through at phone size and wide, 13 checks (an athlete cannot open it; the journey; changing universe; an Aura and a place taken from another; kit; training; the skill world; voice; today's four; nothing saved). The Flow and The Stillness (2026-12-12): each at its four stages, kit, skill world, the Why of all ten and the ideas, 13 checks at phone size and wide; the first 13 again. The seven more: each at its four stages at phone size and wide, looked at; both sets of checks again with seventeen universes in the row.

**Honest limits.** Not run on a phone. Sketches: shapes by rule, as everywhere, and coarser than Winter's places. The kit is borrowed shapes. The skill world is the first world recoloured, not a world designed for the universe. No universe has its own theme tokens beyond type and accent, no poster, no tones, and its voice is three lines. None can be chosen by an athlete, and making one real is the work Winter was: its own garments, its full voice, a place or several, and the owner's look at each.

## 18 · The universes in the research experience

The owner's fourth brief of the Master Pack (2026-12-12): *The Why Behind Movement*, a research experience opened by a link (`/why`, `src/features/research/`; REGISTER F-215). It is the **one place outside the lab where a universe being sketched is shown to someone who is not the owner**, at his word, so that people can say what they prefer by looking and not by reading. Nothing else changes: a sketch is still on no stage, in no athlete's list, saved to nobody's look and read by no scoring.

**What is shown.** Every entry of `SKETCHES` (`WORLDS` in `study.ts`), by its name, its line and its look. **Never its `why`**: the reasons someone trains are asked in their own words before any world is seen, so that what they choose can be compared with what they said, and not led by it (a test keeps `why` out of the participant's screens).

**How.**

| Step | What is seen | From |
| --- | --- | --- |
| Who shows you round | The two characters, as the Aura theme's posters | `public/themes/aura-*.jpg` |
| Which worlds pull you in | Every world side by side, **in an order of each participant's own** (`shuffled`, kept with the answers as `answers.order`: what stands first is chosen more often): a still of it at its last stage, with the character chosen | `public/research/<world>-<character>.jpg` |
| Inside each one chosen | The world itself on `Stage3D`: it grows through its four stages by itself (`progress`), the Aura bursts at each, the kit is put on as it is earned; it can be turned and activated. *Skill tree* shows the first world (§16) in that universe's look | `heroOf`, `World3D` with `skin` |
| A world of one's own | The place and body of one world with the Aura of another, live | the lab's way of combining |

**Stills** are taken from the worlds as the app draws them (`npm run research:stills`, with the app running; a developer's address `…/why?still=<world>&c=<character>` shows one world with nothing over it). They are pictures of what is drawn, for a gallery and for a device that cannot draw 3D: such a device is given the still in place of the live world, and the response records which was seen (`answers.seen`). A test fails while a world has no still, so run it after a universe is added or its place changes.

**Shown the standard way**, like an assessment: Aura Dark, plain wording, whatever theme the visitor has. The worlds bring their own accent and type over the stage, as in the lab.

**Before it is sent to anyone** the owner looks at it himself (`…/why?test`, marked as a test and not counted), since from the moment it is published the sketches are in front of participants.

**Honest limits.** A sketch is a sketch: the kit is stand-in shapes, the skill world is the first world recoloured. The stills show one moment and one angle. On a phone that cannot draw 3D the worlds are judged from stills alone. The more worlds there are, the more there is to look through: five may be gone into.

