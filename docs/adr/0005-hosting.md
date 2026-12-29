# 5. Local only, no hosting

**Context:** The owner wants everything to run locally, for free.

**Choice:** The app runs on the owner's computer, with MySQL in Docker. There is no cloud account and no public address. Children use it in the browser on that computer.

**Consequence:** The computer must be on and the app started. Other devices on the home Wi-Fi could open it later, but the microphone and offline use need HTTPS there, which means setting up a free local certificate on each device.

**Rejected:** Public hosting, because it is not needed and could bring cost and security work.

**Revisit if:** children outside the home should use the app.
