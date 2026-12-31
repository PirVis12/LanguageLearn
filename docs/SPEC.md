# Tamil learning app: specification

Status: approved 2026-12-29. F12 to F15 were added 2026-12-31, and are being built. The app is called தமிழ்லிங்கோ (Tamizhlingo). The repository keeps its first name, LanguageLearn.

## Problem

Children who grow up outside Sri Lanka often hear Tamil at home but get little practice that is made for them. This app teaches everyday Sri Lankan Tamil words through pictures and reading, in short lessons a child can do alone.

## Users

- **Children aged 6-10** use the app. Some do not read Tamil script yet, so every word also has a simple Latin spelling. A child who cannot read at all needs help.
- **The content owner** (the project owner) approves every Tamil word and picture that everybody sees.
- **Teachers** have an account with a classroom. They follow their pupils and make levels for them.
- Ages 11-16 can use version 1 as beginners, but a look and content made for them come later.

## Rules that apply to everything

1. **Only approved Tamil reaches a child.** The opposite is the worst thing that can go wrong. The content owner approves what everybody sees. A teacher approves the levels they make, and only their own class sees those. See [ADR 9](adr/0009-classrooms.md).
2. **Free, with no risk of a bill.** No paid service, no free trial, and nothing that requires a payment card.
3. **Nothing about the child leaves the computer that runs the app.** No analytics, adverts or third-party requests. An account is optional, belongs to an adult, and stores as little as possible. A teacher sees the nickname, animal and stars of a child only after the parent has joined the classroom. Without an account, everything stays in the browser. See [ADR 6](adr/0006-accounts.md).

## Version 1 features

### F1. Choose a theme
- There are two maps with the same themes and words: one for reading and one for writing. The child switches between them at the top of the screen.
- Each map has its own stars and locked lessons, and the maps look different: palms grow on the reading map, and pencils on the writing map.
- A map is inspired by the Tamil north of Sri Lanka. Each theme has its own place, and a road leads past all lessons.
- The elephant stands at the lesson the child has come to. After a lesson it walks on to the next one.
- A lesson opens when the one before it has at least 2 stars. A lesson that has stars never closes again. Pressing a locked lesson explains what is needed.
- The map moves gently, and the child can stop that. Places on the map react when they are pressed, only for fun.
- When a lesson has just opened, the child sees the padlock open.
- The map fills the screen on a computer. On a phone it is tall, and the page follows the elephant.
- If the content cannot be loaded, the child sees a friendly message and a button to try again.

### F2. Take a lesson
Each theme has two lessons of five words. Children read and write. A lesson starts with a question at once, and has ten questions. Lessons on the reading map use kinds 1, 2 and 4, and never ask the child to write. Lessons on the writing map have the same words, and use kind 3 and then kind 5 for each word. The kinds are:

1. **Read the word, choose the picture:** one word, three pictures.
2. **See the picture, choose the word:** one picture, three words.
3. **Write the word in Tamil:** the child taps letters in the right order, so no Tamil keyboard is needed. Two letters do not belong.
4. **Find the pairs:** all the words of the lesson and their pictures on one screen. The child tries until every pair is found. Trying wrong counts as one wrong answer, however many times.
5. **Write the word from memory:** as kind 3, but without the Latin spelling, and with four letters that do not belong, or three for the longest words. Up to two of them are easy to mix up with those in the word, from a list the owner has approved. The child can remove the last letter. After the answer, each letter is marked as right or wrong, with a sign as well as a colour.

The questions come in a new random order each time, so that a child reads instead of remembering the way through:

- Each word is asked about once before any of them comes again, and the same word never comes twice in a row, unless the child misses the very last question.
- On the reading map, two of the words are asked about again in the other direction, and two words from earlier lessons come back. The first lesson has none, so it asks about four of its own again.
- The wrong options for a word are always from the same lesson as the word, because words from different lessons can be too alike.

- A wrong answer shows the right one kindly, and the word returns later in the lesson. There are no lives and no timers.
- Questions have a hint button. When the child has to know the meaning, the hint describes the word in Tamil. When the child has to find or write the word, it shows how the word starts, unless that would be the whole word. Hints cost no stars.
- A finished lesson gives 1-3 stars: 3 with no wrong answers, 2 with one or two, otherwise 1. A wrong answer the first time a word appears in the lesson does not count, because the child may never have seen it. A replay never lowers the stars.

### F3. Room for new exercises
- A new kind of exercise is one new file and one line in the lesson plan. The lesson, stars and progress work without changes.

### F4. Norwegian and English
- The first visit uses Norwegian if the browser is set to Norwegian, otherwise English. The child can switch at any time.
- The choice is remembered on the device. All text and meanings exist in both languages.

### F5. Progress on the device
- Stars and finished lessons are still there after closing the browser and after an app update.
- "Delete my progress" asks "Are you sure?" first.
- Known limit: without an account, progress is lost if browser data is cleared. Safari can also clear it after a period without use.

### F6. Approve content
- A command on the owner's computer goes through unapproved words one by one: it shows the word and picture, and asks for yes or no. It then asks about the hint of the word.
- Changing a word's spelling, meaning or picture removes its approval automatically. Hints have their own approval, which is removed when the hint or the word changes. An unapproved hint is never shown to children, but its word can be.
- The API never returns an unapproved word in production mode. In development mode such words are shown with a clear "Not approved" mark.

### F7. Front page
- The app opens on a front page with its name in Tamil, the elephant, and one sentence about what it is. One large button leads to the map used last. It says "Continue" to a child who has played before.
- Below that, it shows how the app works, and tells parents that it is free, has no adverts and works without an account, and stores stars and choices only in the browser when there is no account. This must always match what the app does.
- Tamil words there come from the API like all others, so that a word that loses its approval disappears from it. The page works without them.

