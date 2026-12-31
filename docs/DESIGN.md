# Design

**Mood:** warm Sri Lankan nature. Sunlight, sea, palms and mango. Friendly without being babyish.

**References:** Duolingo for one task per screen and instant feedback. Khan Academy Kids for calm and warmth. We do not copy the look of either.

**Mascot:** a baby elephant, drawn as SVG. It guides and celebrates, and never looks sad or disappointed in the child.

## Colours

| Token      | Value     | Use                                           |
| ---------- | --------- | --------------------------------------------- |
| `sand`     | `#FFF8E7` | Background                                    |
| `ink`      | `#23302B` | Text                                          |
| `muted`    | `#5A6660` | Secondary text                                |
| `mango`    | `#FFB627` | Main button and stars, always with `ink` text |
| `palm`     | `#1F6F50` | Right answer                                  |
| `sea`      | `#14697F` | Links and focus ring                          |
| `hibiscus` | `#B93A32` | Wrong answer                                  |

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

## Front page

- Sky, sun and hills with places from the map. The Tamil name is the largest thing, in coloured letters with a dark outline that float gently.
- The elephant waves when the page opens, and does a trick when it is pressed.
- One large mango button, which is repeated at the bottom of the page in white.
- Below: three steps, a lilac part for parents, and a mango part at the end.

## Map

- The app name is written large in Tamil, with Latin letters below it, on mango. A dark line separates it from the map.
- Places: a market for Food, a jungle with a lotus pond for Animals, a house with a kolam for Family, a kovil for Colours and a beach for Body. Palmyra palms stand along the road.
- Drawings have a dark outline like the elephant. They are SVG files in `frontend/src/features/themes/map/art/`. Parts that move are marked with `data-part`.
- The writing map has lilac ground, pencils instead of palms, and paper planes instead of birds.
- All lesson pictures on the map have the same size. A locked lesson is grey and has a padlock.
- Earned stars are yellow with a dark outline. Empty ones are also smaller, so nobody needs to see colours to tell them apart.

## Movement on the map

- Waves, plants, clouds, a boat and a bird move slowly all the time. They lie below what can be pressed, and never move it.
- Each place does something when it is pressed: the fruit jumps, a monkey looks out, the door opens, the windows light up, and the lighthouse shines.
- The road turns yellow where the elephant has walked. When it waits, it does a small trick every six seconds.
- When a lesson opens, the padlock opens and falls, the picture gets its colours, and the elephant walks there. This happens once.
- A round button in the start bar, and at the top of the front page, stops everything that goes on and on, and the choice is remembered. Such movement uses `var(--loop)` in CSS. Nothing moves at all if the device asks for less motion.
- Only `transform` and `opacity` change all the time. An even change of colour made the whole map slow in Firefox.

## Children on an account

- Each child has an animal: parrot, monkey, peacock, crab, turtle, owl, cat or fish. They are drawn like the friends in the lessons.
- "Who is playing?" shows large animals with the nickname below. On the map, the animal of the child is a round button in the start bar.

## Lessons

- A lesson fills the screen, with a background from the place of its theme. The middle of the background is calm, and all text stands on a plain surface.
- A friend who lives there asks the questions in a speech bubble: a parrot for Food, a monkey for Animals, a grandmother for Family, a peacock for Colours and a crab for Body. The elephant listens on the other side.
- All pictures in a lesson have the same size, `--pic` in `LessonPage.module.css`. It is as large as the screen allows without scrolling.
- The bar at the bottom turns green or red after an answer, and always says in words whether it was right.
- The main button has one place through the whole lesson, whether it says Check or Next. It is grey until it can be used. The hint and the feedback are beside it, or above it on a phone or with large text.
- The bar at the bottom stays in view while the lesson scrolls, and never covers the answer that has focus. On a very low screen, or one that is zoomed in a lot or has large text, it scrolls with the lesson.
- A Tamil word to read is never divided or cut off. With large text on a small screen, everything gets a row of its own, and the word is as large as the row allows.
- The hint button turns into the hint in the bottom bar, which becomes light yellow.
- A new question slides in while the old one slides out. The friends stay where they are, and the child can answer at once.
- The friend leans towards the question, and is happy after a right answer. Each has its own way: the parrot flies up, the monkey leaps, the grandmother wobbles her head, the peacock spreads its feathers, and the crab claps.
- After a right answer the elephant celebrates in one of four ways, and stars and hearts fly out. After a wrong one it nods, lifts its trunk and gives a heart.
- Letters move from their tile to their place in the word. At the end the earned stars land one by one.
- Every movement in a lesson ends by itself, and the text always says the same. Nothing moves if the device asks for less motion.

## Rules

- One task and one main button per screen.
- The picture is the largest thing in a question about a picture. Photos are square with one clear subject.
- Every instruction has an icon and few words.
- Movement is short and gentle, and is turned off when the device asks for reduced motion.
