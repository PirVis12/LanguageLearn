# Tamil learning app: specification

Status: approved 2026-12-29. Working name: LanguageLearn.

## Problem

Children who grow up outside Sri Lanka often hear Tamil at home but get little practice that is made for them. This app teaches everyday spoken Sri Lankan Tamil through pictures and sound, in short lessons a child can do alone.

## Users

- **Children aged 6-10** use the app. Some cannot read well, so every task must be possible with pictures and sound only.
- **The content owner** (the project owner) approves every Tamil word, picture and recording.
- Ages 11-16 can use version 1 as beginners, but a look and content made for them come later.

## Rules that apply to everything

1. **Only approved Tamil reaches a child.** This is the worst thing that can go wrong.
2. **Free, with no risk of a bill.** No paid service, no free trial, and nothing that requires a payment card.
3. **Nothing about the child leaves the device.** No accounts, analytics, adverts or third-party requests.

## Version 1 features

### F1. Choose a theme
- The home screen shows five themes, each with a picture, a name and the stars earned.
- All themes are open from the start.
- If the content cannot be loaded, the child sees a friendly message and a button to try again.

### F2. Take a lesson
Each theme has two lessons of five words. A lesson takes about five minutes and has four kinds of step:

1. **Meet the word:** picture, Tamil script, Latin spelling, meaning and sound.
2. **Hear it, pick the picture:** one sound, three pictures.
3. **See it, pick the sound:** one picture, three sounds.
4. **Say it:** see F3.

- Sound plays when the child taps, and can be replayed without limit.
- A wrong answer shows the right one kindly, and the word returns later in the lesson. There are no lives and no timers.
- A finished lesson gives 1-3 stars: 3 with no wrong answers, 2 with one or two, otherwise 1. A replay never lowers the stars.

### F3. Say the word
- The child hears the word, records themselves, and plays both recordings one after the other.
- The recording exists only in memory. It is gone when the child leaves the step, and is never saved or sent.
- There is no automatic score.
- If there is no microphone, or permission is refused, the step becomes "listen and say it aloud" and the lesson can still be finished.

### F4. Norwegian and English
- The first visit uses Norwegian if the browser is set to Norwegian, otherwise English. The child can switch at any time.
- The choice is remembered on the device. All text and meanings exist in both languages.

### F5. Progress on the device
- Stars and finished lessons are still there after closing the browser and after an app update.
- "Delete my progress" sits behind a confirmation meant for an adult.
- Known limit: progress does not move between devices, and is lost if browser data is cleared. Safari can also clear it after a period without use.

### F6. Approve content
- A command on the owner's computer goes through unapproved words one by one: it shows the word and picture, plays the sound, and asks for yes or no.
- Changing a word's spelling, meaning, picture or sound removes its approval automatically.
- The API never returns an unapproved word in production mode. In development mode such words are shown with a clear "Not approved" mark.

### Quality
- WCAG 2.2 AA. Everything works with a keyboard, and nothing depends on colour alone.
- Touch targets are at least 56 px.
- Works in current Chrome, Safari, Firefox and Edge, from 360 px wide.

## Content

50 words. The Tamil spelling is drafted during content work and is not valid until approved.

| Theme | Words | Pictures |
| --- | --- | --- |
| Family | mother, father, older brother, older sister, younger brother, younger sister, grandmother, grandfather, baby, family | Illustrated family, because a photo cannot show "older sister" |
| Food | rice, water, milk, banana, mango, coconut, egg, fish, bread, tea | Photos |
| Animals | elephant, dog, cat, cow, goat, hen, monkey, peacock, crow, snake | Photos |
| Colours | red, blue, green, yellow, white, black, orange, pink, brown, purple | Illustrated |
| Body | head, eye, ear, nose, mouth, hand, leg, hair, tooth, stomach | Illustrated |

- Photos must be public domain, CC0 or CC BY. Source, author and licence are stored with each one and shown on a credits page. Files are kept in the project, never linked from other sites.
- Audio is recorded by a Sri Lankan Tamil speaker. See [ADR 4](adr/0004-audio.md).

## Data model

On the server, no personal data:

- **Theme:** id, order, name (nb, en), picture
- **Lesson:** id, theme, order
- **Word:** id, lesson, order, Tamil script, Latin spelling, meaning (nb, en), picture, audio, approval
- **Picture:** file, description (nb, en), source, author, licence
- **Approval:** date, and a fingerprint of the content that was approved

On the device only:

- **Settings:** language
- **Lesson result:** lesson id, best stars, date finished

## Out of scope for version 1

- Accounts, parent or teacher views, and progress across devices
- Automatic pronunciation scoring
- Lessons in reading and writing Tamil script (it is shown, but not taught)
- A separate mode for ages 11-16, grammar and sentences
- Streaks, leaderboards, notifications, chat and purchases
- App stores and any form of hosting: the app runs locally
- Installing to the home screen and offline support: the app and its content already run on the same computer
- An admin website for editing content

## Open questions

1. Who records the 50 words? Recommended: the project owner. Needed before the first theme is finished.
2. What is the app called, and what is the elephant's name?
3. Should phones or tablets on the home Wi-Fi be able to use it? Not needed for version 1. See [ADR 5](adr/0005-hosting.md).