### F8. Account for adults
- An adult can create an account with a username and a password, log in and log out. The app asks for no email address or real name, and works the same without an account.
- The adult stays logged in until 30 days pass without use, also when the app or computer restarts.
- A wrong username and a wrong password give the same message. After five wrong passwords, each new attempt has to wait longer.

### F9. Children on the account
- The adult adds, changes and removes children. A child has only a nickname and an animal. Each child in a family has a different animal, so there can be eight.
- The child chooses who is playing by pressing their animal, without a password. The animal is shown on the map, and pressing it lets another child take over.
- Each child has their own stars on each map, stored on the account. They are still there after the browser is cleared, the app is restarted, or a lesson is changed or hidden for a while.
- The adult can move the stars that were in the browser before to one child.
- If saving fails, the child sees a friendly message and can go on. The stars are saved later.
- "Delete my progress" affects only the child who plays.
- One account can never read or change the children of another.

### F10. Control over the account
- The account page shows in simple words everything that is stored, and lets the adult download it as a file. Password hashes and login cookies are never shown.
- The adult can change the password with the old one. The account is then logged out everywhere else.
- The adult can delete the account with the password. The account, the children, their stars and all logins are then gone from the database. Only a backup from before still has them.
- Wrong passwords here have to wait in the same way as at login, because a child can use a computer where an adult is logged in.
- A forgotten password is replaced with `scripts/reset-password.sh` on the computer that runs the app.

### F11. Backup
- The owner can save all accounts, children and stars in a file, and bring them back, also when `.env` is lost. Bringing them back replaces everything, asks first, and saves what was there.

### F12. Classrooms
- An adult with an account can create a classroom, and is then its teacher. It has a name and a code, and the teacher can replace the code or delete the classroom.
- A parent types the code, sees the name of the classroom and the username of the teacher, and chooses a child. The app first says what the teacher will see.
- The teacher accepts or refuses each child, and can remove them later. The parent can take the child out at any time. The child keeps their stars.
- A child is in at most one classroom. Wrong codes have to wait in the same way as wrong passwords.

### F13. The teacher follows the class
- The teacher sees each pupil in their own classroom with nickname, animal and stars for each level on both maps, and nothing more.
- When a parent asks, the teacher sees the nickname and the animal, to know who it is. The stars are shown only after the teacher has accepted, and nothing after the child has left.
- A level is marked as hard for many, in words, when at least two pupils finished it with fewer stars than it takes to go on, and they are at least half of those who finished it.

### F14. The teacher plays as a child
- "See it as a child" is for an account with a classroom. It shows the maps and levels as the pupils see them, but with every level open on both maps.
- A bar at the top always says that the teacher is only looking, and has a way back. No stars are saved, and the stars of the teacher's own children are neither shown nor changed.
- Everywhere else the levels are locked as usual, because the teacher's own children play with the same login.

### F15. Levels made by the teacher
- The teacher makes levels for the classroom with Tamil, Latin spelling, both meanings and a picture from the app. The teacher confirms that they know Tamil and have checked each word.
- A level can be tried as a child before the class sees it, and can be changed, hidden and deleted.
- Only children in the classroom see it, in its own place on both maps. It uses the same exercises and stars as other levels.

### Quality
- The page only loads files from the app itself. The browser enforces it with a content security policy.
- WCAG 2.2 AA. Everything works with a keyboard, and nothing depends on colour alone.
- One exception: in the Colours theme, telling the colours apart is the task itself. Its lessons keep colours apart that look alike with red-green or blue-yellow colour blindness. A child who sees no colours at all cannot do the picture exercises there.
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

- Photos must be public domain, CC0 or CC BY. Source, author, licence and whether it was cropped are stored with each one and shown on a credits page, linked from the home screen. The page is for adults, since its links open other sites. Drawings made for the app share one line there. Files are kept in the project, never linked from other sites.

## Data model

On the server:

- **Theme:** id, order, name (nb, en), picture
- **Lesson:** id, theme, order
- **Word:** id, lesson, order, Tamil script, Latin spelling, meaning (nb, en), hint, picture, approval
- **Picture:** file, description (nb, en), source, author, licence, cropped
- **Approval:** date, and a fingerprint of the content that was approved
- **Account:** username, hashed password, date created
- **Child:** account, nickname, animal
- **Result:** child, map, lesson id, best stars, date finished
- **Classroom**: account of the teacher, name, code, date created
- **Pupil**: classroom, child, and whether the teacher has accepted
- **Class level and its words** (not built yet): classroom, name, order, whether the class sees it, and the same about each word as above, without hints
- **Session:** who is logged in, since when, and when it was last used

On the device only:

- **Settings:** language, the map used last, and whether the map moves
- **Lesson result** without an account: map, lesson id, best stars, date finished
- **Copy of the results** for each child who has played here, by id and without the nickname, and who played last. Removed at logout

## Out of scope for version 1

- Progress across devices
- Sound, listening, recording and speaking. See [ADR 4](adr/0004-audio.md)
- Teaching the Tamil letters one by one, and writing them by hand
- A separate mode for ages 11-16, grammar and sentences
- Streaks, leaderboards, notifications, chat and purchases
- App stores and any form of hosting: the app runs locally
- Installing to the home screen and offline support: the app and its content already run on the same computer
- An admin website for editing content

## Open questions

1. What is the app called, and what is the elephant's name?
2. Should phones or tablets on the home Wi-Fi be able to use it? Not needed for version 1. See [ADR 5](adr/0005-hosting.md).
