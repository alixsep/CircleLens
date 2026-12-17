# CircleLens

CircleLens turns the people around you into a practical relationship map. Add people, estimate what they bring, understand how they connect, and choose a useful next step.

![CircleLens screenshot](images/sample-screenshot-v.0.9.0.webp)

## The workflow

1. **Map** your circle by adding people and connecting them, importing them from your phone or Google contacts, or starting from the sample network in the quick guide.
2. **Estimate** three current outcomes from 0–5: wealth/access (W), social or romantic reach (R), and status/influence (S).
3. **Analyze** your network through six lenses: goal fit, warm paths, bridge resilience, reciprocity, dormant ties, and coverage. Each lens ranks what it finds and highlights it on the map.
4. **Act** on a weekly plan of one to five moves picked from that analysis, such as checking in, giving first, asking, introducing, or stepping back. Do them in real life, then tap how each person responded; your map, network capital, and streak update from that. Skip a move that doesn't fit this week and another takes its place; a suggestion to step back can always be turned down. Moves follow generous tit-for-tat: one cold response earns a second chance; after two in a row, the plan suggests stepping back. Check-ins go first to the people your network would lose the most without, and favors go to ties likely to last. Treat every move as a conversation prompt—not as proof of intent, consent, or obligation.
5. **Focus** on one person you want to reach, from the map, their editor, or search, or on anyone with a tag, such as any organizer. CircleLens shows the warmest routes to them through people you know, favoring different people on each route and people strong in your goal, and puts their next steps at the top of your weekly plan. A quiet tie gets a check-in before you ask it for an introduction, and each introduction shortens the route until you're connected.

Each person has a notes field, and the History panel keeps a log of your contacts: moves you finish and anything you log yourself, with when and how they responded, and any entry can be corrected later. That history drives the tit-for-tat logic above. Choose how often you want to keep in touch with someone, from every week to every year; once they're due, the History panel lists them and your weekly plan starts with a check-in. Search finds people by name, tag, and anything you wrote in their notes or history. Every edit can be undone with Ctrl+Z (⌘Z on macOS). Most of the app works from the keyboard too: `N` adds a person and selects their name, letter keys open each panel or hide rings and tags, and Ctrl+/ (⌘/ on macOS) lists every shortcut.

## Tags and quick add

Tag people with what they are to you, such as `DJ`, `Organizer`, or the party where you met. Each tag gets its own color, which fills the center of a person's circle, split evenly when they have several, and the legend above the map lights up everyone with one tag. Rename, recolor, or delete tags from any tag picker, and hide rings or tags from the top bar when you want a calmer map.

**Add person** (or press `M`) opens a quick form made for the moment you meet someone: a name, a phone number, email, or social handle, who introduced you, tags, and a short note. Paste a profile link from Instagram, SoundCloud, Telegram, TikTok, or X and their contact details remember the platform and open the profile in one tap. The person joins near whoever introduced you, tied to both of you, with the meeting logged in their history. The next day they appear under Follow up at the top of your weekly plan and in History, and stay there for a week or until you log a contact with them. Someone you've only heard of joins tied just to whoever told you about them, which is exactly who focus can route you through. Who introduced you and the tags stay filled in for a few hours, so adding everyone you met at one event takes a name and Enter each.

## Contacts

Import a vCard (`.vcf`) or CSV file exported from your phone, Google Contacts, or Outlook. Nobody is added until you pick them, so a phone book of a thousand entries can't flood a map of forty people. Chosen people join as acquaintances around you, along with their phone numbers and emails, and you can tag everyone you add in one go.

Importing the same file again, every month for example, doesn't create duplicates. People are recognized by any shared phone number or email, whatever the formatting, or by name when only one person on your map has that name and no contact details yet. People already on the map keep their name, estimates, and place, and pick up any new numbers or emails. You can export everyone on your map as a vCard file too.

## AI agents

Claude, or any app that speaks MCP, can read and update your map while CircleLens is open: “I had coffee with Sara, she's close with Tom from Stripe” becomes two people, a tie, and a logged contact, and “who should I catch up with this week?” gets the same answer as your weekly plan. Open **Connect an AI agent** from the app menu, allow agents to connect, and follow the steps for your app. Claude Desktop installs a one-click extension, and Claude Code, Cursor, VS Code, and other apps get a command or config that runs through Node.js.

Your map still lives only in your browser. A small connector on your computer passes each request to your open CircleLens tab and accepts connections only from CircleLens itself, and the tab runs every change through the same checks as the app. Each change shows up on the map with an undo button, and deleting anything needs your approval in the app. If CircleLens isn't open when the agent needs it, the connector opens it for you. What the agent reads is sent to its AI provider, so it's off until you allow it, and you can turn it off at any time.

## Your data

Your graph stays in the browser. Export a JSON backup when you want to keep a copy; CircleLens reminds you once your network is worth keeping. Lock it with a passphrase from the app menu and everything saved on the device, and every backup you export, is encrypted with AES-GCM under an Argon2id key. It locks itself after two minutes in the background. Setting a passphrase also gives you a recovery key, the only other way in if you forget it; keep it somewhere other than the device. Without either, nobody can open the map, and the only way forward is to erase it and start over. Install CircleLens from the browser or the app menu to use it like a desktop or phone app; it works offline, and offers to reload when a new version is ready.

## Run locally

```bash
pnpm install
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

## License

This project is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0).
