# Design

**Mood:** warm Sri Lankan nature. Sunlight, sea, palms and mango. Friendly without being babyish.

**References:** Duolingo for one task per screen and instant feedback. Khan Academy Kids for calm and warmth. We do not copy the look of either.

**Mascot:** a baby elephant, drawn as SVG. It guides and celebrates, and never looks sad or disappointed in the child.

## Colours

| Token | Value | Use |
| --- | --- | --- |
| `sand` | `#FFF8E7` | Background |
| `ink` | `#23302B` | Text |
| `muted` | `#5A6660` | Secondary text |
| `mango` | `#FFB627` | Main button and stars, always with `ink` text |
| `palm` | `#1F6F50` | Right answer |
| `sea` | `#14697F` | Links and focus ring |
| `hibiscus` | `#B93A32` | Wrong answer |

The map has its own colours in `tokens.css`: `land`, `water`, `road`, `wood` and `locked`.

All text pairs used here have a contrast of at least 5:1. Mango against sand is weak, so mango buttons get an `ink` outline. Right and wrong always have an icon and text as well as a colour.

## Type

- **Baloo Thambi 2** for headings, buttons and Tamil words. It covers both Tamil and Latin letters.
- **Noto Sans Tamil** as the fallback for Tamil, and the system font for longer text.
- Both fonts are free (OFL) and served from the app itself.
- Sizes: 18, 22, 28, 36, 56 px. Tamil words use 36 or 56. Nothing is smaller than 18.

## Space and shape

- Spacing: 4, 8, 16, 24, 32, 48 px
- Corners: 16 px on buttons, 24 px on cards
- Touch targets: at least 56 px, with at least 8 px between them

## Map

- The app name is written large in Tamil, with Latin letters below it, on mango. A dark line separates it from the map.
- Places: a market for Food, a jungle with a lotus pond for Animals, a house with a kolam for Family, a kovil for Colours and a beach for Body. Palmyra palms stand along the road.
- Drawings have a dark outline like the elephant. They are SVG files in `frontend/src/features/themes/map/art/`.
- The writing map has lilac ground, and pencils instead of palms.
- All lesson pictures on the map have the same size. A locked lesson is grey and has a padlock.
- Earned stars are yellow with a dark outline. Empty ones are also smaller, so nobody needs to see colours to tell them apart.

## Lessons

- A lesson fills the screen, with a background from the place of its theme. The middle of the background is calm, and all text stands on a plain surface.
- A friend who lives there asks the questions in a speech bubble: a parrot for Food, a monkey for Animals, a grandmother for Family, a peacock for Colours and a crab for Body. The elephant listens on the other side.
- All pictures in a lesson have the same size, `--pic` in `LessonPage.module.css`. It is as large as the screen allows without scrolling.
- The bar at the bottom turns green or red after an answer, and always says in words whether it was right.
- The hint button turns into the hint in the bottom bar, which becomes light yellow.
- After a right answer the elephant dances, and stars and hearts fly out. After a wrong one it only tilts its head. Nothing moves if the device asks for less motion.

## Rules

- One task and one main button per screen.
- The picture is the largest thing on a word card. Photos are square with one clear subject.
- Every instruction has an icon and few words.
- Movement is short and gentle, and is turned off when the device asks for reduced motion.
