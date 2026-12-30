# Content

Everything here is loaded into the database when the app starts.

- `themes/`: one file per theme, with its lessons and words. Write `latin` with plain letters, such as `paal`: children read it easily, and the font misplaces marks like the one in `pāl`.
- `pictures/`: free photos (public domain, CC0 or CC BY), square. Write down source, author, licence and whether the photo is `cropped` in the theme file. The app then lists it on its credits page.
- Drawings are made by the `scripts/draw-*.mjs` files. Change them there, not in the SVG files.
- A `hint` describes a word in Tamil without containing it.
- `approvals.json`: written by `./scripts/approve.sh`. Do not edit it by hand.

## Approve words

Run `./scripts/approve.sh`, answer yes or no for each word and hint, and restart the app. A lesson is shown to children when at least three of its words are approved.

## Photo credits

- Rice: "Bap (cooked rice) 2" by plusstory1, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped and resized.
- Coconut: photo by Vinnie Cartabiano, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped and resized.
- Egg: photo by Thomas Bresson, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped and resized.
- Elephant: photo by ZiemowitJ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped and resized.
- Crow: photo by shankar s., [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped and resized.
- The Family, Colours and Body drawings were made for this project.
- The other photos are public domain or CC0. The app shows the author and source of every photo under "Bilder og lisenser".
